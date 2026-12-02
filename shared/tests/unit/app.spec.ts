import { Writable } from 'node:stream';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.ts';
import { callerIdentityHeaders } from '../../src/auth/middleware.ts';
import type { Readiness } from '../../src/db/client.ts';
import { AppError } from '../../src/errors.ts';
import { createLogger, type Logger } from '../../src/logger.ts';
import type { UserService } from '../../src/users/service.ts';
import { issueToken } from '../../src/users/tokens.ts';
import type { FixtureJobService } from '../../src/videos/fixture-jobs.ts';

const origin = 'http://media.test';
const adminToken = 'A'.repeat(43);
const userToken = issueToken().token;
const principal = { userId: '6f1c2f0e-9a53-4b0b-8d0e-0c7a5b1e2d3f', label: 'Synthetic user' };

const unused = () => Promise.reject(new Error('not used in unit tests'));
const users: UserService = {
  create: unused,
  list: async () => [],
  rotateToken: unused,
  revoke: unused,
  authenticate: async (token) => (token === userToken ? principal : null),
};
const fixtureJobs: FixtureJobService = { submit: unused, lookup: unused };

function testApp(
  readiness: Readiness = { ready: true },
  overrides: { fixtureJobs?: FixtureJobService; logger?: Logger } = {},
) {
  return createApp({
    config: { mediaProvider: 'fake', adminBearerToken: adminToken },
    logger: overrides.logger ?? createLogger({ logLevel: 'silent', nodeEnv: 'test' }),
    checkReadiness: async () => readiness,
    users,
    fixtureJobs: overrides.fixtureJobs ?? fixtureJobs,
  });
}

function captureLog() {
  const lines: string[] = [];
  const sink = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(chunk.toString());
      done();
    },
  });
  return {
    logger: createLogger({ logLevel: 'info', nodeEnv: 'test' }, sink),
    text: () => lines.join(''),
    records: () => lines.map((line) => JSON.parse(line) as Record<string, unknown>),
  };
}

/** A real SDK client whose HTTP calls go straight into the Hono app. */
async function connect(app: ReturnType<typeof testApp>, mode: 'legacy' | 'auto', headers: Record<string, string> = {}) {
  const methods: string[] = [];
  const transport = new StreamableHTTPClientTransport(new URL(`${origin}/mcp`), {
    requestInit: { headers: { 'x-api-key': userToken, ...headers } },
    fetch: async (input, init) => {
      const request = new Request(input, init);
      if (request.method === 'POST') {
        const body: unknown = await request.clone().json();
        if (body && typeof body === 'object' && 'method' in body) methods.push(String(body.method));
      }
      return app.fetch(request);
    },
  });
  const client = new Client({ name: 'synthetic-client', version: '0.0.0' }, { versionNegotiation: { mode } });
  await client.connect(transport);
  return { client, methods };
}

const initialize = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'raw', version: '0' } },
};

function postMcp(app: ReturnType<typeof testApp>, headers: Record<string, string>, body: unknown = initialize) {
  return app.request('/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('health routes', () => {
  it('reports liveness and echoes a safe request ID', async () => {
    const response = await testApp().request('/healthz', { headers: { 'x-request-id': 'probe-1' } });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
    expect(response.headers.get('x-request-id')).toBe('probe-1');
  });

  it('replaces an unsafe request ID', async () => {
    const response = await testApp().request('/healthz', { headers: { 'x-request-id': 'bad id\twith spaces' } });
    expect(response.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('reports readiness from the database check', async () => {
    expect((await testApp().request('/readyz')).status).toBe(200);
    const pending = await testApp({ ready: false, reason: 'migrations_pending' }).request('/readyz');
    expect(pending.status).toBe(503);
    expect(await pending.json()).toEqual({ status: 'not_ready', reason: 'migrations_pending' });
  });

  it('answers unknown routes with a JSON 404', async () => {
    const response = await testApp().request('/nope');
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: { code: 'not_found', message: 'Not found' } });
  });
});

describe('MCP endpoint', () => {
  it('serves the 2025-era initialize handshake and tool discovery', async () => {
    const { client, methods } = await connect(testApp(), 'legacy');
    expect(methods[0]).toBe('initialize');
    expect(client.getServerVersion()).toMatchObject({ name: 'media-mcp-shared' });
    expect(client.getServerCapabilities()).toHaveProperty('tools');
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toEqual(['get_service_info', 'get_account', 'mobile_fixture']);
    await client.close();
  });

  it('serves server/discover negotiation and tool calls as the signed-in user', async () => {
    const { client, methods } = await connect(testApp(), 'auto');
    expect(methods[0]).toBe('server/discover');
    expect(methods).not.toContain('initialize');
    const info = await client.callTool({ name: 'get_service_info', arguments: {} });
    expect(info.structuredContent).toEqual({ name: 'media-mcp-shared', version: '0.1.0', provider_mode: 'fake' });
    // Older clients read the same payload from the text content.
    expect(info.content).toEqual([{ type: 'text', text: JSON.stringify(info.structuredContent) }]);
    const account = await client.callTool({ name: 'get_account', arguments: {} });
    expect(account.structuredContent).toEqual({ user_id: principal.userId, label: principal.label });
    await client.close();
  });

  it('answers a raw initialize POST with a supported protocol version', async () => {
    const response = await postMcp(testApp(), { 'x-api-key': userToken });
    expect(response.status).toBe(200);
    const text = await response.text();
    const payload = JSON.parse(text.startsWith('{') ? text : (/^data: (.+)$/m.exec(text)?.[1] ?? 'null'));
    expect(payload.result).toMatchObject({ protocolVersion: '2025-06-18', serverInfo: { name: 'media-mcp-shared' } });
  });

  it('rejects a non-JSON body', async () => {
    const response = await postMcp(testApp(), { 'x-api-key': userToken, 'content-type': 'text/plain' }, 'hello');
    expect(response.status).toBe(415);
  });

  it('refuses a request body over 1 MiB', async () => {
    const oversized = { ...initialize, params: { ...initialize.params, padding: 'x'.repeat(1024 * 1024) } };
    const response = await postMcp(testApp(), { 'x-api-key': userToken }, oversized);
    expect(response.status).toBe(413);
  });

  it('accepts a request body just under 1 MiB', async () => {
    const large = { ...initialize, params: { ...initialize.params, padding: 'x'.repeat(1024 * 1024 - 1024) } };
    const response = await postMcp(testApp(), { 'x-api-key': userToken }, large);
    expect(response.status).toBe(200);
  });
});

describe('mobile_fixture input', () => {
  it.each([
    [
      'a lookup that also carries a prompt',
      { action: 'lookup', request_id: 'rid_1', prompt: 'x' },
      'Lookup takes just a request ID.',
    ],
    [
      'a submit whose prompt is only whitespace',
      { action: 'submit', request_id: 'rid_1', prompt: '   ' },
      'Expected a non-empty prompt up to 4000 characters.',
    ],
    [
      'a submit with no prompt',
      { action: 'submit', request_id: 'rid_1' },
      'Expected a non-empty prompt up to 4000 characters.',
    ],
  ])('refuses %s before touching storage', async (_name, args, message) => {
    const { client } = await connect(testApp(), 'legacy');
    const result = await client.callTool({ name: 'mobile_fixture', arguments: args });
    expect(result.isError).toBe(true);
    expect(result.content).toEqual([{ type: 'text', text: message }]);
    await client.close();
  });
});

describe('tool failures', () => {
  const submit = {
    name: 'mobile_fixture',
    arguments: { action: 'submit', request_id: 'rid_1', prompt: 'PROMPT-TEXT' },
  };

  it('answers an unexpected failure generically and logs it with the request ID', async () => {
    const failure = new DrizzleQueryError(
      'insert into "fixture_jobs" values ($1, $2, $3)',
      [principal.userId, 'rid_1', 'PROMPT-TEXT'],
      new Error('connection terminated'),
    );
    const log = captureLog();
    const app = testApp(
      { ready: true },
      { logger: log.logger, fixtureJobs: { submit: () => Promise.reject(failure), lookup: unused } },
    );
    const { client } = await connect(app, 'auto', { 'x-request-id': 'tool-failure-probe' });
    const result = await client.callTool(submit);

    expect(result.isError).toBe(true);
    expect(result.content).toEqual([{ type: 'text', text: 'Media service unavailable' }]);
    const reply = JSON.stringify(result);
    for (const leaked of ['fixture_jobs', 'insert into', 'PROMPT-TEXT', 'connection terminated']) {
      expect(reply).not.toContain(leaked);
    }

    const failures = log.records().filter((record) => record.msg === 'tool failed');
    expect(failures).toHaveLength(1);
    expect(failures[0]).toMatchObject({
      level: 50,
      tool: 'mobile_fixture',
      userId: principal.userId,
      err: { type: 'DrizzleQueryError', cause: { message: 'connection terminated' } },
    });
    // The same ID as the HTTP request's own log line, so the two can be matched up.
    expect(failures[0]?.requestId).toBe('tool-failure-probe');
    expect(log.records()).toContainEqual(
      expect.objectContaining({ msg: 'request', path: '/mcp', requestId: 'tool-failure-probe' }),
    );
    // The operator sees the failure, and the user's prompt stays out of the log.
    expect(log.text()).not.toContain('PROMPT-TEXT');
    await client.close();
  });

  it('returns the message of an application error marked safe to expose', async () => {
    const failure = new AppError('conflict', 'Request ID is being processed', { status: 409, expose: true });
    const log = captureLog();
    const app = testApp(
      { ready: true },
      { logger: log.logger, fixtureJobs: { submit: () => Promise.reject(failure), lookup: unused } },
    );
    const { client } = await connect(app, 'legacy');
    const result = await client.callTool(submit);
    expect(result.isError).toBe(true);
    expect(result.content).toEqual([{ type: 'text', text: 'Request ID is being processed' }]);
    // A refusal is an ordinary answer, so the operator's log shows no failure for it.
    expect(log.records().filter((record) => record.msg === 'tool failed')).toEqual([]);
    await client.close();
  });

  it('hides the message of an application error that is not marked safe to expose', async () => {
    const failure = new AppError('internal', 'secret internal state');
    const app = testApp({ ready: true }, { fixtureJobs: { submit: () => Promise.reject(failure), lookup: unused } });
    const { client } = await connect(app, 'legacy');
    const result = await client.callTool(submit);
    expect(result.content).toEqual([{ type: 'text', text: 'Media service unavailable' }]);
    await client.close();
  });
});

describe('credential boundaries', () => {
  const unauthorized = { error: { code: 'unauthorized', message: 'Unauthorized' } };

  it.each([
    ['no credential', {}],
    ['an unknown token', { 'x-api-key': issueToken().token }],
    ['a malformed token', { 'x-api-key': 'mmcp_short' }],
    ['the admin token as an API key', { 'x-api-key': adminToken }],
    ['the admin token as a bearer', { authorization: `Bearer ${adminToken}` }],
    ['the user token as a bearer', { authorization: `Bearer ${userToken}` }],
  ])('refuses /mcp with %s', async (_name, headers) => {
    const response = await postMcp(testApp(), headers);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual(unauthorized);
    // An OAuth challenge would send connector clients into a sign-in flow this service does not offer.
    expect(response.headers.get('www-authenticate')).toBeNull();
  });

  it.each(['GET', 'DELETE'])('refuses an unauthenticated %s on /mcp', async (method) => {
    expect((await testApp().request('/mcp', { method })).status).toBe(401);
  });

  it('lists the identity headers other deployments trust', () => {
    // Pinned in full, so removing a header from the list fails here.
    expect([...callerIdentityHeaders].sort()).toEqual([
      'oai-authenticated-user-id',
      'oai-sites-authorization',
      'x-authenticated-user-id',
      'x-forwarded-user',
      'x-user-id',
    ]);
  });

  it.each(callerIdentityHeaders)('refuses a caller-asserted %s header even with a valid token', async (header) => {
    const response = await postMcp(testApp(), { 'x-api-key': userToken, [header]: principal.userId });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: 'identity_header_rejected' } });
  });

  it.each([
    ['no credential', {}],
    ['a user token as a bearer', { authorization: `Bearer ${userToken}` }],
    ['a user token as an API key', { 'x-api-key': userToken }],
    ['a wrong bearer of the right length', { authorization: `Bearer ${'B'.repeat(43)}` }],
    ['a prefix of the admin token', { authorization: `Bearer ${adminToken.slice(0, 42)}` }],
    ['a basic credential', { authorization: `Basic ${adminToken}` }],
    ['the admin token followed by extra text', { authorization: `Bearer ${adminToken} extra` }],
  ])('refuses /admin with %s', async (_name, headers) => {
    const response = await testApp().request('/admin/users', { headers });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual(unauthorized);
  });

  it('marks a refused admin request uncacheable', async () => {
    const response = await testApp().request('/admin/users');
    expect(response.status).toBe(401);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it.each(['bearer', 'BEARER'])('accepts the %s scheme in any letter case', async (scheme) => {
    const response = await testApp().request('/admin/users', {
      headers: { authorization: `${scheme} ${adminToken}` },
    });
    expect(response.status).toBe(200);
  });

  it('admits the admin bearer and marks the response uncacheable', async () => {
    const response = await testApp().request('/admin/users', { headers: { authorization: `Bearer ${adminToken}` } });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ users: [] });
  });

  it('refuses an admin request body over 16 KiB', async () => {
    const response = await testApp().request('/admin/users', {
      method: 'POST',
      headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ label: 'x', padding: 'p'.repeat(16 * 1024) }),
    });
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: { code: 'invalid_request', message: 'Request body too large' } });
  });

  it('checks the admin credential before the size of the body', async () => {
    const response = await testApp().request('/admin/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ label: 'x', padding: 'p'.repeat(16 * 1024) }),
    });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: { code: 'unauthorized', message: 'Unauthorized' } });
  });
});
