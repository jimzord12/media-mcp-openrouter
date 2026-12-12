import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { connectDatabase, type DatabaseHandle, runMigrations } from '../../src/db/client.ts';
import { pgErrorCode } from '../../src/db/errors.ts';
import { videoJobs } from '../../src/db/schema.ts';
import { createFakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import {
  createVideoJobService,
  type VideoJobReservation,
  type VideoJobReservationResult,
  type VideoJobTestHooks,
} from '../../src/videos/video-jobs.ts';
import { required } from '../support/config.ts';
import {
  createLockBarrier,
  createUserWithKey,
  textReservation,
  videoJobRefusals,
  videoKeyStore,
  videoUploads,
} from '../support/video-jobs.ts';
import { createTestDatabase, testConnectionConfig } from './helpers.ts';

// Each case holds every concurrent reservation at a test hook until the others have reached it or wait on a lock.
// With the service's locks, one call holds the hook while the others wait; without them, all count before any insert.
// The barrier's wait is bounded, so a broken interleaving fails on a count instead of hanging.

const clock = new Date('2026-03-01T12:00:00.000Z');

/** What one call came to: its outcome, or the refusal's message, or the SQLSTATE of a database error. */
function outcomeOf(settled: PromiseSettledResult<VideoJobReservationResult>): string {
  if (settled.status === 'fulfilled') return settled.value.outcome;
  const reason: unknown = settled.reason;
  const code = pgErrorCode(reason);
  if (code !== null) return `SQLSTATE ${code}`;
  return reason instanceof Error ? `error: ${reason.message}` : `error: ${String(reason)}`;
}

describe('video job reservations under concurrency', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let handle: DatabaseHandle;

  beforeAll(async () => {
    database = await createTestDatabase();
    // Enough connections for every concurrent transaction at once.
    handle = connectDatabase(testConnectionConfig(database.url, 12));
    await runMigrations(handle.db);
  });
  afterAll(async () => {
    await handle?.close();
    await database?.drop();
  });
  beforeEach(async () => {
    await handle.db.delete(videoJobs);
  });

  /** Runs every reservation at once, each held at `hook` by one barrier, and returns how each settled. */
  async function reserveTogether(
    reservations: VideoJobReservation[],
    hook: keyof VideoJobTestHooks,
  ): Promise<PromiseSettledResult<VideoJobReservationResult>[]> {
    const barrier = await createLockBarrier(database.url, reservations.length);
    try {
      const hooks: VideoJobTestHooks =
        hook === 'afterCount' ? { afterCount: barrier.arrive } : { afterUserLock: barrier.arrive };
      const service = createVideoJobService(handle.db, {
        config: loadConfig(required),
        now: () => clock,
        hooks,
        openRouter: createFakeOpenRouterClient(),
        keyStore: videoKeyStore(handle.db),
        uploads: videoUploads(handle.db),
      });
      const settled = await Promise.allSettled(reservations.map((reservation) => service.reserve(reservation)));
      for (const result of settled) {
        if (result.status === 'rejected') expect(pgErrorCode(result.reason)).not.toBe('40P01');
      }
      return settled;
    } finally {
      await barrier.close();
    }
  }

  it('reserves exactly the total limit of 5 among 10 users at once', async () => {
    const users = [];
    for (let index = 0; index < 10; index++) users.push(await createUserWithKey(handle.db));

    const settled = await reserveTogether(
      users.map(({ userId }) => textReservation(userId, 'together')),
      'afterCount',
    );

    const totalRefusal = `error: ${videoJobRefusals.totalLimit(5).message}`;
    expect(settled.map(outcomeOf).sort()).toEqual([...Array(5).fill(totalRefusal), ...Array(5).fill('reserved')]);
    for (const result of settled) {
      if (result.status === 'rejected') expect(result.reason).toMatchObject(videoJobRefusals.totalLimit(5));
    }
    expect(await handle.db.select().from(videoJobs)).toHaveLength(5);
  });

  it('reserves one of three requests of one user at once, at the per-user limit of 1', async () => {
    const { userId } = await createUserWithKey(handle.db);

    const settled = await reserveTogether(
      ['first', 'second', 'third'].map((requestId) => textReservation(userId, requestId)),
      'afterCount',
    );

    const perUserRefusal = `error: ${videoJobRefusals.perUserLimit(1).message}`;
    expect(settled.map(outcomeOf).sort()).toEqual([perUserRefusal, perUserRefusal, 'reserved']);
    for (const result of settled) {
      if (result.status === 'rejected') expect(result.reason).toMatchObject(videoJobRefusals.perUserLimit(1));
    }
    expect(await handle.db.select().from(videoJobs)).toHaveLength(1);
  });

  it('reserves five identical requests at once as one job, returned to the other four as existing', async () => {
    const { userId } = await createUserWithKey(handle.db);
    const reservations = Array.from({ length: 5 }, () => textReservation(userId, 'identical'));

    const settled = await reserveTogether(reservations, 'afterUserLock');

    expect(settled.map(outcomeOf).sort()).toEqual(['existing', 'existing', 'existing', 'existing', 'reserved']);
    const ids = new Set(settled.map((result) => (result.status === 'fulfilled' ? result.value.job.id : null)));
    expect(ids.size).toBe(1);
    const rows = await handle.db.select().from(videoJobs);
    expect(rows.map((row) => row.id)).toEqual([...ids]);
  });
});
