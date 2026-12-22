import { and, count, eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Config, loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import { pgErrorCode } from '../../src/db/errors.ts';
import { type VideoJob, videoJobs } from '../../src/db/schema.ts';
import { AppError } from '../../src/errors.ts';
import type { OpenRouterClient, VideoSubmission, VideoSubmissionUnknownCause } from '../../src/openrouter/client.ts';
import { createFakeOpenRouterClient, type FakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import type { KeyStore } from '../../src/openrouter/key-store.ts';
import { activeVideoJob } from '../../src/videos/active-jobs.ts';
import { videoJobReply } from '../../src/videos/video-job-reply.ts';
import { createVideoJobService, type VideoJobService } from '../../src/videos/video-jobs.ts';
import { required } from '../support/config.ts';
import {
  createUserWithKey,
  createVideoUser,
  expectedTextSubmission,
  expectRefusal,
  fixtureProviderJobId,
  rejectionOf,
  textReservation,
  textVideoSettings,
  videoJobRefusals,
  videoJobRows,
  videoKeyStore,
  videoUploads,
} from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// Every submission goes to the fake or to a stub; nothing reaches the network, and the key is synthetic.

// The injected clock, far from the database's own.
const clock = new Date('2026-03-01T12:00:00.000Z');

type ServiceConfig = Pick<Config, 'mediaProvider' | 'generationLimitPerUser' | 'generationLimitTotal'>;

describe('VideoJobService start', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());
  // The total limit counts every user's jobs, so each case starts with none.
  beforeEach(async () => {
    await database.handle.db.delete(videoJobs);
  });

  function serviceWith(
    openRouter: Pick<OpenRouterClient, 'submitVideo'>,
    options: { keyStore?: Pick<KeyStore, 'readForJob'>; config?: ServiceConfig; now?: () => Date } = {},
  ): VideoJobService {
    return createVideoJobService(database.handle.db, {
      config: options.config ?? loadConfig(required),
      now: options.now ?? (() => clock),
      openRouter,
      keyStore: options.keyStore ?? videoKeyStore(database.handle.db),
      uploads: videoUploads(database.handle.db),
    });
  }

  async function onlyRowOf(userId: string): Promise<VideoJob> {
    const rows = await videoJobRows(database.handle.db, userId);
    expect(rows).toHaveLength(1);
    const [row] = rows;
    if (!row) throw new Error('The user has no video job');
    return row;
  }

  it('submits a reserved job once and records it as submitted with the provider job ID and the clock', async () => {
    const { userId, keyRevision } = await createUserWithKey(database.handle.db);
    const fake = createFakeOpenRouterClient();
    const keys = videoKeyStore(database.handle.db);
    const readForJob = vi.fn((user: string, revision: string) => keys.readForJob(user, revision));

    const result = await serviceWith(fake, { keyStore: { readForJob } }).start(textReservation(userId, 'accepted'));

    expect(result.outcome).toBe('created');
    expect(result.job).toMatchObject({
      userId,
      requestId: 'accepted',
      status: 'submitted',
      providerJobId: expect.stringMatching(fixtureProviderJobId),
      submittedAt: clock,
      finishedAt: null,
      rejection: null,
      keyRevision,
      createdAt: clock,
    });
    expect(await onlyRowOf(userId)).toEqual(result.job);
    expect(readForJob.mock.calls).toEqual([[userId, keyRevision]]);
    expect(fake.submissions).toEqual([expectedTextSubmission]);
  });

  it('sends no aspect ratio when the reservation holds none', async () => {
    const { userId } = await createUserWithKey(database.handle.db);
    const fake = createFakeOpenRouterClient();
    const { aspectRatio: _left, ...settings } = textVideoSettings;

    await serviceWith(fake).start({ ...textReservation(userId, 'no-aspect'), settings });

    const [submission] = fake.submissions;
    expect(submission?.settings).toStrictEqual({ duration: 5, resolution: '720p', generateAudio: false });
  });

  describe('an unknown submission outcome', () => {
    it('records submit_unknown, sends once, holds the slot, and answers an identical retry as existing', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const fake = createFakeOpenRouterClient({ submitVideo: { answer: 'timeout' } });
      const service = serviceWith(fake);
      const reservation = textReservation(userId, 'timed-out');

      const result = await service.start(reservation);

      expect(result.outcome).toBe('created');
      expect(result.job).toMatchObject({
        status: 'submit_unknown',
        providerJobId: null,
        submittedAt: null,
        finishedAt: null,
        rejection: null,
      });
      expect(await onlyRowOf(userId)).toEqual(result.job);
      expect(fake.submissions).toHaveLength(1);

      await expectRefusal(service.start(textReservation(userId, 'another-request')), videoJobRefusals.perUserLimit(1));
      expect(await service.start(reservation)).toEqual({ outcome: 'existing', job: result.job });
      expect(fake.submissions).toHaveLength(1);
      expect(await videoJobRows(database.handle.db, userId)).toEqual([result.job]);
    });

    // The timeout is the case above. Read as a refusal, any of these would free the slot of a job that may be charged.
    it.each<VideoSubmissionUnknownCause>(['connection', 'redirect', 'status', 'unreadable'])(
      'records submit_unknown for the cause %s too',
      async (cause) => {
        const { userId } = await createUserWithKey(database.handle.db);
        const submitVideo = vi.fn(async () => ({ outcome: 'unknown' as const, cause }));

        const { job } = await serviceWith({ submitVideo }).start(textReservation(userId, 'unknown'));

        expect(job).toMatchObject({ status: 'submit_unknown', rejection: null, finishedAt: null });
        expect(await onlyRowOf(userId)).toEqual(job);
        expect(submitVideo).toHaveBeenCalledTimes(1);
      },
    );
  });

  describe('a refused submission', () => {
    it('records the rejection with the status and the clock, and frees the slot', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const fake = createFakeOpenRouterClient({ submitVideo: { answer: 'refuse', status: 402 } });
      const service = serviceWith(fake);

      const result = await service.start(textReservation(userId, 'refused'));

      expect(result.outcome).toBe('created');
      expect(result.job).toMatchObject({
        status: 'rejected',
        rejection: '402',
        finishedAt: clock,
        providerJobId: null,
        submittedAt: null,
      });
      expect(await onlyRowOf(userId)).toEqual(result.job);
      expect(fake.submissions).toHaveLength(1);
      expect(videoJobReply(result.job, { usedDefaultModel: false, audioWarning: false }).meaning).toMatch(
        /^The provider did not accept this request as a job \(HTTP 402\)\. /,
      );

      const second = await service.start(textReservation(userId, 'after-refusal'));
      expect(second.outcome).toBe('created');
      expect(fake.submissions).toHaveLength(2);
    });
  });

  describe('a submission that throws', () => {
    it('rethrows the same error and leaves the job reserved and active, and a retry sends nothing', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const injected = new Error('injected submit fault');
      const fake = createFakeOpenRouterClient({ submitVideo: { answer: 'throw', error: injected } });
      const service = serviceWith(fake);
      const reservation = textReservation(userId, 'thrown');

      expect(await rejectionOf(service.start(reservation))).toBe(injected);

      const row = await onlyRowOf(userId);
      expect(row).toMatchObject({ status: 'reserved', providerJobId: null, submittedAt: null, finishedAt: null });
      const [active] = await database.handle.db
        .select({ count: count() })
        .from(videoJobs)
        .where(and(eq(videoJobs.id, row.id), activeVideoJob(clock)));
      expect(active?.count).toBe(1);
      expect(fake.submissions).toHaveLength(1);

      expect(await service.start(reservation)).toEqual({ outcome: 'existing', job: row });
      expect(fake.submissions).toHaveLength(1);
    });

    it('rethrows the same error from the key read, sends nothing and leaves the job reserved', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const injected = new Error('injected key read fault');
      const fake = createFakeOpenRouterClient();
      const keyStore = {
        readForJob: async (): Promise<string | null> => {
          throw injected;
        },
      };

      expect(await rejectionOf(serviceWith(fake, { keyStore }).start(textReservation(userId, 'key-fault')))).toBe(
        injected,
      );
      expect(await onlyRowOf(userId)).toMatchObject({ status: 'reserved', finishedAt: null });
      expect(fake.submissions).toEqual([]);
    });

    it("rethrows the database's error when the write after an accepted submission fails, and a retry sends nothing", async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const fake = createFakeOpenRouterClient();
      const service = serviceWith(fake);
      const reservation = textReservation(userId, 'write-fault');
      // The database refuses this one job's move to submitted, so the write after the provider accepted it fails.
      const { pool } = database.handle;
      await pool.query(
        `alter table video_jobs add constraint write_fault_probe check (status <> 'submitted' or request_id <> 'write-fault')`,
      );
      try {
        const failure = await rejectionOf(service.start(reservation));

        expect(pgErrorCode(failure)).toBe('23514');
        expect(failure).not.toBeInstanceOf(AppError);
        expect(fake.submissions).toEqual([expectedTextSubmission]);
        const row = await onlyRowOf(userId);
        expect(row).toMatchObject({ status: 'reserved', providerJobId: null, submittedAt: null, finishedAt: null });
        const [active] = await database.handle.db
          .select({ count: count() })
          .from(videoJobs)
          .where(and(eq(videoJobs.id, row.id), activeVideoJob(clock)));
        expect(active?.count).toBe(1);

        expect(await service.start(reservation)).toEqual({ outcome: 'existing', job: row });
        expect(fake.submissions).toHaveLength(1);
      } finally {
        await pool.query('alter table video_jobs drop constraint write_fault_probe');
      }
    });
  });

  describe('a key changed after the reservation', () => {
    it('records key_changed with the clock and sends nothing', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const fake = createFakeOpenRouterClient();
      const keyStore = { readForJob: async (): Promise<string | null> => null };

      const result = await serviceWith(fake, { keyStore }).start(textReservation(userId, 'key-changed'));

      expect(result.outcome).toBe('created');
      expect(result.job).toMatchObject({
        status: 'rejected',
        rejection: 'key_changed',
        finishedAt: clock,
        providerJobId: null,
        submittedAt: null,
      });
      expect(await onlyRowOf(userId)).toEqual(result.job);
      expect(fake.submissions).toEqual([]);
    });
  });

  describe('a job moved out of reserved during the submission', () => {
    it('returns the row as it stands, without overwriting it', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const stub = {
        submitVideo: vi.fn(async (_submission: VideoSubmission) => {
          await database.handle.db
            .update(videoJobs)
            .set({ status: 'rejected', rejection: 'interrupted', finishedAt: clock })
            .where(and(eq(videoJobs.userId, userId), eq(videoJobs.requestId, 'moved')));
          return { outcome: 'accepted' as const, providerJobId: 'fixture-job-0b6c3c1e-9b0d-4a8f-8c3e-1d2f3a4b5c6d' };
        }),
      };

      const result = await serviceWith(stub).start(textReservation(userId, 'moved'));

      const row = await onlyRowOf(userId);
      expect(row).toMatchObject({
        status: 'rejected',
        rejection: 'interrupted',
        finishedAt: clock,
        providerJobId: null,
        submittedAt: null,
      });
      expect(result).toEqual({ outcome: 'created', job: row });
      expect(stub.submitVideo).toHaveBeenCalledTimes(1);
    });
  });

  describe('a job submitted while the provider is openrouter', () => {
    it('is submitted once, and an hour later is unchanged, still holds its slot and is not sent again', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const fake = createFakeOpenRouterClient();
      const config: ServiceConfig = { ...loadConfig(required), mediaProvider: 'openrouter' };
      let at = clock;
      const service = serviceWith(fake, { config, now: () => at });
      const reservation = textReservation(userId, 'real');

      const result = await service.start(reservation);

      expect(result).toMatchObject({ outcome: 'created', job: { status: 'submitted', provider: 'openrouter' } });
      expect(await onlyRowOf(userId)).toEqual(result.job);

      at = new Date(clock.getTime() + 3_600_000);
      expect(await service.start(reservation)).toEqual({ outcome: 'existing', job: result.job });
      await expectRefusal(service.start(textReservation(userId, 'real-second')), videoJobRefusals.perUserLimit(1));
      expect(await onlyRowOf(userId)).toEqual(result.job);
      expect(fake.submissions).toEqual([expectedTextSubmission]);
    });
  });

  describe('a refused reservation', () => {
    it('throws the refusal as it is and reads no key for a user without one', async () => {
      const userId = await createVideoUser(database.handle.db);
      const fake: FakeOpenRouterClient = createFakeOpenRouterClient();
      const readForJob = vi.fn(async (): Promise<string | null> => null);

      await expectRefusal(
        serviceWith(fake, { keyStore: { readForJob } }).start(textReservation(userId, 'no-key')),
        videoJobRefusals.noKey,
      );
      expect(readForJob).not.toHaveBeenCalled();
      expect(fake.submissions).toEqual([]);
    });
  });
});
