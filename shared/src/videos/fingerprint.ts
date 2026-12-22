import { createHash } from 'node:crypto';

/** What the user gave, before any default is resolved. */
export interface VideoRequestInput {
  prompt: string;
  model?: string;
  duration?: number;
  resolution?: string;
  aspectRatio?: string;
  audio?: boolean;
  /** The upload references, in the order given. Absent and [] are the same: no images. */
  images?: readonly string[];
}

/**
 * SHA-256, 64 lowercase hex, of the canonical JSON of `input`. Pure; never throws for a valid input.
 * The keys are the `generate_video` field names in sorted order. An absent field and an empty image list are left
 * out and every given value is kept exactly as given, so a retry matches only when the user sent the same inputs.
 */
export function videoRequestFingerprint(input: VideoRequestInput): string {
  const fields: [string, unknown][] = [
    ['aspect_ratio', input.aspectRatio],
    ['audio', input.audio],
    ['duration', input.duration],
    ['images', input.images?.length ? input.images : undefined],
    ['model', input.model],
    ['prompt', input.prompt],
    ['resolution', input.resolution],
  ];
  const canonical: Record<string, unknown> = {};
  for (const [key, value] of fields) {
    if (value !== undefined) canonical[key] = value;
  }
  return createHash('sha256').update(JSON.stringify(canonical), 'utf8').digest('hex');
}
