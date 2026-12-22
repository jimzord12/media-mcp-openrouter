import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import { type VideoJob, type VideoJobStatus, videoJobs } from '../../src/db/schema.ts';
import { createFakeOpenRouterClient, type FakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import type { KeyStore } from '../../src/openrouter/key-store.ts';
import type { UploadObjectStore } from '../../src/uploads/objects.ts';
import type { UploadMetadata, UploadService } from '../../src/uploads/service.ts';
import { createVideoJobService, type VideoJobReservation, type VideoJobService } from '../../src/videos/video-jobs.ts';
import { required } from '../support/config.ts';
import { s3Double } from '../support/smoke.ts';
import {
  claimedBy,
  createUserWithKey,
  faultBeforeRelease,
  imageReservation,
  rejectionOf,
  seedUpload,
  uploadHolds,
  videoJobRows,
  videoKeyStore,
  videoUploads,
} from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// A fault between the write that moves a job out of reserved and the release of its uploads must undo both. The
// fault is a wrapper of the upload service; production code has no hook for it. Nothing here reaches the network.

// The injected clock, far from the database's own.
const clock = new Date('2026-03-01T12:00:00.000Z');

describe("a fault between a job's move and the release of its uploads", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let at: Date;
  const now = () => at;
  let fake: FakeOpenRouterClient;
  let fault: Error;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());
  // The completer moves every user's jobs, so each case starts with none.
  beforeEach(async () => {
    await database.handle.db.delete(videoJobs);
    at = clock;
    fake = createFakeOpenRouterClient();
    fault = new Error('injected release fault');
  });

  /** A user with a job's reservation of two saved uploads, and a service whose every release fails with `fault`. */
  async function arrange(
    options: { objects?: UploadObjectStore; keyStore?: Pick<KeyStore, 'readForJob'> } = {},
  ): Promise<{
    reservation: VideoJobReservation;
    images: UploadMetadata[];
    service: VideoJobService;
    seen: VideoJobStatus[];
  }> {
    const { db } = database.handle;
    const uploads: UploadService = videoUploads(db, { now, objects: options.objects ?? s3Double() });
    const { userId } = await createUserWithKey(db);
    const images = [await seedUpload(db, uploads, userId), await seedUpload(db, uploads, userId)];
    const faulted = faultBeforeRelease(uploads, fault);
    const service = createVideoJobService(db, {
      config: loadConfig(required),
      now,
      openRouter: fake,
      keyStore: options.keyStore ?? videoKeyStore(db),
      uploads: faulted.uploads,
    });
    return { reservation: imageReservation(userId, 'faulted', images), images, service, seen: faulted.seen };
  }

  /** Asserts that the user's one job is still reserved with every upload claimed and not consumed; returns it. */
  async function expectStillReserved(userId: string, images: readonly UploadMetadata[]): Promise<VideoJob> {
    const [row, ...others] = await videoJobRows(database.handle.db, userId);
    expect(others).toEqual([]);
    if (!row) throw new Error('The user has no video job');
    expect(row).toMatchObject({
      status: 'reserved',
      providerJobId: null,
      rejection: null,
      submittedAt: null,
      finishedAt: null,
    });
    const holds = await uploadHolds(
      database.handle.db,
      images.map((image) => image.reference),
    );
    expect(holds).toEqual(images.map(() => claimedBy(row.id)));
    return row;
  }

  it('leaves a job whose image cannot be read back reserved, with its uploads claimed', async () => {
    const objects: UploadObjectStore = {
      ...s3Double(),
      read: () => Promise.reject(new Error('injected storage fault')),
    };
    const { reservation, images, service, seen } = await arrange({ objects });

    expect(await rejectionOf(service.start(reservation))).toBe(fault);

    expect(seen).toEqual(['rejected']);
    await expectStillReserved(reservation.userId, images);
    expect(fake.submissions).toEqual([]);
  });

  it('leaves a job whose key changed reserved, with its uploads claimed', async () => {
    const { reservation, images, service, seen } = await arrange({ keyStore: { readForJob: async () => null } });

    expect(await rejectionOf(service.start(reservation))).toBe(fault);

    expect(seen).toEqual(['rejected']);
    await expectStillReserved(reservation.userId, images);
    expect(fake.submissions).toEqual([]);
  });

  it('leaves an accepted job reserved, with its uploads claimed, and never sends it again', async () => {
    const { reservation, images, service, seen } = await arrange();

    expect(await rejectionOf(service.start(reservation))).toBe(fault);

    expect(seen).toEqual(['submitted']);
    const job = await expectStillReserved(reservation.userId, images);
    expect(fake.submissions).toHaveLength(1);

    expect(await service.start(reservation)).toEqual({ outcome: 'existing', job });
    expect(fake.submissions).toHaveLength(1);
    await expectStillReserved(reservation.userId, images);
  });

  it('leaves a job the completer interrupts reserved, with its uploads claimed', async () => {
    const { reservation, images, service, seen } = await arrange();
    const { userId, requestId, input } = reservation;
    const { job } = await service.reserve(reservation);

    at = new Date(clock.getTime() + 60_100);
    expect(await rejectionOf(service.lookup(userId, requestId, input))).toBe(fault);

    expect(seen).toEqual(['rejected']);
    expect(await expectStillReserved(userId, images)).toEqual(job);
    expect(fake.submissions).toEqual([]);
  });
});
