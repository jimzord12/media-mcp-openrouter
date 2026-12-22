import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import type { VideoJob } from '../../src/db/schema.ts';
import { createService } from '../../src/service.ts';
import { createFakeUploadObjectStore } from '../../src/uploads/objects.ts';
import { required } from '../support/config.ts';
import { type CapturedLog, captureLog } from '../support/log.ts';
import { seedUpload, syntheticOpenRouterKey, syntheticUploadImage, videoJobRows } from '../support/video-jobs.ts';
import {
  callGenerateVideo,
  completeImageArgs,
  completeTextArgs,
  createToolUser,
  expectToolRefusal,
  expectToolReply,
  generateVideoRefusals,
  newRequestId,
  openrouterSubmittedMeaning,
  type ToolResult,
} from '../support/video-tool.ts';
import { createTestDatabase } from './helpers.ts';

// generate_video through a service with MEDIA_PROVIDER=openrouter and its real client. The service is always given a
// mocked fetch, which answers the two provider routes and throws on anything else, so nothing reaches a network.

const model = 'fixture/live-path-video';
const catalogBody = {
  data: [
    {
      id: model,
      name: 'Fixture: Live Path Video',
      supported_durations: [5],
      supported_resolutions: ['720p'],
      supported_aspect_ratios: ['16:9'],
      supported_frame_images: ['first_frame'],
      generate_audio: false,
      input_modalities: [{ type: 'text' }, { type: 'image', supported_inputs: { role: { values: ['first_frame'] } } }],
    },
  ],
};
const providerJobId = 'gen-vid-1700000000-SyntheticJob00000001';

/** One POST /videos as the mocked fetch received it. */
interface ReceivedPost {
  authorization: string | null;
  body: string;
}

/** A fetch that serves the catalog and answers each POST /videos with `respond`; `posts` lists those it received. */
function mockedProvider(respond: (post: ReceivedPost) => Response) {
  const posts: ReceivedPost[] = [];
  const fetch = vi.fn<typeof globalThis.fetch>(async (input, init) => {
    const route = `${init?.method} ${typeof input === 'string' ? input : '(not a string)'}`;
    if (route === 'GET https://openrouter.ai/api/v1/videos/models') return Response.json(catalogBody);
    if (route !== 'POST https://openrouter.ai/api/v1/videos') throw new Error('Unexpected provider request');
    const post = {
      authorization: new Headers(init?.headers).get('authorization'),
      body: await new Response(init?.body).text(),
    };
    posts.push(post);
    return respond(post);
  });
  return { fetch, posts };
}

describe('generate_video through createService with the real OpenRouter client', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  const db = () => database.handle.db;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());

  async function openrouterService(fetch: typeof globalThis.fetch) {
    const log = captureLog();
    const service = await createService(loadConfig({ ...required, MEDIA_PROVIDER: 'openrouter' }), {
      logger: log.logger,
      database: database.handle,
      fetch,
      uploadObjects: createFakeUploadObjectStore(),
    });
    return { service, log };
  }

  /** A user with a stored key, and the arguments of a request with one first frame of theirs. */
  async function imageRequest(service: Awaited<ReturnType<typeof createService>>) {
    const { userId, token } = await createToolUser(db());
    const image = await syntheticUploadImage('png', { width: 9 });
    const { reference } = await seedUpload(db(), service.uploads, userId, { role: 'first_frame', image });
    return {
      userId,
      token,
      args: completeImageArgs(newRequestId(), [reference], { model }),
      base64: Buffer.from(image.bytes).toString('base64'),
    };
  }

  function expectNothingLeaked(
    log: CapturedLog,
    results: readonly ToolResult[],
    args: { prompt?: unknown },
    base64: string,
  ) {
    const replies = JSON.stringify(results);
    for (const secret of [syntheticOpenRouterKey, base64]) {
      expect(replies).not.toContain(secret);
      expect(log.text()).not.toContain(secret);
    }
    expect(log.text()).not.toContain(String(args.prompt));
  }

  it('submits an accepted image request once, with the stored key and the upload, and answers a retry with its job', async () => {
    const { fetch, posts } = mockedProvider(() =>
      Response.json(
        { id: providerJobId, polling_url: 'https://provider.example.test/job', status: 'pending' },
        { status: 202 },
      ),
    );
    const { service, log } = await openrouterService(fetch);
    try {
      const { userId, token, args, base64 } = await imageRequest(service);

      const first = await callGenerateVideo(service.app, token, args);
      const reply = expectToolReply(first);

      expect(reply).toMatchObject({
        request_id: args.request_id,
        status: 'submitted',
        provider: 'openrouter',
        model,
        meaning: openrouterSubmittedMeaning,
      });
      const rows = await videoJobRows(db(), userId);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ provider: 'openrouter', status: 'submitted', providerJobId });
      expect(posts).toHaveLength(1);
      expect(posts[0]?.authorization).toBe(`Bearer ${syntheticOpenRouterKey}`);
      expect(JSON.parse(posts[0]?.body ?? 'null')).toMatchObject({
        model,
        frame_images: [
          { type: 'image_url', image_url: { url: `data:image/png;base64,${base64}` }, frame_type: 'first_frame' },
        ],
      });

      const again = await callGenerateVideo(service.app, token, args);
      expect(expectToolReply(again)).toEqual(reply);
      expect(await videoJobRows(db(), userId)).toEqual(rows);
      expect(posts).toHaveLength(1);

      expectNothingLeaked(log, [first, again], args, base64);
    } finally {
      await service.app.closeMcp();
    }
  });

  it('records a lost submission as unknown, never sends it again, and keeps its slot', async () => {
    const { fetch, posts } = mockedProvider(({ authorization, body }) => {
      throw new Error(`request failed: ${authorization} ${body}`);
    });
    const { service, log } = await openrouterService(fetch);
    try {
      const { userId, token, args, base64 } = await imageRequest(service);

      const first = await callGenerateVideo(service.app, token, args);
      const reply = expectToolReply(first);

      expect(reply).toMatchObject({ request_id: args.request_id, status: 'submit_unknown', provider: 'openrouter' });
      const [row] = (await videoJobRows(db(), userId)) as [VideoJob];
      expect(row).toMatchObject({ provider: 'openrouter', status: 'submit_unknown', providerJobId: null });
      expect(log.records()).toContainEqual(expect.objectContaining({ level: 40, jobId: row.id, cause: 'connection' }));
      expect(posts).toHaveLength(1);

      const again = await callGenerateVideo(service.app, token, args);
      expect(expectToolReply(again)).toEqual(reply);
      expect(posts).toHaveLength(1);

      const other = await callGenerateVideo(service.app, token, completeTextArgs(newRequestId(), { model }));
      expectToolRefusal(other, generateVideoRefusals.perUserLimit(1));
      expect(await videoJobRows(db(), userId)).toEqual([row]);
      expect(posts).toHaveLength(1);

      expectNothingLeaked(log, [first, again, other], args, base64);
    } finally {
      await service.app.closeMcp();
    }
  });
});
