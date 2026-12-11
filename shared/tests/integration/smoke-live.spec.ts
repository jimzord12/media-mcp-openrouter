import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { connectClient } from '../support/mcp.ts';
import {
  countingServer,
  createUser,
  expectedResultLines,
  expectOutputRules,
  marker,
  maskedValues,
  mcpMethod,
  resultLines,
  rewriteMessages,
  rewritePayload,
  runSmoke,
  type SmokeEnv,
  type SmokeRun,
  type SmokeService,
  smokePrompt,
  smokeScriptFile,
  startSmokeService,
  stderrLines,
  stdoutLines,
  stubJson,
  withHeaders,
} from '../support/smoke.ts';
import { createTestDatabase } from './helpers.ts';

// The live smoke script (TASK-25.7), run as a child process the way release.yml runs it, against the
// service built in this process on a fresh database. The smoke user's label is fixed to `smoke` and
// labels are unique in a database, so the file creates its own database and drops it afterwards.

const stderrFailure = (n: number) => new RegExp(`^smoke-live: check ${n} (timeout|network|status|reply|value|link)$`);

describe('the live smoke script', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let service: SmokeService;
  let token: string;
  let userId: string;
  const extraServices: SmokeService[] = [];
  let runCounter = 0;

  const nextRunId = () => String(1000 + ++runCounter);

  /** C10 a's values, against the main service; `overrides` changes some. */
  function env(overrides: Partial<SmokeEnv> = {}): SmokeEnv {
    return {
      SMOKE_ORIGIN: service.origin,
      SMOKE_MCP_TOKEN: token,
      SMOKE_CHECKS: 'full',
      SMOKE_PERSIST_FROM: '',
      SMOKE_VERSION: 'v1.0.0',
      SMOKE_RUN_ID: nextRunId(),
      SMOKE_ALLOW_LOOPBACK_HTTP: '1',
      ...overrides,
    };
  }

  /** Runs the script and checks the rules every run keeps (H4), with the reply values that must not show. */
  async function run(values: SmokeEnv, secrets: string[] = []): Promise<SmokeRun> {
    const result = await runSmoke(values);
    expectOutputRules(result, {
      token: values.SMOKE_MCP_TOKEN || token,
      origin: values.SMOKE_ORIGIN,
      secrets: [userId, smokePrompt, ...secrets],
    });
    return result;
  }

  /** A full run in which exactly check `n` fails (C12). */
  function expectOnlyCheckFails(result: SmokeRun, n: number) {
    expect(resultLines(result)).toEqual(expectedResultLines('full', [n]));
    expect(result.code).toBe(1);
    const errors = stderrLines(result);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(stderrFailure(n));
  }

  function expectAllPass(result: SmokeRun, mode: 'basic' | 'full' = 'full') {
    expect(resultLines(result)).toEqual(expectedResultLines(mode));
    expect(result.stderr).toBe('');
    expect(result.code).toBe(0);
  }

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    service = await startSmokeService(database.handle);
    const smoke = await createUser(service.app, 'smoke');
    token = smoke.token;
    userId = smoke.user.id;
  });

  afterEach(() => {
    service?.serveApp();
  });

  afterAll(async () => {
    for (const extra of extraServices) await extra.close();
    await service?.close();
    await database?.drop();
  });

  describe('passing runs (C10) and their masking (C11)', () => {
    let runA: SmokeRun;
    let runB: SmokeRun;
    let runIdA: string;
    let runIdB: string;

    it('a. full, v1.0.0, no persist_from: all eleven checks pass, exit 0, empty stderr', async () => {
      runIdA = nextRunId();
      runA = await run(env({ SMOKE_VERSION: 'v1.0.0', SMOKE_PERSIST_FROM: '', SMOKE_RUN_ID: runIdA }));
      expectAllPass(runA);
    });

    it('b. full, v1.0.1, persist_from v1.0.0: the lookup finds run a’s job and all pass', async () => {
      runIdB = nextRunId();
      runB = await run(env({ SMOKE_VERSION: 'v1.0.1', SMOKE_PERSIST_FROM: 'v1.0.0', SMOKE_RUN_ID: runIdB }));
      expectAllPass(runB);
    });

    it('c. a rerun or rollback: v1.0.1 from v1.0.1 with run a’s run ID passes', async () => {
      const result = await run(env({ SMOKE_VERSION: 'v1.0.1', SMOKE_PERSIST_FROM: 'v1.0.1', SMOKE_RUN_ID: runIdA }));
      expectAllPass(result);
    });

    it('d. basic with an empty token runs exactly checks 1 to 3, and so does basic with a malformed one', async () => {
      const empty = await run(env({ SMOKE_CHECKS: 'basic', SMOKE_MCP_TOKEN: '' }));
      expectAllPass(empty, 'basic');
      const malformed = await run(env({ SMOKE_CHECKS: 'basic', SMOKE_MCP_TOKEN: 'not-a-token' }));
      expectAllPass(malformed, 'basic');
    });

    /** The check whose reply holds a masked link, by the link's path. */
    function checkOf(pathname: string): number {
      if (pathname === '/settings/open') return 8;
      if (pathname === '/uploads/open') return 9;
      if (pathname.startsWith('/playback/fixture/smoke-persist-')) return 10;
      if (pathname.startsWith('/playback/fixture/smoke-run-')) return 11;
      throw new Error('A masked value that is none of the links the checks receive');
    }

    /** C11 on one run: exactly `expectedPaths` masked, each on the origin and before its check line, and no leak. */
    function expectMasking(result: SmokeRun, expectedPaths: string[]) {
      const masked = maskedValues(result);
      expect(masked.map((link) => new URL(link).pathname).sort()).toEqual([...expectedPaths].sort());
      const lines = stdoutLines(result);
      for (const link of masked) {
        expect(link.startsWith(`${service.origin}/`)).toBe(true);
        const n = checkOf(new URL(link).pathname);
        const maskAt = lines.indexOf(`::add-mask::${link}`);
        const checkAt = lines.findIndex((line) => line.startsWith(`smoke: check ${n} `));
        expect(maskAt).toBeGreaterThanOrEqual(0);
        expect(maskAt).toBeLessThan(checkAt);
      }
      expect(masked.find((link) => new URL(link).pathname === '/settings/open')).toMatch(/[?&]grant=[^&]+/);
      expect(masked.find((link) => new URL(link).pathname === '/uploads/open')).toMatch(/#grant=/);
      const leaks = [
        service.origin,
        '/uploads/open',
        '/settings/open',
        '/playback/',
        'grant=',
        'sig=',
        userId,
        smokePrompt,
        'mmup_',
      ];
      for (const line of resultLines(result)) {
        for (const leak of leaks) expect(line).not.toContain(leak);
      }
    }

    it('C11: run a masks its four links, each before its check line, and prints them nowhere else', () => {
      expectMasking(runA, [
        '/settings/open',
        '/uploads/open',
        '/playback/fixture/smoke-persist-v1_0_0',
        `/playback/fixture/smoke-run-${runIdA}`,
      ]);
    });

    it('C11: run b masks five links, check 10’s lookup among them', () => {
      expectMasking(runB, [
        '/settings/open',
        '/uploads/open',
        '/playback/fixture/smoke-persist-v1_0_0',
        '/playback/fixture/smoke-persist-v1_0_1',
        `/playback/fixture/smoke-run-${runIdB}`,
      ]);
    });
  });

  describe('each broken case fails exactly its check (C12)', () => {
    it('1: /readyz answering with a reason', async () => {
      service.serveStub((request, app) => {
        const { pathname } = new URL(request.url);
        if (request.method === 'GET' && pathname === '/readyz') {
          return stubJson(200, { status: 'ready', reason: 'migrations_pending' });
        }
        return app(request);
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v1.1.0' }), ['migrations_pending']), 1);
    });

    // Two cases, so that each of check 2's two requests is the one that catches its own case.
    it.each([
      ['a missing key', (key: string | null) => key === null, 'v1.2.0'],
      ['a wrong key', (key: string | null) => key !== null && key !== token, 'v1.2.1'],
    ])('2: /mcp accepting %s', async (_name, accepted, version) => {
      service.serveStub(async (request, app) => {
        if (new URL(request.url).pathname === '/mcp' && accepted(request.headers.get('x-api-key'))) {
          return app(await withHeaders(request, (headers) => headers.set('x-api-key', token)));
        }
        return app(request);
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: version })), 2);
    });

    it('3: /admin/users answering without a token', async () => {
      service.serveStub((request, app) => {
        const { pathname } = new URL(request.url);
        if (request.method === 'GET' && pathname === '/admin/users' && !request.headers.has('authorization')) {
          return stubJson(200, { users: [] });
        }
        return app(request);
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v1.3.0' })), 3);
    });

    it('4: /admin/users answering the user token', async () => {
      service.serveStub((request, app) => {
        const { pathname } = new URL(request.url);
        if (
          request.method === 'GET' &&
          pathname === '/admin/users' &&
          request.headers.get('authorization') === `Bearer ${token}`
        ) {
          return stubJson(200, { users: [] });
        }
        return app(request);
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v1.4.0' })), 4);
    });

    it('5: an extra tool in tools/list', async () => {
      service.serveStub(async (request, app) => {
        const { method } = await mcpMethod(request);
        const response = await app(request);
        if (method !== 'tools/list') return response;
        return rewriteMessages(response, (message) => {
          const tools = message.result?.tools;
          if (Array.isArray(tools)) tools.push({ name: 'extra_tool', inputSchema: { type: 'object' } });
        });
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v1.5.0' }), ['extra_tool']), 5);
    });

    it('6: upload_storage memory (a service built without the injected store)', async () => {
      const memory = await startSmokeService(database.handle, { uploadObjects: null });
      extraServices.push(memory);
      expectOnlyCheckFails(await run(env({ SMOKE_ORIGIN: memory.origin, SMOKE_VERSION: 'v1.6.0' })), 6);
    });

    it('6: provider_mode openrouter, upload_storage still s3', async () => {
      service.serveStub(async (request, app) => {
        const { tool } = await mcpMethod(request);
        const response = await app(request);
        if (tool !== 'get_service_info') return response;
        return rewritePayload(response, (payload) => ({
          ...payload,
          provider_mode: 'openrouter',
          upload_storage: 's3',
        }));
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v1.6.1' })), 6);
    });

    it('7: a wrong account (a user labelled other than smoke)', async () => {
      const other = await createUser(service.app, 'smoke-other');
      const result = await runSmoke(env({ SMOKE_MCP_TOKEN: other.token, SMOKE_VERSION: 'v1.7.0' }));
      expectOutputRules(result, {
        token: other.token,
        origin: service.origin,
        secrets: [token, userId, other.user.id, smokePrompt],
      });
      expectOnlyCheckFails(result, 7);
    });

    it('8: no settings link', async () => {
      service.serveStub(async (request, app) => {
        const { tool } = await mcpMethod(request);
        const response = await app(request);
        if (tool !== 'get_openrouter_key_status') return response;
        return rewritePayload(response, ({ settings_url: _removed, ...rest }) => rest);
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v1.8.0' })), 8);
    });

    it('9: an upload that inspect_upload does not see', async () => {
      const unknown = `mmup_${randomUUID()}`;
      service.serveStub(async (request, app) => {
        const { pathname } = new URL(request.url);
        const response = await app(request);
        if (request.method !== 'POST' || pathname !== '/uploads/open' || response.status !== 201) return response;
        await response.body?.cancel();
        return stubJson(201, { reference: unknown });
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v1.9.0' }), [unknown]), 9);
    });

    it('9: inspect_upload reporting another byte length', async () => {
      service.serveStub(async (request, app) => {
        const { tool } = await mcpMethod(request);
        const response = await app(request);
        if (tool !== 'inspect_upload') return response;
        return rewritePayload(response, (payload) => ({ ...payload, byte_length: 108 }));
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v1.9.1' })), 9);
    });

    it('9: inspect_upload reporting another reference', async () => {
      const other = `mmup_${randomUUID()}`;
      service.serveStub(async (request, app) => {
        const { tool } = await mcpMethod(request);
        const response = await app(request);
        if (tool !== 'inspect_upload') return response;
        return rewritePayload(response, (payload) => ({ ...payload, reference: other }));
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v1.9.2' }), [other]), 9);
    });

    it('9: the upload page answering as text/plain', async () => {
      service.serveStub(async (request, app) => {
        const { pathname } = new URL(request.url);
        const response = await app(request);
        if (request.method !== 'GET' || pathname !== '/uploads/open' || response.status !== 200) return response;
        const headers = new Headers(response.headers);
        headers.set('content-type', 'text/plain; charset=utf-8');
        headers.set('x-smoke-marker', marker);
        return new Response(response.body, { status: 200, headers });
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v1.9.3' })), 9);
    });

    it('10: a missing persistence job', async () => {
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v2.0.0', SMOKE_PERSIST_FROM: 'v9.9.9' })), 10);
    });

    it('11: a playback link that ignores ranges', async () => {
      service.serveStub(async (request, app) => {
        if (request.method === 'GET' && new URL(request.url).pathname.startsWith('/playback/')) {
          return app(await withHeaders(request, (headers) => headers.delete('range')));
        }
        return app(request);
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v2.1.0' })), 11);
    });

    it('11: a 206 with a valid content-range and a body longer than two bytes', async () => {
      service.serveStub(async (request, app) => {
        const response = await app(request);
        const { pathname } = new URL(request.url);
        if (request.method !== 'GET' || !pathname.startsWith('/playback/') || response.status !== 206) {
          return response;
        }
        const body = new Uint8Array(await response.arrayBuffer());
        const headers = new Headers(response.headers);
        headers.delete('content-length');
        headers.set('x-smoke-marker', marker);
        return new Response(new Uint8Array([...body, 0]), { status: 206, headers });
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v2.1.1' })), 11);
    });

    it('11: a 206 with a two-byte body and a content-range for other bytes', async () => {
      service.serveStub(async (request, app) => {
        const response = await app(request);
        const { pathname } = new URL(request.url);
        if (request.method !== 'GET' || !pathname.startsWith('/playback/') || response.status !== 206) {
          return response;
        }
        const headers = new Headers(response.headers);
        headers.set('content-range', (headers.get('content-range') ?? '').replace(/^bytes 0-1\//, 'bytes 1-2/'));
        headers.set('x-smoke-marker', marker);
        return new Response(await response.arrayBuffer(), { status: 206, headers });
      });
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v2.1.2' })), 11);
    });
  });

  describe('check 10’s other outcomes (C13)', () => {
    it('a. a run that failed its lookup still submitted its own job, which the next run finds', async () => {
      expectOnlyCheckFails(await run(env({ SMOKE_VERSION: 'v2.2.0', SMOKE_PERSIST_FROM: 'v9.9.7' })), 10);
      expectAllPass(await run(env({ SMOKE_VERSION: 'v2.2.1', SMOKE_PERSIST_FROM: 'v2.2.0' })));
    });

    it('b. a job under the looked-up ID with another prompt fails only check 10', async () => {
      const otherPrompt = 'A different synthetic prompt';
      const { client } = await connectClient(service.app, token, 'legacy');
      try {
        const submitted = await client.callTool({
          name: 'mobile_fixture',
          arguments: { action: 'submit', request_id: 'smoke-persist-v8_8_8', prompt: otherPrompt },
        });
        expect(submitted.isError).toBeFalsy();
      } finally {
        await client.close();
      }
      const result = await run(env({ SMOKE_VERSION: 'v2.3.0', SMOKE_PERSIST_FROM: 'v8.8.8' }), [otherPrompt]);
      expectOnlyCheckFails(result, 10);
    });
  });

  it('C14: links off the origin fail checks 8, 9 and 11 with link, and no request reaches that origin', async () => {
    const elsewhere = await countingServer();
    try {
      const offOrigin = await startSmokeService(database.handle, { publicOrigin: elsewhere.origin });
      extraServices.push(offOrigin);
      const result = await runSmoke(env({ SMOKE_ORIGIN: offOrigin.origin, SMOKE_VERSION: 'v2.4.0' }));
      expectOutputRules(result, { token, origin: offOrigin.origin, secrets: [userId, smokePrompt] });
      expect(resultLines(result)).toEqual(expectedResultLines('full', [8, 9, 11]));
      expect(result.code).toBe(1);
      expect(stderrLines(result)).toEqual([
        'smoke-live: check 8 link',
        'smoke-live: check 9 link',
        'smoke-live: check 11 link',
      ]);
      expect(elsewhere.count()).toBe(0);
    } finally {
      await elsewhere.close();
    }
  });

  describe('edges the token and the runner log depend on', () => {
    it('never follows a redirect: requests carrying the token fail with status, and nothing reaches the target', async () => {
      const elsewhere = await countingServer();
      try {
        service.serveStub((request, app) => {
          const carriesToken =
            request.headers.get('x-api-key') === token || request.headers.get('authorization') === `Bearer ${token}`;
          if (!carriesToken) return app(request);
          const location = `${elsewhere.origin}${new URL(request.url).pathname}`;
          return new Response(null, { status: 307, headers: { location, 'x-smoke-marker': marker } });
        });
        const result = await run(env({ SMOKE_VERSION: 'v2.5.0' }));
        const failing = [4, 5, 6, 7, 8, 9, 10, 11];
        expect(resultLines(result)).toEqual(expectedResultLines('full', failing));
        expect(stderrLines(result)).toEqual(failing.map((n) => `smoke-live: check ${n} status`));
        expect(result.code).toBe(1);
        expect(elsewhere.count()).toBe(0);
      } finally {
        await elsewhere.close();
      }
    });

    it.each([
      ['a line break', '\n::warning::smoke-injected'],
      ['a space', ' smoke-injected'],
    ])('a settings link holding %s is neither masked nor printed, and fails only check 8', async (_name, tail) => {
      service.serveStub(async (request, app) => {
        const { tool } = await mcpMethod(request);
        const response = await app(request);
        if (tool !== 'get_openrouter_key_status') return response;
        return rewritePayload(response, (payload) => ({
          ...payload,
          settings_url: String(payload.settings_url) + tail,
        }));
      });
      const result = await run(env({ SMOKE_VERSION: 'v2.6.0' }), ['smoke-injected']);
      expectOnlyCheckFails(result, 8);
      expect(stderrLines(result)).toEqual(['smoke-live: check 8 link']);
      expect(maskedValues(result).some((link) => new URL(link).pathname === '/settings/open')).toBe(false);
    });

    it.each([
      ['a username', 'smoke-user@'],
      ['a password', ':smoke-pass@'],
    ])('a settings link holding %s fails only check 8 with link', async (_name, userinfo) => {
      service.serveStub(async (request, app) => {
        const { tool } = await mcpMethod(request);
        const response = await app(request);
        if (tool !== 'get_openrouter_key_status') return response;
        return rewritePayload(response, (payload) => ({
          ...payload,
          settings_url: String(payload.settings_url).replace('http://', `http://${userinfo}`),
        }));
      });
      const result = await runSmoke(env({ SMOKE_VERSION: 'v2.6.1' }));
      // The link is masked before it is judged, and the masked-link rule admits no credentials, so its one mask
      // line is pinned here and the rules are checked on the rest.
      const credentialed = maskedValues(result).filter((link) => link.includes(userinfo));
      expect(credentialed).toHaveLength(1);
      expect(new URL(credentialed[0] as string).pathname).toBe('/settings/open');
      const rest = {
        ...result,
        stdout: result.stdout
          .split('\n')
          .filter((line) => line !== `::add-mask::${credentialed[0]}`)
          .join('\n'),
      };
      expectOutputRules(rest, {
        token,
        origin: service.origin,
        secrets: [userId, smokePrompt, 'smoke-user', 'smoke-pass'],
      });
      expectOnlyCheckFails(rest, 8);
      expect(stderrLines(result)).toEqual(['smoke-live: check 8 link']);
    });
  });

  describe('refusals (C15)', () => {
    type Row = {
      input: string;
      word: string;
      values: (port: number, origin: string) => Partial<SmokeEnv>;
      withoutAllowance?: true;
    };
    const rows: Row[] = [
      { input: 'SMOKE_CHECKS all', word: 'bad-checks', values: () => ({ SMOKE_CHECKS: 'all' }) },
      { input: 'SMOKE_ORIGIN empty', word: 'no-origin', values: () => ({ SMOKE_ORIGIN: '' }) },
      {
        input: 'SMOKE_ORIGIN with a path',
        word: 'bad-origin',
        values: () => ({ SMOKE_ORIGIN: 'https://media.example.test/path' }),
      },
      {
        input: 'loopback http without the allowance',
        word: 'origin-not-https',
        values: (_port, origin) => ({ SMOKE_ORIGIN: origin }),
        withoutAllowance: true,
      },
      {
        input: 'loopback http with the allowance set to true instead of 1',
        word: 'origin-not-https',
        values: (_port, origin) => ({ SMOKE_ORIGIN: origin, SMOKE_ALLOW_LOOPBACK_HTTP: 'true' }),
      },
      {
        input: 'http localhost with the allowance',
        word: 'origin-not-https',
        values: (port) => ({ SMOKE_ORIGIN: `http://localhost:${port}` }),
      },
      {
        input: 'http on another host with the allowance',
        word: 'origin-not-https',
        values: () => ({ SMOKE_ORIGIN: 'http://media.example.test' }),
      },
      { input: 'SMOKE_VERSION 1.0.0', word: 'bad-version', values: () => ({ SMOKE_VERSION: '1.0.0' }) },
      { input: 'SMOKE_PERSIST_FROM v1.0', word: 'bad-persist-from', values: () => ({ SMOKE_PERSIST_FROM: 'v1.0' }) },
      { input: 'SMOKE_RUN_ID 12a', word: 'bad-run-id', values: () => ({ SMOKE_RUN_ID: '12a' }) },
      { input: 'full with an empty token', word: 'no-smoke-token', values: () => ({ SMOKE_MCP_TOKEN: '' }) },
      {
        input: 'full with a malformed token',
        word: 'bad-smoke-token',
        values: () => ({ SMOKE_MCP_TOKEN: 'not-a-token' }),
      },
    ];

    it.each(rows)('$input: refused with $word, exit 2, no request', async ({ word, values, withoutAllowance }) => {
      const counting = await countingServer();
      try {
        // C10 a's values, with the counting server as the origin, and then the row's one wrong value.
        const merged = env({ SMOKE_ORIGIN: counting.origin, ...values(counting.port, counting.origin) });
        if (withoutAllowance) delete merged.SMOKE_ALLOW_LOOPBACK_HTTP;
        const result = await runSmoke(merged);
        expect(result.stdout).toBe(`smoke: refused: ${word}\n`);
        expect(result.stderr).toBe('');
        expect(result.code).toBe(2);
        expect(counting.count()).toBe(0);
        expectOutputRules(result, { token, origin: merged.SMOKE_ORIGIN, secrets: [] });
      } finally {
        await counting.close();
      }
    });
  });

  describe('the script’s text (C16)', () => {
    const forbiddenModules = [
      'node:fs',
      'node:fs/promises',
      'node:child_process',
      'node:worker_threads',
      'node:module',
      'node:net',
      'node:http',
      'node:https',
      'node:zlib',
    ];
    const newerApis = [
      'URL.parse(',
      'Promise.withResolvers',
      'Promise.try',
      'Array.fromAsync',
      'Object.groupBy',
      'Map.groupBy',
      'import.meta.main',
      'RegExp.escape',
      'Error.isError',
      'navigator',
      'WebSocket',
      'Iterator.from',
      'Float16Array',
      '.union(',
      '.intersection(',
      '.difference(',
      '.symmetricDifference(',
      '.isSubsetOf(',
      '.isSupersetOf(',
      '.isDisjointFrom(',
      'getOrInsert',
    ];
    const text = () => readFileSync(smokeScriptFile, 'utf8');

    it('imports only allowed node: built-ins, statically', () => {
      const source = text();
      const specifiers = [
        ...source.matchAll(/\b(?:import|export)\s[^'"`;]*?\bfrom\s*['"]([^'"]+)['"]/g),
        ...source.matchAll(/\bimport\s*['"]([^'"]+)['"]/g),
      ].map((match) => match[1] as string);
      for (const specifier of specifiers) {
        expect(specifier.startsWith('node:')).toBe(true);
        expect(isBuiltin(specifier)).toBe(true);
        expect(forbiddenModules).not.toContain(specifier);
      }
      expect(source).not.toContain('require(');
      expect(source).not.toContain('import(');
    });

    it('uses no API newer than Node 20', () => {
      const source = text();
      for (const api of newerApis) expect(source).not.toContain(api);
    });

    it('reads exactly the seven smoke env names', () => {
      const names = new Set(text().match(/SMOKE_[A-Z_]+/g) ?? []);
      expect([...names].sort()).toEqual(
        [
          'SMOKE_ALLOW_LOOPBACK_HTTP',
          'SMOKE_CHECKS',
          'SMOKE_MCP_TOKEN',
          'SMOKE_ORIGIN',
          'SMOKE_PERSIST_FROM',
          'SMOKE_RUN_ID',
          'SMOKE_VERSION',
        ].sort(),
      );
    });
  });
});
