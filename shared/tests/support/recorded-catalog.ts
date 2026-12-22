import { readFileSync } from 'node:fs';
import { parseVideoModels, type VideoModel } from '../../src/openrouter/catalog.ts';

/** OpenRouter's real video model catalog response of 2 December 2026, with the descriptions emptied. */
export const recordedCatalogText = readFileSync(
  new URL('../fixtures/openrouter-video-models.json', import.meta.url),
  'utf8',
);

/** The models of the recorded catalog, as the service parses them. */
export const recordedVideoModels = (): VideoModel[] => parseVideoModels(JSON.parse(recordedCatalogText)) ?? [];
