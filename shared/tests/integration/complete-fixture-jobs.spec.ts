import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { type DatabaseTransaction, runMigrations } from '../../src/db/client.ts';
import { type VideoJob, videoJobProviders, videoJobStatuses, videoJobs } from '../../src/db/schema.ts';
import { completeFixtureJobs } from '../../src/videos/fixture-completer.ts';
import { createVideoUser, seedClaimedUpload, seedVideoJob, videoUploads } from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// The instant the caller read, months before the real clock, so a completer that read a clock of its own shows.
const T = new Date('2026-03-01T12:00:00.000Z');
const secondsBefore = (seconds: number) => new Date(T.getTime() - seconds * 1000);
const hourAgo = secondsBefore(3600);

describe('completeFixtureJobs', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());

  async function allRows(): Promise<Map<string, VideoJob>> {
    const rows = await database.handle.db.select().from(videoJobs);
    return new Map(rows.map((row) => [row.id, row]));
  }

  it("ends every user's stale fake jobs at the caller's instant on the caller's transaction, and returns their IDs", async () => {
    const uploads = videoUploads(database.handle.db, { now: () => hourAgo });
    const a = await createVideoUser(database.handle.db);
    const b = await createVideoUser(database.handle.db);

    // Moved: stale fake reserved and submitted jobs of two users.
    const staleReservedA = await seedVideoJob(database.handle.db, { userId: a, createdAt: hourAgo });
    const staleReservedB = await seedVideoJob(database.handle.db, { userId: b, createdAt: secondsBefore(61) });
    const staleSubmittedA = await seedVideoJob(database.handle.db, {
      userId: a,
      status: 'submitted',
      createdAt: hourAgo,
    });
    const staleSubmittedB = await seedVideoJob(database.handle.db, {
      userId: b,
      status: 'submitted',
      createdAt: secondsBefore(9),
      submittedAt: secondsBefore(6),
    });
    await seedClaimedUpload(database.handle.db, uploads, { userId: a, claimId: staleReservedA.id });

    // Kept: fake jobs active at T, and every other status and provider, however old.
    const kept = [
      await seedVideoJob(database.handle.db, { userId: a, createdAt: secondsBefore(1) }),
      await seedVideoJob(database.handle.db, {
        userId: b,
        status: 'submitted',
        createdAt: secondsBefore(2),
        submittedAt: secondsBefore(1),
      }),
    ];
    for (const provider of videoJobProviders) {
      for (const status of videoJobStatuses) {
        if (provider === 'fake' && (status === 'reserved' || status === 'submitted')) continue;
        kept.push(await seedVideoJob(database.handle.db, { userId: a, provider, status, createdAt: hourAgo }));
      }
    }
    const before = await allRows();

    const released: unknown[][] = [];
    let transaction: DatabaseTransaction | undefined;
    const releaseClaimConsumed = vi.fn(async (userId: string, claimId: string, at: Date, tx: DatabaseTransaction) => {
      released.push([userId, claimId, at, tx === transaction]);
      return uploads.releaseClaimConsumed(userId, claimId, at, tx);
    });

    const result = await database.handle.db.transaction(async (tx) => {
      transaction = tx;
      return completeFixtureJobs(tx, T, { releaseClaimConsumed });
    });

    expect(result.completed).toHaveLength(2);
    expect(result.completed).toEqual(expect.arrayContaining([staleSubmittedA.id, staleSubmittedB.id]));
    expect(result.interrupted).toHaveLength(2);
    expect(result.interrupted).toEqual(expect.arrayContaining([staleReservedA.id, staleReservedB.id]));
    expect(released).toHaveLength(2);
    expect(released).toEqual(
      expect.arrayContaining([
        [a, staleReservedA.id, T, true],
        [b, staleReservedB.id, T, true],
      ]),
    );

    const after = await allRows();
    for (const job of [staleSubmittedA, staleSubmittedB]) {
      expect(after.get(job.id)).toEqual({ ...before.get(job.id), status: 'completed', finishedAt: T });
    }
    for (const job of [staleReservedA, staleReservedB]) {
      expect(after.get(job.id)).toEqual({
        ...before.get(job.id),
        status: 'rejected',
        rejection: 'interrupted',
        finishedAt: T,
      });
    }
    for (const job of kept) {
      expect(after.get(job.id)).toEqual(before.get(job.id));
    }
    expect(after.size).toBe(before.size);
  });
});
