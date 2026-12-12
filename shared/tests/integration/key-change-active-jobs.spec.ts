import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSettingsAccess } from '../../src/auth/settings-access.ts';
import { loadConfig } from '../../src/config.ts';
import { connectDatabase, type Database, runMigrations } from '../../src/db/client.ts';
import { pgErrorCode } from '../../src/db/errors.ts';
import { type NewVideoJob, videoJobs } from '../../src/db/schema.ts';
import { createFakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import * as keyStoreModule from '../../src/openrouter/key-store.ts';
import { createKeyStore, type KeyStatus } from '../../src/openrouter/key-store.ts';
import { createService } from '../../src/service.ts';
import { createUserService } from '../../src/users/service.ts';
import { hasActiveVideoJobs } from '../../src/videos/active-jobs.ts';
import { createVideoJobService, type VideoJobReservationResult } from '../../src/videos/video-jobs.ts';
import { encryptionSecret, required } from '../support/config.ts';
import { captureLog } from '../support/log.ts';
import { hiddenField, secureOrigin, settingsCookie } from '../support/settings.ts';
import {
  activeJobsRefusal,
  createLockBarrier,
  createUserWithKey,
  createVideoUser,
  expectRefusal,
  seedVideoJob,
  syntheticOpenRouterKey,
  textReservation,
  videoJobRefusals,
  videoKeyStore,
  videoUploads,
  waitForArrivals,
} from '../support/video-jobs.ts';
import { createTestDatabase, testConnectionConfig } from './helpers.ts';

// A key change is refused while the user has a video job that is active at the key store's clock, whatever the
// change and whatever the job's provider. A reservation and a key change of one user meet on the `users` row lock,
// so whichever takes it first decides what the other sees. No row here is ever completed: a seeded job stays as
// seeded, and only the clock decides whether it is still active.

/** The key store's clock in every case that does not move it. */
const clock = new Date('2026-03-01T12:00:00.000Z');
const at = (offsetMs: number) => new Date(clock.getTime() + offsetMs);
const hour = 3_600_000;

/** A synthetic key other than the one `createUserWithKey` stores. It is stored encrypted and never sent anywhere. */
const otherKey = `sk-or-v1-other${'1'.repeat(48)}`;

const staleRevisionRefusal = {
  code: 'stale_revision',
  status: 409,
  expose: true,
  message: 'The OpenRouter key changed since this form was loaded',
} as const;

type ChangeKind = 'set' | 'replace' | 'clear';

/** A user ready for a change of `kind`: no key for a set, a stored key otherwise. */
async function userFor(db: Database, kind: ChangeKind): Promise<{ userId: string; revision: string }> {
  if (kind === 'set') return { userId: await createVideoUser(db), revision: 'initial' };
  const { userId, keyRevision } = await createUserWithKey(db);
  return { userId, revision: keyRevision };
}

/** The key a change of `kind` sends: a key for a set or a replace, null for a clear. */
const keyFor = (kind: ChangeKind) => (kind === 'clear' ? null : otherKey);

/** The user's video jobs, so a test can show that the key change left them as seeded. */
async function jobsOf(db: Database, userId: string) {
  return db.select().from(videoJobs).where(eq(videoJobs.userId, userId));
}

describe('a key change while the user has video jobs', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let db: Database;

  beforeAll(async () => {
    database = await createTestDatabase();
    db = database.handle.db;
    await runMigrations(db);
  });
  afterAll(() => database?.drop());

  /** Asserts that the change is refused as `expected` and the key status is as it was before it. */
  async function expectRefusedChange(
    userId: string,
    attempt: () => Promise<KeyStatus>,
    expected: typeof activeJobsRefusal | typeof staleRevisionRefusal,
  ) {
    const store = videoKeyStore(db);
    const before = await store.status(userId);
    await expectRefusal(attempt(), expected);
    expect(await store.status(userId)).toEqual(before);
  }

  /** Asserts that the change is applied under a new revision, which `status` then shows. */
  async function expectAppliedChange(
    userId: string,
    kind: ChangeKind,
    attempt: () => Promise<KeyStatus>,
  ): Promise<KeyStatus> {
    const before = await videoKeyStore(db).status(userId);
    const after = await attempt();
    expect(after.revision).not.toBe(before.revision);
    expect(after).toEqual(
      kind === 'clear'
        ? { configured: false, lastFour: null, revision: after.revision }
        : { configured: true, lastFour: otherKey.slice(-4), revision: after.revision },
    );
    expect(await videoKeyStore(db).status(userId)).toEqual(after);
    return after;
  }

  describe('which jobs block it, at the key store clock', () => {
    const cases: {
      name: string;
      kind: ChangeKind;
      jobs: Omit<Partial<NewVideoJob>, 'userId'>[];
      refused: boolean;
    }[] = [
      {
        name: 'a fake reserved job created now',
        kind: 'set',
        jobs: [{ status: 'reserved', createdAt: clock }],
        refused: true,
      },
      {
        name: 'a fake submitted job submitted 4.9 s ago',
        kind: 'replace',
        jobs: [{ status: 'submitted', createdAt: at(-4_900), submittedAt: at(-4_900) }],
        refused: true,
      },
      {
        name: 'a fake submit_unknown job created an hour ago',
        kind: 'clear',
        jobs: [{ status: 'submit_unknown', createdAt: at(-hour) }],
        refused: true,
      },
      {
        name: 'an openrouter reserved job created an hour ago',
        kind: 'clear',
        jobs: [{ provider: 'openrouter', status: 'reserved', createdAt: at(-hour) }],
        refused: true,
      },
      {
        name: 'an openrouter submitted job submitted an hour ago',
        kind: 'set',
        jobs: [{ provider: 'openrouter', status: 'submitted', createdAt: at(-hour), submittedAt: at(-hour) }],
        refused: true,
      },
      {
        name: 'an openrouter submit_unknown job created an hour ago',
        kind: 'replace',
        jobs: [{ provider: 'openrouter', status: 'submit_unknown', createdAt: at(-hour) }],
        refused: true,
      },
      {
        name: 'a fake submitted job submitted 5.0 s ago',
        kind: 'replace',
        jobs: [{ status: 'submitted', createdAt: at(-5_000), submittedAt: at(-5_000) }],
        refused: false,
      },
      {
        name: 'a fake reserved job created 60.1 s ago',
        kind: 'clear',
        jobs: [{ status: 'reserved', createdAt: at(-60_100) }],
        refused: false,
      },
      {
        name: 'a rejected and a completed fake job created now',
        kind: 'set',
        jobs: [
          { status: 'rejected', createdAt: clock },
          { status: 'completed', createdAt: clock },
        ],
        refused: false,
      },
    ];

    it.each(cases)(
      'a $kind while the user has $name is refused as active: $refused',
      async ({ kind, jobs, refused }) => {
        const { userId, revision } = await userFor(db, kind);
        for (const job of jobs) await seedVideoJob(db, { ...job, userId });
        const seeded = await jobsOf(db, userId);
        const store = videoKeyStore(db, { now: () => clock });
        const attempt = () => store.change(userId, revision, keyFor(kind));

        if (refused) await expectRefusedChange(userId, attempt, activeJobsRefusal);
        else await expectAppliedChange(userId, kind, attempt);
        expect(await jobsOf(db, userId)).toEqual(seeded);
      },
    );

    it('applies a replace when only another user has an active job', async () => {
      const { userId, revision } = await userFor(db, 'replace');
      const other = await createVideoUser(db);
      await seedVideoJob(db, { userId: other, status: 'reserved', createdAt: clock });
      const store = videoKeyStore(db, { now: () => clock });

      await expectAppliedChange(userId, 'replace', () => store.change(userId, revision, otherKey));
    });

    it('reads the clock at each change: refused at 4.9 s after a fake submission, applied at 5.0 s', async () => {
      const submittedAt = new Date('2026-04-01T08:00:00.000Z');
      const { userId, revision } = await userFor(db, 'replace');
      await seedVideoJob(db, { userId, status: 'submitted', createdAt: submittedAt, submittedAt });
      let now = new Date(submittedAt.getTime() + 4_900);
      const store = videoKeyStore(db, { now: () => now });

      await expectRefusedChange(userId, () => store.change(userId, revision, otherKey), activeJobsRefusal);
      now = new Date(submittedAt.getTime() + 5_000);
      await expectAppliedChange(userId, 'replace', () => store.change(userId, revision, otherKey));
    });

    it('refuses a stale revision as stale before it looks at the active jobs', async () => {
      const { userId } = await userFor(db, 'replace');
      await seedVideoJob(db, { userId, status: 'reserved', createdAt: clock });
      const store = videoKeyStore(db, { now: () => clock });

      await expectRefusedChange(userId, () => store.change(userId, randomUUID(), otherKey), staleRevisionRefusal);
    });
  });

  describe('hasActiveVideoJobs', () => {
    it('reads the clock once per call and answers whether the user has a job active then', async () => {
      const userId = await createVideoUser(db);
      let reads = 0;
      let now = clock;
      const hasActive = hasActiveVideoJobs(() => {
        reads += 1;
        return now;
      });
      await seedVideoJob(db, { userId, status: 'reserved', createdAt: clock });

      expect(await db.transaction((tx) => hasActive(tx, userId))).toBe(true);
      expect(reads).toBe(1);
      now = at(60_001);
      expect(await db.transaction((tx) => hasActive(tx, userId))).toBe(false);
      expect(reads).toBe(2);
      expect(await db.transaction((tx) => hasActive(tx, randomUUID()))).toBe(false);
      expect(reads).toBe(3);
    });

    it('takes no row lock and writes nothing', async () => {
      const userId = await createVideoUser(db);
      const job = await seedVideoJob(db, { userId, status: 'reserved', createdAt: clock });
      const seeded = await jobsOf(db, userId);
      const hasActive = hasActiveVideoJobs(() => clock);

      await db.transaction(async (tx) => {
        expect(await hasActive(tx, userId)).toBe(true);
        // Another session takes both rows at once while the query's transaction is still open.
        const other = await database.handle.pool.connect();
        try {
          await other.query('begin');
          await other.query('select id from users where id = $1 for update nowait', [userId]);
          await other.query('select id from video_jobs where id = $1 for update nowait', [job.id]);
          const advisory = await other.query<{ held: number }>(
            "select count(*)::int as held from pg_locks where locktype = 'advisory'",
          );
          expect(advisory.rows[0]?.held).toBe(0);
          await other.query('rollback');
        } finally {
          other.release();
        }
      });
      expect(await jobsOf(db, userId)).toEqual(seeded);
    });
  });

  describe("the key change's afterUserLock hook", () => {
    /** A key store at `clock` whose hook records every call. */
    function recordingStore() {
      const calls: { userId: string }[] = [];
      const store = videoKeyStore(db, {
        now: () => clock,
        hooks: {
          afterUserLock: async (context) => {
            calls.push(context);
          },
        },
      });
      return { store, calls };
    }

    it('is called once with the user ID for an active user', async () => {
      const { userId, keyRevision } = await createUserWithKey(db);
      const { store, calls } = recordingStore();

      await expectAppliedChange(userId, 'replace', () => store.change(userId, keyRevision, otherKey));
      expect(calls).toEqual([{ userId }]);
    });

    it('is called once also when the change is then refused as stale', async () => {
      const { userId } = await createUserWithKey(db);
      const { store, calls } = recordingStore();

      await expectRefusedChange(userId, () => store.change(userId, randomUUID(), otherKey), staleRevisionRefusal);
      expect(calls).toEqual([{ userId }]);
    });

    it('is not called for a revoked user, who is refused as unauthorized', async () => {
      const { userId, keyRevision } = await createUserWithKey(db);
      await createUserService(db).revoke(userId);
      const { store, calls } = recordingStore();

      await expectRefusal(store.change(userId, keyRevision, otherKey), videoJobRefusals.unauthorized);
      expect(calls).toEqual([]);
    });

    it('is not called for an unknown user ID, which is refused as unauthorized', async () => {
      const { store, calls } = recordingStore();

      await expectRefusal(store.change(randomUUID(), 'initial', otherKey), videoJobRefusals.unauthorized);
      expect(calls).toEqual([]);
    });

    it('is not called by status, readCurrent or readForJob', async () => {
      const { userId, keyRevision } = await createUserWithKey(db);
      const { store, calls } = recordingStore();

      expect(await store.status(userId)).toMatchObject({ revision: keyRevision, configured: true });
      expect(await store.readCurrent(userId)).toEqual({ revision: keyRevision, apiKey: syntheticOpenRouterKey });
      expect(await store.readForJob(userId, keyRevision)).toBe(syntheticOpenRouterKey);
      expect(calls).toEqual([]);
    });

    it('rolls the change back and rejects it with its own error when it rejects', async () => {
      const { userId, keyRevision } = await createUserWithKey(db);
      const failure = new Error('hook failed');
      const store = videoKeyStore(db, {
        now: () => clock,
        hooks: {
          afterUserLock: async () => {
            throw failure;
          },
        },
      });
      const before = await store.status(userId);

      await expect(store.change(userId, keyRevision, otherKey)).rejects.toBe(failure);
      expect(await store.status(userId)).toEqual(before);
    });

    it('runs before the revision is read, so a revision moved during it makes the change stale', async () => {
      const { userId, keyRevision } = await createUserWithKey(db);
      const moved = randomUUID();
      const store = videoKeyStore(db, {
        now: () => clock,
        hooks: {
          afterUserLock: async () => {
            // On another connection, which commits at once: the key row is not locked by the change.
            await database.handle.pool.query('update openrouter_keys set revision = $1 where user_id = $2', [
              moved,
              userId,
            ]);
          },
        },
      });

      await expectRefusal(store.change(userId, keyRevision, otherKey), staleRevisionRefusal);
      expect((await store.status(userId)).revision).toBe(moved);
    });
  });

  it('takes no advisory lock before it checks the active jobs', async () => {
    const { userId, keyRevision } = await createUserWithKey(db);
    const held: number[] = [];
    const store = createKeyStore(db, {
      encryptionSecret,
      hasActiveJobs: async (tx) => {
        const result = await tx.execute<{ held: number }>(
          sql`select count(*)::int as held from pg_locks where locktype = 'advisory'`,
        );
        held.push(result.rows[0]?.held ?? -1);
        return false;
      },
    });

    await expectAppliedChange(userId, 'replace', () => store.change(userId, keyRevision, otherKey));
    expect(held).toEqual([0]);
  });

  it('no longer exports noActiveJobs from the key store', () => {
    expect(Object.keys(keyStoreModule)).not.toContain('noActiveJobs');
  });

  /** Clears the user's key through `app`'s settings page, as a browser would, and returns the clear's response. */
  async function clearThroughSettingsPage(
    app: Awaited<ReturnType<typeof createService>>['app'],
    userId: string,
  ): Promise<Response> {
    const grant = await createSettingsAccess(db).issueGrant(userId);
    const opened = await app.request(`${secureOrigin}/settings/open`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', origin: secureOrigin },
      body: new URLSearchParams({ grant }).toString(),
    });
    const session = new RegExp(`^${settingsCookie}=([^;]+);`).exec(opened.headers.get('set-cookie') ?? '')?.[1];
    expect(session).toBeDefined();
    const cookie = `${settingsCookie}=${session}`;
    const form = await (await app.request(`${secureOrigin}/settings?action=clear`, { headers: { cookie } })).text();
    const fields = { revision: hiddenField(form, 'revision') ?? '', csrf: hiddenField(form, 'csrf') ?? '' };

    return app.request(`${secureOrigin}/settings?action=clear`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', origin: secureOrigin, cookie },
      body: new URLSearchParams(fields).toString(),
    });
  }

  it("refuses a change through the service's settings page while the user has an active fake job", async () => {
    const service = await createService(loadConfig(required), {
      logger: captureLog().logger,
      database: database.handle,
    });
    try {
      const { userId } = await createUserWithKey(db);
      // Created now by the real clock, which is the one the service's key store reads.
      await seedVideoJob(db, { userId, status: 'reserved' });
      const before = await videoKeyStore(db).status(userId);

      const cleared = await clearThroughSettingsPage(service.app, userId);
      expect(cleared.status).toBe(409);
      expect(await cleared.text()).toContain('A video is still in progress');
      expect(await videoKeyStore(db).status(userId)).toEqual(before);
    } finally {
      await service.app.closeMcp();
    }
  });

  it("judges the user's jobs active at the clock the service is given, not the real one", async () => {
    // Years before the real clock: a fake job submitted 1 s before it is active at this clock and at no later one.
    const serviceClock = new Date('2020-01-01T00:00:00.000Z');
    const service = await createService(loadConfig(required), {
      logger: captureLog().logger,
      database: database.handle,
      now: () => serviceClock,
    });
    try {
      const { userId } = await createUserWithKey(db);
      await seedVideoJob(db, {
        userId,
        status: 'submitted',
        createdAt: new Date(serviceClock.getTime() - 2_000),
        submittedAt: new Date(serviceClock.getTime() - 1_000),
      });
      const before = await videoKeyStore(db).status(userId);

      const cleared = await clearThroughSettingsPage(service.app, userId);
      expect(cleared.status).toBe(409);
      expect(await cleared.text()).toContain('A video is still in progress');
      expect(await videoKeyStore(db).status(userId)).toEqual(before);
    } finally {
      await service.app.closeMcp();
    }
  });
});

describe('the isolation level of a key change', () => {
  it('runs at read committed even when the database default is repeatable read', async () => {
    const database = await createTestDatabase();
    try {
      await runMigrations(database.handle.db);
      const name = new URL(database.url).pathname.slice(1);
      await database.handle.pool.query(`alter database ${name} set default_transaction_isolation to 'repeatable read'`);
      // A new pool, so its sessions start with the database's new default.
      const handle = connectDatabase(testConnectionConfig(database.url, 2));
      try {
        const levels: string[] = [];
        const probe = await handle.pool.query<{ transaction_isolation: string }>('show transaction_isolation');
        expect(probe.rows[0]?.transaction_isolation).toBe('repeatable read');
        const { userId, keyRevision } = await createUserWithKey(database.handle.db);
        const store = createKeyStore(handle.db, {
          encryptionSecret,
          hasActiveJobs: async (tx) => {
            const result = await tx.execute<{ transaction_isolation: string }>(sql`show transaction_isolation`);
            levels.push(result.rows[0]?.transaction_isolation ?? '');
            return false;
          },
        });

        await store.change(userId, keyRevision, otherKey);
        expect(levels).toEqual(['read committed']);
      } finally {
        await handle.close();
      }
    } finally {
      await database.drop();
    }
  });
});

describe('a reservation and a key change of one user at once', () => {
  /** What a rejected side carries, for the deadlock check: never SQLSTATE 40P01. */
  function expectNoDeadlock(...settled: PromiseSettledResult<unknown>[]) {
    for (const result of settled) {
      if (result.status === 'rejected') expect(pgErrorCode(result.reason)).not.toBe('40P01');
    }
  }

  interface ForcedOrderOutcome {
    r0: string;
    reservation: PromiseSettledResult<VideoJobReservationResult>;
    keyChange: PromiseSettledResult<KeyStatus>;
    current: KeyStatus;
  }

  /**
   * Holds `held` at its afterUserLock hook, starts the other side once it has arrived, and settles both. The other
   * side has no hook, so it is the one that meets the `users` row lock; the barrier opens when it waits there.
   * `expectOrder` checks what the order decides; then what holds in either order is checked.
   */
  async function runForcedOrder(
    held: 'reservation' | 'change',
    expectOrder: (outcome: ForcedOrderOutcome) => Promise<void>,
  ): Promise<void> {
    const database = await createTestDatabase();
    try {
      const db = database.handle.db;
      await runMigrations(db);
      const { userId, keyRevision: r0 } = await createUserWithKey(db);
      const now = () => clock;
      const barrier = await createLockBarrier(database.url, 2);
      try {
        const jobs = createVideoJobService(db, {
          config: loadConfig(required),
          now,
          openRouter: createFakeOpenRouterClient(),
          keyStore: videoKeyStore(db),
          uploads: videoUploads(db),
          ...(held === 'reservation' ? { hooks: { afterUserLock: barrier.arrive } } : {}),
        });
        const keys = videoKeyStore(db, {
          now,
          ...(held === 'change' ? { hooks: { afterUserLock: barrier.arrive } } : {}),
        });
        const reserve = () => jobs.reserve(textReservation(userId, 'forced-order'));
        const change = () => keys.change(userId, r0, otherKey);

        let reserved: Promise<VideoJobReservationResult>;
        let changed: Promise<KeyStatus>;
        if (held === 'reservation') {
          reserved = reserve();
          // A failure here must not leave the held side's rejection unhandled; allSettled still sees it.
          reserved.catch(() => {});
          await waitForArrivals(barrier, 1);
          changed = change();
        } else {
          changed = change();
          changed.catch(() => {});
          await waitForArrivals(barrier, 1);
          reserved = reserve();
        }
        const [reservation, keyChange] = await Promise.allSettled([reserved, changed]);
        expectNoDeadlock(reservation, keyChange);

        const current = await keys.status(userId);
        await expectOrder({ r0, reservation, keyChange, current });

        // Never a job under a revision that no longer exists.
        const rows = await db.select().from(videoJobs).where(eq(videoJobs.userId, userId));
        expect(rows).toHaveLength(1);
        expect(rows[0]?.keyRevision).toBe(current.revision);
        expect(await keys.readForJob(userId, rows[0]?.keyRevision ?? '')).not.toBeNull();
      } finally {
        await barrier.close();
      }
    } finally {
      await database.drop();
    }
  }

  it('refuses the key change when the reservation holds the user row first', async () => {
    await runForcedOrder('reservation', async ({ r0, reservation, keyChange, current }) => {
      expect(keyChange.status).toBe('rejected');
      if (keyChange.status === 'rejected') await expectRefusal(Promise.reject(keyChange.reason), activeJobsRefusal);
      expect(current.revision).toBe(r0);
      expect(reservation.status).toBe('fulfilled');
      if (reservation.status === 'fulfilled') {
        expect(reservation.value.outcome).toBe('reserved');
        expect(reservation.value.job.keyRevision).toBe(r0);
      }
    });
  });

  it('reserves under the new revision when the key change holds the user row first', async () => {
    await runForcedOrder('change', async ({ r0, reservation, keyChange, current }) => {
      // A rejection shows its reason.
      expect(keyChange.status === 'rejected' ? String(keyChange.reason) : 'fulfilled').toBe('fulfilled');
      const r1 = keyChange.status === 'fulfilled' ? keyChange.value.revision : null;
      expect(r1).not.toBe(r0);
      expect(current.revision).toBe(r1);
      expect(reservation.status).toBe('fulfilled');
      if (reservation.status === 'fulfilled') {
        expect(reservation.value.outcome).toBe('reserved');
        expect(reservation.value.job.keyRevision).toBe(r1);
      }
    });
  });
});
