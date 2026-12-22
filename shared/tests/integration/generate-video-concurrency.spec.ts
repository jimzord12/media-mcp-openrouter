import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { AppError } from '../../src/errors.ts';
import type { VideoModel } from '../../src/openrouter/catalog.ts';
import { fakeVideoModels } from '../../src/openrouter/fake.ts';
import type { UploadService } from '../../src/uploads/service.ts';
import { claimedBy, seedUpload, uploadHolds, videoUploads } from '../support/video-jobs.ts';
import {
  callGenerateVideo,
  completeImageArgs,
  completeTextArgs,
  createToolUser,
  expectToolRefusal,
  expectToolReply,
  generateVideoRefusals,
  holdInspect,
  newRequestId,
  type ToolResult,
  videoJobRowCount,
  videoToolApp,
} from '../support/video-tool.ts';
import { createTestDatabase } from './helpers.ts';

// Calls of generate_video that overlap, through MCP. An interleaving is forced by holding the second call in its
// upload inspection, after its first look-up found no job, while the competing act runs to its end.

describe('overlapping generate_video calls', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  const db = () => database.handle.db;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());

  it('answers five concurrent identical text calls with one job, stored and submitted once', async () => {
    const { app, fake } = videoToolApp(db());
    const { userId, token } = await createToolUser(db());
    const args = completeTextArgs(newRequestId());

    const results = await Promise.all(Array.from({ length: 5 }, () => callGenerateVideo(app, token, args)));
    const replies = results.map((result) => expectToolReply(result));

    // A call may find the job still reserved, so the replies are not compared whole.
    expect(new Set(replies.map((reply) => reply.request_id))).toEqual(new Set([args.request_id]));
    expect(new Set(replies.map((reply) => reply.created_at)).size).toBe(1);
    expect(replies.map((reply) => reply.status)).toContain('submitted');
    expect(await videoJobRowCount(db(), userId)).toBe(1);
    expect(fake.submissions).toHaveLength(1);
  });

  describe('with one uploaded image', () => {
    /** A user with one free first_frame upload, and an app over the same upload service for the competing call. */
    async function imageRequest() {
      const uploads = videoUploads(db());
      const { userId, token } = await createToolUser(db());
      const { reference } = await seedUpload(db(), uploads, userId, { role: 'first_frame' });
      const first = videoToolApp(db(), { uploads });
      return { uploads, userId, token, reference, first, args: completeImageArgs(newRequestId(), [reference]) };
    }

    /**
     * Sends `args` through an app whose inspection is held, runs `compete` to its end while it is held, then releases
     * it. Returns the held call's result and how many submissions its app made. `models` replaces its catalog.
     */
    async function heldCall(
      uploads: UploadService,
      when: 'before' | 'after',
      token: string,
      args: Record<string, unknown>,
      compete: () => Promise<unknown>,
      models: readonly VideoModel[] = fakeVideoModels,
    ): Promise<{ result: ToolResult; submissions: number }> {
      const held = holdInspect(uploads, when);
      const second = videoToolApp(db(), { uploads: held.uploads, models });
      const call = callGenerateVideo(second.app, token, args);
      try {
        // A call that ends without inspecting never arrives: say so instead of waiting for ever.
        const ended = call.then((result) => {
          throw new Error(`The held call ended before it inspected its image: ${JSON.stringify(result.content)}`);
        });
        await Promise.race([held.arrived, ended]);
        await compete();
      } finally {
        held.release();
        await Promise.allSettled([call]);
      }
      return { result: await call, submissions: second.fake.submissions.length };
    }

    it.each([
      ['before', 'its inspection reads the upload the first call consumed'],
      ['after', 'its inspection saw the upload free, and the reservation finds the job'],
    ] as const)('returns the first job to an identical call held %s the read: %s', async (when, _why) => {
      const { uploads, userId, token, first, args } = await imageRequest();
      let accepted: Record<string, unknown> = {};

      const second = await heldCall(uploads, when, token, args, async () => {
        accepted = expectToolReply(await callGenerateVideo(first.app, token, args));
      });

      expect(accepted).toMatchObject({ request_id: args.request_id, status: 'submitted' });
      expect(expectToolReply(second.result)).toEqual(accepted);
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(first.fake.submissions.length + second.submissions).toBe(1);
    });

    it('refuses as a conflict, not as unavailable, when another prompt took the request ID and the image', async () => {
      const { uploads, userId, token, first, args } = await imageRequest();

      const second = await heldCall(uploads, 'before', token, args, async () => {
        const other = { ...args, prompt: 'A grey heron in the rain' };
        expectToolReply(await callGenerateVideo(first.app, token, other));
      });

      expectToolRefusal(second.result, generateVideoRefusals.conflict);
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(first.fake.submissions.length + second.submissions).toBe(1);
    });

    it('refuses as unavailable when the upload is claimed between the inspection and the reservation', async () => {
      const { uploads, userId, token, reference, args } = await imageRequest();
      const claimId = randomUUID();

      const second = await heldCall(uploads, 'after', token, args, () => uploads.claim(userId, reference, claimId));

      expectToolRefusal(second.result, generateVideoRefusals.uploadUnavailable);
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(second.submissions).toBe(0);
      expect(await uploadHolds(db(), [reference])).toEqual([claimedBy(claimId)]);
    });

    it('returns the first job without an audio warning when its model makes no audio', async () => {
      const models = fakeVideoModels.map((model) =>
        model.id === 'fixture/frame-video' ? { ...model, audio: false } : model,
      );
      const { uploads, token, args } = await imageRequest();
      const first = videoToolApp(db(), { uploads, models });
      let accepted: Record<string, unknown> = {};

      const second = await heldCall(
        uploads,
        'before',
        token,
        args,
        async () => {
          accepted = expectToolReply(await callGenerateVideo(first.app, token, args));
        },
        models,
      );

      expect(accepted.notes).toEqual([]);
      expect(expectToolReply(second.result)).toEqual(accepted);
    });

    // Only an exposed `not_found` means the upload may be the first job's. An unexposed one keeps its text private.
    it.each<[string, Error, string]>([
      ['a plain fault', new Error('injected inspection fault'), 'Media service unavailable'],
      [
        'an unexposed not_found',
        new AppError('not_found', 'injected private detail', { status: 404 }),
        'Media service unavailable',
      ],
      [
        'an exposed refusal of another kind',
        new AppError('not_ready', 'Upload storage is unavailable', { status: 503, expose: true }),
        'Upload storage is unavailable',
      ],
    ])('passes on %s of the inspection, even when the first job could be found by then', async (_name, fault, text) => {
      const { uploads, userId, token, first, args } = await imageRequest();
      const faulty: UploadService = {
        ...uploads,
        inspect: async () => {
          expectToolReply(await callGenerateVideo(first.app, token, args));
          throw fault;
        },
      };
      const second = videoToolApp(db(), { uploads: faulty });

      const result = await callGenerateVideo(second.app, token, args);

      expectToolRefusal(result, text);
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(first.fake.submissions).toHaveLength(1);
      expect(second.fake.submissions).toHaveLength(0);
    });
  });
});
