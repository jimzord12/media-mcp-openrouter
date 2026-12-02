import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { hashToken, issueSecret } from '../../src/auth/secrets.ts';
import {
  createSettingsAccess,
  csrfTokenFor,
  csrfTokenMatches,
  type SettingsAccess,
} from '../../src/auth/settings-access.ts';
import { runMigrations } from '../../src/db/client.ts';
import { createUserService, type UserService } from '../../src/users/service.ts';
import { createTestDatabase } from './helpers.ts';

const minute = 60_000;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('settings grants and sessions', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let users: UserService;
  let access: SettingsAccess;
  // The access service reads this clock. It runs at real time plus `offsetMs`, so the users
  // service, which stamps token rotations with the real time, shares its timeline.
  let offsetMs = 0;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    users = createUserService(database.handle.db);
    access = createSettingsAccess(database.handle.db, { now: () => new Date(Date.now() + offsetMs) });
  });
  beforeEach(() => {
    offsetMs = 0;
  });
  afterAll(() => database?.drop());

  async function createUser(label: string) {
    const { user, token } = await users.create(label);
    return { id: user.id, label, token };
  }

  async function openSession(userId: string): Promise<string> {
    const redeemed = await access.redeemGrant(await access.issueGrant(userId));
    if (!redeemed) throw new Error('expected the grant to redeem');
    return redeemed.session;
  }

  it('redeems a grant once into a session for its user', async () => {
    const user = await createUser('Redeemer');
    const grant = await access.issueGrant(user.id);
    expect(grant).toMatch(/^mmgr_[A-Za-z0-9_-]{43}$/);

    const redeemed = await access.redeemGrant(grant);
    expect(redeemed).toEqual({ userId: user.id, session: expect.any(String), expiresAt: expect.any(Date) });
    expect(redeemed?.session).toMatch(/^mmss_[A-Za-z0-9_-]{43}$/);
    expect(await access.authenticateSession(redeemed?.session)).toEqual({ userId: user.id, label: 'Redeemer' });

    expect(await access.redeemGrant(grant)).toBeNull();
  });

  it('lets exactly one of two concurrent redeems of a grant win', async () => {
    const user = await createUser('Racer');
    const grant = await access.issueGrant(user.id);
    const results = await Promise.all([access.redeemGrant(grant), access.redeemGrant(grant)]);
    expect(results.filter((result) => result !== null)).toHaveLength(1);
    const sessions = await database.handle.pool.query(
      'select count(*)::int as n from settings_sessions where user_id = $1',
      [user.id],
    );
    expect(sessions.rows[0].n).toBe(1);
  });

  it('refuses a grant after its 10 minutes', async () => {
    const user = await createUser('Late');
    const early = await access.issueGrant(user.id);
    const late = await access.issueGrant(user.id);

    offsetMs = 10 * minute - 1000;
    expect(await access.redeemGrant(early)).not.toBeNull();
    offsetMs = 10 * minute + 1000;
    expect(await access.redeemGrant(late)).toBeNull();
  });

  it('ends a session 30 minutes after it opened', async () => {
    const user = await createUser('Timed');
    const session = await openSession(user.id);

    offsetMs = 30 * minute - 1000;
    expect(await access.authenticateSession(session)).toMatchObject({ userId: user.id });
    offsetMs = 30 * minute + 1000;
    expect(await access.authenticateSession(session)).toBeNull();
  });

  it('kills every open session and unused grant when the user is revoked', async () => {
    const user = await createUser('Revoked');
    const session = await openSession(user.id);
    const grant = await access.issueGrant(user.id);

    await users.revoke(user.id);
    expect(await access.authenticateSession(session)).toBeNull();
    expect(await access.redeemGrant(grant)).toBeNull();
    // Nothing issued afterwards opens anything either.
    expect(await access.redeemGrant(await access.issueGrant(user.id))).toBeNull();
  });

  it('kills open sessions and grants when the MCP token rotates, but not ones issued after', async () => {
    const user = await createUser('Rotated');
    const session = await openSession(user.id);
    const grant = await access.issueGrant(user.id);

    // Rotation is stamped with the same millisecond clock, so step past the issue time.
    await pause(5);
    await users.rotateToken(user.id);
    expect(await access.authenticateSession(session)).toBeNull();
    expect(await access.redeemGrant(grant)).toBeNull();

    const fresh = await openSession(user.id);
    expect(await access.authenticateSession(fresh)).toEqual({ userId: user.id, label: 'Rotated' });
  });

  it("never resolves one user's grant or session to another user", async () => {
    const [ann, ben] = await Promise.all([createUser('Ann'), createUser('Ben')]);
    const annSession = await openSession(ann.id);
    const benGrant = await access.issueGrant(ben.id);
    const benSession = await openSession(ben.id);

    expect(await access.authenticateSession(annSession)).toEqual({ userId: ann.id, label: 'Ann' });
    expect(await access.authenticateSession(benSession)).toEqual({ userId: ben.id, label: 'Ben' });
    expect(await access.redeemGrant(benGrant)).toMatchObject({ userId: ben.id });

    // Revoking Ann leaves Ben untouched.
    await users.revoke(ann.id);
    expect(await access.authenticateSession(annSession)).toBeNull();
    expect(await access.authenticateSession(benSession)).toEqual({ userId: ben.id, label: 'Ben' });
  });

  it('refuses unknown, malformed, empty and cross-kind values', async () => {
    const user = await createUser('Probe');
    const grant = await access.issueGrant(user.id);
    const session = await openSession(user.id);
    const unknownGrant = issueSecret('mmgr_').secret;
    const unknownSession = issueSecret('mmss_').secret;

    for (const value of [undefined, '', 'mmgr_', 'not-a-grant', `${grant}x`, ` ${grant}`, unknownGrant, session]) {
      expect(await access.redeemGrant(value)).toBeNull();
    }
    for (const value of [undefined, '', 'mmss_', `${session}x`, unknownSession, grant, hashToken(session)]) {
      expect(await access.authenticateSession(value)).toBeNull();
    }
    // The probes above did not spend the real grant.
    expect(await access.redeemGrant(grant)).toMatchObject({ userId: user.id });
  });

  it('stores grants and sessions only as hashes', async () => {
    const user = await createUser('Hashed');
    const grant = await access.issueGrant(user.id);
    const unused = await access.issueGrant(user.id);
    const redeemed = await access.redeemGrant(grant);
    const session = redeemed?.session as string;

    const grants = await database.handle.pool.query('select * from settings_grants where user_id = $1', [user.id]);
    const sessions = await database.handle.pool.query('select * from settings_sessions where user_id = $1', [user.id]);
    const stored = JSON.stringify([grants.rows, sessions.rows]);
    for (const secret of [grant, unused, session]) {
      expect(stored).not.toContain(secret);
      expect(stored).not.toContain(secret.slice(5));
    }
    expect(new Set(grants.rows.map((row) => row.token_hash))).toEqual(new Set([hashToken(grant), hashToken(unused)]));
    expect(sessions.rows.map((row) => row.token_hash)).toEqual([hashToken(session)]);
  });

  it('removes a user’s expired grants and sessions when a new one is issued', async () => {
    const [owner, other] = await Promise.all([createUser('Tidy'), createUser('Bystander')]);
    await openSession(owner.id);
    await access.issueGrant(owner.id);
    await openSession(other.id);
    await access.issueGrant(other.id);

    offsetMs = 31 * minute;
    await openSession(owner.id);
    const count = async (table: string, userId: string) =>
      (await database.handle.pool.query(`select count(*)::int as n from ${table} where user_id = $1`, [userId])).rows[0]
        .n;
    // Only the new grant, now used, and its session remain for the owner. The bystander is untouched:
    // its used grant went when its second grant was issued, and its expired rows stay until its next one.
    expect(await count('settings_grants', owner.id)).toBe(1);
    expect(await count('settings_sessions', owner.id)).toBe(1);
    expect(await count('settings_grants', other.id)).toBe(1);
    expect(await count('settings_sessions', other.id)).toBe(1);
  });

  it('derives a CSRF token that matches its own session and no other', async () => {
    const user = await createUser('Forms');
    const [first, second] = [await openSession(user.id), await openSession(user.id)];
    const token = csrfTokenFor(first);

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(csrfTokenFor(first)).toBe(token);
    expect(token).not.toContain(first.slice(5));
    expect(csrfTokenMatches(first, token)).toBe(true);
    expect(csrfTokenMatches(second, token)).toBe(false);
    expect(csrfTokenMatches(first, csrfTokenFor(second))).toBe(false);
    expect(csrfTokenMatches(first, '')).toBe(false);
    expect(csrfTokenMatches(first, `${token}x`)).toBe(false);
  });
});
