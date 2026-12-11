import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createServer, type Server } from 'node:http';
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

// Harness for the live smoke script, shared/scripts/smoke-live.mjs (TASK-25.7): the service it runs
// against, the stub that breaks one check at a time, the child process, and the rules its output keeps.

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
] as const;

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
  /** Set to `1` unless a case leaves it out. */
  SMOKE_ALLOW_LOOPBACK_HTTP?: string;
}

export interface SmokeRun {
  stdout: string;
  stderr: string;
  code: number | null;
  signal: NodeJS.Signals | null;
}

/**
 * Runs the script as the workflow does: this Node, the one argument, the repository root as cwd,
 * and an env of exactly the smoke names, nothing inherited. Asynchronous, because the service it
 * talks to answers from this same process. A run that hangs is killed, so a test fails instead of stalling.
 */
export function runSmoke(env: SmokeEnv, killAfterMs = 25_000): Promise<SmokeRun> {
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

/** The C26 lines a run of `mode` prints when exactly the checks in `failing` fail. */
export function expectedResultLines(mode: 'basic' | 'full', failing: number[] = []): string[] {
  const count = mode === 'basic' ? 3 : 11;
  const lines = checkNames
    .slice(0, count)
    .map((name, index) => `smoke: check ${index + 1} ${name}: ${failing.includes(index + 1) ? 'fail' : 'pass'}`);
  lines.push(failing.length === 0 ? 'smoke: passed' : 'smoke: failed');
  return lines;
}

const c26Line = /^smoke: (check ([1-9]|1[01]) [a-z0-9-]{1,40}: (pass|fail)|passed|failed|refused: [a-z0-9-]{1,40})$/;
const stderrLine = /^smoke-live: check ([1-9]|1[01]) (timeout|network|status|reply|value|link)$/;
/** A masked link may only be one of the three kinds the service issues, on a loopback origin. */
const maskedLink = /^http:\/\/127\.0\.0\.1:[0-9]{1,5}\/(settings\/open\?|uploads\/open#|playback\/fixture\/)[^\s]*$/;

/**
 * The rules every run keeps (C4, H4): stdout holds only C26 lines and masked links; stderr only
 * the fixed failure lines; the token appears nowhere; the origin only inside masked links; and
 * none of `secrets` (markers, reply values) appears on either stream.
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
      if (origin) expect(line).not.toContain(origin);
    }
  }
  for (const line of stderrLines(run)) {
    expect(line).toMatch(stderrLine);
  }
  for (const stream of [run.stdout, run.stderr]) {
    if (token) expect(stream).not.toContain(token);
    expect(stream).not.toContain(marker);
    for (const secret of secrets) expect(stream).not.toContain(secret);
  }
  if (origin) expect(run.stderr).not.toContain(origin);
}

/** A loopback HTTP server whose handler a test can swap. */
export interface Listener {
  origin: string;
  port: number;
  setHandler: (handler: Handler) => void;
  close: () => Promise<void>;
}

export async function listen(initial: Handler = () => new Response(null, { status: 503 })): Promise<Listener> {
  let handler = initial;
  let server: ReturnType<typeof serve> | undefined;
  const address = await new Promise<AddressInfo>((resolve) => {
    server = serve({ fetch: (request: Request) => handler(request), hostname: '127.0.0.1', port: 0 }, resolve);
  });
  return {
    origin: `http://127.0.0.1:${address.port}`,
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

export interface SmokeService {
  /** Where the service listens: the child's SMOKE_ORIGIN. */
  origin: string;
  app: Awaited<ReturnType<typeof createService>>['app'];
  /** Serves the app itself again, after a stub. */
  serveApp: () => void;
  /** Serves `stub`, which gets the app's fetch to forward to. */
  serveStub: (stub: (request: Request, app: Handler) => Response | Promise<Response>) => void;
  close: () => Promise<void>;
}

/**
 * The service under test (H1): createService on `database`, served on a free loopback port.
 * Its PUBLIC_ORIGIN is that port's origin unless `publicOrigin` names another. The s3 double is
 * injected unless `uploadObjects` is `null`, which leaves the service to build its own (memory) store.
 */
export async function startSmokeService(
  database: DatabaseHandle,
  {
    publicOrigin,
    uploadObjects = s3Double(),
  }: { publicOrigin?: string; uploadObjects?: UploadObjectStore | null } = {},
): Promise<SmokeService> {
  const listener = await listen();
  const config = loadConfig({ ...required, PUBLIC_ORIGIN: publicOrigin ?? listener.origin });
  const resources = { logger: captureLog().logger, database };
  const { app } = await createService(config, uploadObjects ? { ...resources, uploadObjects } : resources);
  const forward: Handler = (request) => app.fetch(request);
  listener.setHandler(forward);
  return {
    origin: listener.origin,
    app,
    serveApp: () => listener.setHandler(forward),
    serveStub: (stub) => listener.setHandler((request) => stub(request, forward)),
    close: async () => {
      await listener.close();
      await app.closeMcp();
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

/** The JSON-RPC method of an MCP POST, or null. Reads a clone, so the request can still be forwarded. */
export async function mcpMethod(request: Request): Promise<{ method: string | null; tool: string | null }> {
  if (request.method !== 'POST' || new URL(request.url).pathname !== '/mcp') return { method: null, tool: null };
  try {
    const body = (await request.clone().json()) as { method?: unknown; params?: { name?: unknown } };
    const method = typeof body.method === 'string' ? body.method : null;
    const tool = method === 'tools/call' && typeof body.params?.name === 'string' ? body.params.name : null;
    return { method, tool };
  } catch {
    return { method: null, tool: null };
  }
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
