import { readFile } from 'node:fs/promises';
import path from 'node:path';

/** `src/videos` and `dist/videos` sit at the same depth, so this resolves in both layouts. */
const fixtureVideoPath = path.resolve(import.meta.dirname, '../../fixtures/fixture-rgb-3s.mp4');

/**
 * The synthetic MP4 every fixture job plays: three seconds of red, green, then blue, with a growing white circle.
 * It is small, so it is read once and served from memory.
 */
export async function loadFixtureVideo(): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await readFile(fixtureVideoPath));
}
