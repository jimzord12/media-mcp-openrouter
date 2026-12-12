import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { hashToken } from '../../src/auth/secrets.ts';
import { runMigrations } from '../../src/db/client.ts';
import { createUserService } from '../../src/users/service.ts';
import {
  createVideoUser,
  seedClaimedUpload,
  seedUpload,
  videoUploads,
  waitForLockWaiters,
} from '../support/video-jobs.ts';
import { createTestDatabase } from './helpers.ts';

// The upload and lock helpers the fixture completer specs share, checked on their own so a failure in a job spec is
// the service's.

const clock = new Date('2026-03-01T12:00:00.000Z');
const grantLifetimeMs = 10 * 60_000;

describe('video job test support for uploads and lock waits', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());

  async function rowOf(reference: string) {
    const result = await database.handle.pool.query(
      'select user_id, role, content_type, claim_id, consumed_at, cleanup_after, expires_at from uploads where id = $1',
      [reference.replace(/^mmup_/, '')],
    );
    return result.rows[0];
  }

  describe('videoUploads', () => {
    it('reads the clock it is given', async () => {
      const { user, token } = await createUserService(database.handle.db).create('Upload clock');
      const uploads = videoUploads(database.handle.db, { now: () => clock });
      const { expiresAt } = await uploads.issueGrant(user.id, hashToken(token));
      expect(expiresAt).toEqual(new Date(clock.getTime() + grantLifetimeMs));
    });

    it('reads the real clock when given none', async () => {
      const { user, token } = await createUserService(database.handle.db).create('Upload real clock');
      const before = Date.now();
      const { expiresAt } = await videoUploads(database.handle.db).issueGrant(user.id, hashToken(token));
      expect(expiresAt.getTime()).toBeGreaterThanOrEqual(before + grantLifetimeMs);
      expect(expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + grantLifetimeMs);
    });
  });

  it('seedUpload saves an unclaimed reference PNG for the user', async () => {
    const userId = await createVideoUser(database.handle.db);
    const upload = await seedUpload(database.handle.db, videoUploads(database.handle.db, { now: () => clock }), userId);
    expect(upload).toMatchObject({ role: 'reference', contentType: 'image/png' });
    expect(await rowOf(upload.reference)).toMatchObject({ user_id: userId, claim_id: null, consumed_at: null });
  });

  describe('waitForLockWaiters', () => {
    it('resolves once a session waits on a lock', async () => {
      const holder = new pg.Client({ connectionString: database.url });
      const waiter = new pg.Client({ connectionString: database.url });
      await Promise.all([holder.connect(), waiter.connect()]);
      try {
        await holder.query('begin');
        await holder.query('select pg_advisory_xact_lock(71381656, 98)');
        const blocked = waiter.query('select pg_advisory_xact_lock(71381656, 98)');
        await expect(waitForLockWaiters(database.url, 1)).resolves.toBeUndefined();
        await holder.query('rollback');
        await blocked;
      } finally {
        await Promise.all([holder.end(), waiter.end()]);
      }
    });

    it('rejects with how many waited when the count is not reached in time', async () => {
      await expect(waitForLockWaiters(database.url, 1, { timeoutMs: 100 })).rejects.toThrow(
        'Lock waiters: 0 of 1 within 100 ms',
      );
    });
  });

  it('seedClaimedUpload saves a PNG and claims it for the claim ID, not consumed', async () => {
    const userId = await createVideoUser(database.handle.db);
    const claimId = randomUUID();
    const upload = await seedClaimedUpload(database.handle.db, videoUploads(database.handle.db, { now: () => clock }), {
      userId,
      claimId,
    });
    expect(upload).toMatchObject({ role: 'reference', contentType: 'image/png' });
    expect(await rowOf(upload.reference)).toMatchObject({
      user_id: userId,
      role: 'reference',
      claim_id: claimId,
      consumed_at: null,
      cleanup_after: null,
    });
  });
});
