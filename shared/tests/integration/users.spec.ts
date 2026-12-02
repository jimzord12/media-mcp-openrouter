import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.ts';
import { runMigrations } from '../../src/db/client.ts';
import { createLogger } from '../../src/logger.ts';
import { createUserService, type UserSummary } from '../../src/users/service.ts';
import { hashToken } from '../../src/users/tokens.ts';
import { createFixtureJobService } from '../../src/videos/fixture-jobs.ts';
import { createTestDatabase } from './helpers.ts';

const adminToken = 'T'.repeat(64);
const adminHeaders = { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' };

describe('user provisioning and authentication', () => {
  let app: ReturnType<typeof createApp>;
  let database: Awaited<ReturnType<typeof createTestDatabase>>;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    app = createApp({
      config: { mediaProvider: 'fake', adminBearerToken: adminToken },
      logger: createLogger({ logLevel: 'silent', nodeEnv: 'test' }),
      checkReadiness: async () => ({ ready: true }),
      users: createUserService(database.handle.db),
      fixtureJobs: createFixtureJobService(database.handle.db),
    });
  });
  afterAll(() => database?.drop());

  async function adminPost(path: string, body?: unknown) {
    const response = await app.request(`/admin${path}`, {
      method: 'POST',
      headers: adminHeaders,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, body: (await response.json()) as Record<string, unknown> };
  }

  async function createUser(label: string) {
    const { status, body } = await adminPost('/users', { label });
    expect(status).toBe(201);
    return body as { user: UserSummary; token: string };
  }

  /** HTTP status of an authenticated MCP initialize for the given token. */
  async function mcpStatus(token: string): Promise<number> {
    const response = await app.request('/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'x-api-key': token,
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'itest', version: '0' } },
      }),
    });
    await response.body?.cancel();
    return response.status;
  }

  async function connect(token: string) {
    const transport = new StreamableHTTPClientTransport(new URL('http://media.test/mcp'), {
      requestInit: { headers: { 'x-api-key': token } },
      fetch: async (input, init) => app.fetch(new Request(input, init)),
    });
    const client = new Client({ name: 'itest', version: '0' }, { versionNegotiation: { mode: 'auto' } });
    await client.connect(transport);
    return client;
  }

  it('creates a user, shows the token once, and stores only its hash', async () => {
    const { user, token } = await createUser('Alice');
    expect(token).toMatch(/^mmcp_[A-Za-z0-9_-]{43}$/);
    expect(user).toMatchObject({ label: 'Alice', status: 'active', token_hint: token.slice(-4), revoked_at: null });
    expect(await mcpStatus(token)).toBe(200);

    const stored = await database.handle.pool.query('select * from users where id = $1', [user.id]);
    expect(stored.rows[0].token_hash).toBe(hashToken(token));
    expect(JSON.stringify(stored.rows)).not.toContain(token);

    const list = await app.request('/admin/users', { headers: adminHeaders });
    const listed = JSON.stringify(await list.json());
    expect(listed).toContain(user.id);
    expect(listed).not.toContain(token);
    expect(listed).not.toContain(hashToken(token));
  });

  it('rejects invalid and duplicate labels', async () => {
    expect((await adminPost('/users', { label: '' })).status).toBe(400);
    expect((await adminPost('/users', { label: 'x', role: 'admin' })).status).toBe(400);
    expect((await adminPost('/users')).status).toBe(400);
    const duplicate = await adminPost('/users', { label: 'Alice' });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({ error: { code: 'conflict', message: 'A user with this label already exists' } });
  });

  it('rotates a token so the old one stops working immediately', async () => {
    const { user, token: first } = await createUser('Rotating');
    const rotated = await adminPost(`/users/${user.id}/rotate-token`);
    expect(rotated.status).toBe(200);
    const second = rotated.body.token as string;
    expect(second).not.toBe(first);
    expect(await mcpStatus(first)).toBe(401);
    expect(await mcpStatus(second)).toBe(200);
  });

  it('leaves exactly one working token after concurrent rotations', async () => {
    const { user, token: original } = await createUser('Racing');
    const results = await Promise.all(Array.from({ length: 12 }, () => adminPost(`/users/${user.id}/rotate-token`)));
    expect(results.every((result) => result.status === 200)).toBe(true);
    const issued = results.map((result) => result.body.token as string);
    expect(new Set(issued).size).toBe(12);
    const statuses = await Promise.all([original, ...issued].map(mcpStatus));
    expect(statuses[0]).toBe(401);
    expect(statuses.filter((status) => status === 200)).toHaveLength(1);

    const stored = await database.handle.pool.query('select token_hash, token_hint from users where id = $1', [
      user.id,
    ]);
    const winner = issued[statuses.slice(1).indexOf(200)] as string;
    expect(stored.rows[0]).toEqual({ token_hash: hashToken(winner), token_hint: winner.slice(-4) });
  });

  it('revokes access immediately and refuses to rotate a revoked user', async () => {
    const { user, token } = await createUser('Leaving');
    const client = await connect(token);
    const revoked = await adminPost(`/users/${user.id}/revoke`);
    expect(revoked.body.user).toMatchObject({ status: 'revoked', token_hint: null });
    expect(await mcpStatus(token)).toBe(401);
    // A connection that was open before revocation is cut off on its next request.
    await expect(client.callTool({ name: 'get_account', arguments: {} })).rejects.toThrow();

    // Revoking again changes nothing, including the time of the first revocation.
    const again = await adminPost(`/users/${user.id}/revoke`);
    expect(again.status).toBe(200);
    expect(again.body.user).toEqual(revoked.body.user);
    expect((revoked.body.user as UserSummary).revoked_at).not.toBeNull();
    expect((await adminPost(`/users/${user.id}/rotate-token`)).status).toBe(409);
    const stored = await database.handle.pool.query('select token_hash from users where id = $1', [user.id]);
    expect(stored.rows[0].token_hash).toBeNull();
  });

  it('reports unknown and malformed user IDs as not found', async () => {
    expect((await adminPost('/users/6f1c2f0e-9a53-4b0b-8d0e-0c7a5b1e2d3f/rotate-token')).status).toBe(404);
    expect((await adminPost('/users/6f1c2f0e-9a53-4b0b-8d0e-0c7a5b1e2d3f/revoke')).status).toBe(404);
    expect((await adminPost('/users/not-a-uuid/revoke')).status).toBe(404);
  });

  it('scopes jobs to their owner', async () => {
    const [bob, carol] = await Promise.all([createUser('Bob'), createUser('Carol')]);
    const [bobClient, carolClient] = await Promise.all([connect(bob.token), connect(carol.token)]);
    const call = (client: Client, args: Record<string, unknown>) =>
      client.callTool({ name: 'mobile_fixture', arguments: args });

    expect((await bobClient.callTool({ name: 'get_account', arguments: {} })).structuredContent).toEqual({
      user_id: bob.user.id,
      label: 'Bob',
    });
    expect((await carolClient.callTool({ name: 'get_account', arguments: {} })).structuredContent).toEqual({
      user_id: carol.user.id,
      label: 'Carol',
    });

    const saved = await call(bobClient, { action: 'submit', request_id: 'shared_id', prompt: 'bob prompt' });
    expect(saved.structuredContent).toMatchObject({ request_id: 'shared_id', prompt: 'bob prompt' });

    // Carol cannot read Bob's job, and the refusal does not reveal that it exists.
    const peek = await call(carolClient, { action: 'lookup', request_id: 'shared_id' });
    expect(peek.isError).toBe(true);
    expect(JSON.stringify(peek)).not.toContain('bob prompt');
    const missing = await call(carolClient, { action: 'lookup', request_id: 'never_used' });
    expect(peek.content).toEqual([{ type: 'text', text: 'Unknown request ID.' }]);
    expect(peek.content).toEqual(missing.content);

    // The same request ID is an independent job under Carol's account.
    const hers = await call(carolClient, { action: 'submit', request_id: 'shared_id', prompt: 'carol prompt' });
    expect(hers.structuredContent).toMatchObject({ prompt: 'carol prompt' });
    expect((await call(bobClient, { action: 'lookup', request_id: 'shared_id' })).structuredContent).toMatchObject({
      prompt: 'bob prompt',
    });

    // An identical retry returns the saved job, and reusing the ID with new input is refused.
    const retry = await call(bobClient, { action: 'submit', request_id: 'shared_id', prompt: 'bob prompt' });
    expect(retry.structuredContent).toEqual(saved.structuredContent);
    const changed = await call(bobClient, { action: 'submit', request_id: 'shared_id', prompt: 'other' });
    expect(changed.isError).toBe(true);
    expect(changed.content).toEqual([{ type: 'text', text: 'Request ID already has different inputs.' }]);

    // A token only ever resolves to its own account, whatever the arguments say.
    const smuggled = await call(carolClient, { action: 'lookup', request_id: 'shared_id', user_id: bob.user.id });
    expect(JSON.stringify(smuggled)).not.toContain('bob prompt');

    const rows = await database.handle.pool.query(
      "select user_id, prompt from fixture_jobs where request_id = 'shared_id' order by prompt",
    );
    expect(rows.rows).toEqual([
      { user_id: bob.user.id, prompt: 'bob prompt' },
      { user_id: carol.user.id, prompt: 'carol prompt' },
    ]);
    await Promise.all([bobClient.close(), carolClient.close()]);
  });
});
