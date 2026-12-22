import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Config, loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import { type NewVideoJob, type VideoJob, videoJobs } from '../../src/db/schema.ts';
import { createFakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import { createUserService } from '../../src/users/service.ts';
import { type VideoRequestInput, videoRequestFingerprint } from '../../src/videos/fingerprint.ts';
import { createVideoJobService, type VideoJobService, type VideoJobTestHooks } from '../../src/videos/video-jobs.ts';
import { required } from '../support/config.ts';
import { normalized, statementText } from '../support/query-spy.ts';
import {
  createUserWithKey,
  createVideoUser,
  expectRefusal,
  seedVideoJob,
  syntheticOpenRouterKey,
  textReservation,
  textVideoModel,
  textVideoSettings,
  videoJobRefusals,
  videoJobRows,
  videoKeyStore,
  videoUploads,
} from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// The injected clock, far from the database's own.
const clock = new Date('2026-03-01T12:00:00.000Z');
const secondsAgo = (seconds: number) => new Date(clock.getTime() - seconds * 1000);
const otherPrompt = 'A grey wolf at dusk';

type ServiceConfig = Pick<Config, 'mediaProvider' | 'generationLimitPerUser' | 'generationLimitTotal'>;

/** Fails with `what` when `promise` has not settled within `ms`, so a blocked call cannot hang the test. */
async function within<T>(promise: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} did not settle within ${ms} ms`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

describe('createVideoJobService', () => {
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

  function serviceWith(config: ServiceConfig = loadConfig(required), hooks?: VideoJobTestHooks): VideoJobService {
    return createVideoJobService(database.handle.db, {
      config,
      now: () => clock,
      openRouter: createFakeOpenRouterClient(),
      keyStore: videoKeyStore(database.handle.db),
      uploads: videoUploads(database.handle.db),
      ...(hooks === undefined ? {} : { hooks }),
    });
  }

  async function allRows(): Promise<VideoJob[]> {
    return database.handle.db.select().from(videoJobs);
  }

  /** A job seeded for `userId` under `requestId` with the fingerprint and prompt of `input`. */
  async function seedMatching(
    userId: string,
    requestId: string,
    input: VideoRequestInput,
    values: Partial<NewVideoJob> = {},
  ): Promise<VideoJob> {
    return seedVideoJob(database.handle.db, {
      fingerprint: videoRequestFingerprint(input),
      prompt: input.prompt,
      ...values,
      userId,
      requestId,
    });
  }

  describe('reserve', () => {
    it('reserves a new request with its resolved values, the key revision and the injected clock', async () => {
      const { userId, keyRevision } = await createUserWithKey(database.handle.db);
      const reservation = textReservation(userId, 'new-request', { duration: 5, audio: false });

      const result = await serviceWith().reserve(reservation);

      expect(result.outcome).toBe('reserved');
      expect(result.job).toEqual({
        id: expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/),
        userId,
        requestId: 'new-request',
        fingerprint: videoRequestFingerprint(reservation.input),
        provider: 'fake',
        status: 'reserved',
        keyRevision,
        prompt: reservation.input.prompt,
        model: textVideoModel,
        settings: textVideoSettings,
        providerJobId: null,
        rejection: null,
        createdAt: clock,
        submittedAt: null,
        finishedAt: null,
      });
      expect(await videoJobRows(database.handle.db, userId)).toEqual([result.job]);
    });

    it('returns an identical retry of a completed job as existing, unchanged', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const reservation = textReservation(userId, 'finished-request');
      const seeded = await seedMatching(userId, 'finished-request', reservation.input, {
        status: 'completed',
        createdAt: secondsAgo(600),
      });

      const result = await serviceWith().reserve(reservation);

      expect(result).toEqual({ outcome: 'existing', job: seeded });
      expect(await videoJobRows(database.handle.db, userId)).toEqual([seeded]);
    });

    it('returns an identical retry of an active job as existing, not at capacity', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const reservation = textReservation(userId, 'active-request');
      const seeded = await seedMatching(userId, 'active-request', reservation.input, { createdAt: clock });

      const result = await serviceWith().reserve(reservation);

      expect(result).toEqual({ outcome: 'existing', job: seeded });
      expect(await videoJobRows(database.handle.db, userId)).toEqual([seeded]);
    });

    it('returns an identical retry as existing even after the key was cleared', async () => {
      const { userId, keyRevision } = await createUserWithKey(database.handle.db);
      await videoKeyStore(database.handle.db).change(userId, keyRevision, null);
      const reservation = textReservation(userId, 'cleared-key-request');
      const seeded = await seedMatching(userId, 'cleared-key-request', reservation.input, { createdAt: clock });

      expect(await serviceWith().reserve(reservation)).toEqual({ outcome: 'existing', job: seeded });
    });

    it('refuses another prompt under the same request ID as a conflict and keeps one row', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const service = serviceWith();
      const first = await service.reserve(textReservation(userId, 'shared-id'));

      await expectRefusal(
        service.reserve(textReservation(userId, 'shared-id', { prompt: otherPrompt })),
        videoJobRefusals.conflict,
      );
      expect(await videoJobRows(database.handle.db, userId)).toEqual([first.job]);
    });

    it('refuses a user with no key row and reserves nothing', async () => {
      const userId = await createVideoUser(database.handle.db);
      await expectRefusal(serviceWith().reserve(textReservation(userId, 'no-key')), videoJobRefusals.noKey);
      expect(await videoJobRows(database.handle.db, userId)).toEqual([]);
    });

    it('refuses a user whose key was set and then cleared, and reserves nothing', async () => {
      const userId = await createVideoUser(database.handle.db);
      const keys = videoKeyStore(database.handle.db);
      const set = await keys.change(userId, 'initial', syntheticOpenRouterKey);
      await keys.change(userId, set.revision, null);

      await expectRefusal(serviceWith().reserve(textReservation(userId, 'cleared-key')), videoJobRefusals.noKey);
      expect(await videoJobRows(database.handle.db, userId)).toEqual([]);
    });

    it('refuses a revoked user and reserves nothing', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      await createUserService(database.handle.db).revoke(userId);

      await expectRefusal(serviceWith().reserve(textReservation(userId, 'revoked')), videoJobRefusals.unauthorized);
      expect(await videoJobRows(database.handle.db, userId)).toEqual([]);
    });

    it('refuses an unknown user ID and reserves nothing', async () => {
      await expectRefusal(
        serviceWith().reserve(textReservation(randomUUID(), 'unknown')),
        videoJobRefusals.unauthorized,
      );
      expect(await allRows()).toEqual([]);
    });

    it('refuses a user at the per-user limit and reserves nothing', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const active = await seedVideoJob(database.handle.db, { userId, createdAt: secondsAgo(1) });

      await expectRefusal(
        serviceWith().reserve(textReservation(userId, 'over-user-limit')),
        videoJobRefusals.perUserLimit(1),
      );
      expect(await videoJobRows(database.handle.db, userId)).toEqual([active]);
    });

    it('reserves up to a configured per-user limit of 2, then refuses at it', async () => {
      const config = loadConfig({ ...required, GENERATION_LIMIT_PER_USER: '2', GENERATION_LIMIT_TOTAL: '5' });
      const { userId } = await createUserWithKey(database.handle.db);
      await seedVideoJob(database.handle.db, { userId, createdAt: secondsAgo(1) });
      const service = serviceWith(config);

      const second = await service.reserve(textReservation(userId, 'second-of-two'));
      expect(second.outcome).toBe('reserved');
      await expectRefusal(service.reserve(textReservation(userId, 'third-of-two')), videoJobRefusals.perUserLimit(2));
      expect(await videoJobRows(database.handle.db, userId)).toHaveLength(2);
    });

    it("counts the user's own OpenRouter job toward the per-user limit", async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const real = await seedVideoJob(database.handle.db, {
        userId,
        provider: 'openrouter',
        status: 'submit_unknown',
        createdAt: secondsAgo(3600),
      });

      await expectRefusal(
        serviceWith().reserve(textReservation(userId, 'after-real-job')),
        videoJobRefusals.perUserLimit(1),
      );
      expect(await videoJobRows(database.handle.db, userId)).toEqual([real]);
    });

    it('checks the per-user limit before the total', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      await seedVideoJob(database.handle.db, { userId, createdAt: secondsAgo(1) });
      const config = loadConfig({ ...required, GENERATION_LIMIT_PER_USER: '1', GENERATION_LIMIT_TOTAL: '1' });

      await expectRefusal(
        serviceWith(config).reserve(textReservation(userId, 'both-limits')),
        videoJobRefusals.perUserLimit(1),
      );
    });

    it("refuses when every user's active jobs, of every provider, reach the total limit", async () => {
      const config = loadConfig({ ...required, GENERATION_LIMIT_PER_USER: '2', GENERATION_LIMIT_TOTAL: '3' });
      const { userId } = await createUserWithKey(database.handle.db);
      for (const values of [
        { createdAt: secondsAgo(1) },
        { status: 'submitted' as const, createdAt: secondsAgo(3), submittedAt: secondsAgo(2) },
        { provider: 'openrouter' as const, status: 'submit_unknown' as const, createdAt: secondsAgo(3600) },
      ]) {
        const other = await createVideoUser(database.handle.db);
        await seedVideoJob(database.handle.db, { ...values, userId: other });
      }

      await expectRefusal(
        serviceWith(config).reserve(textReservation(userId, 'over-total-limit')),
        videoJobRefusals.totalLimit(3),
      );
      expect(await videoJobRows(database.handle.db, userId)).toEqual([]);
      expect(await allRows()).toHaveLength(3);
    });

    it('does not count an inactive job toward the limit', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      await seedVideoJob(database.handle.db, { userId, createdAt: secondsAgo(61) });

      const result = await serviceWith().reserve(textReservation(userId, 'after-inactive'));
      expect(result.outcome).toBe('reserved');
      expect(await videoJobRows(database.handle.db, userId)).toHaveLength(2);
    });
  });

  describe('lookup', () => {
    it('finds nothing before a reservation, then the job with the same inputs', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const service = serviceWith();
      const reservation = textReservation(userId, 'looked-up');

      expect(await service.lookup(userId, 'looked-up', reservation.input)).toBeNull();
      const { job } = await service.reserve(reservation);
      expect(await service.lookup(userId, 'looked-up', reservation.input)).toEqual(job);
    });

    it('refuses another prompt under a used request ID as a conflict', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const service = serviceWith();
      await service.reserve(textReservation(userId, 'looked-up-conflict'));

      await expectRefusal(
        service.lookup(userId, 'looked-up-conflict', { prompt: otherPrompt }),
        videoJobRefusals.conflict,
      );
    });

    it("finds a revoked user's job without checking the user's status", async () => {
      const userId = await createVideoUser(database.handle.db);
      const input = { prompt: 'Revoked owner' };
      const seeded = await seedMatching(userId, 'revoked-owner', input);
      await createUserService(database.handle.db).revoke(userId);

      expect(await serviceWith().lookup(userId, 'revoked-owner', input)).toEqual(seeded);
    });
  });

  describe('request IDs of different users', () => {
    it("keeps each user's job under one request ID apart", async () => {
      const service = serviceWith();
      const a = await createUserWithKey(database.handle.db);
      const b = await createUserWithKey(database.handle.db);
      const reservationA = textReservation(a.userId, 'same-id');
      const reservationB = textReservation(b.userId, 'same-id', { prompt: otherPrompt });

      const jobA = await service.reserve(reservationA);
      expect(await service.lookup(b.userId, 'same-id', reservationB.input)).toBeNull();
      const jobB = await service.reserve(reservationB);

      expect(jobA.outcome).toBe('reserved');
      expect(jobB.outcome).toBe('reserved');
      expect(jobB.job).toMatchObject({ userId: b.userId, prompt: otherPrompt });
      expect(jobB.job.id).not.toBe(jobA.job.id);
      expect(await service.lookup(a.userId, 'same-id', reservationA.input)).toEqual(jobA.job);
      expect(await service.lookup(b.userId, 'same-id', reservationB.input)).toEqual(jobB.job);
    });
  });

  describe('while the provider is openrouter', () => {
    const openrouter = (): ServiceConfig => ({ ...loadConfig(required), mediaProvider: 'openrouter' });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('finds nothing, then reserves an openrouter job, which lookup finds and another prompt conflicts with', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const reservation = textReservation(userId, 'real');
      const service = serviceWith(openrouter());

      expect(await service.lookup(userId, 'real', reservation.input)).toBeNull();
      const result = await service.reserve(reservation);

      expect(result).toMatchObject({ outcome: 'reserved', job: { provider: 'openrouter', status: 'reserved' } });
      expect(await service.lookup(userId, 'real', reservation.input)).toEqual(result.job);
      await expectRefusal(service.lookup(userId, 'real', { prompt: otherPrompt }), videoJobRefusals.conflict);
      expect(await videoJobRows(database.handle.db, userId)).toEqual([result.job]);
    });

    it('returns a matching job from lookup, and from reserve as existing, unchanged', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const reservation = textReservation(userId, 'real-existing');
      const seeded = await seedMatching(userId, 'real-existing', reservation.input, {
        status: 'completed',
        createdAt: secondsAgo(600),
      });
      const service = serviceWith(openrouter());

      expect(await service.lookup(userId, 'real-existing', reservation.input)).toEqual(seeded);
      expect(await service.reserve(reservation)).toEqual({ outcome: 'existing', job: seeded });
      expect(await videoJobRows(database.handle.db, userId)).toEqual([seeded]);
    });

    it('looks a job up with one select, in no transaction and under no lock', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const service = serviceWith(openrouter());
      const query = vi.spyOn(pg.Client.prototype, 'query');

      expect(await service.lookup(userId, 'real-select', { prompt: otherPrompt })).toBeNull();

      const statements = query.mock.calls.map(([first]) => normalized(statementText(first)));
      expect(statements).toEqual([expect.stringMatching(/^select .* from "video_jobs" where /)]);
      expect(statements[0]).not.toMatch(/ for (update|share)|advisory/);
    });
  });

  describe('test hooks', () => {
    it('calls afterUserLock and afterCount once each, with the user and request ID, before a reservation', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      const afterUserLock = vi.fn(async () => {});
      const afterCount = vi.fn(async () => {});

      await serviceWith(loadConfig(required), { afterUserLock, afterCount }).reserve(textReservation(userId, 'hooked'));

      const context = { userId, requestId: 'hooked' };
      expect(afterUserLock.mock.calls).toEqual([[context]]);
      expect(afterCount.mock.calls).toEqual([[context]]);
    });

    it('calls neither hook for a revoked user', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      await createUserService(database.handle.db).revoke(userId);
      const afterUserLock = vi.fn(async () => {});
      const afterCount = vi.fn(async () => {});

      await expectRefusal(
        serviceWith(loadConfig(required), { afterUserLock, afterCount }).reserve(
          textReservation(userId, 'hooked-revoked'),
        ),
        videoJobRefusals.unauthorized,
      );
      expect(afterUserLock).not.toHaveBeenCalled();
      expect(afterCount).not.toHaveBeenCalled();
    });

    it('does not call afterCount for a request refused at a limit', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      await seedVideoJob(database.handle.db, { userId, createdAt: secondsAgo(1) });
      const afterUserLock = vi.fn(async () => {});
      const afterCount = vi.fn(async () => {});

      await expectRefusal(
        serviceWith(loadConfig(required), { afterUserLock, afterCount }).reserve(
          textReservation(userId, 'hooked-at-limit'),
        ),
        videoJobRefusals.perUserLimit(1),
      );
      expect(afterUserLock).toHaveBeenCalledTimes(1);
      expect(afterCount).not.toHaveBeenCalled();
    });
  });

  describe('locks', () => {
    let holder: pg.Client;

    beforeEach(async () => {
      holder = new pg.Client({ connectionString: database.url });
      await holder.connect();
    });
    afterEach(async () => {
      await holder.query('rollback');
      await holder.end();
    });

    /** Waits until a session of this database waits on a lock of the kind `waitEvent`; fails after 5 s. */
    async function waiterOn(waitEvent: string): Promise<void> {
      const deadline = Date.now() + 5000;
      while (Date.now() < deadline) {
        const result = await database.handle.pool.query<{ n: number }>(
          `select count(*)::int as n from pg_stat_activity
           where datname = current_database() and wait_event_type = 'Lock' and wait_event = $1`,
          [waitEvent],
        );
        if (result.rows[0]?.n === 1) return;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      throw new Error(`No session waited on a ${waitEvent} lock within 5000 ms`);
    }

    it('waits for the video job advisory lock (71381656, 2) another transaction holds', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      await holder.query('begin');
      await holder.query('select pg_advisory_xact_lock(71381656, 2)');

      const attempt = serviceWith().reserve(textReservation(userId, 'advisory-held'));
      const settled = attempt.then(
        (result) => result,
        (error: unknown) => error,
      );
      await waiterOn('advisory');
      expect(await videoJobRows(database.handle.db, userId)).toEqual([]);
      await holder.query('rollback');

      expect(await within(settled, 5000, 'The reservation')).toMatchObject({ outcome: 'reserved' });
    });

    it('does not wait for the upload advisory lock (71381656, 1)', async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      await holder.query('begin');
      await holder.query('select pg_advisory_xact_lock(71381656, 1)');

      const result = await within(
        serviceWith().reserve(textReservation(userId, 'upload-lock-held')),
        5000,
        'The reservation',
      );
      expect(result.outcome).toBe('reserved');
    });

    it("waits for the user's row while another transaction holds it for update", async () => {
      const { userId } = await createUserWithKey(database.handle.db);
      await holder.query('begin');
      await holder.query('select id from users where id = $1 for update', [userId]);

      const attempt = serviceWith().reserve(textReservation(userId, 'user-row-held'));
      const settled = attempt.then(
        (result) => result,
        (error: unknown) => error,
      );
      await waiterOn('transactionid');
      expect(await videoJobRows(database.handle.db, userId)).toEqual([]);
      await holder.query('rollback');

      expect(await within(settled, 5000, 'The reservation')).toMatchObject({ outcome: 'reserved' });
    });
  });
});
