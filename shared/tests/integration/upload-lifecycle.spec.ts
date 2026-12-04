import sharp from 'sharp';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { hashToken } from '../../src/auth/secrets.ts';
import { runMigrations } from '../../src/db/client.ts';
import { type ValidatedUploadImage, validateUploadImage } from '../../src/uploads/image.ts';
import {
  createFakeUploadObjectStore,
  createS3UploadObjectStore,
  createUploadObjectStore,
  type UploadObjectStore,
} from '../../src/uploads/objects.ts';
import { createUploadService } from '../../src/uploads/service.ts';
import { createUserService } from '../../src/users/service.ts';
import { createTestDatabase } from './helpers.ts';

const minute = 60_000;
const unavailable = { code: 'not_found', status: 404, expose: true };
const storageUnavailable = { code: 'not_ready', status: 503, expose: true, message: 'Upload storage is unavailable' };
const full = { status: 429, expose: true };

function s3BackedByFixture(
  fixture: UploadObjectStore,
  bucket = 'upload-target-a',
  keyRevision = 'initial',
): UploadObjectStore {
  const { namespace } = createS3UploadObjectStore({
    bucket,
    endpoint: 'https://uploads.example.test',
    region: 'fixture-region',
    accessKeyId: `${keyRevision}-fixture-id`,
    secretAccessKey: `${keyRevision}-fixture-key`,
  });
  return { ...fixture, namespace };
}

describe('mobile upload lifecycle', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let image: ValidatedUploadImage;
  let now: number;
  let objects: UploadObjectStore;

  beforeAll(async () => {
    const bytes = await sharp({ create: { width: 7, height: 5, channels: 3, background: '#ab6821' } })
      .png()
      .toBuffer();
    image = await validateUploadImage(bytes, 'image/png');
  });

  beforeEach(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    now = Date.now();
    objects = createFakeUploadObjectStore();
  });

  afterEach(() => database?.drop());

  function service(tempByteLimit?: number) {
    return createUploadService(database.handle.db, objects, {
      now: () => new Date(now),
      ...(tempByteLimit === undefined ? {} : { tempByteLimit }),
    });
  }

  async function account(label: string) {
    const users = createUserService(database.handle.db);
    const { user, token } = await users.create(label);
    return { users, id: user.id, tokenHash: hashToken(token) };
  }

  function disabledService() {
    const disabled = createUploadObjectStore({ mediaProvider: 'openrouter', uploadStorage: null });
    return createUploadService(database.handle.db, disabled, { now: () => new Date(now) });
  }

  it('refuses to issue a grant when live upload storage is disabled', async () => {
    const owner = await account('Disabled storage issuance');
    const result = await disabledService()
      .issueGrant(owner.id, owner.tokenHash)
      .catch((error: unknown) => error);
    const { rowCount } = await database.handle.pool.query('select 1 from upload_grants');
    expect(rowCount).toBe(0);
    expect(result).toMatchObject(storageUnavailable);
  });

  it('refuses an existing link without spending its grant or reserving any storage when disabled', async () => {
    const owner = await account('Disabled storage submission');
    const uploads = service();
    const { grant } = await uploads.issueGrant(owner.id, owner.tokenHash);
    const disabled = disabledService();

    await expect(disabled.saveUpload(grant, 'reference', image)).rejects.toMatchObject(storageUnavailable);
    const stored = await database.handle.pool.query('select used_at from upload_grants');
    expect(stored.rows).toEqual([{ used_at: null }]);
    const { rowCount } = await database.handle.pool.query('select 1 from uploads');
    expect(rowCount).toBe(0);
    await expect(disabled.isGrantEligible(grant)).rejects.toMatchObject(storageUnavailable);
    await expect(uploads.saveUpload(grant, 'reference', image)).resolves.toMatchObject({ role: 'reference' });
  });

  it('retains existing storage reservations during disabled cleanup and reclaims them after storage returns', async () => {
    const owner = await account('Disabled storage cleanup');
    const uploads = service();
    const { grant } = await uploads.issueGrant(owner.id, owner.tokenHash);
    await uploads.saveUpload(grant, 'reference', image);
    now += 60 * minute;

    await expect(disabledService().cleanup()).resolves.toEqual({ reclaimed: 0, failed: 0 });
    const reserved = await database.handle.pool.query('select byte_length from uploads');
    expect(reserved.rows).toEqual([{ byte_length: image.bytes.length }]);
    expect((await database.handle.pool.query('select 1 from upload_grants')).rowCount).toBe(0);
    await expect(uploads.cleanup()).resolves.toEqual({ reclaimed: 1, failed: 0 });
  });

  it('keeps expired and ambiguously written bytes reserved for their original target across configuration changes', async () => {
    const owner = await account('Target-specific cleanup');
    const fixture = createFakeUploadObjectStore();
    objects = s3BackedByFixture(fixture);
    const original = service();
    const readyGrant = await original.issueGrant(owner.id, owner.tokenHash);
    const ready = await original.saveUpload(readyGrant.grant, 'reference', image);
    const pendingGrant = await original.issueGrant(owner.id, owner.tokenHash);
    let pendingKey = '';
    let pendingVersion = '';
    let targetBeforePut: string | null | undefined;
    objects.put = async (key, bytes, type) => {
      const { rows } = await database.handle.pool.query('select * from uploads where object_key = $1', [key]);
      targetBeforePut = rows[0]?.storage_namespace;
      pendingKey = key;
      ({ versionId: pendingVersion } = await fixture.put(key, bytes, type));
      throw new Error('test response lost');
    };
    await expect(original.saveUpload(pendingGrant.grant, 'first_frame', image)).rejects.toMatchObject(
      storageUnavailable,
    );
    expect(pendingKey).not.toBe('');
    const readyKey = `uploads/${ready.reference.slice(5)}`;
    const { rows: reserved } = await database.handle.pool.query(
      'select object_key, version_id, byte_length from uploads order by version_id nulls last',
    );
    expect(reserved).toEqual([
      { object_key: readyKey, version_id: expect.any(String), byte_length: image.bytes.length },
      { object_key: pendingKey, version_id: null, byte_length: image.bytes.length },
    ]);

    for (const other of [
      createFakeUploadObjectStore(),
      s3BackedByFixture(createFakeUploadObjectStore(), 'upload-target-b'),
    ]) {
      now += 60 * minute;
      const reclaim = vi.fn(other.deleteAllVersions.bind(other));
      objects = { ...other, deleteAllVersions: reclaim };
      const current = service();
      const otherGrant = await current.issueGrant(owner.id, owner.tokenHash);
      const otherUpload = await current.saveUpload(otherGrant.grant, 'last_frame', image);
      now += 60 * minute;
      await expect(current.cleanup()).resolves.toEqual({ reclaimed: 1, failed: 0 });
      expect(reclaim.mock.calls).toEqual([[`uploads/${otherUpload.reference.slice(5)}`]]);
      const retryGrant = await current.issueGrant(owner.id, owner.tokenHash);
      await expect(
        service(2 * image.bytes.length).saveUpload(retryGrant.grant, 'reference', image),
      ).rejects.toMatchObject(full);
      await expect(fixture.read(readyKey, reserved[0].version_id, image.bytes.length)).resolves.toEqual(image.bytes);
      await expect(fixture.read(pendingKey, pendingVersion, image.bytes.length)).resolves.toEqual(image.bytes);
    }

    expect(targetBeforePut).toMatch(/^s3:/);
    objects = s3BackedByFixture(fixture, 'upload-target-a', 'rotated');
    await expect(service().cleanup()).resolves.toEqual({ reclaimed: 2, failed: 0 });
    await expect(fixture.read(readyKey, reserved[0].version_id, image.bytes.length)).rejects.toMatchObject(
      storageUnavailable,
    );
    await expect(fixture.read(pendingKey, pendingVersion, image.bytes.length)).rejects.toMatchObject(
      storageUnavailable,
    );
    expect((await database.handle.pool.query('select 1 from uploads')).rowCount).toBe(0);
    const restored = service(image.bytes.length);
    const retryGrant = await restored.issueGrant(owner.id, owner.tokenHash);
    await expect(restored.saveUpload(retryGrant.grant, 'reference', image)).resolves.toMatchObject({
      role: 'reference',
    });
  });

  it('limits unclaimed references and claimed reads to the matching target across credential rotation', async () => {
    const owner = await account('Target-specific references');
    const fixture = createFakeUploadObjectStore();
    objects = s3BackedByFixture(fixture);
    const original = service();
    const { grant } = await original.issueGrant(owner.id, owner.tokenHash);
    const saved = await original.saveUpload(grant, 'reference', image);
    const read = vi.fn(fixture.read.bind(fixture));
    const wrongTargets = [
      createFakeUploadObjectStore(),
      s3BackedByFixture(createFakeUploadObjectStore(), 'upload-target-b'),
      createUploadObjectStore({ mediaProvider: 'openrouter', uploadStorage: null }),
    ].map((store) => createUploadService(database.handle.db, { ...store, read }, { now: () => new Date(now) }));
    for (const wrongTarget of wrongTargets) {
      await expect(wrongTarget.inspect(owner.id, saved.reference)).rejects.toMatchObject(unavailable);
      await expect(wrongTarget.claim(owner.id, saved.reference, 'job')).rejects.toMatchObject(unavailable);
    }

    objects = s3BackedByFixture(fixture, 'upload-target-a', 'rotated');
    await expect(service().claim(owner.id, saved.reference, 'job')).resolves.toEqual(saved);
    for (const wrongTarget of wrongTargets) {
      await expect(wrongTarget.claim(owner.id, saved.reference, 'job')).rejects.toMatchObject(unavailable);
      await expect(wrongTarget.readClaimed(owner.id, saved.reference, 'job')).rejects.toMatchObject(unavailable);
    }
    expect(read).not.toHaveBeenCalled();
    await expect(service().readClaimed(owner.id, saved.reference, 'job')).resolves.toEqual({
      ...saved,
      bytes: image.bytes,
    });
  });

  it('stores the grant by hash, checks it without spending it, and accepts only one concurrent writer', async () => {
    const owner = await account('Concurrent upload');
    const uploads = service();
    const { grant, expiresAt } = await uploads.issueGrant(owner.id, owner.tokenHash);
    expect(expiresAt.getTime()).toBe(now + 10 * minute);
    expect(await uploads.isGrantEligible(grant)).toBe(true);
    expect(await uploads.isGrantEligible(grant)).toBe(true);
    const stored = await database.handle.pool.query(
      'select token_hash, user_id from upload_grants where user_id = $1',
      [owner.id],
    );
    expect(stored.rowCount).toBe(1);
    expect(stored.rows[0].user_id).toBe(owner.id);
    expect(stored.rows[0].token_hash === hashToken(grant)).toBe(true);

    const writes = await Promise.allSettled([
      uploads.saveUpload(grant, 'first_frame', image),
      service().saveUpload(grant, 'last_frame', image),
    ]);
    const successes = writes.filter((result) => result.status === 'fulfilled');
    const failures = writes.filter((result) => result.status === 'rejected');
    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
    expect(failures[0]?.reason).toMatchObject(unavailable);
    expect(await uploads.isGrantEligible(grant)).toBe(false);
  });

  it('rejects grants after expiration, same-timestamp token replacement, and revocation', async () => {
    const owner = await account('Grant lifetime');
    const uploads = service();
    const expiring = await uploads.issueGrant(owner.id, owner.tokenHash);
    now = expiring.expiresAt.getTime() - 1;
    expect(await uploads.isGrantEligible(expiring.grant)).toBe(true);
    now++;
    expect(await uploads.isGrantEligible(expiring.grant)).toBe(false);
    await expect(uploads.saveUpload(expiring.grant, 'reference', image)).rejects.toMatchObject(unavailable);

    const old = await uploads.issueGrant(owner.id, owner.tokenHash);
    const { token } = await owner.users.rotateToken(owner.id);
    // Both issuance timestamps can look identical after rounding, or the time can move backwards.
    await database.handle.pool.query('update users set token_issued_at = $1 where id = $2', [new Date(now), owner.id]);
    expect(await uploads.isGrantEligible(old.grant)).toBe(false);
    await expect(uploads.issueGrant(owner.id, owner.tokenHash)).rejects.toMatchObject({ status: 401 });
    await expect(uploads.saveUpload(old.grant, 'reference', image)).rejects.toMatchObject(unavailable);

    const current = await uploads.issueGrant(owner.id, hashToken(token));
    await owner.users.revoke(owner.id);
    expect(await uploads.isGrantEligible(current.grant)).toBe(false);
    await expect(uploads.saveUpload(current.grant, 'reference', image)).rejects.toMatchObject(unavailable);
  });

  it('removes expired grants at their deadline and retains fresh grants', async () => {
    const owner = await account('Grant cleanup');
    const uploads = service();
    const used = await uploads.issueGrant(owner.id, owner.tokenHash);
    const unused = await uploads.issueGrant(owner.id, owner.tokenHash);
    await uploads.saveUpload(used.grant, 'reference', image);
    now++;
    const fresh = await uploads.issueGrant(owner.id, owner.tokenHash);
    now = unused.expiresAt.getTime();

    await expect(uploads.cleanup()).resolves.toEqual({ reclaimed: 0, failed: 0 });
    const remaining = await database.handle.pool.query('select token_hash from upload_grants where user_id = $1', [
      owner.id,
    ]);
    expect(remaining.rows.map((row) => row.token_hash)).toEqual([hashToken(fresh.grant)]);
    await expect(uploads.isGrantEligible(fresh.grant)).resolves.toBe(true);
  });

  it('confines metadata and claimed bytes to the owner and the durable job across service recreation', async () => {
    const owner = await account('Upload owner');
    const other = await account('Other account');
    const uploads = service();
    const { grant } = await uploads.issueGrant(owner.id, owner.tokenHash);
    const saved = await uploads.saveUpload(grant, 'last_frame', image);
    expect(saved).toEqual({
      reference: expect.any(String),
      role: 'last_frame',
      contentType: 'image/png',
      byteLength: image.bytes.length,
      width: 7,
      height: 5,
    });
    expect(await uploads.inspect(owner.id, saved.reference)).toEqual(saved);
    const unknown = await uploads.inspect(other.id, saved.reference).catch((error: unknown) => error);
    expect(unknown).toMatchObject(unavailable);
    for (const reference of [
      'mmup_f0decab1-828d-44ce-955e-583cb3c658d5',
      'http://127.0.0.1/image.png',
      'file:///image.png',
      'uploads/object',
      'invalid',
    ]) {
      await expect(uploads.inspect(owner.id, reference)).rejects.toEqual(unknown);
    }

    await expect(uploads.claim(other.id, saved.reference, 'job-1')).rejects.toEqual(unknown);
    await expect(uploads.claim(owner.id, saved.reference, 'job-1')).resolves.toEqual(saved);
    await expect(uploads.inspect(owner.id, saved.reference)).rejects.toEqual(unknown);
    await expect(uploads.claim(owner.id, saved.reference, 'other-job')).rejects.toEqual(unknown);
    await expect(uploads.readClaimed(owner.id, saved.reference, 'other-job')).rejects.toEqual(unknown);
    await expect(uploads.readClaimed(other.id, saved.reference, 'job-1')).rejects.toEqual(unknown);

    now += 60 * minute;
    await service().cleanup();
    await expect(service().claim(owner.id, saved.reference, 'job-1')).resolves.toEqual(saved);
    await service().releaseConsumed(other.id, saved.reference, 'job-1');
    await service().releaseConsumed(owner.id, saved.reference, 'other-job');
    const read = await service().readClaimed(owner.id, saved.reference, 'job-1');
    expect(read).toEqual({ ...saved, bytes: image.bytes });
    read.bytes.fill(0);
    expect((await service().readClaimed(owner.id, saved.reference, 'job-1')).bytes).toEqual(image.bytes);

    await service().releaseConsumed(owner.id, saved.reference, 'job-1');
    await expect(service().claim(owner.id, saved.reference, 'job-1')).rejects.toEqual(unknown);
    await expect(service().readClaimed(owner.id, saved.reference, 'job-1')).rejects.toEqual(unknown);
    expect((await service().cleanup()).reclaimed).toBe(1);
    await service().releaseConsumed(owner.id, saved.reference, 'job-1');
  });

  it('leaves no claim if the durable job transaction rolls back', async () => {
    const owner = await account('Job transaction');
    const uploads = service();
    const { grant } = await uploads.issueGrant(owner.id, owner.tokenHash);
    const saved = await uploads.saveUpload(grant, 'first_frame', image);

    await expect(
      database.handle.db.transaction(async (tx) => {
        await uploads.claim(owner.id, saved.reference, 'rolled-back-job', tx);
        throw new Error('test job admission rolled back');
      }),
    ).rejects.toThrow('test job admission rolled back');

    await expect(service().readClaimed(owner.id, saved.reference, 'rolled-back-job')).rejects.toMatchObject(
      unavailable,
    );
    await expect(service().claim(owner.id, saved.reference, 'next-job')).resolves.toEqual(saved);
  });

  it('fails safely on missing fake-store bytes and still reclaims expired metadata', async () => {
    const owner = await account('Fake store restart');
    const uploads = service();
    const claimedGrant = await uploads.issueGrant(owner.id, owner.tokenHash);
    const unclaimedGrant = await uploads.issueGrant(owner.id, owner.tokenHash);
    const claimed = await uploads.saveUpload(claimedGrant.grant, 'first_frame', image);
    const unclaimed = await uploads.saveUpload(unclaimedGrant.grant, 'last_frame', image);
    await uploads.claim(owner.id, claimed.reference, 'saved-job');

    objects = createFakeUploadObjectStore();
    const restarted = service();
    await expect(restarted.readClaimed(owner.id, claimed.reference, 'saved-job')).rejects.toMatchObject({
      message: 'Upload storage is unavailable',
      status: 503,
    });

    now += 60 * minute;
    await expect(restarted.cleanup()).resolves.toEqual({ reclaimed: 1, failed: 0 });
    await expect(restarted.inspect(owner.id, unclaimed.reference)).rejects.toMatchObject(unavailable);
    await restarted.releaseConsumed(owner.id, claimed.reference, 'saved-job');
    await expect(restarted.cleanup()).resolves.toEqual({ reclaimed: 1, failed: 0 });
  });

  it('keeps an active PUT reserved through concurrent rotation and removes it after the write finishes', async () => {
    const owner = await account('Rotation during write');
    const put = objects.put.bind(objects);
    const entered = Promise.withResolvers<void>();
    const finish = Promise.withResolvers<void>();
    objects.put = async (key, bytes, type) => {
      entered.resolve();
      await finish.promise;
      return put(key, bytes, type);
    };
    const uploads = service();
    const { grant } = await uploads.issueGrant(owner.id, owner.tokenHash);
    const saved = expect(uploads.saveUpload(grant, 'reference', image)).rejects.toMatchObject(unavailable);
    await entered.promise;
    await owner.users.rotateToken(owner.id);
    now += 3 * minute;
    expect(await service().cleanup()).toEqual({ reclaimed: 0, failed: 0 });
    finish.resolve();
    await saved;
    expect(await service().cleanup()).toEqual({ reclaimed: 1, failed: 0 });
  });

  it('reserves bytes before PUT and only restores capacity after confirmed exact-key reclamation', async () => {
    const owner = await account('Ambiguous put');
    const put = objects.put.bind(objects);
    const read = objects.read.bind(objects);
    const deleteAllVersions = objects.deleteAllVersions.bind(objects);
    const entered = Promise.withResolvers<void>();
    const reportTimeout = Promise.withResolvers<void>();
    let written: { key: string; versionId: string } | undefined;
    objects.put = vi.fn(async (key, bytes, type) => {
      entered.resolve();
      await reportTimeout.promise;
      written = { key, ...(await put(key, bytes, type)) };
      throw new Error('test response lost');
    });
    const reclaim = vi.fn(deleteAllVersions);
    objects.deleteAllVersions = reclaim;
    const uploads = service(image.bytes.length);
    const first = await uploads.issueGrant(owner.id, owner.tokenHash);
    const second = await uploads.issueGrant(owner.id, owner.tokenHash);
    const failing = expect(uploads.saveUpload(first.grant, 'reference', image)).rejects.toMatchObject({
      status: 503,
      expose: true,
    });
    await entered.promise;
    await expect(service(image.bytes.length).saveUpload(second.grant, 'first_frame', image)).rejects.toMatchObject(
      full,
    );
    now += 31_000;
    expect((await service().cleanup()).reclaimed).toBe(0);
    expect(reclaim).not.toHaveBeenCalled();
    reportTimeout.resolve();
    await failing;
    expect(await uploads.isGrantEligible(first.grant)).toBe(false);
    expect(await uploads.isGrantEligible(second.grant)).toBe(true);
    if (!written) throw new Error('Expected the timed-out object to exist');
    await expect(read(written.key, written.versionId, image.bytes.length)).resolves.toEqual(image.bytes);
    now += 2 * minute;
    reclaim.mockRejectedValueOnce(new Error('test deletion temporarily unavailable'));
    expect((await service().cleanup()).failed).toBe(1);
    await expect(service(image.bytes.length).saveUpload(second.grant, 'first_frame', image)).rejects.toMatchObject(
      full,
    );
    now += minute;
    expect((await service().cleanup()).reclaimed).toBe(1);
    await expect(read(written.key, written.versionId, image.bytes.length)).rejects.toMatchObject({ status: 503 });
    objects.put = put;
    await expect(service(image.bytes.length).saveUpload(second.grant, 'first_frame', image)).resolves.toMatchObject({
      role: 'first_frame',
    });
  });

  it('serializes the global byte reservation across concurrent accounts', async () => {
    const first = await account('First quota account');
    const second = await account('Second quota account');
    const a = service(image.bytes.length);
    const b = service(image.bytes.length);
    const aLink = await a.issueGrant(first.id, first.tokenHash);
    const bLink = await b.issueGrant(second.id, second.tokenHash);
    const reserve = () =>
      Promise.allSettled([
        a.saveUpload(aLink.grant, 'reference', image),
        b.saveUpload(bLink.grant, 'reference', image),
      ]);
    let writes: ReturnType<typeof reserve> | undefined;
    const gate = await database.handle.pool.connect();
    try {
      await gate.query('begin');
      // SHARE permits the quota SELECT while blocking INSERT on this table.
      // https://www.postgresql.org/docs/18/explicit-locking.html#LOCKING-TABLES
      await gate.query('lock table uploads in share mode');
      writes = reserve();
      await expect
        .poll(
          async () => {
            const { rows } = await gate.query<{ waiting: number }>(`
              select count(*)::int as waiting
              from pg_locks
              where database = (select oid from pg_database where datname = current_database())
                and not granted
                and (locktype = 'advisory' or (relation = 'uploads'::regclass and mode = 'RowExclusiveLock'))
            `);
            return rows[0]?.waiting;
          },
          { timeout: 5000 },
        )
        .toBe(2);
    } finally {
      // Without the advisory lock both have now read the old usage and are waiting to insert.
      try {
        await gate.query('rollback');
      } finally {
        gate.release();
        await writes;
      }
    }

    const results = await writes;
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.find((result) => result.status === 'rejected')?.reason).toMatchObject(full);
    const { rows } = await database.handle.pool.query('select byte_length from uploads');
    expect(rows).toEqual([{ byte_length: image.bytes.length }]);
  });

  it('expires unclaimed references and reclaims healthy keys despite an earlier transient deletion failure', async () => {
    const owner = await account('Expired uploads');
    const other = await account('Live upload');
    const uploads = service();
    const a = await uploads.issueGrant(owner.id, owner.tokenHash);
    const first = await uploads.saveUpload(a.grant, 'first_frame', image);
    now++;
    const b = await uploads.issueGrant(owner.id, owner.tokenHash);
    const second = await uploads.saveUpload(b.grant, 'last_frame', image);
    const c = await uploads.issueGrant(other.id, other.tokenHash);
    const live = await uploads.saveUpload(c.grant, 'reference', image);
    await uploads.claim(other.id, live.reference, 'live-job');

    now += 60 * minute;
    await expect(uploads.inspect(owner.id, first.reference)).rejects.toMatchObject(unavailable);
    await expect(uploads.claim(owner.id, second.reference, 'late-job')).rejects.toMatchObject(unavailable);
    const reclaim = vi.fn(objects.deleteAllVersions.bind(objects));
    reclaim.mockRejectedValueOnce(new Error('test deletion temporarily unavailable'));
    objects.deleteAllVersions = reclaim;
    expect(await service().cleanup()).toEqual({ reclaimed: 1, failed: 1 });
    await expect(uploads.inspect(owner.id, first.reference)).rejects.toMatchObject(unavailable);
    now += minute;
    expect(await service().cleanup()).toEqual({ reclaimed: 1, failed: 0 });
    await expect(uploads.readClaimed(other.id, live.reference, 'live-job')).resolves.toMatchObject({
      bytes: image.bytes,
    });
  });
});
