import type { Config, ReferenceModel } from '../config.ts';
import { createOpenRouterClient, type OpenRouterClient } from './client.ts';
import { createFakeOpenRouterClient, fakeModelIds } from './fake.ts';

/**
 * The fake never uses `fetch`, and records no submission: it runs for the life of the service, and a submission
 * holds the user's key. Live calls stay off until MEDIA_PROVIDER=openrouter.
 */
export function selectOpenRouterClient(
  provider: Config['mediaProvider'],
  fetch: typeof globalThis.fetch,
): OpenRouterClient {
  return provider === 'openrouter' ? createOpenRouterClient({ fetch }) : createFakeOpenRouterClient({ record: false });
}

/** Which model a request without one uses, and which models accept reference images. */
export interface ModelPolicy {
  /** The owner-configured default model per input mode. null: none configured. */
  defaults: { text: string | null; image: string | null; reference: string | null };
  /** Models the owner verified to accept reference images. The catalog cannot express this. */
  referenceModels: readonly ReferenceModel[];
}

/**
 * The fake fills each unset value with a fixture model. OpenRouter uses exactly what the operator configured: a
 * default or a reference capability decides what a paid request may contain, so none is ever invented.
 */
export function selectModelPolicy(
  config: Pick<Config, 'mediaProvider' | 'videoDefaultModels' | 'videoReferenceModels'>,
): ModelPolicy {
  const { text, image, reference } = config.videoDefaultModels;
  // Fixture fallbacks only for the fake, so a provider added later cannot inherit them.
  if (config.mediaProvider !== 'fake') {
    return { defaults: { text, image, reference }, referenceModels: config.videoReferenceModels };
  }
  return {
    defaults: {
      text: text ?? fakeModelIds.textVideo,
      image: image ?? fakeModelIds.frameVideo,
      reference: reference ?? fakeModelIds.referenceVideo,
    },
    referenceModels:
      config.videoReferenceModels.length > 0
        ? config.videoReferenceModels
        : [{ model: fakeModelIds.referenceVideo, maxImages: 3, withFrames: true }],
  };
}
