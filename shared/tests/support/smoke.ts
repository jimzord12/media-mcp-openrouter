import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { expect } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import type { DatabaseHandle } from '../../src/db/client.ts';
import { createService } from '../../src/service.ts';
import { closeHttpServer } from '../../src/shutdown.ts';
import { createFakeUploadObjectStore, type UploadObjectStore } from '../../src/uploads/objects.ts';
import type { UserSummary } from '../../src/users/service.ts';
import { required } from './config.ts';
import { captureLog } from './log.ts';
import type { ServerCredentials } from './tls.ts';
import { syntheticOpenRouterKey, videoKeyStore } from './video-jobs.ts';

// Harness for the live smoke script, shared/scripts/smoke-live.mjs (TASK-25.7, TASK-67.5): the services it runs
// against and their one clock, the record of what reached them, the stubs that break one check at a time, the
// child process, and the rules its output keeps.

/** The repository root, the parent of `shared/`: the child runs from here, as release.yml runs it. */
export const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url));
/** The script path, relative to the repository root, exactly as the workflow passes it. */
export const smokeScript = 'shared/scripts/smoke-live.mjs';
/** The script's own file, for reading its text. */
export const smokeScriptFile = fileURLToPath(new URL('../../scripts/smoke-live.mjs', import.meta.url));

/** The prompt every smoke job is submitted with. */
export const smokePrompt = 'Media MCP live smoke check';

/** The C26 check names, in check order: index 0 is check 1. */
export const checkNames = [
  'health-and-readiness',
  'mcp-refuses-bad-key',
  'admin-refuses-no-token',
  'admin-refuses-user-token',
  'mcp-tool-list',
  'service-info',
  'account',
  'openrouter-key-status',
  'upload',
  'persistence',
  'fixture-playback-range',
  'provider-is-fake',
  'fake-key',
  'generate-needs-price',
  'generate-with-frame',
  'generate-retry-and-capacity',
  'generate-after-completion',
] as const;

/** The words a failed check may give on stderr. */
export type FailureReason = 'timeout' | 'network' | 'status' | 'reply' | 'value' | 'link' | 'dependency';

/**
 * A value that must never reach either stream. The stub puts it in a header of every answer it
 * writes or rewrites, so a script that prints a header or a reply shows it.
 */
export const marker = `smoke-marker-${randomBytes(8).toString('hex')}`;

export type Handler = (request: Request) => Response | Promise<Response>;

export interface SmokeEnv {
  SMOKE_ORIGIN: string;
  SMOKE_MCP_TOKEN: string;
  SMOKE_CHECKS: string;
  SMOKE_PERSIST_FROM: string;
  SMOKE_VERSION: string;
  SMOKE_RUN_ID: string;
  SMOKE_RUN_ATTEMPT: string;
  /** Set to `1` unless a case leaves it out. */
  SMOKE_ALLOW_LOOPBACK_HTTP?: string;
  /** How far ahead the script's clock is at checks 16 and 17: `fastClock` unless a case sets it or leaves it out. */
  SMOKE_TEST_CLOCK_SKIP_MS?: string;
}

/** The clock skip of a fast run: check 16 is on time, and check 17 does not wait its 6 seconds. */
export const fastClock = '0,6000';

export interface SmokeRun {
  stdout: string;
  stderr: string;
  code: number | null;
  signal: NodeJS.Signals | null;
  /** When the child had ended, on `performance.now()`. */
  endedAt: number;
}

/**
 * Runs the script as the workflow does: this Node, the one argument, the repository root as cwd,
 * and an env of exactly the smoke names, nothing inherited. Asynchronous, because the service it
 * talks to answers from this same process. A run that hangs is killed, so a test fails instead of stalling;
 * `stop` kills it earlier, for a case that needs only the run's beginning.
 */
export function runSmoke(
  env: SmokeEnv,
  { killAfterMs = 25_000, stop }: { killAfterMs?: number; stop?: AbortSignal } = {},
): Promise<SmokeRun> {
  const childEnv: Record<string, string> = { ...env };
  if (process.platform === 'win32' && process.env.SystemRoot) childEnv.SystemRoot = process.env.SystemRoot;
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [smokeScript], {
      cwd: repositoryRoot,
      env: childEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    child.stdout.on('data', (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => stderr.push(chunk));
    const killer = setTimeout(() => child.kill('SIGKILL'), killAfterMs);
    stop?.addEventListener('abort', () => child.kill('SIGKILL'), { once: true });
    child.on('error', (error) => {
      clearTimeout(killer);
      reject(error);
    });
    child.on('close', (code, signal) => {
      clearTimeout(killer);
      resolve({
        stdout: Buffer.concat(stdout).toString('utf8'),
        stderr: Buffer.concat(stderr).toString('utf8'),
        code,
        signal,
        endedAt: performance.now(),
      });
    });
  });
}

/** Stdout's lines. Every line must end with `\n`, so a missing final newline fails here. */
export function stdoutLines(run: SmokeRun): string[] {
  expect(run.stdout.endsWith('\n'), 'stdout must end with a newline').toBe(true);
  return run.stdout.slice(0, -1).split('\n');
}

/** Stderr's lines, none when it is empty. */
export function stderrLines(run: SmokeRun): string[] {
  if (run.stderr === '') return [];
  return run.stderr.replace(/\n$/, '').split('\n');
}

/** Stdout without its `::add-mask::` lines. */
export function resultLines(run: SmokeRun): string[] {
  return stdoutLines(run).filter((line) => !line.startsWith('::add-mask::'));
}

/** The values of the `::add-mask::` lines, in order. */
export function maskedValues(run: SmokeRun): string[] {
  return stdoutLines(run)
    .filter((line) => line.startsWith('::add-mask::'))
    .map((line) => line.slice('::add-mask::'.length));
}

/**
 * The paths of the links masked for each check: those of the `::add-mask::` lines between the line of the check
 * before it and its own. A check with none is left out, and a link masked after the last check line is under 0.
 */
export function maskedPathsByCheck(run: SmokeRun): Record<number, string[]> {
  const byCheck: Record<number, string[]> = {};
  let waiting: string[] = [];
  for (const line of stdoutLines(run)) {
    if (line.startsWith('::add-mask::')) waiting.push(new URL(line.slice('::add-mask::'.length)).pathname);
    const check = /^smoke: check ([0-9]+) /.exec(line);
    if (check && waiting.length > 0) {
      byCheck[Number(check[1])] = waiting;
      waiting = [];
    }
  }
  if (waiting.length > 0) byCheck[0] = waiting;
  return byCheck;
}

/** The C26 lines a run of `mode` prints when exactly the checks in `failing` fail. */
export function expectedResultLines(mode: 'basic' | 'full', failing: number[] = []): string[] {
  const count = mode === 'basic' ? 3 : checkNames.length;
  const lines = checkNames
    .slice(0, count)
    .map((name, index) => `smoke: check ${index + 1} ${name}: ${failing.includes(index + 1) ? 'fail' : 'pass'}`);
  lines.push(failing.length === 0 ? 'smoke: passed' : 'smoke: failed');
  return lines;
}

/** A run in which every check of `mode` passes. */
export function expectAllPass(run: SmokeRun, mode: 'basic' | 'full' = 'full'): void {
  expect(resultLines(run)).toEqual(expectedResultLines(mode));
  expect(run.stderr).toBe('');
  expect(run.code).toBe(0);
}

/** A full run in which exactly the checks of `reasons` fail, each with its reason. */
export function expectChecksFail(run: SmokeRun, reasons: Record<number, FailureReason>): void {
  const failing = Object.keys(reasons).map(Number);
  expect(resultLines(run)).toEqual(expectedResultLines('full', failing));
  expect(stderrLines(run)).toEqual(failing.map((n) => `smoke-live: check ${n} ${reasons[n]}`));
  expect(run.code).toBe(1);
}

/** A full run in which exactly check `n` fails, with any reason (C12). */
export function expectOnlyCheckFails(run: SmokeRun, n: number): void {
  expect(resultLines(run)).toEqual(expectedResultLines('full', [n]));
  expect(run.code).toBe(1);
  const errors = stderrLines(run);
  expect(errors).toHaveLength(1);
  expect(errors[0]).toMatch(stderrLine);
  expect(errors[0]).toMatch(new RegExp(`^smoke-live: check ${n} `));
}

const c26Line = /^smoke: (check ([1-9]|1[0-7]) [a-z0-9-]{1,40}: (pass|fail)|passed|failed|refused: [a-z0-9-]{1,40})$/;
const stderrLine = /^smoke-live: check ([1-9]|1[0-7]) (timeout|network|status|reply|value|link|dependency)$/;
/** The start of a key, a settings session and an upload reference: none may appear on either stream. */
const secretPrefixes = ['sk-or-v1-', 'mmss_', 'mmup_'];
/** The start of a settings grant, which may appear only inside a masked link. */
const grantPrefix = 'mmgr_';
/** A masked link may only be one of the three kinds the service issues, on a loopback origin. */
const maskedLink = /^http:\/\/127\.0\.0\.1:[0-9]{1,5}\/(settings\/open\?|uploads\/open#|playback\/fixture\/)[^\s]*$/;

/**
 * The rules every run keeps (C4, H4): stdout holds only C26 lines and masked links; stderr only
 * the fixed failure lines; the token, a key, a settings session and an upload reference appear nowhere;
 * the origin and a settings grant only inside masked links; and none of `secrets` (markers, reply values)
 * appears on either stream.
 */
export function expectOutputRules(
  run: SmokeRun,
  { token, origin, secrets = [] }: { token: string; origin: string; secrets?: string[] },
): void {
  for (const line of stdoutLines(run)) {
    if (line.startsWith('::add-mask::')) {
      expect(line.slice('::add-mask::'.length)).toMatch(maskedLink);
    } else {
      expect(line).toMatch(c26Line);
      expect(line).not.toContain(grantPrefix);
      if (origin) expect(line).not.toContain(origin);
    }
  }
  for (const line of stderrLines(run)) {
    expect(line).toMatch(stderrLine);
  }
  for (const stream of [run.stdout, run.stderr]) {
    if (token) expect(stream).not.toContain(token);
    for (const secret of [marker, ...secretPrefixes, ...secrets]) expect(stream).not.toContain(secret);
  }
  expect(run.stderr).not.toContain(grantPrefix);
  if (origin) expect(run.stderr).not.toContain(origin);
}

/** A loopback HTTP server whose handler a test can swap. */
export interface Listener {
  origin: string;
  port: number;
  setHandler: (handler: Handler) => void;
  close: () => Promise<void>;
}

/** With `tls`, the server speaks HTTPS with those credentials. */
export async function listen(
  initial: Handler = () => new Response(null, { status: 503 }),
  tls?: ServerCredentials,
): Promise<Listener> {
  let handler = initial;
  let server: ReturnType<typeof serve> | undefined;
  const options = { fetch: (request: Request) => handler(request), hostname: '127.0.0.1', port: 0 };
  const address = await new Promise<AddressInfo>((resolve) => {
    server = serve(tls ? { ...options, createServer: createHttpsServer, serverOptions: tls } : options, resolve);
  });
  return {
    origin: `${tls ? 'https' : 'http'}://127.0.0.1:${address.port}`,
    port: address.port,
    setHandler: (next) => {
      handler = next;
    },
    close: async () => {
      if (server) await closeHttpServer(server);
    },
  };
}

/**
 * A loopback server that answers every request with 500 and counts them. It also listens on `::1`
 * at the same port when it can, so a request to `localhost` reaches it whichever address it resolves to.
 */
export async function countingServer(): Promise<{
  origin: string;
  port: number;
  count: () => number;
  close: () => Promise<void>;
}> {
  let count = 0;
  const onRequest = (_request: unknown, response: { statusCode: number; end: () => void }) => {
    count += 1;
    response.statusCode = 500;
    response.end();
  };
  const listenOn = (server: Server, host: string, port: number) =>
    new Promise<AddressInfo>((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, host, () => resolve(server.address() as AddressInfo));
    });
  const servers: Server[] = [createServer(onRequest)];
  const { port } = await listenOn(servers[0] as Server, '127.0.0.1', 0);
  const v6 = createServer(onRequest);
  try {
    await listenOn(v6, '::1', port);
    servers.push(v6);
  } catch {
    // No IPv6 loopback here: `localhost` can then only resolve to 127.0.0.1.
  }
  return {
    origin: `http://127.0.0.1:${port}`,
    port,
    count: () => count,
    close: async () => {
      for (const server of servers) {
        server.closeAllConnections();
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    },
  };
}

/** Keeps bytes in memory and reports itself as S3 (TASK-25.2 C3, C4). */
export function s3Double(): UploadObjectStore {
  return { ...createFakeUploadObjectStore(), kind: 's3', namespace: `s3:${randomBytes(32).toString('hex')}` };
}

/** Answers a request in the service's place, or forwards it to `app`, the app's own fetch. */
export type Stub = (request: Request, app: Handler) => Response | Promise<Response>;

export interface SmokeService {
  /** Where the service listens: the child's SMOKE_ORIGIN. */
  origin: string;
  app: Awaited<ReturnType<typeof createService>>['app'];
  /** Serves the app itself again, after a stub. */
  serveApp: () => void;
  /** Serves `stub`, which gets the app's fetch to forward to. */
  serveStub: (stub: Stub) => void;
  close: () => Promise<void>;
}

export interface SmokeServiceOptions {
  publicOrigin?: string;
  uploadObjects?: UploadObjectStore | null;
}

/**
 * The service under test (H1): createService on `database` with the clock `now`, served on a free loopback port.
 * Its PUBLIC_ORIGIN is that port's origin unless `publicOrigin` names another. The s3 double is
 * injected unless `uploadObjects` is `null`, which leaves the service to build its own (memory) store.
 * Every request passes through `observe` before the app or the stub gets it.
 */
async function startSmokeService(
  database: DatabaseHandle,
  { now, observe }: { now: () => Date; observe: Stub },
  { publicOrigin, uploadObjects = s3Double() }: SmokeServiceOptions = {},
): Promise<SmokeService> {
  const listener = await listen();
  const config = loadConfig({ ...required, PUBLIC_ORIGIN: publicOrigin ?? listener.origin });
  const resources = { logger: captureLog().logger, database, now };
  const { app } = await createService(config, uploadObjects ? { ...resources, uploadObjects } : resources);
  const forward: Handler = (request) => app.fetch(request);
  const serveApp = () => listener.setHandler((request) => observe(request, forward));
  serveApp();
  return {
    origin: listener.origin,
    app,
    serveApp,
    serveStub: (stub) => listener.setHandler((request) => observe(request, (observed) => stub(observed, forward))),
    close: async () => {
      await listener.close();
      await app.closeMcp();
    },
  };
}

/** One request that reached a service or its stub. */
export interface RecordedRequest {
  method: string;
  /** The path with its query, as the script sent it. */
  path: string;
  /** What was asked: the tool called, else the JSON-RPC method, else the HTTP method and the path without its query. */
  label: string;
  /** The arguments of a tool call. */
  args: Record<string, unknown> | null;
  /** The fields of a form post. */
  form: Record<string, string> | null;
  headers: Headers;
  /** Both on `performance.now()`. The answer is timed once it is complete, before the script can have read it. */
  arrivedAt: number;
  answeredAt: number | null;
}

/** A run with the requests it made, in the order they arrived. */
export interface RecordedRun extends SmokeRun {
  requests: RecordedRequest[];
}

/** Everything a smoke test file runs on: one database, its services with their one clock, and the smoke user. */
export interface SmokeBench {
  /** The service every run goes to, unless its env names another. */
  service: SmokeService;
  /** The smoke user's token and ID. */
  token: string;
  userId: string;
  /** Another service on the same database and clock, closed with the bench. */
  startService: (options: SmokeServiceOptions) => Promise<SmokeService>;
  /** A full, fast run's values against `service`, with a run ID of its own; `overrides` changes some. */
  env: (overrides?: Partial<SmokeEnv>) => SmokeEnv;
  /** Runs the script and checks the rules every run keeps, with the values it handled that must not show. */
  run: (values: SmokeEnv, secrets?: string[], stop?: AbortSignal) => Promise<RecordedRun>;
  /** As `run`, without checking the output rules: for a case that checks them itself. */
  runUnchecked: (values: SmokeEnv, stop?: AbortSignal) => Promise<RecordedRun>;
  /** Leaves the user (the smoke user unless given) with a stored fake key, or with none. */
  storeKey: (userId?: string) => Promise<void>;
  clearKey: (userId?: string) => Promise<void>;
  close: () => Promise<void>;
}

/** A fake job holds its slot for 5 seconds, so each run starts this much later than the last one ended. */
const betweenRunsMs = 5_000;
/** What a fast run skips before check 17. */
const skippedWaitMs = 6_000;

/**
 * Sets up a migrated `database` for the script. Its services share one clock, the real one plus what the bench
 * adds: with clocks of their own they would read each other's jobs as active. The bench moves it on before each
 * run, and in a run that skips check 17's wait also when that run's `-after` request arrives.
 */
export async function createSmokeBench(database: DatabaseHandle): Promise<SmokeBench> {
  let aheadMs = 0;
  let skipsWait = false;
  let requests: RecordedRequest[] = [];
  let runCounter = 0;
  const now = () => new Date(Date.now() + aheadMs);

  const observe: Stub = async (request, next) => {
    const { pathname, search } = new URL(request.url);
    const recorded: RecordedRequest = {
      method: request.method,
      path: pathname + search,
      label: `${request.method} ${pathname}`,
      args: null,
      form: null,
      headers: new Headers(request.headers),
      arrivedAt: performance.now(),
      answeredAt: null,
    };
    requests.push(recorded);
    const { method, tool, args } = await mcpMethod(request);
    recorded.label = tool ?? method ?? recorded.label;
    recorded.args = args;
    if ((request.headers.get('content-type') ?? '').startsWith('application/x-www-form-urlencoded')) {
      recorded.form = Object.fromEntries(new URLSearchParams(await request.clone().text()));
    }
    if (skipsWait && tool === 'generate_video' && String(args?.request_id).endsWith('-after')) {
      aheadMs += skippedWaitMs;
    }
    const response = await next(request);
    const body = response.body ? await response.arrayBuffer() : null;
    recorded.answeredAt = performance.now();
    return new Response(body, { status: response.status, headers: response.headers });
  };

  const services: SmokeService[] = [];
  const startService = async (options: SmokeServiceOptions) => {
    const started = await startSmokeService(database, { now, observe }, options);
    services.push(started);
    return started;
  };
  const service = await startService({});
  const smoke = await createUser(service.app, 'smoke');
  const keyStore = videoKeyStore(database.db, { now });

  const changeKey = async (userId: string, apiKey: string | null) => {
    const { configured, revision } = await keyStore.status(userId);
    if (configured === (apiKey !== null)) return;
    // A key change is refused while the last run's job is active.
    aheadMs += betweenRunsMs;
    await keyStore.change(userId, revision, apiKey);
  };

  const runUnchecked = async (values: SmokeEnv, stop?: AbortSignal): Promise<RecordedRun> => {
    aheadMs += betweenRunsMs;
    skipsWait = /^[0-9]{1,5},6000$/.test(values.SMOKE_TEST_CLOCK_SKIP_MS ?? '');
    const made: RecordedRequest[] = [];
    requests = made;
    const result = await runSmoke(values, stop ? { stop } : {});
    return { ...result, requests: made };
  };

  return {
    service,
    token: smoke.token,
    userId: smoke.user.id,
    startService,
    env: (overrides = {}) => ({
      SMOKE_ORIGIN: service.origin,
      SMOKE_MCP_TOKEN: smoke.token,
      SMOKE_CHECKS: 'full',
      SMOKE_PERSIST_FROM: '',
      SMOKE_VERSION: 'v1.0.0',
      SMOKE_RUN_ID: String(1000 + ++runCounter),
      SMOKE_RUN_ATTEMPT: '1',
      SMOKE_ALLOW_LOOPBACK_HTTP: '1',
      SMOKE_TEST_CLOCK_SKIP_MS: fastClock,
      ...overrides,
    }),
    run: async (values, secrets = [], stop) => {
      const result = await runUnchecked(values, stop);
      // What the settings pages gave the script. The grant is left out: it is in a masked link.
      const settingsValues = result.requests.flatMap(({ form }) => [form?.key, form?.csrf, form?.revision]);
      expectOutputRules(result, {
        token: values.SMOKE_MCP_TOKEN || smoke.token,
        origin: values.SMOKE_ORIGIN,
        secrets: [smoke.user.id, smokePrompt, ...settingsValues.filter((value) => value !== undefined), ...secrets],
      });
      return result;
    },
    runUnchecked,
    storeKey: (userId = smoke.user.id) => changeKey(userId, syntheticOpenRouterKey),
    clearKey: (userId = smoke.user.id) => changeKey(userId, null),
    close: async () => {
      for (const started of services) await started.close();
    },
  };
}

/** A user created through the app's own admin route (H2). */
export async function createUser(
  app: SmokeService['app'],
  label: string,
): Promise<{ user: UserSummary; token: string }> {
  const created = await app.request('/admin/users', {
    method: 'POST',
    headers: { authorization: `Bearer ${required.ADMIN_BEARER_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ label }),
  });
  expect(created.status).toBe(201);
  return (await created.json()) as { user: UserSummary; token: string };
}

// The stub's tools. Each builds a fresh request or answer rather than changing one in place.

interface McpCall {
  method: string | null;
  tool: string | null;
  args: Record<string, unknown> | null;
}

/**
 * The JSON-RPC method of an MCP POST, or null, and of a tool call its tool and arguments. Reads a clone, so the
 * request can still be forwarded.
 */
export async function mcpMethod(request: Request): Promise<McpCall> {
  const none: McpCall = { method: null, tool: null, args: null };
  if (request.method !== 'POST' || new URL(request.url).pathname !== '/mcp') return none;
  try {
    const body = (await request.clone().json()) as {
      method?: unknown;
      params?: { name?: unknown; arguments?: unknown };
    };
    const method = typeof body.method === 'string' ? body.method : null;
    const tool = method === 'tools/call' && typeof body.params?.name === 'string' ? body.params.name : null;
    return { method, tool, args: tool === null ? null : (body.params?.arguments as Record<string, unknown>) };
  } catch {
    return none;
  }
}

/** Forwards every request to the app but the `nth` that `matches`, which `answer` gets. */
function onNth(matches: (request: Request) => boolean | Promise<boolean>, nth: number, answer: Stub): Stub {
  let seen = 0;
  return async (request, app) => {
    if (!(await matches(request))) return app(request);
    seen += 1;
    return seen === nth ? answer(request, app) : app(request);
  };
}

/**
 * One call of a tool in a run: the `nth` (the first unless given) of those whose request ID ends in `idEnds`, when
 * that is given. Several checks call the same tools, so a stub names the call of the check it breaks.
 */
export interface CallTarget {
  tool: string;
  idEnds?: string;
  nth?: number;
}

/** A stub that gives one tool call to `answer` and forwards all else. */
export function onCall({ tool, idEnds = '', nth = 1 }: CallTarget, answer: Stub): Stub {
  const matches = async (request: Request) => {
    const call = await mcpMethod(request);
    return call.tool === tool && (idEnds === '' || String(call.args?.request_id).endsWith(idEnds));
  };
  return onNth(matches, nth, answer);
}

/** A stub that rewrites the payload of the app's answer to one tool call. */
export function onReply(target: CallTarget, edit: Parameters<typeof rewritePayload>[1]): Stub {
  return onCall(target, async (request, app) => rewritePayload(await app(request), edit));
}

/** A stub that gives the `nth` request of one method and path to `answer` and forwards all else. */
export function onRoute(method: string, pathname: string, answer: Stub, nth = 1): Stub {
  return onNth((request) => request.method === method && new URL(request.url).pathname === pathname, nth, answer);
}

/** A copy of `request` with its headers changed by `edit`. The body is read first, so nothing streams twice. */
export async function withHeaders(request: Request, edit: (headers: Headers) => void): Promise<Request> {
  const headers = new Headers(request.headers);
  edit(headers);
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  return new Request(request.url, {
    method: request.method,
    headers,
    ...(hasBody ? { body: await request.arrayBuffer() } : {}),
  });
}

/** An answer the stub writes itself, carrying the marker header. */
export function stubJson(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'x-smoke-marker': marker },
  });
}

type Message = Record<string, unknown> & { result?: Record<string, unknown> };

/**
 * Rewrites every JSON-RPC message in an MCP answer with `edit`, keeping its content type: an event
 * stream stays an event stream (each event's data lines become one), and a JSON answer stays JSON.
 */
export async function rewriteMessages(response: Response, edit: (message: Message) => void): Promise<Response> {
  const type = response.headers.get('content-type') ?? '';
  const text = await response.text();
  let body: string;
  if (type.startsWith('text/event-stream')) {
    body = text
      .split(/\r?\n\r?\n/)
      .map((event) => {
        const lines = event.split(/\r?\n/);
        const data = lines.filter((line) => line.startsWith('data:')).map((line) => line.slice(5).replace(/^ /, ''));
        if (data.length === 0) return event;
        const message = JSON.parse(data.join('\n')) as Message;
        edit(message);
        return [...lines.filter((line) => !line.startsWith('data:')), `data: ${JSON.stringify(message)}`].join('\n');
      })
      .join('\n\n');
  } else {
    const message = JSON.parse(text) as Message;
    edit(message);
    body = JSON.stringify(message);
  }
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.set('x-smoke-marker', marker);
  return new Response(body, { status: response.status, headers });
}

/** Rewrites a tool call's payload: `structuredContent` and the JSON text content alike. */
export function rewritePayload(
  response: Response,
  edit: (payload: Record<string, unknown>) => Record<string, unknown>,
): Promise<Response> {
  return rewriteMessages(response, (message) => {
    const result = message.result;
    if (!result || typeof result.structuredContent !== 'object' || result.structuredContent === null) return;
    const payload = edit({ ...(result.structuredContent as Record<string, unknown>) });
    result.structuredContent = payload;
    result.content = [{ type: 'text', text: JSON.stringify(payload) }];
  });
}
