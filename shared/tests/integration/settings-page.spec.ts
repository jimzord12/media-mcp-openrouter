import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { AppDependencies } from '../../src/app.ts';
import { createSettingsAccess, csrfTokenFor, type SettingsAccess } from '../../src/auth/settings-access.ts';
import { runMigrations } from '../../src/db/client.ts';
import { createFakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import { createKeyStore, type KeyStore, noActiveJobs } from '../../src/openrouter/key-store.ts';
import { createUserService, type UserService } from '../../src/users/service.ts';
import { adminToken, buildTestApp, type TestApp } from '../support/app.ts';
import type { CapturedLog } from '../support/log.ts';
import { connectClient } from '../support/mcp.ts';
import { createTestDatabase } from './helpers.ts';

const origin = 'https://media.example.test';
const cookieName = '__Host-mmcp_settings';
const minute = 60_000;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const pagePolicy =
  "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

describe('OpenRouter settings pages', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let users: UserService;
  let keyStore: KeyStore;
  let settingsAccess: SettingsAccess;
  let app: TestApp;
  let log: CapturedLog;
  const encryptionSecret = randomBytes(32).toString('base64');
  // The settings clock runs at real time plus this offset, so grants and sessions can be aged.
  let offsetMs = 0;
  // Every key, grant and session the file handles, and everything the service sent back.
  const secrets: string[] = [];
  const answers: string[] = [];
  const logs: CapturedLog[] = [];

  function buildApp(store: KeyStore, overrides: Partial<AppDependencies> = {}) {
    const built = buildTestApp({
      config: { mediaProvider: 'fake', adminBearerToken: adminToken, publicOrigin: origin },
      users,
      keyStore: store,
      settingsAccess,
      openRouter: createFakeOpenRouterClient(),
      ...overrides,
    });
    logs.push(built.log);
    return built;
  }

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    users = createUserService(database.handle.db);
    keyStore = createKeyStore(database.handle.db, { encryptionSecret, hasActiveJobs: noActiveJobs });
    settingsAccess = createSettingsAccess(database.handle.db, { now: () => new Date(Date.now() + offsetMs) });
    ({ app, log } = buildApp(keyStore));
  });
  beforeEach(() => {
    offsetMs = 0;
  });
  afterAll(() => database?.drop());

  const syntheticKey = (letter: string, suffix = '') => {
    const key = `sk-or-v1-${letter.repeat(24)}${suffix}`;
    secrets.push(key);
    return key;
  };

  /** Sends a request and keeps the body and Location, so the last test can search every answer. */
  async function send(path: string, init: RequestInit = {}, target: TestApp = app) {
    const response = await target.request(`${origin}${path}`, init);
    const body = await response.text();
    answers.push(body, response.headers.get('location') ?? '', response.headers.get('set-cookie') ?? '');
    return { response, body };
  }

  const browserPost = (cookie: string | null, body: string, extra: Record<string, string> = {}) => ({
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      origin,
      ...(cookie ? { cookie: `${cookieName}=${cookie}` } : {}),
      ...extra,
    },
    body,
  });

  async function createUser(label: string) {
    const { user, token } = await users.create(label);
    secrets.push(token);
    return { id: user.id, token };
  }

  async function issueGrant(userId: string) {
    const grant = await settingsAccess.issueGrant(userId);
    secrets.push(grant);
    return grant;
  }

  /** Posts the confirm form for a grant, as the page's button does. */
  function redeem(grant: string, action?: string) {
    const body = new URLSearchParams({ grant, ...(action ? { action } : {}) }).toString();
    return send('/settings/open', browserPost(null, body));
  }

  function sessionFrom(response: Response): string {
    const cookie = response.headers.get('set-cookie') ?? '';
    const session = new RegExp(`^${cookieName}=([^;]+);`).exec(cookie)?.[1];
    if (!session) throw new Error('expected a session cookie');
    secrets.push(session);
    return session;
  }

  async function openSession(userId: string) {
    return sessionFrom((await redeem(await issueGrant(userId))).response);
  }

  const hidden = (body: string, name: string) =>
    new RegExp(`<input type="hidden" name="${name}" value="([^"]*)">`).exec(body)?.[1];

  /** Loads an action form and returns its hidden fields. */
  async function loadForm(session: string, action: string) {
    const { response, body } = await send(`/settings?action=${action}`, {
      headers: { cookie: `${cookieName}=${session}` },
    });
    expect(response.status).toBe(200);
    return { revision: hidden(body, 'revision') as string, csrf: hidden(body, 'csrf') as string };
  }

  function submit(session: string, action: string, fields: Record<string, string>, extra: Record<string, string> = {}) {
    return send(`/settings?action=${action}`, browserPost(session, new URLSearchParams(fields).toString(), extra));
  }

  async function keyRow(userId: string) {
    const result = await database.handle.pool.query('select * from openrouter_keys where user_id = $1', [userId]);
    return JSON.stringify(result.rows);
  }

  describe('settings links', () => {
    it('opens a confirm page without spending the grant, then redeems it on POST', async () => {
      const user = await createUser('Opener');
      const grant = await issueGrant(user.id);
      for (let attempt = 0; attempt < 2; attempt++) {
        const { response, body } = await send(`/settings/open?grant=${grant}&action=set`);
        expect(response.status).toBe(200);
        expect(response.headers.get('set-cookie')).toBeNull();
        expect(hidden(body, 'grant')).toBe(grant);
      }

      const { response } = await redeem(grant, 'set');
      expect(response.status).toBe(303);
      expect(response.headers.get('location')).toBe('/settings?action=set');
      expect(response.headers.get('cache-control')).toBe('private, no-store');
      const cookie = response.headers.get('set-cookie') ?? '';
      const session = sessionFrom(response);
      expect(cookie).toBe(`${cookieName}=${session}; Max-Age=1800; Path=/; HttpOnly; Secure; SameSite=Strict`);
      expect(await settingsAccess.authenticateSession(session)).toMatchObject({ userId: user.id });
    });

    it.each([
      [undefined, '/settings'],
      ['replace', '/settings?action=replace'],
      ['clear', '/settings?action=clear'],
      ['delete', '/settings'],
      ['https://evil.example', '/settings'],
    ])('carries the action %s only when it is known', async (action, location) => {
      const user = await createUser(`Carrier ${action}`);
      const { response } = await redeem(await issueGrant(user.id), action);
      expect(response.status).toBe(303);
      expect(response.headers.get('location')).toBe(location);
      sessionFrom(response);
    });

    async function expectRefusedGrant(grant: string) {
      const { response, body } = await redeem(grant);
      expect(response.status).toBe(410);
      expect(response.headers.get('set-cookie')).toBeNull();
      expect(response.headers.get('location')).toBeNull();
      expect(body).toContain('Ask your chat for a new settings link');
    }

    it('refuses a reused grant without a cookie', async () => {
      const user = await createUser('Reuser');
      const grant = await issueGrant(user.id);
      sessionFrom((await redeem(grant)).response);
      await expectRefusedGrant(grant);
    });

    it('refuses an expired grant without a cookie', async () => {
      const user = await createUser('Expired grant');
      const grant = await issueGrant(user.id);
      offsetMs = 10 * minute + 1000;
      await expectRefusedGrant(grant);
    });

    it('refuses the grant of a revoked user without a cookie', async () => {
      const user = await createUser('Revoked grant');
      const grant = await issueGrant(user.id);
      await users.revoke(user.id);
      await expectRefusedGrant(grant);
    });

    it('refuses an unknown grant and a form without one', async () => {
      await expectRefusedGrant(`mmgr_${'u'.repeat(43)}`);
      const { response } = await send('/settings/open', browserPost(null, 'action=set'));
      expect(response.status).toBe(400);
      expect(response.headers.get('set-cookie')).toBeNull();
    });
  });

  describe('sessions', () => {
    async function expectSignedOut(session: string | null) {
      const cookie = session === null ? {} : { cookie: `${cookieName}=${session}` };
      const got = await send('/settings', { headers: cookie });
      expect(got.response.status).toBe(401);
      expect(got.response.headers.get('location')).toBeNull();
      expect(got.body).toContain('Open OpenRouter settings again from your chat');
      const csrf = session ? csrfTokenFor(session) : 'x';
      const posted = await send(
        '/settings?action=clear',
        browserPost(session, new URLSearchParams({ revision: 'initial', csrf }).toString()),
      );
      expect(posted.response.status).toBe(401);
    }

    it('refuses a missing or garbage session', async () => {
      await expectSignedOut(null);
      await expectSignedOut('garbage');
      await expectSignedOut(`mmss_${'x'.repeat(43)}`);
    });

    it('refuses a session after its 30 minutes', async () => {
      const user = await createUser('Expired session');
      const session = await openSession(user.id);
      offsetMs = 30 * minute + 1000;
      await expectSignedOut(session);
    });

    it('refuses a session after the user is revoked', async () => {
      const user = await createUser('Revoked session');
      const session = await openSession(user.id);
      await users.revoke(user.id);
      await expectSignedOut(session);
    });

    it('refuses a session after the MCP token rotates', async () => {
      const user = await createUser('Rotated session');
      const session = await openSession(user.id);
      await pause(5);
      await users.rotateToken(user.id);
      await expectSignedOut(session);
    });
  });

  describe('origin and CSRF checks', () => {
    it.each([
      ['no Origin', { origin: '' }],
      ['a foreign Origin', { origin: 'https://evil.example' }],
      ['Origin null', { origin: 'null' }],
    ])('refuses a POST with %s and changes nothing', async (_name, extra) => {
      const user = await createUser(`Origin ${extra.origin}`);
      const session = await openSession(user.id);
      const form = await loadForm(session, 'set');
      const before = await keyRow(user.id);
      const init = browserPost(session, new URLSearchParams({ ...form, key: syntheticKey('o') }).toString());
      const headers = init.headers as Record<string, string>;
      if (extra.origin === '') delete headers.origin;
      else headers.origin = extra.origin;

      const { response, body } = await send('/settings?action=set', init);
      expect(response.status).toBe(403);
      expect(body).toContain('Could not submit key settings');
      expect(await keyRow(user.id)).toBe(before);
    });

    it.each([
      ['a missing CSRF token', (form: { revision: string }) => ({ revision: form.revision })],
      ['a wrong CSRF token', (form: { revision: string }) => ({ revision: form.revision, csrf: 'x'.repeat(43) })],
    ])('refuses %s and changes nothing', async (_name, fields) => {
      const user = await createUser(`CSRF ${_name}`);
      const session = await openSession(user.id);
      const form = await loadForm(session, 'set');
      const { response } = await submit(session, 'set', { ...fields(form), key: syntheticKey('c') });
      expect(response.status).toBe(403);
      expect(await keyStore.status(user.id)).toMatchObject({ configured: false });
    });

    it("refuses another session's CSRF token", async () => {
      const [ann, ben] = await Promise.all([createUser('CSRF Ann'), createUser('CSRF Ben')]);
      const [annSession, benSession] = [await openSession(ann.id), await openSession(ben.id)];
      const annForm = await loadForm(annSession, 'set');
      const benForm = await loadForm(benSession, 'set');

      const { response } = await submit(annSession, 'set', {
        revision: annForm.revision,
        csrf: benForm.csrf,
        key: syntheticKey('x'),
      });
      expect(response.status).toBe(403);
      expect(await keyStore.status(ann.id)).toMatchObject({ configured: false });
      expect(await keyStore.status(ben.id)).toMatchObject({ configured: false });
    });
  });

  describe('form outcomes', () => {
    async function freshUser(label: string, key?: string) {
      const user = await createUser(label);
      if (key) await keyStore.change(user.id, 'initial', key);
      return { ...user, session: await openSession(user.id) };
    }

    it('sets, replaces and clears a key through the pages', async () => {
      const user = await freshUser('Lifecycle');

      const settings = await send('/settings', { headers: { cookie: `${cookieName}=${user.session}` } });
      expect(settings.body).toContain('Add an OpenRouter key to enable video generation.');
      expect(settings.body).toContain('href="/settings?action=set"');
      expect(settings.body).toContain('Video generation is in test mode.');

      const first = syntheticKey('a');
      const setForm = await loadForm(user.session, 'set');
      expect(setForm.csrf).toBe(csrfTokenFor(user.session));
      const set = await submit(user.session, 'set', { ...setForm, key: `  ${first}  ` });
      expect(set.response.status).toBe(200);
      expect(set.body).toContain('OpenRouter connected');
      expect(set.body).toContain('Ending in aaaa');
      expect(set.body).toContain('$10.00');
      expect(await keyStore.status(user.id)).toMatchObject({ configured: true, lastFour: 'aaaa' });
      expect((await keyStore.readCurrent(user.id))?.apiKey).toBe(first);

      const shown = await send('/settings', { headers: { cookie: `${cookieName}=${user.session}` } });
      expect(shown.body).toContain('Configured key ends in <strong>aaaa</strong>.');
      expect(shown.body).toContain('href="/settings?action=replace"');
      expect(shown.body).toContain('href="/settings?action=clear"');

      const replaceForm = await loadForm(user.session, 'replace');
      const replaced = await submit(user.session, 'replace', { ...replaceForm, key: syntheticKey('b') });
      expect(replaced.response.status).toBe(200);
      expect(await keyStore.status(user.id)).toMatchObject({ configured: true, lastFour: 'bbbb' });

      const clearForm = await loadForm(user.session, 'clear');
      const cleared = await submit(user.session, 'clear', clearForm);
      expect(cleared.response.status).toBe(200);
      expect(cleared.body).toContain('OpenRouter disconnected');
      expect(await keyStore.status(user.id)).toMatchObject({ configured: false, lastFour: null });
    });

    it('refuses set while a key is configured, and replace or clear while none is', async () => {
      const keyed = await freshUser('Keyed', syntheticKey('k'));
      const keyedRevision = (await keyStore.status(keyed.id)).revision;
      const csrf = csrfTokenFor(keyed.session);
      const get = await send('/settings?action=set', { headers: { cookie: `${cookieName}=${keyed.session}` } });
      expect(get.response.status).toBe(409);
      expect(get.body).toContain('A key is already configured');
      const post = await submit(keyed.session, 'set', { revision: keyedRevision, csrf, key: syntheticKey('n') });
      expect(post.response.status).toBe(409);
      expect(await keyStore.status(keyed.id)).toMatchObject({ lastFour: 'kkkk', revision: keyedRevision });

      const empty = await freshUser('Empty');
      for (const action of ['replace', 'clear']) {
        const page = await send(`/settings?action=${action}`, {
          headers: { cookie: `${cookieName}=${empty.session}` },
        });
        expect(page.response.status).toBe(409);
        expect(page.body).toContain('There is no configured key');
        const fields = { revision: 'initial', csrf: csrfTokenFor(empty.session) };
        const posted = await submit(
          empty.session,
          action,
          action === 'clear' ? fields : { ...fields, key: syntheticKey('e') },
        );
        expect(posted.response.status).toBe(409);
      }
      expect(await keyStore.status(empty.id)).toMatchObject({ configured: false, revision: 'initial' });
    });

    it.each([
      ['a malformed key', 'sk-or-v1-short', 400, 'Key format looks incorrect'],
      ['a key with a space inside', `sk-or-v1-${'m'.repeat(12)} ${'m'.repeat(12)}`, 400, 'Key format looks incorrect'],
      ['a rejected key', '-invalid', 400, 'OpenRouter rejected the key'],
      ['an expired key', '-expired', 400, 'This key has expired'],
      ['a management key', '-management', 400, 'This key is for account management'],
      ['an unverifiable key', '-unavailable', 503, 'OpenRouter verification is unavailable'],
    ])('re-renders the form for %s without echoing it', async (_name, input, status, title) => {
      const user = await freshUser(`Bad key ${_name}`);
      const key = input.startsWith('-') ? syntheticKey('v', input) : input;
      secrets.push(key);
      const form = await loadForm(user.session, 'set');
      const { response, body } = await submit(user.session, 'set', { ...form, key });
      expect(response.status).toBe(status);
      expect(body).toContain(title);
      expect(body).toContain('name="key" type="password"');
      expect(body).not.toContain(key);
      expect(hidden(body, 'revision')).toBe(form.revision);
      expect(hidden(body, 'csrf')).toBe(form.csrf);
      expect(await keyStore.status(user.id)).toMatchObject({ configured: false, revision: 'initial' });
    });

    it('refuses a form loaded before another change as stale', async () => {
      const user = await freshUser('Stale', syntheticKey('s'));
      const form = await loadForm(user.session, 'replace');
      await keyStore.change(user.id, form.revision, syntheticKey('t'));
      const after = await keyRow(user.id);

      const { response, body } = await submit(user.session, 'replace', { ...form, key: syntheticKey('u') });
      expect(response.status).toBe(409);
      expect(body).toContain('Settings changed');
      expect(await keyRow(user.id)).toBe(after);
    });

    it('refuses as stale a change that loses a race inside the key store', async () => {
      const user = await freshUser('Racer');
      const racing: KeyStore = {
        ...keyStore,
        change: async (userId, revision, apiKey) => {
          await keyStore.change(userId, revision, syntheticKey('r'));
          return keyStore.change(userId, revision, apiKey);
        },
      };
      const raced = buildApp(racing).app;
      const form = await loadForm(user.session, 'set');
      const { response, body } = await send(
        '/settings?action=set',
        browserPost(user.session, new URLSearchParams({ ...form, key: syntheticKey('w') }).toString()),
        raced,
      );
      expect(response.status).toBe(409);
      expect(body).toContain('Settings changed');
      expect(await keyStore.status(user.id)).toMatchObject({ lastFour: 'rrrr' });
    });

    it('refuses a change while a video is in progress', async () => {
      const user = await freshUser('Busy', syntheticKey('j'));
      const busy = buildApp(
        createKeyStore(database.handle.db, { encryptionSecret, hasActiveJobs: async () => true }),
      ).app;
      const before = await keyRow(user.id);
      for (const action of ['replace', 'clear']) {
        const form = await loadForm(user.session, action);
        const fields = action === 'clear' ? form : { ...form, key: syntheticKey('q') };
        const { response, body } = await send(
          `/settings?action=${action}`,
          browserPost(user.session, new URLSearchParams(fields).toString()),
          busy,
        );
        expect(response.status).toBe(409);
        expect(body).toContain('A video is still in progress');
        expect(body).toContain('your chat');
        expect(body).not.toContain('ChatGPT');
      }
      expect(await keyRow(user.id)).toBe(before);
    });

    it('refuses a stale form before the key is sent for verification', async () => {
      const user = await freshUser('Stale unsent', syntheticKey('s'));
      const form = await loadForm(user.session, 'replace');
      await keyStore.change(user.id, form.revision, syntheticKey('t'));
      const verified: string[] = [];
      const fake = createFakeOpenRouterClient();
      const counting = buildApp(keyStore, {
        openRouter: {
          verifyKey: (apiKey, now) => {
            verified.push(apiKey);
            return fake.verifyKey(apiKey, now);
          },
        },
      }).app;

      const { response, body } = await send(
        '/settings?action=replace',
        browserPost(user.session, new URLSearchParams({ ...form, key: syntheticKey('u') }).toString()),
        counting,
      );
      expect(response.status).toBe(409);
      expect(body).toContain('Settings changed');
      expect(verified).toEqual([]);
    });

    it('signs out a user revoked while their change is in flight, and changes nothing', async () => {
      const user = await freshUser('Revoked mid-change', syntheticKey('g'));
      const before = await keyRow(user.id);
      // The session check has passed; the user is revoked before the key store runs.
      const revoking: KeyStore = {
        ...keyStore,
        change: async (userId, revision, apiKey) => {
          await users.revoke(userId);
          return keyStore.change(userId, revision, apiKey);
        },
      };
      const racing = buildApp(revoking).app;
      const form = await loadForm(user.session, 'replace');

      const { response, body } = await send(
        '/settings?action=replace',
        browserPost(user.session, new URLSearchParams({ ...form, key: syntheticKey('f') }).toString()),
        racing,
      );
      expect(response.status).toBe(401);
      expect(body).toContain('Open OpenRouter settings again from your chat');
      expect(body).not.toContain('Back to settings');
      expect(await keyRow(user.id)).toBe(before);
    });

    it('answers a database refusal of the key write generically and logs no key or query parameters', async () => {
      const user = await freshUser('Refused write');
      const pool = database.handle.pool;
      await pool.query(`create function refuse_key_write() returns trigger language plpgsql as $$
        begin raise exception 'key write refused by test'; end $$`);
      await pool.query(`create trigger refuse_key_write before insert or update on openrouter_keys
        for each row when (new.last_four = 'dbno') execute function refuse_key_write()`);
      try {
        const built = buildApp(keyStore);
        const form = await loadForm(user.session, 'set');
        const key = syntheticKey('d', 'dbno');
        const { response, body } = await send(
          '/settings?action=set',
          browserPost(user.session, new URLSearchParams({ ...form, key }).toString()),
          built.app,
        );
        expect(response.status).toBe(503);
        expect(body).toContain('OpenRouter settings unavailable');
        expect(body).not.toContain('key write refused');
        expect(body).not.toContain(key);
        expect(await keyStore.status(user.id)).toMatchObject({ configured: false, revision: 'initial' });

        const failures = built.log.records().filter((record) => record.msg === 'settings failed');
        expect(failures).toHaveLength(1);
        const logged = built.log.text();
        expect(logged).toContain('key write refused by test');
        expect(logged).not.toContain(key);
        expect(logged).not.toContain(user.id);
        expect(logged).not.toMatch(/params/i);
      } finally {
        await pool.query('drop trigger refuse_key_write on openrouter_keys');
        await pool.query('drop function refuse_key_write()');
      }
    });

    it('warns when the key has no allowance left', async () => {
      const user = await freshUser('Broke');
      const broke = buildApp(keyStore, {
        config: { mediaProvider: 'openrouter', adminBearerToken: adminToken, publicOrigin: origin },
        openRouter: {
          verifyKey: async () => ({
            status: 'connected',
            allowance: { limit: 5, remaining: 0, reset: null, expiresAt: '2030-01-01T00:00:00.000Z' },
          }),
        },
      }).app;
      const form = await loadForm(user.session, 'set');
      const { response, body } = await send(
        '/settings?action=set',
        browserPost(user.session, new URLSearchParams({ ...form, key: syntheticKey('p') }).toString()),
        broke,
      );
      expect(response.status).toBe(200);
      expect(body).toContain('No allowance available');
      expect(body).toContain('No scheduled reset');
      expect(body).toContain('2030-01-01T00:00:00.000Z');
    });
  });

  describe('ownership', () => {
    it("keeps each user's settings to that user's own key row", async () => {
      const [ann, ben] = await Promise.all([createUser('Owner Ann'), createUser('Owner Ben')]);
      await keyStore.change(ann.id, 'initial', syntheticKey('z'));
      const annRow = await keyRow(ann.id);
      const annRevision = (await keyStore.status(ann.id)).revision;
      const benSession = await openSession(ben.id);
      const benCookie = { cookie: `${cookieName}=${benSession}` };

      const page = await send('/settings', { headers: benCookie });
      expect(page.body).toContain('Add an OpenRouter key');
      expect(page.body).not.toContain('zzzz');
      expect(page.body).not.toContain(ann.id);

      // Ben posting Ann's revision is stale for Ben and touches nothing of Ann's.
      const csrf = csrfTokenFor(benSession);
      const stolen = await submit(benSession, 'set', { revision: annRevision, csrf, key: syntheticKey('y') });
      expect(stolen.response.status).toBe(409);
      expect(await keyRow(ann.id)).toBe(annRow);

      // No query, form field or header names another user.
      const named = await send(
        `/settings?action=set&user_id=${ann.id}&userId=${ann.id}`,
        browserPost(benSession, new URLSearchParams({ revision: 'initial', csrf, key: syntheticKey('y') }).toString()),
      );
      expect(named.response.status).toBe(200);
      expect(await keyStore.status(ben.id)).toMatchObject({ configured: true, lastFour: 'yyyy' });
      expect(await keyRow(ann.id)).toBe(annRow);

      const benRevision = (await keyStore.status(ben.id)).revision;
      const withField = await submit(benSession, 'clear', { revision: benRevision, csrf, user_id: ann.id });
      expect(withField.response.status).toBe(400);
      const withHeader = await submit(benSession, 'clear', { revision: benRevision, csrf }, { 'x-user-id': ann.id });
      expect(withHeader.response.status).toBe(400);
      expect(await keyRow(ann.id)).toBe(annRow);

      const replaceForm = await loadForm(benSession, 'replace');
      expect(replaceForm.revision).toBe(benRevision);
      const replaced = await submit(benSession, 'replace', { ...replaceForm, key: syntheticKey('i') });
      expect(replaced.response.status).toBe(200);
      const cleared = await submit(benSession, 'clear', await loadForm(benSession, 'clear'));
      expect(cleared.response.status).toBe(200);
      expect(await keyStore.status(ben.id)).toMatchObject({ configured: false });
      expect(await keyRow(ann.id)).toBe(annRow);
      expect(await keyStore.status(ann.id)).toMatchObject({
        configured: true,
        lastFour: 'zzzz',
        revision: annRevision,
      });
    });
  });

  describe('headers', () => {
    function expectPageHeaders(response: Response) {
      expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
      expect(response.headers.get('cache-control')).toBe('private, no-store');
      expect(response.headers.get('content-security-policy')).toBe(pagePolicy);
      expect(response.headers.get('x-frame-options')).toBe('DENY');
      expect(response.headers.get('referrer-policy')).toBe('same-origin');
    }

    it('sends the page headers on a success page, an error page and the 401 page', async () => {
      const user = await createUser('Headers');
      const session = await openSession(user.id);
      const form = await loadForm(session, 'set');
      const success = await submit(session, 'set', { ...form, key: syntheticKey('h') });
      expect(success.response.status).toBe(200);
      expectPageHeaders(success.response);

      const conflict = await send('/settings?action=set', { headers: { cookie: `${cookieName}=${session}` } });
      expect(conflict.response.status).toBe(409);
      expectPageHeaders(conflict.response);

      const signedOut = await send('/settings');
      expect(signedOut.response.status).toBe(401);
      expectPageHeaders(signedOut.response);
    });
  });

  it('runs end to end from the MCP tool to a connected key', async () => {
    const user = await createUser('Through MCP');
    const { client } = await connectClient(app, user.token, 'auto');
    const started = await client.callTool({ name: 'set_openrouter_key', arguments: {} });
    const link = new URL((started.structuredContent as { settings_url: string }).settings_url);
    expect(link.origin).toBe(origin);
    secrets.push(link.searchParams.get('grant') as string);

    const confirm = await send(`${link.pathname}${link.search}`);
    expect(confirm.response.status).toBe(200);
    const opened = await send(
      '/settings/open',
      browserPost(
        null,
        new URLSearchParams({
          grant: hidden(confirm.body, 'grant') as string,
          action: hidden(confirm.body, 'action') as string,
        }).toString(),
      ),
    );
    expect(opened.response.status).toBe(303);
    const session = sessionFrom(opened.response);
    const location = opened.response.headers.get('location') as string;
    expect(location).toBe('/settings?action=set');

    const formPage = await send(location, { headers: { cookie: `${cookieName}=${session}` } });
    const key = syntheticKey('e', 'Z9Z9');
    const saved = await send(
      location,
      browserPost(
        session,
        new URLSearchParams({
          revision: hidden(formPage.body, 'revision') as string,
          csrf: hidden(formPage.body, 'csrf') as string,
          key,
        }).toString(),
      ),
    );
    expect(saved.response.status).toBe(200);

    const status = await client.callTool({ name: 'get_openrouter_key_status', arguments: {} });
    expect(status.structuredContent).toMatchObject({ status: 'connected', configured: true, last_four: 'Z9Z9' });
    expect(JSON.stringify(status)).not.toContain(key);
    await client.close();
  });

  it('never returns or logs a key, and never logs a grant or session', () => {
    expect(secrets.length).toBeGreaterThan(40);
    expect(logs.length).toBeGreaterThan(3);
    const logged = logs.map((captured) => captured.text()).join('');
    expect(log.text().length).toBeGreaterThan(0);
    for (const secret of secrets) expect(logged).not.toContain(secret);
    expect(logged).not.toMatch(/mmgr_|mmss_|sk-or-v1-/);
    expect(logged).not.toContain(encryptionSecret);

    const returned = answers.join('\n');
    for (const key of secrets.filter((secret) => secret.startsWith('sk-or-v1-'))) {
      expect(returned).not.toContain(key);
    }
  });
});
