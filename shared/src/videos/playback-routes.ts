import { Hono } from 'hono';
import { requestIdSchema } from '../db/schema.ts';
import type { AppEnv } from '../http/env.ts';
import type { FixtureJobService } from './fixture-jobs.ts';
import type { PlaybackSigner } from './playback-links.ts';

export interface PlaybackRouteDependencies {
  fixtureJobs: Pick<FixtureJobService, 'findByRequestId'>;
  signer: PlaybackSigner;
  video: Uint8Array<ArrayBuffer>;
  now: () => Date;
}

// A plain decimal count of seconds: no sign, exponent, leading zero or whitespace.
const unixSeconds = /^[1-9][0-9]{0,15}$/;

type ByteRange = { first: number; last: number } | 'unsatisfiable' | undefined;

/**
 * One `bytes` range, per RFC 9110 section 14.1.2. A header this does not understand,
 * including several ranges, is ignored and the whole file is sent, as section 14.2 allows.
 */
function parseRange(header: string | undefined, size: number): ByteRange {
  const match = /^bytes=([0-9]*)-([0-9]*)$/i.exec(header ?? '');
  if (!match) return undefined;
  const [, first = '', last = ''] = match;
  if (first === '') {
    if (last === '') return undefined;
    const suffix = Number(last);
    return suffix === 0 ? 'unsatisfiable' : { first: Math.max(0, size - suffix), last: size - 1 };
  }
  const start = Number(first);
  if (last !== '' && Number(last) < start) return undefined;
  if (start >= size) return 'unsatisfiable';
  return { first: start, last: last === '' ? size - 1 : Math.min(Number(last), size - 1) };
}

/**
 * Serves the fixture MP4 to a signed link, with no API key, so a phone browser can open it.
 * Every refusal is the app's ordinary 404. Nothing here logs the query, which holds the signature.
 */
export function createPlaybackRoutes({ fixtureJobs, signer, video, now }: PlaybackRouteDependencies) {
  const routes = new Hono<AppEnv>();

  // Hono answers HEAD by running this GET handler and dropping the body, keeping every header.
  routes.get('/fixture/:requestId', async (c) => {
    const requestId = c.req.param('requestId');
    const exp = c.req.query('exp');
    const sig = c.req.query('sig');
    if (!requestIdSchema.safeParse(requestId).success || !exp || !unixSeconds.test(exp) || !sig) {
      return c.notFound();
    }
    // The link names no user. The signature picks which user's job, if any, it opens.
    const at = now();
    const jobs = await fixtureJobs.findByRequestId(requestId);
    const link = { requestId, exp: Number(exp), sig };
    if (!jobs.some((job) => signer.accepts({ ...link, userId: job.userId }, at))) return c.notFound();

    const size = video.byteLength;
    const headers = {
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    };
    const range = parseRange(c.req.header('range'), size);
    if (range === 'unsatisfiable') return c.body(null, 416, { ...headers, 'Content-Range': `bytes */${size}` });
    const media = { ...headers, 'Content-Type': 'video/mp4' };
    if (!range) return c.body(video, 200, { ...media, 'Content-Length': String(size) });
    return c.body(video.subarray(range.first, range.last + 1), 206, {
      ...media,
      'Content-Length': String(range.last - range.first + 1),
      'Content-Range': `bytes ${range.first}-${range.last}/${size}`,
    });
  });

  return routes;
}
