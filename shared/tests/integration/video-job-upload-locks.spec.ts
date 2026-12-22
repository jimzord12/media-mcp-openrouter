import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { connectDatabase, type DatabaseHandle, runMigrations } from '../../src/db/client.ts';
import { uploads as uploadRows, videoJobs } from '../../src/db/schema.ts';
import type { OpenRouterClient } from '../../src/openrouter/client.ts';
import { createFakeOpenRouterClient, type FakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import type { UploadObjectStore } from '../../src/uploads/objects.ts';
import type { UploadService } from '../../src/uploads/service.ts';
import { createVideoJobService, type VideoJobService } from '../../src/videos/video-jobs.ts';
import { required } from '../support/config.ts';
import { s3Double } from '../support/smoke.ts';
import {
  consumedBy,
  createLockBarrier,
  createUserWithKey,
  expectRefusal,
  imageReservation,
  type LockBarrier,
  seedUpload,
  textReservation,
  uploadHolds,
  videoJobRefusals,
  videoJobRows,
  videoKeyStore,
  videoUploads,
  waitForArrivals,
  waitForLockWaiters,
} from '../support/video-jobs.ts';
import { createTestDatabase, testConnectionConfig } from './helpers.ts';

// Transactions that meet on an upload's row. In each case one side holds its locks at a barrier, which opens only once
// the others wait on a lock, so the interleaving is known to have happened. A lock cycle would end one side with
// SQLSTATE 40P01, and a side that never waits fails the barrier. Nothing here reaches the network.

// The injected clock, far from the database's own.
const clock = new Date('2026-03-01T12:00:00.000Z');
const later = (milliseconds: number) => new Date(clock.getTime() + milliseconds);

describe("locks on a video job's uploads", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let handle: DatabaseHandle;
  let at: Date;
  const now = () => at;
  let objects: UploadObjectStore;
  let uploads: UploadService;
  let fake: FakeOpenRouterClient;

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
  // The completer moves every user's jobs, and the cleanup takes the first upload that is due.
  beforeEach(async () => {
    await handle.db.delete(videoJobs);
    await handle.db.delete(uploadRows);
    at = clock;
    objects = s3Double();
    uploads = videoUploads(handle.db, { now, objects });
    fake = createFakeOpenRouterClient();
  });

  function serviceWith(
    options: { uploads?: UploadService; openRouter?: Pick<OpenRouterClient, 'submitVideo'> } = {},
  ): VideoJobService {
    return createVideoJobService(handle.db, {
      config: loadConfig({ ...required, GENERATION_LIMIT_PER_USER: '2' }),
      now,
      openRouter: options.openRouter ?? fake,
      keyStore: videoKeyStore(handle.db),
      uploads: options.uploads ?? uploads,
    });
  }

  /** `uploads`, whose release holds its locks, the job's row and its uploads' rows, at `barrier`. */
  const heldRelease = (barrier: LockBarrier): UploadService => ({
    ...uploads,
    releaseClaimConsumed: async (userId, claimId, instant, tx) => {
      const released = await uploads.releaseClaimConsumed(userId, claimId, instant, tx);
      await barrier.arrive({ userId });
      return released;
    },
  });

  async function withBarrier(parties: number, run: (barrier: LockBarrier) => Promise<void>): Promise<void> {
    const barrier = await createLockBarrier(database.url, parties);
    try {
      await run(barrier);
    } finally {
      await barrier.close();
    }
  }

  /** `promise`, whose rejection is not reported as unhandled while the test waits for something else first. */
  function started<Result>(promise: Promise<Result>): Promise<Result> {
    promise.catch(() => {});
    return promise;
  }

  it('refuse a reservation that waited for the cleanup to remove its upload, and let the next one through', async () => {
    const { userId } = await createUserWithKey(handle.db);
    const other = await createUserWithKey(handle.db);
    const free = await seedUpload(handle.db, uploads, userId);
    at = later(-60_000);
    const removed = await seedUpload(handle.db, uploads, userId);
    at = clock;
    const holdsBefore = await uploadHolds(handle.db, [free.reference]);

    await withBarrier(3, async (barrier) => {
      // Another replica, whose clock is past the upload's hour while the reservation's is still short of it.
      const cleaner = videoUploads(handle.db, {
        now: () => later(3_540_000),
        objects: {
          ...objects,
          deleteAllVersions: async (key) => {
            await barrier.arrive({ userId });
            await objects.deleteAllVersions(key);
          },
        },
      });
      const cleaned = started(cleaner.cleanup());
      await waitForArrivals(barrier, 1);
      const refused = started(serviceWith().reserve(imageReservation(userId, 'cleaned', [free, removed])));
      await waitForLockWaiters(database.url, 1);
      // It waits for the total-limit lock, which the first reservation holds while it waits for the cleanup.
      const next = started(serviceWith().reserve(textReservation(other.userId, 'next')));

      await expectRefusal(refused, videoJobRefusals.uploadUnavailable);
      expect(await cleaned).toEqual({ reclaimed: 1, failed: 0 });
      expect(await next).toMatchObject({ outcome: 'reserved' });
    });

    expect(await videoJobRows(handle.db, userId)).toEqual([]);
    expect(await uploadHolds(handle.db, [free.reference])).toEqual(holdsBefore);
  });

  it('refuse a reservation that waited for the job holding its upload to settle, while a read waits behind it', async () => {
    const { userId } = await createUserWithKey(handle.db);
    const free = await seedUpload(handle.db, uploads, userId);
    const taken = await seedUpload(handle.db, uploads, userId);
    const holdsBefore = await uploadHolds(handle.db, [free.reference]);
    const reservation = imageReservation(userId, 'holder', [taken]);

    await withBarrier(3, async (barrier) => {
      const settling = started(serviceWith({ uploads: heldRelease(barrier) }).start(reservation));
      await waitForArrivals(barrier, 1);
      const refused = started(serviceWith().reserve(imageReservation(userId, 'rival', [free, taken])));
      await waitForLockWaiters(database.url, 1);
      const read = started(serviceWith().lookup(userId, 'holder', reservation.input));

      await expectRefusal(refused, videoJobRefusals.uploadUnavailable);
      const { job } = await settling;
      expect(job).toMatchObject({ status: 'submitted', submittedAt: clock });
      expect(await read).toEqual(job);
      expect(await videoJobRows(handle.db, userId)).toEqual([job]);
      expect(await uploadHolds(handle.db, [taken.reference])).toEqual([consumedBy(job.id, clock)]);
    });

    expect(await uploadHolds(handle.db, [free.reference])).toEqual(holdsBefore);
    expect(fake.submissions).toHaveLength(1);
  });

  it('settle an accepted job that waited for a reservation which had locked its upload to refuse it', async () => {
    const { userId } = await createUserWithKey(handle.db);
    const free = await seedUpload(handle.db, uploads, userId);
    const taken = await seedUpload(handle.db, uploads, userId);
    const holdsBefore = await uploadHolds(handle.db, [free.reference]);

    await withBarrier(2, async (barrier) => {
      // Its refused claim keeps the row's lock until the transaction rolls back, and is held there.
      const heldRefusal: UploadService = {
        ...uploads,
        claim: async (user, reference, claimId, tx) => {
          try {
            return await uploads.claim(user, reference, claimId, tx);
          } catch (error) {
            await barrier.arrive({ userId: user });
            throw error;
          }
        },
      };
      let refused: Promise<unknown> = Promise.resolve();
      const openRouter: Pick<OpenRouterClient, 'submitVideo'> = {
        submitVideo: async (submission) => {
          refused = started(
            serviceWith({ uploads: heldRefusal }).reserve(imageReservation(userId, 'rival', [free, taken])),
          );
          await waitForArrivals(barrier, 1);
          return fake.submitVideo(submission);
        },
      };

      const { job } = await serviceWith({ openRouter }).start(imageReservation(userId, 'holder', [taken]));

      await expectRefusal(refused, videoJobRefusals.uploadUnavailable);
      expect(job).toMatchObject({ status: 'submitted' });
      expect(await videoJobRows(handle.db, userId)).toEqual([job]);
      expect(await uploadHolds(handle.db, [taken.reference])).toEqual([consumedBy(job.id, clock)]);
    });

    expect(await uploadHolds(handle.db, [free.reference])).toEqual(holdsBefore);
    expect(fake.submissions).toHaveLength(1);
  });

  it('leave an accepted job as it settled when the completer, due to interrupt it, waited for that', async () => {
    const { userId } = await createUserWithKey(handle.db);
    const image = await seedUpload(handle.db, uploads, userId);
    const reservation = imageReservation(userId, 'slow', [image]);

    await withBarrier(2, async (barrier) => {
      const settling = started(serviceWith({ uploads: heldRelease(barrier) }).start(reservation));
      await waitForArrivals(barrier, 1);
      at = later(60_100);
      const read = started(serviceWith().lookup(userId, 'slow', reservation.input));

      const { job } = await settling;
      expect(job).toMatchObject({ status: 'submitted', submittedAt: clock, rejection: null });
      expect(await read).toEqual(job);
      expect(await uploadHolds(handle.db, [image.reference])).toEqual([consumedBy(job.id, clock)]);
    });
  });

  it('let the completer interrupt a job once the storage read it waited for has ended, and the job stays so', async () => {
    const { userId } = await createUserWithKey(handle.db);
    const image = await seedUpload(handle.db, uploads, userId);
    const reservation = imageReservation(userId, 'slow-read', [image]);

    await withBarrier(2, async (barrier) => {
      // The service takes a failed barrier for a failed read, so the test keeps whether it opened.
      let opened = false;
      const slow = videoUploads(handle.db, {
        now,
        objects: {
          ...objects,
          read: async (key, versionId, byteLength) => {
            await barrier.arrive({ userId });
            opened = true;
            return objects.read(key, versionId, byteLength);
          },
        },
      });
      const starting = started(serviceWith({ uploads: slow }).start(reservation));
      await waitForArrivals(barrier, 1);
      at = later(60_100);
      const interrupted = await serviceWith().lookup(userId, 'slow-read', reservation.input);

      expect(interrupted).toMatchObject({ status: 'rejected', rejection: 'interrupted', finishedAt: at });
      expect(await starting).toEqual({ outcome: 'created', job: interrupted });
      expect(opened).toBe(true);
      const [row] = await handle.db.select().from(videoJobs).where(eq(videoJobs.userId, userId));
      expect(row).toEqual(interrupted);
      expect(await uploadHolds(handle.db, [image.reference])).toEqual([consumedBy(interrupted?.id ?? '', at)]);
    });

    expect(fake.submissions.length).toBeLessThanOrEqual(1);
  });
});
