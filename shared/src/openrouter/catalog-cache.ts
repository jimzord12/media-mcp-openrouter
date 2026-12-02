import { AppError } from '../errors.ts';
import type { Logger } from '../logger.ts';
import type { VideoModel } from './catalog.ts';
import { type OpenRouterClient, OpenRouterError } from './client.ts';

// After a failed refresh the provider is left alone this long, and the stale copy, if still usable, is served.
const refreshCooldownMs = 60_000;

export interface ModelCatalog {
  /** The current catalog. Throws an exposed AppError when no usable copy exists. */
  models(): Promise<readonly VideoModel[]>;
}

export interface ModelCatalogOptions {
  client: Pick<OpenRouterClient, 'listVideoModels'>;
  /** A copy younger than this is served without a provider call. */
  ttlMs: number;
  /** A copy older than this is never served, even when a refresh fails. */
  maxStaleMs: number;
  logger: Logger;
  now?: () => number;
}

interface CachedCopy {
  models: readonly VideoModel[];
  fetchedAt: number;
}

function unavailable(): AppError {
  return new AppError(
    'catalog_unavailable',
    'The video model catalog is unavailable right now, so the request was not validated and nothing was submitted. Try again shortly.',
    { status: 503, expose: true },
  );
}

/** A deeply frozen copy, so no caller can change what later callers are served. */
function freezeCopy(models: readonly VideoModel[]): readonly VideoModel[] {
  const copy = structuredClone(models) as VideoModel[];
  for (const model of copy) {
    for (const value of Object.values(model)) if (Array.isArray(value)) Object.freeze(value);
    Object.freeze(model);
  }
  return Object.freeze(copy);
}

/** Why a refresh failed, in words that carry nothing from the provider beyond what OpenRouterError states. */
function failureReason(error: unknown): string {
  return error instanceof OpenRouterError ? error.message : 'Unexpected error while reading the catalog.';
}

class EmptyCatalog extends Error {}

/**
 * The OpenRouter video catalog, cached in process and refreshed on demand only: no timers and nothing at startup.
 * The result gates paid requests, so a copy older than `maxStaleMs` is never served, whatever happened to refresh.
 */
export function createModelCatalog(options: ModelCatalogOptions): ModelCatalog {
  const { client, ttlMs, maxStaleMs, logger } = options;
  const now = options.now ?? Date.now;
  let cached: CachedCopy | null = null;
  let failedAt: number | null = null;
  let inFlight: Promise<readonly VideoModel[]> | null = null;

  // Age is time since the fetch started. A copy aged exactly `maxStaleMs` is still usable; one older is not.
  function usableCopy(at: number): readonly VideoModel[] {
    if (cached !== null && at - cached.fetchedAt <= maxStaleMs) return cached.models;
    throw unavailable();
  }

  async function refresh(): Promise<readonly VideoModel[]> {
    const startedAt = now();
    try {
      const models = await client.listVideoModels();
      // An empty list would replace a good copy and refuse every request, so it counts as a failure.
      if (models.length === 0) throw new EmptyCatalog();
      cached = { models: freezeCopy(models), fetchedAt: startedAt };
      failedAt = null;
      return cached.models;
    } catch (error) {
      failedAt = now();
      const reason = error instanceof EmptyCatalog ? 'OpenRouter returned an empty catalog.' : failureReason(error);
      const staleForMs = cached === null ? null : failedAt - cached.fetchedAt;
      logger.warn({ reason, staleForMs }, 'video model catalog refresh failed');
      return usableCopy(failedAt);
    }
  }

  return {
    async models() {
      const at = now();
      // Boundary: a copy aged exactly `ttlMs` is expired and triggers a refresh. The staleness limit applies here too,
      // so even a TTL configured above it cannot serve a too-old copy.
      const age = cached === null ? Number.POSITIVE_INFINITY : at - cached.fetchedAt;
      if (cached !== null && age < ttlMs && age <= maxStaleMs) return cached.models;
      if (failedAt !== null && at - failedAt < refreshCooldownMs) return usableCopy(at);
      inFlight ??= refresh().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
  };
}
