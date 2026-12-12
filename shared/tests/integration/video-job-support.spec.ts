import { eq } from 'drizzle-orm';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { videoJobStatuses, videoJobs } from '../../src/db/schema.ts';
import {
  createLockBarrier,
  createUserWithKey,
  createVideoUser,
  seedVideoJob,
  waitForArrivals,
} from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// The shared helpers of the video job specs, checked on their own so a failure in a job spec is the service's.

const context = { userId: 'barrier-user', requestId: 'barrier-request' };

describe('video job test support', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());

  describe('seedVideoJob', () => {
    it.each(videoJobStatuses)('writes a %s row that satisfies the table constraints', async (status) => {
      const userId = await createVideoUser(database.handle.db);
      const job = await seedVideoJob(database.handle.db, { userId, status });
      const [row] = await database.handle.db.select().from(videoJobs).where(eq(videoJobs.id, job.id));
      expect(row).toEqual(job);
      expect(row).toMatchObject({ userId, status, provider: 'fake' });
    });

    it('applies the overrides it is given', async () => {
      const userId = await createVideoUser(database.handle.db);
      const createdAt = new Date('2026-01-01T00:00:00.000Z');
      const submittedAt = new Date('2026-01-01T00:00:03.000Z');
      const job = await seedVideoJob(database.handle.db, {
        userId,
        status: 'submitted',
        provider: 'openrouter',
        requestId: 'seeded-override',
        createdAt,
        submittedAt,
      });
      expect(job).toMatchObject({ provider: 'openrouter', requestId: 'seeded-override', createdAt, submittedAt });
    });
  });

  it('createUserWithKey stores a key under the returned revision', async () => {
    const { userId, keyRevision } = await createUserWithKey(database.handle.db);
    const result = await database.handle.pool.query(
      'select revision, ciphertext is not null as stored from openrouter_keys where user_id = $1',
      [userId],
    );
    expect(result.rows).toEqual([{ revision: keyRevision, stored: true }]);
  });

  describe('createLockBarrier', () => {
    it('opens once every party has arrived at the hook', async () => {
      const barrier = await createLockBarrier(database.url, 3);
      try {
        const arrivals = [barrier.arrive(context), barrier.arrive(context), barrier.arrive(context)];
        await expect(Promise.all(arrivals)).resolves.toHaveLength(3);
        expect(barrier.arrivals()).toBe(3);
        await expect(barrier.arrive(context)).resolves.toBeUndefined();
      } finally {
        await barrier.close();
      }
    });

    it('counts sessions waiting on a lock as parties', async () => {
      const holder = new pg.Client({ connectionString: database.url });
      const waiters = [0, 1].map(() => new pg.Client({ connectionString: database.url }));
      await Promise.all([holder, ...waiters].map((client) => client.connect()));
      const barrier = await createLockBarrier(database.url, 3);
      try {
        await holder.query('begin');
        await holder.query('select pg_advisory_xact_lock(71381656, 99)');
        // Each waiter's statement is its own transaction, so it releases the lock as soon as it gets it.
        const blocked = waiters.map((client) => client.query('select pg_advisory_xact_lock(71381656, 99)'));
        await expect(barrier.arrive(context)).resolves.toBeUndefined();
        expect(barrier.arrivals()).toBe(1);
        await holder.query('rollback');
        await Promise.all(blocked);
      } finally {
        await barrier.close();
        await Promise.all([holder, ...waiters].map((client) => client.end()));
      }
    });

    it('fails every arrival with a clear message when it does not open in time', async () => {
      const barrier = await createLockBarrier(database.url, 2, { timeoutMs: 200 });
      try {
        await expect(barrier.arrive(context)).rejects.toThrow(
          /Barrier for 2 calls did not open within 200 ms: 1 arrived at the hook and 0 waited on a lock/,
        );
        await expect(barrier.arrive(context)).rejects.toThrow(/did not open/);
      } finally {
        await barrier.close();
      }
    });

    it('fails an arrival still waiting when it is closed', async () => {
      const barrier = await createLockBarrier(database.url, 2);
      const waiting = expect(barrier.arrive(context)).rejects.toThrow(/closed before it opened/);
      await barrier.close();
      await waiting;
    });
  });

  describe('waitForArrivals', () => {
    it('resolves once the barrier has seen the given number of arrivals', async () => {
      const barrier = await createLockBarrier(database.url, 3);
      try {
        const waited = waitForArrivals(barrier, 2);
        const first = barrier.arrive(context);
        const second = barrier.arrive(context);
        await expect(waited).resolves.toBeUndefined();
        expect(barrier.arrivals()).toBe(2);
        // The third party opens the gate, so the held arrivals end before the barrier closes.
        await barrier.arrive(context);
        await Promise.all([first, second]);
      } finally {
        await barrier.close();
      }
    });

    it('rejects with how many arrived when the count is not reached in time', async () => {
      const barrier = await createLockBarrier(database.url, 3);
      // Closing the barrier fails this arrival, which is not what the case checks.
      const held = barrier.arrive(context).catch(() => undefined);
      try {
        await expect(waitForArrivals(barrier, 2, { timeoutMs: 100 })).rejects.toThrow(
          'Barrier: 1 of 2 arrivals within 100 ms',
        );
      } finally {
        await barrier.close();
        await held;
      }
    });
  });
});
