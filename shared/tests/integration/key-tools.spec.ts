import { randomBytes } from 'node:crypto';
import type { Client } from '@modelcontextprotocol/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSettingsAccess, type SettingsAccess } from '../../src/auth/settings-access.ts';
import { runMigrations } from '../../src/db/client.ts';
import { createFakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import { createKeyStore, type KeyStore, noActiveJobs } from '../../src/openrouter/key-store.ts';
import { createUserService, type UserService } from '../../src/users/service.ts';
import { adminToken, buildTestApp, type TestApp } from '../support/app.ts';
import type { CapturedLog } from '../support/log.ts';
import { connectClient, postMcp } from '../support/mcp.ts';
import { createTestDatabase } from './helpers.ts';

const origin = 'https://media.example.test';
const keyTools = ['get_openrouter_key_status', 'set_openrouter_key', 'replace_openrouter_key', 'clear_openrouter_key'];

describe('OpenRouter key tools', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let users: UserService;
  let keyStore: KeyStore;
  let settingsAccess: SettingsAccess;
  let app: TestApp;
  let log: CapturedLog;
  const encryptionSecret = randomBytes(32).toString('base64');
  // Every key, grant and session this file handles. None may reach the log.
  const secrets: string[] = [];

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    users = createUserService(database.handle.db);
    keyStore = createKeyStore(database.handle.db, { encryptionSecret, hasActiveJobs: noActiveJobs });
    settingsAccess = createSettingsAccess(database.handle.db);
    ({ app, log } = buildTestApp({
      config: { mediaProvider: 'fake', adminBearerToken: adminToken, publicOrigin: origin },
      users,
      keyStore,
      settingsAccess,
      openRouter: createFakeOpenRouterClient(),
    }));
  });
  afterAll(() => database?.drop());

  const syntheticKey = (letter: string, suffix = '') => {
    const key = `sk-or-v1-${letter.repeat(24)}${suffix}`;
    secrets.push(key);
    return key;
  };

  async function signIn(label: string) {
    const { user, token } = await users.create(label);
    secrets.push(token);
    const { client } = await connectClient(app, token, 'auto');
    return { id: user.id, token, client };
  }

  async function call(client: Client, name: string, args: Record<string, unknown> = {}) {
    const result = await client.callTool({ name, arguments: args });
    return { result, reply: result.structuredContent as Record<string, unknown> };
  }

  /** Checks a settings link's shape and returns the user its grant redeems to. */
  async function followLink(url: unknown, action: string | null): Promise<string | undefined> {
    expect(typeof url).toBe('string');
    const link = new URL(url as string);
    expect(link.origin).toBe(origin);
    expect(link.pathname).toBe('/settings/open');
    expect([...link.searchParams.keys()]).toEqual(action === null ? ['grant'] : ['grant', 'action']);
    expect(link.searchParams.get('action')).toBe(action);
    const grant = link.searchParams.get('grant') as string;
    expect(grant).toMatch(/^mmgr_[A-Za-z0-9_-]{43}$/);
    secrets.push(grant);
    const redeemed = await settingsAccess.redeemGrant(grant);
    if (redeemed) secrets.push(redeemed.session);
    return redeemed?.userId;
  }

  it('reports a user without a key as not configured, with a link to set one', async () => {
    const user = await signIn('Fresh');
    const { reply } = await call(user.client, 'get_openrouter_key_status');
    expect(reply).toEqual({
      status: 'not_configured',
      configured: false,
      last_four: null,
      provider: 'fake',
      key_limit_usd: null,
      key_remaining_usd: null,
      key_limit_reset: null,
      key_expires_at: null,
      checked_at: null,
      settings_url: expect.any(String),
    });
    expect(await followLink(reply.settings_url, null)).toBe(user.id);
    await user.client.close();
  });

  it('verifies a stored key and reports its masked details and allowance', async () => {
    const user = await signIn('Connected');
    const apiKey = syntheticKey('c');
    const stored = await keyStore.change(user.id, 'initial', apiKey);

    const { result, reply } = await call(user.client, 'get_openrouter_key_status');
    expect(reply).toEqual({
      status: 'connected',
      configured: true,
      last_four: 'cccc',
      provider: 'fake',
      key_limit_usd: 10,
      key_remaining_usd: 10,
      key_limit_reset: 'monthly',
      key_expires_at: null,
      checked_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      settings_url: expect.any(String),
    });
    const text = JSON.stringify(result);
    expect(text).not.toContain(apiKey);
    expect(text).not.toContain(stored.revision);
    expect(await followLink(reply.settings_url, null)).toBe(user.id);
    await user.client.close();
  });

  it.each([
    ['-invalid', 'invalid', null],
    ['-expired', 'expired', 10],
    ['-management', 'management_key', null],
    ['-unavailable', 'unavailable', null],
  ])('reports a key ending %s as %s', async (suffix, status, limit) => {
    const user = await signIn(`Outcome ${suffix}`);
    await keyStore.change(user.id, 'initial', syntheticKey('o', suffix));
    const { reply } = await call(user.client, 'get_openrouter_key_status');
    expect(reply).toMatchObject({ status, configured: true, last_four: suffix.slice(-4), key_limit_usd: limit });
    if (status === 'expired') expect(reply.key_expires_at).toEqual(expect.any(String));
    await user.client.close();
  });

  it('reports a key it cannot decrypt as unavailable and logs no key material', async () => {
    const user = await signIn('Unreadable');
    const apiKey = syntheticKey('u');
    await keyStore.change(user.id, 'initial', apiKey);
    const rekeyed = buildTestApp({
      config: { mediaProvider: 'fake', adminBearerToken: adminToken, publicOrigin: origin },
      users,
      settingsAccess,
      keyStore: createKeyStore(database.handle.db, {
        encryptionSecret: randomBytes(32).toString('base64'),
        hasActiveJobs: noActiveJobs,
      }),
      openRouter: createFakeOpenRouterClient(),
    });
    const { client } = await connectClient(rekeyed.app, user.token, 'auto');

    const { reply } = await call(client, 'get_openrouter_key_status');
    expect(reply).toMatchObject({ status: 'unavailable', configured: true, last_four: 'uuuu', key_limit_usd: null });
    const warnings = rekeyed.log.records().filter((record) => record.msg === 'stored OpenRouter key unreadable');
    expect(warnings).toHaveLength(1);
    const logged = rekeyed.log.text();
    expect(logged).not.toContain(apiKey);
    expect(logged).not.toContain(encryptionSecret);
    for (const secret of secrets) expect(logged).not.toContain(secret);
    await client.close();
  });

  it('answers set, replace and clear for a user without a key', async () => {
    const user = await signIn('No key');
    for (const [tool, status, action] of [
      ['set_openrouter_key', 'action_required', 'set'],
      ['replace_openrouter_key', 'not_configured', 'set'],
      ['clear_openrouter_key', 'not_configured', 'set'],
    ] as const) {
      const { reply } = await call(user.client, tool);
      expect(reply).toEqual({ status, configured: false, settings_url: expect.any(String) });
      expect(await followLink(reply.settings_url, action)).toBe(user.id);
    }
    await user.client.close();
  });

  it('answers set, replace and clear for a user with a key', async () => {
    const user = await signIn('Has key');
    const apiKey = syntheticKey('h');
    await keyStore.change(user.id, 'initial', apiKey);
    for (const [tool, status, action] of [
      ['set_openrouter_key', 'already_configured', 'replace'],
      ['replace_openrouter_key', 'action_required', 'replace'],
      ['clear_openrouter_key', 'action_required', 'clear'],
    ] as const) {
      const { result, reply } = await call(user.client, tool);
      expect(reply).toEqual({ status, configured: true, settings_url: expect.any(String) });
      expect(JSON.stringify(result)).not.toContain(apiKey);
      expect(await followLink(reply.settings_url, action)).toBe(user.id);
    }
    await user.client.close();
  });

  it('refuses every argument, so a key can never be passed to a tool', async () => {
    const user = await signIn('Chatty');
    const apiKey = syntheticKey('k');
    for (const tool of keyTools) {
      for (const args of [{ key: apiKey }, { api_key: apiKey }, { action: 'set' }]) {
        const { result } = await call(user.client, tool, args);
        expect(result.isError).toBe(true);
        expect(result.structuredContent).toBeUndefined();
        expect(JSON.stringify(result)).not.toContain(apiKey);
      }
    }
    expect(await keyStore.status(user.id)).toMatchObject({ configured: false });
    expect(log.text()).not.toContain(apiKey);
    await user.client.close();
  });

  it("keeps each user's key status and links to that user", async () => {
    const [ann, ben] = await Promise.all([signIn('Ann'), signIn('Ben')]);
    const annKey = syntheticKey('z');
    await keyStore.change(ann.id, 'initial', annKey);

    const benStatus = await call(ben.client, 'get_openrouter_key_status');
    expect(benStatus.reply).toMatchObject({ status: 'not_configured', configured: false, last_four: null });
    const text = JSON.stringify(benStatus.result);
    expect(text).not.toContain('zzzz');
    expect(text).not.toContain(ann.id);
    expect(await followLink(benStatus.reply.settings_url, null)).toBe(ben.id);

    for (const tool of keyTools.slice(1)) {
      const { result, reply } = await call(ben.client, tool);
      expect(reply.configured).toBe(false);
      expect(JSON.stringify(result)).not.toContain(ann.id);
      expect(await followLink(reply.settings_url, 'set')).toBe(ben.id);
    }

    const annStatus = await call(ann.client, 'get_openrouter_key_status');
    expect(annStatus.reply).toMatchObject({ status: 'connected', last_four: 'zzzz' });
    expect(await followLink(annStatus.reply.settings_url, null)).toBe(ann.id);
    await Promise.all([ann.client.close(), ben.client.close()]);
  });

  it('stops answering once the user is revoked, and their earlier links stop working', async () => {
    const user = await signIn('Leaving');
    await keyStore.change(user.id, 'initial', syntheticKey('l'));
    const { reply } = await call(user.client, 'set_openrouter_key');
    const grant = new URL(reply.settings_url as string).searchParams.get('grant') as string;
    secrets.push(grant);

    await users.revoke(user.id);
    for (const tool of keyTools) {
      await expect(user.client.callTool({ name: tool, arguments: {} })).rejects.toThrow();
    }
    const response = await postMcp(app, { 'x-api-key': user.token });
    await response.body?.cancel();
    expect(response.status).toBe(401);
    expect(await settingsAccess.redeemGrant(grant)).toBeNull();
  });

  it('never logs a key, grant, session or MCP token', () => {
    expect(secrets.length).toBeGreaterThan(20);
    const logged = log.text();
    expect(logged.length).toBeGreaterThan(0);
    for (const secret of secrets) expect(logged).not.toContain(secret);
    expect(logged).not.toContain(encryptionSecret);
    expect(logged).not.toMatch(/mmgr_|mmss_|sk-or-v1-/);
  });
});
