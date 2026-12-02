import { z } from 'zod';

const inputTypes = ['text', 'image', 'video', 'audio'] as const;
const frameRoleNames = ['first_frame', 'last_frame'] as const;

export type VideoInput = (typeof inputTypes)[number];
export type FrameRole = (typeof frameRoleNames)[number];

/**
 * A video model as OpenRouter's catalog declares it. Later code decides from this whether a paid request may be
 * sent, so every field states only what the catalog stated: anything missing or malformed is narrower, never wider.
 */
export interface VideoModel {
  id: string;
  name: string;
  /** Input modality types the model declares. */
  inputs: readonly VideoInput[];
  /** Frame roles the model declares. Empty when it declares none. */
  frameRoles: readonly FrameRole[];
  /** Positive whole seconds. null when the catalog declares no durations. */
  durations: readonly number[] | null;
  resolutions: readonly string[] | null;
  aspectRatios: readonly string[] | null;
  /** "WxH" strings. null when the catalog lists none. */
  sizes: readonly string[] | null;
  /** generate_audio as the catalog states it. null means the catalog does not say. */
  audio: boolean | null;
}

const catalogSchema = z.object({ data: z.array(z.unknown()) });

// A record of the wrong shape fails as a whole and is dropped. No field falls back to a default that could read as
// a capability; only generate_audio, which is not a list, is read loosely below.
const stringList = z.array(z.string()).nullish();
const recordSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  supported_resolutions: stringList,
  supported_aspect_ratios: stringList,
  supported_sizes: stringList,
  supported_durations: z.array(z.number()).nullish(),
  supported_frame_images: stringList,
  generate_audio: z.unknown().optional(),
  input_modalities: z
    .array(
      z.object({
        type: z.string(),
        supported_inputs: z.object({ role: z.object({ values: z.array(z.string()) }).nullish() }).nullish(),
      }),
    )
    .nullish(),
});

type CatalogRecord = z.infer<typeof recordSchema>;

const known = <Name extends string>(names: readonly Name[], value: string): value is Name =>
  (names as readonly string[]).includes(value);

function formats(values: readonly string[] | null | undefined): string[] | null {
  const kept = [...new Set((values ?? []).filter((value) => value !== ''))];
  return kept.length > 0 ? kept : null;
}

function durations(values: readonly number[] | null | undefined): number[] | null {
  // -1 means "provider chooses" and is not a duration a caller can ask for.
  const kept = [...new Set((values ?? []).filter((value) => Number.isSafeInteger(value) && value > 0))];
  return kept.length > 0 ? kept.sort((a, b) => a - b) : null;
}

// supported_frame_images and the image modality's role enum state the same thing. A role counts only when both do.
function frameRoles(raw: CatalogRecord): FrameRole[] {
  const image = raw.input_modalities?.find((modality) => modality.type === 'image');
  const stated = image?.supported_inputs?.role?.values ?? [];
  const listed = raw.supported_frame_images ?? [];
  return frameRoleNames.filter((role) => stated.includes(role) && listed.includes(role));
}

function normalize(raw: CatalogRecord): VideoModel {
  const types = (raw.input_modalities ?? []).map((modality) => modality.type);
  return {
    id: raw.id,
    name: raw.name,
    inputs: [...new Set(types.filter((type) => known(inputTypes, type)))],
    frameRoles: frameRoles(raw),
    durations: durations(raw.supported_durations),
    resolutions: formats(raw.supported_resolutions),
    aspectRatios: formats(raw.supported_aspect_ratios),
    sizes: formats(raw.supported_sizes),
    audio: typeof raw.generate_audio === 'boolean' ? raw.generate_audio : null,
  };
}

/**
 * Reads a `GET /videos/models` body. Returns null when the body is not a catalog at all. Records that do not parse
 * are dropped, and of two records with one id the first wins. Order follows the catalog.
 */
export function parseVideoModels(body: unknown): VideoModel[] | null {
  const catalog = catalogSchema.safeParse(body);
  if (!catalog.success) return null;
  const models = new Map<string, VideoModel>();
  for (const entry of catalog.data.data) {
    const raw = recordSchema.safeParse(entry);
    if (raw.success && !models.has(raw.data.id)) models.set(raw.data.id, normalize(raw.data));
  }
  return [...models.values()];
}
