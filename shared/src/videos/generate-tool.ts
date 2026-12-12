import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { promptSchema, requestIdSchema, type VideoJob } from '../db/schema.ts';
import { AppError } from '../errors.ts';
import type { Logger } from '../logger.ts';
import { guarded, jsonResult } from '../mcp/tools.ts';
import type { ModelCatalog } from '../openrouter/catalog-cache.ts';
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
  modelCatalog: ModelCatalog;
  modelPolicy: ModelPolicy;
  logger: Logger;
  principal: Principal;
}

const refuse = (message: string) => new AppError('invalid_request', message, { status: 400, expose: true });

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
    throw new AppError(error.code, `${error.message} ${suffix}`, { status: error.status, expose: true });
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
  };
}

function videoRequest(input: VideoRequestInput): VideoRequest {
  return {
    ...(input.model === undefined ? {} : { model: input.model }),
    frameImages: [],
    referenceImages: 0,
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
  { videoJobs, modelCatalog, modelPolicy, logger, principal }: GenerateVideoToolDependencies,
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
        'Start a video job from a text prompt. Give each new request a request ID of your own: the same request ID with the same inputs returns the same job and never starts another, and the same request ID with other inputs is refused. Without a duration or a resolution the reply lists the model options and starts nothing: choose from them, then send the confirmed request under a new request ID. Without a model the configured default model is used. In fake mode the job is a fixture job that completes 5 seconds after acceptance, makes no video and spends no credits. A refused request or an options reply reserved nothing.',
      inputSchema: generateInputSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    guarded(logger, 'generate_video', async (args: GenerateInput) => {
      if (args.prompt.trim() === '') throw refuse(`The prompt must not be blank. ${nothingReservedOrSubmitted}`);
      // PostgreSQL text cannot hold U+0000: refused here, before the job's insert would fail on it.
      if (args.prompt.includes('\u0000')) {
        throw refuse(`The prompt must not contain a NUL character (U+0000). ${nothingReservedOrSubmitted}`);
      }
      const input = requestInput(args);

      // Step 1: an existing job is returned as it stands, whatever the catalog now says.
      const found = await withSuffix(() => videoJobs.lookup(principal.userId, args.request_id, input), {
        conflict: nothingReservedOrSubmitted,
      });
      if (found) return reply(found, input, await existingJobFlag(found));

      // Step 2.
      const request = videoRequest(input);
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
        frameImages: [],
        referenceImages: 0,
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
      const { job } = await withSuffix(() => videoJobs.start(reservation), {
        conflict: nothingReservedOrSubmitted,
        invalid_request: 'Nothing was submitted.',
      });
      return reply(job, input, entry.audio);
    }),
  );
}
