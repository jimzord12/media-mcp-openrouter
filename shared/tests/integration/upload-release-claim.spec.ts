import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { createUploadObjectStore } from '../../src/uploads/objects.ts';
import { createUploadService, type UploadMetadata, type UploadService } from '../../src/uploads/service.ts';
import { createVideoUser, seedClaimedUpload, seedUpload, videoUploads } from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// The upload service's own clock, and the caller's instant, apart from it and from each other.
const clock = new Date('2026-03-01T12:00:00.000Z');
const at = new Date('2026-03-01T12:00:07.250Z');
const later = new Date('2026-03-01T12:00:30.000Z');

interface UploadState {
  id: string;
  user_id: string;
  claim_id: string | null;
  consumed_at: Date | null;
  cleanup_after: Date | null;
}

describe('UploadService.releaseClaimConsumed', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let uploads: UploadService;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    uploads = videoUploads(database.handle.db, { now: () => clock });
  });
  afterAll(() => database?.drop());

  async function stateOf(upload: UploadMetadata): Promise<UploadState> {
    const result = await database.handle.pool.query<UploadState>(
      'select id, user_id, claim_id, consumed_at, cleanup_after from uploads where id = $1',
      [upload.reference.replace(/^mmup_/, '')],
    );
    const [row] = result.rows;
    if (!row) throw new Error(`No upload row for ${upload.reference}`);
    return row;
  }

  /** Runs the release on a transaction of its own, which commits. */
  function release(service: UploadService, userId: string, claimId: string, instant: Date): Promise<number> {
    return database.handle.db.transaction((tx) => service.releaseClaimConsumed(userId, claimId, instant, tx));
  }

  it("releases every upload of the user claimed by the claim, at the caller's instant, and keeps the claim", async () => {
    const userId = await createVideoUser(database.handle.db);
    const claimId = randomUUID();
    const first = await seedClaimedUpload(database.handle.db, uploads, { userId, claimId });
    const second = await seedClaimedUpload(database.handle.db, uploads, { userId, claimId });

    await expect(release(uploads, userId, claimId, at)).resolves.toBe(2);

    for (const upload of [first, second]) {
      expect(await stateOf(upload)).toMatchObject({ claim_id: claimId, consumed_at: at, cleanup_after: at });
    }
  });

  it("leaves another claim's upload, another user's upload under the same claim ID and an unclaimed upload", async () => {
    const userId = await createVideoUser(database.handle.db);
    const otherUserId = await createVideoUser(database.handle.db);
    const claimId = randomUUID();
    const released = await seedClaimedUpload(database.handle.db, uploads, { userId, claimId });
    const untouched = [
      await seedClaimedUpload(database.handle.db, uploads, { userId, claimId: randomUUID() }),
      await seedClaimedUpload(database.handle.db, uploads, { userId: otherUserId, claimId }),
      await seedUpload(database.handle.db, uploads, userId),
    ];
    const before = await Promise.all(untouched.map(stateOf));

    await expect(release(uploads, userId, claimId, at)).resolves.toBe(1);

    expect(await stateOf(released)).toMatchObject({ consumed_at: at, cleanup_after: at });
    expect(await Promise.all(untouched.map(stateOf))).toEqual(before);
  });

  it('returns 0 when called again for the same claim, and keeps the first instant', async () => {
    const userId = await createVideoUser(database.handle.db);
    const claimId = randomUUID();
    const upload = await seedClaimedUpload(database.handle.db, uploads, { userId, claimId });
    await expect(release(uploads, userId, claimId, at)).resolves.toBe(1);

    await expect(release(uploads, userId, claimId, later)).resolves.toBe(0);

    expect(await stateOf(upload)).toMatchObject({ claim_id: claimId, consumed_at: at, cleanup_after: at });
  });

  it("releases nothing when the caller's transaction rolls back", async () => {
    const userId = await createVideoUser(database.handle.db);
    const claimId = randomUUID();
    const upload = await seedClaimedUpload(database.handle.db, uploads, { userId, claimId });
    const before = await stateOf(upload);
    const rollback = new Error('the caller rolls back');

    const attempt = database.handle.db.transaction(async (tx) => {
      await expect(uploads.releaseClaimConsumed(userId, claimId, at, tx)).resolves.toBe(1);
      throw rollback;
    });

    await expect(attempt).rejects.toBe(rollback);
    expect(await stateOf(upload)).toEqual(before);
    expect(before).toMatchObject({ claim_id: claimId, consumed_at: null, cleanup_after: null });
  });

  it('releases uploads whatever storage target the releasing service has, without reading their bytes', async () => {
    const userId = await createVideoUser(database.handle.db);
    const claimId = randomUUID();
    const upload = await seedClaimedUpload(database.handle.db, uploads, { userId, claimId });
    // No storage target, and every read of bytes fails.
    const disabled = createUploadService(
      database.handle.db,
      createUploadObjectStore({ mediaProvider: 'openrouter', uploadStorage: null }),
      { now: () => clock },
    );

    await expect(release(disabled, userId, claimId, at)).resolves.toBe(1);

    expect(await stateOf(upload)).toMatchObject({ claim_id: claimId, consumed_at: at, cleanup_after: at });
  });
});
