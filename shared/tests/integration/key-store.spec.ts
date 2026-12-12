import { randomBytes, randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { AppError } from '../../src/errors.ts';
import { createKeyStore, type HasActiveJobs, type KeyStore } from '../../src/openrouter/key-store.ts';
import { createUserService, type UserService } from '../../src/users/service.ts';
import { hasActiveVideoJobs } from '../../src/videos/active-jobs.ts';
import { createTestDatabase } from './helpers.ts';

const syntheticKey = (letter: string) => `sk-or-v1-${letter.repeat(64)}`;

describe('OpenRouter key store', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let users: UserService;
  let store: KeyStore;
  const encryptionSecret = randomBytes(32).toString('base64');

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    users = createUserService(database.handle.db);
    store = createKeyStore(database.handle.db, {
      encryptionSecret,
      hasActiveJobs: hasActiveVideoJobs(() => new Date()),
    });
  });
  afterAll(() => database?.drop());

  async function createUser(label: string): Promise<string> {
    return (await users.create(label)).user.id;
  }

  async function rowOf(userId: string): Promise<Record<string, unknown> | undefined> {
    const result = await database.handle.pool.query('select * from openrouter_keys where user_id = $1', [userId]);
    return result.rows[0];
  }

  /** Asserts a decryption failure that is internal, unexposed and free of key material. */
  async function expectUnreadable(attempt: Promise<unknown>, ...keys: string[]): Promise<void> {
    const failure = await attempt.then(
      () => undefined,
      (error: unknown) => error,
    );
    expect(failure).toBeInstanceOf(AppError);
    expect(failure).toMatchObject({ code: 'internal', expose: false });
    const error = failure as AppError;
    const text = `${error.message} ${error.stack} ${JSON.stringify(error)} ${String(error.cause)}`;
    for (const key of [...keys, encryptionSecret]) expect(text).not.toContain(key);
  }

  const stale = { code: 'stale_revision', status: 409, expose: true };
  const busy = { code: 'active_jobs', status: 409, expose: true };

  it('reports a user who never set a key as not configured at the initial revision', async () => {
    const userId = await createUser('Never set');
    expect(await store.status(userId)).toEqual({ configured: false, lastFour: null, revision: 'initial' });
    expect(await store.readCurrent(userId)).toBeNull();
    expect(await rowOf(userId)).toBeUndefined();
  });

  it('stores a key encrypted and reads it back for its owner', async () => {
    const userId = await createUser('Setter');
    const apiKey = syntheticKey('s');
    const status = await store.change(userId, 'initial', apiKey);
    expect(status).toEqual({ configured: true, lastFour: 'ssss', revision: expect.any(String) });
    expect(status.revision).not.toBe('initial');
    expect(await store.status(userId)).toEqual(status);

    const row = await rowOf(userId);
    expect(row).toMatchObject({ revision: status.revision, last_four: 'ssss' });
    expect(JSON.stringify(row)).not.toContain(apiKey.slice(-12));
    expect(Buffer.from(row?.ciphertext as string, 'base64').includes(Buffer.from(apiKey))).toBe(false);
    expect(Buffer.from(row?.iv as string, 'base64')).toHaveLength(12);

    expect(await store.readCurrent(userId)).toEqual({ revision: status.revision, apiKey });
  });

  it('refuses a first set from a form that already expected a key', async () => {
    const userId = await createUser('Early');
    await expect(store.change(userId, randomUUID(), syntheticKey('e'))).rejects.toMatchObject(stale);
    expect(await rowOf(userId)).toBeUndefined();
  });

  it('replaces a key at the current revision and refuses a stale form without changing anything', async () => {
    const userId = await createUser('Replacer');
    const first = await store.change(userId, 'initial', syntheticKey('f'));
    const second = await store.change(userId, first.revision, syntheticKey('g'));
    expect(second).toMatchObject({ configured: true, lastFour: 'gggg' });
    expect(second.revision).not.toBe(first.revision);

    const before = await rowOf(userId);
    await expect(store.change(userId, first.revision, syntheticKey('h'))).rejects.toMatchObject(stale);
    await expect(store.change(userId, 'initial', null)).rejects.toMatchObject(stale);
    expect(await rowOf(userId)).toEqual(before);
    expect(await store.readCurrent(userId)).toEqual({ revision: second.revision, apiKey: syntheticKey('g') });
  });

  it('clears a key by keeping its row with null key columns and a new revision', async () => {
    const userId = await createUser('Clearer');
    const set = await store.change(userId, 'initial', syntheticKey('c'));
    const cleared = await store.change(userId, set.revision, null);
    expect(cleared).toEqual({ configured: false, lastFour: null, revision: expect.any(String) });
    expect(cleared.revision).not.toBe(set.revision);
    expect(await store.status(userId)).toEqual(cleared);
    expect(await rowOf(userId)).toMatchObject({
      revision: cleared.revision,
      ciphertext: null,
      iv: null,
      last_four: null,
    });
    expect(await store.readCurrent(userId)).toBeNull();
    expect(await store.readForJob(userId, cleared.revision)).toBeNull();
    expect(await store.readForJob(userId, set.revision)).toBeNull();

    // A stale form from before the clear cannot bring a key back.
    await expect(store.change(userId, set.revision, syntheticKey('d'))).rejects.toMatchObject(stale);
    await expect(store.change(userId, 'initial', syntheticKey('d'))).rejects.toMatchObject(stale);
  });

  it('refuses every change while the user has active jobs, and asks about that user inside the transaction', async () => {
    const userId = await createUser('Busy');
    let active = false;
    const asked: string[] = [];
    const hasActiveJobs: HasActiveJobs = async (tx, id) => {
      asked.push(id);
      // The check runs on the live transaction that holds the user's row lock.
      await tx.execute(sql`select 1`);
      return active;
    };
    const guarded = createKeyStore(database.handle.db, { encryptionSecret, hasActiveJobs });

    active = true;
    await expect(guarded.change(userId, 'initial', syntheticKey('b'))).rejects.toMatchObject(busy);
    expect(await rowOf(userId)).toBeUndefined();

    active = false;
    const set = await guarded.change(userId, 'initial', syntheticKey('b'));
    const before = await rowOf(userId);

    active = true;
    await expect(guarded.change(userId, set.revision, syntheticKey('x'))).rejects.toMatchObject(busy);
    await expect(guarded.change(userId, set.revision, null)).rejects.toMatchObject(busy);
    expect(await rowOf(userId)).toEqual(before);
    expect(await guarded.readCurrent(userId)).toEqual({ revision: set.revision, apiKey: syntheticKey('b') });
    expect(asked).toEqual([userId, userId, userId, userId]);
  });

  it('refuses changes for revoked and unknown users but still serves an accepted job its key', async () => {
    const userId = await createUser('Revoked');
    const apiKey = syntheticKey('r');
    const set = await store.change(userId, 'initial', apiKey);
    await users.revoke(userId);

    const unauthorized = { code: 'unauthorized', status: 401, expose: true };
    await expect(store.change(userId, set.revision, syntheticKey('z'))).rejects.toMatchObject(unauthorized);
    await expect(store.change(userId, set.revision, null)).rejects.toMatchObject(unauthorized);
    await expect(store.change(randomUUID(), 'initial', syntheticKey('z'))).rejects.toMatchObject(unauthorized);
    expect(await store.readCurrent(userId)).toEqual({ revision: set.revision, apiKey });

    expect(await store.readForJob(userId, set.revision)).toBe(apiKey);
    expect(await store.readForJob(userId, randomUUID())).toBeNull();
    expect(await store.readForJob(userId, 'initial')).toBeNull();
  });

  it("keeps each user's key isolated, even when one user's stored row is copied into another's", async () => {
    const [ann, ben] = await Promise.all([createUser('Ann'), createUser('Ben')]);
    const annKey = syntheticKey('a');
    const benKey = syntheticKey('n');
    const annSet = await store.change(ann, 'initial', annKey);
    const benSet = await store.change(ben, 'initial', benKey);
    const benRow = await rowOf(ben);

    const annReplaced = await store.change(ann, annSet.revision, syntheticKey('m'));
    await store.change(ann, annReplaced.revision, null);
    expect(await rowOf(ben)).toEqual(benRow);
    expect(await store.readCurrent(ben)).toEqual({ revision: benSet.revision, apiKey: benKey });
    // Another user's revision does not open a job read either.
    expect(await store.readForJob(ann, benSet.revision)).toBeNull();

    // Ben's sealed key under Ann's ID fails authentication, with or without Ben's revision.
    await database.handle.pool.query(
      'update openrouter_keys set ciphertext = $2, iv = $3, last_four = $4 where user_id = $1',
      [ann, benRow?.ciphertext, benRow?.iv, benRow?.last_four],
    );
    const annRevision = (await store.status(ann)).revision;
    await expectUnreadable(store.readCurrent(ann), benKey, annKey);
    await expectUnreadable(store.readForJob(ann, annRevision), benKey, annKey);

    await database.handle.pool.query('update openrouter_keys set revision = $2 where user_id = $1', [
      ann,
      benSet.revision,
    ]);
    await expectUnreadable(store.readCurrent(ann), benKey, annKey);
    await expectUnreadable(store.readForJob(ann, benSet.revision), benKey, annKey);
    expect(await store.readCurrent(ben)).toEqual({ revision: benSet.revision, apiKey: benKey });
  });

  it('fails closed when the encryption secret changes', async () => {
    const userId = await createUser('Rekeyed');
    const apiKey = syntheticKey('k');
    const set = await store.change(userId, 'initial', apiKey);
    const other = createKeyStore(database.handle.db, {
      encryptionSecret: randomBytes(32).toString('base64'),
      hasActiveJobs: hasActiveVideoJobs(() => new Date()),
    });

    expect(await other.status(userId)).toEqual(set);
    await expectUnreadable(other.readCurrent(userId), apiKey);
    await expectUnreadable(other.readForJob(userId, set.revision), apiKey);
  });

  it('refuses to start with a secret that is not 32 bytes', () => {
    const short = randomBytes(31).toString('base64');
    expect(() =>
      createKeyStore(database.handle.db, {
        encryptionSecret: short,
        hasActiveJobs: hasActiveVideoJobs(() => new Date()),
      }),
    ).toThrow(AppError);
  });

  it('lets exactly one of two concurrent changes from the same form win', async () => {
    const userId = await createUser('Racer');
    const set = await store.change(userId, 'initial', syntheticKey('p'));
    // Both calls are in flight together; the user row lock serializes them.
    const slow: HasActiveJobs = async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
      return false;
    };
    const racing = createKeyStore(database.handle.db, { encryptionSecret, hasActiveJobs: slow });

    const results = await Promise.allSettled([
      racing.change(userId, set.revision, syntheticKey('t')),
      racing.change(userId, set.revision, syntheticKey('u')),
    ]);
    const won = results.filter((result) => result.status === 'fulfilled');
    const lost = results.filter((result) => result.status === 'rejected');
    expect(won).toHaveLength(1);
    expect(lost).toHaveLength(1);
    expect(lost[0]?.reason).toMatchObject(stale);

    const winner = won[0]?.value;
    const current = await store.readCurrent(userId);
    expect(current?.revision).toBe(winner?.revision);
    expect(current?.apiKey.slice(-4)).toBe(winner?.lastFour);
  });
});
