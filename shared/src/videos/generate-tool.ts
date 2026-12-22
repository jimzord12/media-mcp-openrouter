import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { promptSchema, requestIdSchema, type VideoJob } from '../db/schema.ts';
import { AppError } from '../errors.ts';
import type { Logger } from '../logger.ts';
import { guarded, jsonResult } from '../mcp/tools.ts';
import type { ModelCatalog } from '../openrouter/catalog-cache.ts';
import type { UploadRole, UploadService } from '../uploads/service.ts';
import type { Principal } from '../users/service.ts';
import { compatibleModels, type ModelPolicy, resolveVideoRequest, type VideoRequest } from './capabilities.ts';
import type { VideoRequestInput } from './fingerprint.ts';
import { videoJobReply } from './video-job-reply.ts';
import type { VideoJobReservation, VideoJobService, VideoJobSettings } from './video-jobs.ts';

// One flat object: a union would emit `anyOf`, which connector clients may reject as a tool input.
const generateInputSchema = z.strictObject({
  request_id: requestIdSchema,
  prompt: promptSchema,
  model: z.string().min(1).max(200).optional(),
  duration: z.number().int().positive().optional(),
  resolution: z.string().min(1).max(32).optional(),
  aspect_ratio: z.string().min(1).max(32).optional(),
  audio: z.boolean().optional(),
  // No minimum length: an empty reference is refused as unavailable, as `inspect_upload` does.
  images: z.array(z.string().max(512)).max(18).optional(),
});
type GenerateInput = z.infer<typeof generateInputSchema>;

const nothingReservedOrSubmitted = 'Nothing was reserved or submitted.';
const listLimit = 10;

interface VideoOptionsReply {
  request_id: string;
  status: 'needs_confirmation';
  model: string;
  default_model: boolean;
  missing: ('duration' | 'resolution')[];
  durations: number[];
  resolutions: string[];
  aspect_ratios: string[] | null;
  meaning: string;
}

export interface GenerateVideoToolDependencies {
  videoJobs: Pick<VideoJobService, 'lookup' | 'start'>;
  uploads: Pick<UploadService, 'inspect'>;
  modelCatalog: ModelCatalog;
  modelPolicy: ModelPolicy;
  logger: Logger;
  principal: Principal;
}

const refuse = (message: string) => new AppError('invalid_request', message, { status: 400, expose: true });

/** The same refusal with `suffix` as its last sentence. An upload refusal's text has no full stop: it gets one. */
function extended(error: AppError, suffix: string): AppError {
  const sentence = error.message.endsWith('.') ? error.message : `${error.message}.`;
  return new AppError(error.code, `${sentence} ${suffix}`, { status: error.status, expose: true });
}

/**
 * Adds the half of "nothing was reserved or submitted" a lower layer's refusal leaves out, keeping its code and
 * status. Any other error passes unchanged: only the codes in `suffixes` are extended, and an unexposed error stays
 * unexposed.
 */
async function withSuffix<Result>(
  step: () => Promise<Result>,
  suffixes: Partial<Record<AppError['code'], string>>,
): Promise<Result> {
  try {
    return await step();
  } catch (error) {
    if (!(error instanceof AppError) || !error.expose) throw error;
    const suffix = suffixes[error.code];
    if (suffix === undefined) throw error;
    throw extended(error, suffix);
  }
}

/** As `resolveVideoRequest` writes its list of compatible models. */
function modelList(ids: readonly string[]): string {
  if (ids.length === 0) return 'No model in the catalog supports this combination of inputs and settings.';
  const shown = ids.slice(0, listLimit).join(', ');
  const more = ids.length > listLimit ? `, and ${ids.length - listLimit} more` : '';
  return `Models in the catalog that support this request: ${shown}${more}.`;
}

/** The fingerprinted input: a field absent in the call is absent here, and nothing is trimmed or defaulted. */
function requestInput(args: GenerateInput): VideoRequestInput {
  return {
    prompt: args.prompt,
    ...(args.model === undefined ? {} : { model: args.model }),
    ...(args.duration === undefined ? {} : { duration: args.duration }),
    ...(args.resolution === undefined ? {} : { resolution: args.resolution }),
    ...(args.aspect_ratio === undefined ? {} : { aspectRatio: args.aspect_ratio }),
    ...(args.audio === undefined ? {} : { audio: args.audio }),
    ...(args.images === undefined ? {} : { images: args.images }),
  };
}

/** `roles` are the uploads' recorded ones. A repeated frame role is kept, so the resolver refuses it. */
function videoRequest(input: VideoRequestInput, roles: readonly UploadRole[]): VideoRequest {
  return {
    ...(input.model === undefined ? {} : { model: input.model }),
    frameImages: roles.filter((role) => role !== 'reference'),
    referenceImages: roles.filter((role) => role === 'reference').length,
    ...(input.duration === undefined ? {} : { duration: input.duration }),
    ...(input.resolution === undefined ? {} : { resolution: input.resolution }),
    ...(input.aspectRatio === undefined ? {} : { aspectRatio: input.aspectRatio }),
    ...(input.audio === undefined ? {} : { generateAudio: input.audio }),
  };
}

/** V10: warn unless audio was asked for or the catalog says the model makes none. */
const audioWarning = (input: VideoRequestInput, flag: boolean | null) => input.audio !== true && flag !== false;

export function registerGenerateVideoTool(
  server: McpServer,
  { videoJobs, uploads, modelCatalog, modelPolicy, logger, principal }: GenerateVideoToolDependencies,
): void {
  const reply = (job: VideoJob, input: VideoRequestInput, flag: boolean | null) =>
    jsonResult({
      ...videoJobReply(job, { usedDefaultModel: input.model === undefined, audioWarning: audioWarning(input, flag) }),
    });

  // A retry finds its model's audio flag again. The job is the answer either way, so a catalog failure is a warning.
  async function existingJobFlag(job: VideoJob): Promise<boolean | null> {
    try {
      const models = await modelCatalog.models();
      return models.find((model) => model.id === job.model)?.audio ?? null;
    } catch {
      return null;
    }
  }

  server.registerTool(
    'generate_video',
    {
      title: 'Generate a video',
      description:
        "Start a video job from a text prompt, with up to 18 images if wanted. Give images as the upload references that create_upload_link's page returns: each image is used in the role chosen at its upload (first frame, last frame or reference), and an upload serves one job only. Give each new request a request ID of your own: the same request ID with the same inputs, images in the same order included, returns the same job and never starts another, and the same request ID with other inputs is refused. Without a duration or a resolution the reply lists the model options and starts nothing: choose from them, then send the confirmed request under a new request ID. Without a model the configured default model for the kind of input is used. In fake mode the job is a fixture job that completes 5 seconds after acceptance, makes no video and spends no credits. Otherwise an accepted request is sent to OpenRouter once and spends the user's credits, and its video cannot be retrieved yet. A refused request or an options reply reserved nothing.",
      inputSchema: generateInputSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    guarded(logger, 'generate_video', async (args: GenerateInput) => {
      if (args.prompt.trim() === '') throw refuse(`The prompt must not be blank. ${nothingReservedOrSubmitted}`);
      // PostgreSQL text cannot hold U+0000: refused here, before the job's insert would fail on it.
      if (args.prompt.includes('\u0000')) {
        throw refuse(`The prompt must not contain a NUL character (U+0000). ${nothingReservedOrSubmitted}`);
      }
      // The job service would claim a repeated upload once and send it twice, in a paid request.
      if (new Set(args.images).size !== (args.images?.length ?? 0)) {
        throw refuse(`An upload reference is given more than once. ${nothingReservedOrSubmitted}`);
      }
      const input = requestInput(args);
      const lookup = () =>
        withSuffix(() => videoJobs.lookup(principal.userId, args.request_id, input), {
          conflict: nothingReservedOrSubmitted,
        });

      // Step 1: an existing job is returned as it stands, whatever the catalog now says. It comes before the uploads
      // are inspected, because that job has consumed them.
      const found = await lookup();
      if (found) return reply(found, input, await existingJobFlag(found));

      // Step 2.
      const roles: UploadRole[] = [];
      try {
        for (const reference of input.images ?? []) {
          roles.push((await uploads.inspect(principal.userId, reference)).role);
        }
      } catch (error) {
        if (!(error instanceof AppError) || !error.expose || error.code !== 'not_found') throw error;
        // A concurrent call under this request ID may have taken the upload since step 1. Its job and its claims
        // commit together, so its job is visible by now.
        const concurrent = await lookup();
        if (concurrent) return reply(concurrent, input, await existingJobFlag(concurrent));
        throw extended(error, nothingReservedOrSubmitted);
      }
      const request = videoRequest(input, roles);
      const models = await withSuffix(() => modelCatalog.models(), { catalog_unavailable: 'Nothing was reserved.' });
      const resolved = await withSuffix(async () => resolveVideoRequest(models, modelPolicy, request), {
        invalid_request: 'Nothing was reserved.',
      });
      // Always found: the resolver picked it from these models.
      const entry = models.find((model) => model.id === resolved.model);
      if (!entry) throw new AppError('internal', 'Resolved video model is missing from the catalog');

      // Step 3: the price is confirmed only from options the catalog declares.
      if (entry.resolutions === null) {
        const confirmable = compatibleModels(models, modelPolicy, request).filter(
          (id) => models.find((model) => model.id === id)?.resolutions !== null,
        );
        throw refuse(
          `The catalog declares no resolutions for ${entry.id}, so no resolution can be confirmed. ${modelList(confirmable)} ${nothingReservedOrSubmitted}`,
        );
      }
      const missing = resolved.providerChooses.filter(
        (choice): choice is 'duration' | 'resolution' => choice === 'duration' || choice === 'resolution',
      );
      const { duration, resolution } = resolved;
      if (missing.length > 0 || duration === undefined || resolution === undefined) {
        // Nothing is written, so the request ID stays free.
        const options: VideoOptionsReply = {
          request_id: args.request_id,
          status: 'needs_confirmation',
          model: resolved.model,
          default_model: resolved.usedDefaultModel,
          missing,
          durations: [...(entry.durations ?? [])],
          resolutions: [...entry.resolutions],
          aspect_ratios: entry.aspectRatios === null ? null : [...entry.aspectRatios],
          meaning:
            'Nothing was reserved or submitted. Choose a duration and a resolution from these options, then send the confirmed request under a new request ID.',
        };
        return jsonResult({ ...options });
      }

      // Steps 4 to 8. A concurrent identical call's job is replied as this call's own.
      const settings: VideoJobSettings = {
        mode: resolved.mode,
        frameImages: resolved.frameImages,
        referenceImages: resolved.referenceImages,
        duration,
        resolution,
        ...(resolved.aspectRatio === undefined ? {} : { aspectRatio: resolved.aspectRatio }),
        generateAudio: resolved.generateAudio,
      };
      const reservation: VideoJobReservation = {
        userId: principal.userId,
        requestId: args.request_id,
        input,
        model: resolved.model,
        settings,
      };
      // An upload refused here was taken by another request or expired: the reservation looks the request ID up again
      // before it claims, so an identical call's job is returned and needs no look-up after this.
      const { job } = await withSuffix(() => videoJobs.start(reservation), {
        conflict: nothingReservedOrSubmitted,
        not_found: nothingReservedOrSubmitted,
        invalid_request: 'Nothing was submitted.',
      });
      return reply(job, input, entry.audio);
    }),
  );
}
