import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { Logger } from '../logger.ts';
import { guarded, jsonResult } from '../mcp/tools.ts';
import type { FrameRole, VideoModel } from '../openrouter/catalog.ts';
import type { ModelCatalog } from '../openrouter/catalog-cache.ts';
import {
  compatibleModels,
  type InputMode,
  type ModelPolicy,
  resolveVideoRequest,
  type VideoRequest,
} from './capabilities.ts';

const listInputSchema = z.strictObject({ model: z.string().min(1).max(200).optional() });

/** A model is offered when `generate_video`'s resolver accepts this request for it. No other rule is stated here. */
const promptOnly: VideoRequest = { frameImages: [], referenceImages: 0 };

const inputModes: readonly InputMode[] = ['text', 'image', 'reference'];

const noResolutionsNote =
  'The catalog declares no resolutions for this model, so generate_video cannot confirm one and refuses it.';

export interface ListedVideoModel {
  id: string;
  name: string;
  frame_roles: FrameRole[];
  durations: number[];
  resolutions: string[] | null;
  aspect_ratios: string[] | null;
  audio: boolean | null;
  reference_images: { max_images: number; with_frame_images: boolean } | null;
  default_for: InputMode[];
  notes: string[];
}

function listedModel(model: VideoModel, policy: ModelPolicy): ListedVideoModel {
  // The resolver refuses every reference for a model without image input, whatever the policy says.
  const reference = model.inputs.includes('image')
    ? policy.referenceModels.find((candidate) => candidate.model === model.id)
    : undefined;
  return {
    id: model.id,
    name: model.name,
    frame_roles: [...model.frameRoles],
    // Never null here: the resolver accepts no model without declared durations.
    durations: [...(model.durations ?? [])],
    resolutions: model.resolutions && [...model.resolutions],
    aspect_ratios: model.aspectRatios && [...model.aspectRatios],
    audio: model.audio,
    reference_images: reference ? { max_images: reference.maxImages, with_frame_images: reference.withFrames } : null,
    default_for: inputModes.filter((mode) => policy.defaults[mode] === model.id),
    notes: model.resolutions === null ? [noResolutionsNote] : [],
  };
}

/** Pure. Without `model`, every offered model; with it, that one, or the resolver's refusal thrown. */
export function offeredVideoModels(
  models: readonly VideoModel[],
  policy: ModelPolicy,
  model?: string,
): ListedVideoModel[] {
  const offered = new Set(
    model === undefined
      ? compatibleModels(models, policy, promptOnly)
      : [resolveVideoRequest(models, policy, { ...promptOnly, model }).model],
  );
  return models.filter(({ id }) => offered.has(id)).map((entry) => listedModel(entry, policy));
}

export interface ListVideoModelsToolDependencies {
  modelCatalog: ModelCatalog;
  modelPolicy: ModelPolicy;
  logger: Logger;
}

export function registerListVideoModelsTool(
  server: McpServer,
  { modelCatalog, modelPolicy, logger }: ListVideoModelsToolDependencies,
): void {
  server.registerTool(
    'list_video_models',
    {
      title: 'Video models',
      description:
        'List the video models generate_video can use for a prompt, each with the frame image roles, durations in seconds, resolutions and aspect ratios it offers, whether it can make audio, how many reference images it accepts, and the kinds of input it is the default model for. Use it to choose a duration and a resolution before calling generate_video. Give a model ID to see only that model. Some models offer a resolution only at some aspect ratios, so choose an aspect ratio too. An option shown as null cannot be requested. For a kind of input that no model in the full list is the default for, generate_video needs a model named. Prices are not shown. It starts nothing and spends no credits.',
      inputSchema: listInputSchema,
      // Open world: in real mode a catalog refresh reads OpenRouter.
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: true },
    },
    guarded(logger, 'list_video_models', async ({ model }: z.infer<typeof listInputSchema>) =>
      jsonResult({ models: offeredVideoModels(await modelCatalog.models(), modelPolicy, model) }),
    ),
  );
}
