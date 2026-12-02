import { AppError } from '../errors.ts';
import type { FrameRole, VideoModel } from '../openrouter/catalog.ts';
import type { ModelPolicy } from '../openrouter/provider.ts';

// Decides whether a video request may become a paid provider request. Every result is confirmed by the catalog or
// the owner's policy; anything the catalog does not confirm is refused with an explanation. It never substitutes a
// model: a refusal lists compatible models for the user to choose from, and nothing is submitted.

export type { ModelPolicy } from '../openrouter/provider.ts';

export type InputMode = 'text' | 'image' | 'reference';

export interface VideoRequest {
  /** The user's explicit choice. Absent: use the default for the input mode. */
  model?: string;
  /** Roles of the frame images supplied, one entry per image. */
  frameImages: readonly FrameRole[];
  /** How many reference images are supplied. */
  referenceImages: number;
  duration?: number;
  resolution?: string;
  aspectRatio?: string;
  generateAudio?: boolean;
}

type ProviderChoice = 'duration' | 'resolution' | 'aspectRatio';

export interface ResolvedVideoRequest {
  model: string;
  /** True when the model came from the configured default, false when the user named it. */
  usedDefaultModel: boolean;
  mode: InputMode;
  /** No duplicates; first_frame before last_frame. */
  frameImages: readonly FrameRole[];
  referenceImages: number;
  /** Present only when the user chose it, as are resolution and aspectRatio. */
  duration?: number;
  /** In the catalog's own spelling. */
  resolution?: string;
  aspectRatio?: string;
  /** Always present. Omitted by the user means false: OpenRouter would otherwise default to audio where it can. */
  generateAudio: boolean;
  /** Settings the user left out, which the provider will choose. */
  providerChooses: readonly ProviderChoice[];
}

const frameOrder: readonly FrameRole[] = ['first_frame', 'last_frame'];
const listLimit = 10;
// A size is at an aspect ratio when the two differ by at most this fraction.
const ratioTolerance = 0.03;
// A size has the area of a resolution's 16:9 frame when the two differ by at most this fraction.
const areaTolerance = 0.06;

function refusal(message: string): AppError {
  return new AppError('invalid_request', message, { status: 400, expose: true });
}

function inputMode(request: VideoRequest): InputMode {
  if (request.frameImages.length > 0) return 'image';
  return request.referenceImages > 0 ? 'reference' : 'text';
}

const blank = (value: unknown) => typeof value !== 'string' || value.trim() === '';

/** What is wrong with the request itself, before any model is considered. null when nothing is. */
function shapeProblem(request: VideoRequest): string | null {
  if (!Array.isArray(request.frameImages)) return 'The frame images must be a list of roles.';
  const seen = new Set<FrameRole>();
  for (const role of request.frameImages) {
    if (!frameOrder.includes(role)) return `"${String(role)}" is not a frame role: use first_frame or last_frame.`;
    if (seen.has(role)) return `Only one ${role} image can be supplied.`;
    seen.add(role);
  }
  if (!Number.isSafeInteger(request.referenceImages) || request.referenceImages < 0)
    return 'The number of reference images must be a whole number, zero or more.';
  const { duration } = request;
  if (duration !== undefined && (!Number.isSafeInteger(duration) || duration <= 0))
    return `The duration must be a whole number of seconds above zero, and ${String(duration)} is not.`;
  if (request.model !== undefined && blank(request.model)) return 'The model must not be empty.';
  if (request.resolution !== undefined && blank(request.resolution)) return 'The resolution must not be empty.';
  if (request.aspectRatio !== undefined && blank(request.aspectRatio)) return 'The aspect ratio must not be empty.';
  if (request.generateAudio !== undefined && typeof request.generateAudio !== 'boolean')
    return 'generateAudio must be true or false.';
  return null;
}

function parsePair(value: string, pattern: RegExp): [number, number] | null {
  const match = pattern.exec(value);
  const first = Number(match?.[1]);
  const second = Number(match?.[2]);
  return first > 0 && second > 0 ? [first, second] : null;
}

const parseSize = (size: string) => parsePair(size, /^(\d+)x(\d+)$/i);
const parseRatio = (ratio: string) => parsePair(ratio, /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/);

/** The short side in pixels a resolution label stands for. null for a label without one. */
function pixelNumber(resolution: string): number | null {
  const label = resolution.toLowerCase();
  if (label === '2k') return 1440;
  if (label === '4k') return 2160;
  const match = /^(\d+)p$/.exec(label);
  return match ? Number(match[1]) : null;
}

/** Whether the catalog's sizes confirm this resolution at this aspect ratio. Both are in the catalog's spelling. */
function sizesConfirm(model: VideoModel, resolution: string, aspectRatio: string): boolean {
  const ratio = parseRatio(aspectRatio);
  if (!ratio) return false;
  const target = ratio[0] / ratio[1];
  const atRatio = (model.sizes ?? [])
    .map(parseSize)
    .filter((size): size is [number, number] => size !== null)
    .filter(([width, height]) => Math.abs(width / height - target) / target <= ratioTolerance);
  const pixels = pixelNumber(resolution);
  if (pixels === null) return false;
  // Catalog sizes follow one of two conventions: the short side is the pixel number (720x1680 for 720p), or the
  // area is that of the 16:9 frame at the resolution (752x560 for 480p at 4:3). Each size is matched on its own. A
  // size whose short side is the pixel number of a listed resolution belongs to that resolution, so it cannot also
  // confirm another one by area: 1440x1440 is 2K, although it has the area of 1920x1080.
  const frameArea = (pixels * pixels * 16) / 9;
  const listedPixels = (model.resolutions ?? []).map(pixelNumber);
  return atRatio.some(([width, height]) => {
    const short = Math.min(width, height);
    if (short === pixels) return true;
    return !listedPixels.includes(short) && Math.abs(width * height - frameArea) / frameArea <= areaTolerance;
  });
}

/** Why a resolution without an aspect ratio, or the reverse, cannot be accepted. null when the sizes confirm it. */
function partialPairRefusal(
  model: VideoModel,
  resolution: string | undefined,
  aspectRatio: string | undefined,
): string | null {
  const given = resolution ?? aspectRatio ?? '';
  const others = resolution === undefined ? model.resolutions : model.aspectRatios;
  // Sizes without the other list give nothing to confirm the setting against.
  if (others === null)
    return `The catalog lists sizes for ${model.id} but no ${resolution === undefined ? 'resolutions' : 'aspect ratios'}, so ${given} cannot be confirmed.`;
  const confirmed = others.filter((other) =>
    resolution === undefined ? sizesConfirm(model, other, given) : sizesConfirm(model, given, other),
  );
  if (confirmed.length === others.length) return null;
  const missing = resolution === undefined ? 'a resolution' : 'an aspect ratio';
  if (confirmed.length === 0) return `The catalog lists no ${given} size for ${model.id}.`;
  return `${model.id} offers ${given} only at ${confirmed.join(', ')}, so name ${missing}.`;
}

type Outcome = { refusal: string } | { resolution: string | undefined };

/** Checks the chosen model against the request. A resolution in the result is in the catalog's spelling. */
function checkModel(model: VideoModel, policy: ModelPolicy, request: VideoRequest): Outcome {
  const { id } = model;
  if (!model.inputs.includes('text') || model.durations === null)
    return {
      refusal: `${id} cannot be used: the catalog does not show that this model generates video from a prompt.`,
    };

  const frames = request.frameImages;
  if (frames.length > 0) {
    if (!model.inputs.includes('image') || model.frameRoles.length === 0)
      return { refusal: `${id} does not accept frame images.` };
    const missing = frames.find((role) => !model.frameRoles.includes(role));
    if (missing)
      return {
        refusal: `${id} does not accept a ${missing} image. It accepts only: ${model.frameRoles.join(', ')}.`,
      };
  }

  const references = request.referenceImages;
  if (references > 0) {
    const entry = policy.referenceModels.find((candidate) => candidate.model === id);
    if (!entry)
      return {
        refusal: `The catalog cannot confirm that ${id} uses reference images, so they could be silently ignored, and ${id} is not on the configured list of models verified to accept them.`,
      };
    if (!model.inputs.includes('image')) return { refusal: `${id} does not accept image inputs.` };
    if (references > entry.maxImages)
      return {
        refusal: `${id} accepts at most ${entry.maxImages} reference images, and ${references} were supplied.`,
      };
    if (frames.length > 0 && !entry.withFrames)
      return { refusal: `${id} is not verified to accept reference images together with frame images.` };
  }

  const { duration } = request;
  if (duration !== undefined && !model.durations.includes(duration))
    return {
      refusal: `${id} does not offer a duration of ${duration} seconds. It offers: ${model.durations.join(', ')} seconds.`,
    };

  let resolution: string | undefined;
  if (request.resolution !== undefined) {
    const asked = request.resolution;
    if (model.resolutions === null)
      return {
        refusal: `The catalog declares no resolutions for ${id}, so the resolution ${asked} cannot be confirmed.`,
      };
    resolution = model.resolutions.find((value) => value.toLowerCase() === asked.toLowerCase());
    if (resolution === undefined)
      return {
        refusal: `${id} does not offer the resolution ${asked}. It offers: ${model.resolutions.join(', ')}.`,
      };
  }

  const { aspectRatio } = request;
  if (aspectRatio !== undefined) {
    if (model.aspectRatios === null)
      return {
        refusal: `The catalog declares no aspect ratios for ${id}, so the aspect ratio ${aspectRatio} cannot be confirmed.`,
      };
    if (!model.aspectRatios.includes(aspectRatio))
      return {
        refusal: `${id} does not offer the aspect ratio ${aspectRatio}. It offers: ${model.aspectRatios.join(', ')}.`,
      };
    if (resolution !== undefined && model.sizes !== null && !sizesConfirm(model, resolution, aspectRatio))
      return { refusal: `The catalog lists no ${resolution} size at ${aspectRatio} for ${id}.` };
  }

  // One of the two is left to the provider. The other must hold at whatever the provider picks, so the sizes must
  // confirm it with every value the model lists for the missing one.
  if (model.sizes !== null && (resolution === undefined) !== (aspectRatio === undefined)) {
    const partial = partialPairRefusal(model, resolution, aspectRatio);
    if (partial !== null) return { refusal: partial };
  }

  if (request.generateAudio === true) {
    if (model.audio === null)
      return {
        refusal: `Audio cannot be requested from ${id}: the catalog does not say whether this model can generate audio.`,
      };
    if (!model.audio) return { refusal: `${id} cannot generate audio, according to the catalog.` };
  }

  return { resolution };
}

/** Ids of every catalog model that passes all the checks for this request, ignoring `request.model`. */
export function compatibleModels(models: readonly VideoModel[], policy: ModelPolicy, request: VideoRequest): string[] {
  // Nothing is compatible with a malformed request.
  if (shapeProblem(request) !== null) return [];
  return models.filter((model) => !('refusal' in checkModel(model, policy, request))).map((model) => model.id);
}

function choices(ids: readonly string[]): string {
  if (ids.length === 0) return 'No model in the catalog supports this combination of inputs and settings.';
  const shown = ids.slice(0, listLimit).join(', ');
  const more = ids.length > listLimit ? `, and ${ids.length - listLimit} more` : '';
  return `Models in the catalog that support this request: ${shown}${more}.`;
}

/**
 * Resolves the model and settings for a video request, or throws an exposed `invalid_request` AppError that says
 * what is wrong and which models would support the request. It never falls through to another model.
 */
export function resolveVideoRequest(
  models: readonly VideoModel[],
  policy: ModelPolicy,
  request: VideoRequest,
): ResolvedVideoRequest {
  const problem = shapeProblem(request);
  if (problem !== null) throw refusal(`${problem} Nothing was submitted.`);

  const mode = inputMode(request);
  const refuse = (reason: string) =>
    refusal(
      `${reason} ${choices(compatibleModels(models, policy, request))} Nothing was submitted: choose a model and settings, then try again.`,
    );

  const explicit = request.model;
  const id = explicit ?? policy.defaults[mode];
  if (id === null) throw refuse(`The request names no model, and no default model is configured for ${mode} requests.`);
  const failedDefault = `The configured default model for ${mode} requests, ${id}, failed:`;

  const model = models.find((candidate) => candidate.id === id);
  if (!model) {
    const missing = `${id} is not in OpenRouter's video model catalog.`;
    throw refuse(explicit === undefined ? `${failedDefault} ${missing}` : missing);
  }

  const outcome = checkModel(model, policy, request);
  if ('refusal' in outcome)
    throw refuse(explicit === undefined ? `${failedDefault} ${outcome.refusal}` : outcome.refusal);

  const providerChooses: ProviderChoice[] = [];
  if (request.duration === undefined) providerChooses.push('duration');
  if (outcome.resolution === undefined) providerChooses.push('resolution');
  if (request.aspectRatio === undefined) providerChooses.push('aspectRatio');

  return {
    model: model.id,
    usedDefaultModel: explicit === undefined,
    mode,
    frameImages: frameOrder.filter((role) => request.frameImages.includes(role)),
    referenceImages: request.referenceImages,
    ...(request.duration === undefined ? {} : { duration: request.duration }),
    ...(outcome.resolution === undefined ? {} : { resolution: outcome.resolution }),
    ...(request.aspectRatio === undefined ? {} : { aspectRatio: request.aspectRatio }),
    generateAudio: request.generateAudio ?? false,
    providerChooses,
  };
}
