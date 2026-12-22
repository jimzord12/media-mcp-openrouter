import { randomBytes } from 'node:crypto';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { describe, expect, it, vi } from 'vitest';
import { callerIdentityHeaders } from '../../src/auth/middleware.ts';
import { issueToken } from '../../src/auth/secrets.ts';
import type { Readiness } from '../../src/db/client.ts';
import type { FixtureJob } from '../../src/db/schema.ts';
import { AppError } from '../../src/errors.ts';
import { createPlaybackSigner } from '../../src/videos/playback-links.ts';
import {
  adminToken,
  buildTestApp,
  principal,
  stubFixtureJobs,
  stubUploads,
  type TestApp,
  testOrigin,
  testPlaybackSigner,
  userToken,
} from '../support/app.ts';
import { type ConnectMode, connectClient, initializeRequest, postMcp } from '../support/mcp.ts';

const testApp = (readiness: Readiness = { ready: true }) => buildTestApp({ checkReadiness: async () => readiness }).app;

const connect = (app: TestApp, mode: ConnectMode, headers: Record<string, string> = {}) =>
  connectClient(app, userToken, mode, headers);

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
    expect(await pending.json()).toEqual({ status: 'not_ready' });
  });

  it('answers unknown routes with a JSON 404', async () => {
    const response = await testApp().request('/nope');
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: { code: 'not_found', message: 'Not found' } });
  });
});

describe('mobile upload request preflight', () => {
  it('refuses an ineligible grant without pulling a request body', async () => {
    const isGrantEligible = vi.fn(async () => false);
    const { app } = buildTestApp({ uploads: { ...stubUploads, isGrantEligible } });
    const pull = vi.fn((controller: ReadableStreamDefaultController<Uint8Array>) => controller.close());
    const url = `${testOrigin}/uploads/open`;
    const grant = 'mmug_' + 'A'.repeat(43);
    const init = {
      method: 'POST',
      headers: {
        origin: testOrigin,
        'content-type': 'image/png',
        'x-upload-grant': grant,
        'x-upload-role': 'reference',
      },
      body: new ReadableStream({ pull }, { highWaterMark: 0 }),
      duplex: 'half' as const,
    };
    const response = await app.fetch(new Request(url, init));
    expect(response.status).toBe(404);
    expect(isGrantEligible).toHaveBeenCalledExactlyOnceWith(grant);
    expect(pull).not.toHaveBeenCalled();
  });
});

describe('security headers', () => {
  it.each([
    ['/healthz', 200, () => testApp().request('/healthz')],
    ['an unknown route', 404, () => testApp().request('/nope')],
    ['a refused /admin request', 401, () => testApp().request('/admin/users')],
    ['a refused /mcp request', 401, () => postMcp(testApp(), {})],
    ['a signed-in /mcp request', 200, () => postMcp(testApp(), { 'x-api-key': userToken })],
  ])('marks %s nosniff', async (_name, status, send) => {
    const response = await send();
    expect(response.status).toBe(status);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    // Only the HTML settings pages set a content security policy; a JSON API needs none.
    expect(response.headers.get('content-security-policy')).toBeNull();
  });
});

describe('MCP endpoint', () => {
  it('serves the 2025-era initialize handshake and tool discovery', async () => {
    const { client, methods } = await connect(testApp(), 'legacy');
    expect(methods[0]).toBe('initialize');
    expect(client.getServerVersion()).toMatchObject({ name: 'media-mcp-shared' });
    expect(client.getServerCapabilities()).toHaveProperty('tools');
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toEqual([
      'get_service_info',
      'get_account',
      'mobile_fixture',
      'get_openrouter_key_status',
      'set_openrouter_key',
      'replace_openrouter_key',
      'clear_openrouter_key',
      'create_upload_link',
      'inspect_upload',
      'generate_video',
      'list_video_models',
    ]);
    await client.close();
  });

  it('serves server/discover negotiation and tool calls as the signed-in user', async () => {
    const { client, methods } = await connect(testApp(), 'auto');
    expect(methods[0]).toBe('server/discover');
    expect(methods).not.toContain('initialize');
    const info = await client.callTool({ name: 'get_service_info', arguments: {} });
    expect(info.structuredContent).toEqual({
      name: 'media-mcp-shared',
      version: '0.1.0',
      provider_mode: 'fake',
      upload_storage: 'memory',
    });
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
    const oversized = {
      ...initializeRequest,
      params: { ...initializeRequest.params, padding: 'x'.repeat(1024 * 1024) },
    };
    const response = await postMcp(testApp(), { 'x-api-key': userToken }, oversized);
    expect(response.status).toBe(413);
  });

  it('accepts a request body just under 1 MiB', async () => {
    const large = {
      ...initializeRequest,
      params: { ...initializeRequest.params, padding: 'x'.repeat(1024 * 1024 - 1024) },
    };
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

describe('mobile_fixture playback link', () => {
  const clock = new Date('2026-03-01T12:00:00.000Z');
  const job: FixtureJob = {
    userId: principal.userId,
    requestId: 'rid_play',
    prompt: 'synthetic prompt',
    representation: 'none',
    imageSha256: null,
    createdAt: new Date('2026-02-28T09:30:00.000Z'),
  };
  const fixtureJobs = { ...stubFixtureJobs, submit: async () => job, lookup: async () => job };
  const savedFields = {
    request_id: 'rid_play',
    prompt: 'synthetic prompt',
    representation: 'none',
    image_sha256: null,
    created_at: '2026-02-28T09:30:00.000Z',
    status: 'available',
  };

  it.each([
    ['submit', { action: 'submit', request_id: 'rid_play', prompt: 'synthetic prompt' }],
    ['lookup', { action: 'lookup', request_id: 'rid_play' }],
  ])('returns a fresh signed link on %s, beside the saved fields', async (_name, args) => {
    const { app } = buildTestApp({ fixtureJobs, now: () => clock });
    const { client } = await connect(app, 'legacy');
    const result = await client.callTool({ name: 'mobile_fixture', arguments: args });
    const { playback_url, playback_expires_at, ...saved } = result.structuredContent as Record<string, unknown>;
    expect(saved).toEqual(savedFields);

    const exp = clock.getTime() / 1000 + 600;
    expect(playback_expires_at).toBe(new Date(exp * 1000).toISOString());
    const url = new URL(String(playback_url));
    expect(url.origin).toBe(testOrigin);
    expect(url.pathname).toBe('/playback/fixture/rid_play');
    expect([...url.searchParams.keys()]).toEqual(['exp', 'sig']);
    expect(url.searchParams.get('exp')).toBe(String(exp));
    const sig = url.searchParams.get('sig') ?? '';
    // Signed for the caller's own job, so the route accepts it until it expires.
    const link = { requestId: 'rid_play', userId: principal.userId, exp, sig };
    expect(testPlaybackSigner.accepts(link, clock)).toBe(true);
    expect(testPlaybackSigner.accepts(link, new Date(exp * 1000))).toBe(false);
    await client.close();
  });

  it('tells the model what the link is for', async () => {
    const { client } = await connect(testApp(), 'legacy');
    const { tools } = await client.listTools();
    const description = tools.find((tool) => tool.name === 'mobile_fixture')?.description ?? '';
    expect(description).toContain('playback_url');
    expect(description).toContain('10 minutes');
    expect(description).toContain('no credits');
    await client.close();
  });

  it('puts the signing secret in neither the reply nor the log', async () => {
    const secret = randomBytes(32).toString('base64url');
    const { app, log } = buildTestApp({ fixtureJobs, now: () => clock, playbackSigner: createPlaybackSigner(secret) });
    const { client } = await connect(app, 'auto');
    for (const args of [
      { action: 'submit', request_id: 'rid_play', prompt: 'synthetic prompt' },
      { action: 'lookup', request_id: 'rid_play' },
    ]) {
      const result = await client.callTool({ name: 'mobile_fixture', arguments: args });
      expect(result.isError).toBeFalsy();
      expect(JSON.stringify(result)).not.toContain(secret);
    }
    expect(log.text()).not.toContain(secret);
    await client.close();
  });

  it('keeps the link and its signature out of the log', async () => {
    const { app, log } = buildTestApp({ fixtureJobs, now: () => clock });
    const { client } = await connect(app, 'auto');
    const result = await client.callTool({
      name: 'mobile_fixture',
      arguments: { action: 'submit', request_id: 'rid_play', prompt: 'synthetic prompt' },
    });
    const { playback_url } = result.structuredContent as { playback_url: string };
    const sig = new URL(playback_url).searchParams.get('sig') ?? '';
    expect(sig).not.toBe('');
    expect(log.records()).toContainEqual(expect.objectContaining({ msg: 'request', path: '/mcp' }));
    const text = log.text();
    for (const leaked of [sig, 'sig=', 'playback_url', '/playback/fixture']) expect(text).not.toContain(leaked);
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
    const { app, log } = buildTestApp({ fixtureJobs: { ...stubFixtureJobs, submit: () => Promise.reject(failure) } });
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
    const { app, log } = buildTestApp({ fixtureJobs: { ...stubFixtureJobs, submit: () => Promise.reject(failure) } });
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
    const { app } = buildTestApp({ fixtureJobs: { ...stubFixtureJobs, submit: () => Promise.reject(failure) } });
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
