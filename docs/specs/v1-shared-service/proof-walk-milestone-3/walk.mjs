// The Proof Walk of Milestone 3 (TASK-25, "Live service"). It uses the real feature once for each acceptance
// criterion Delivery proves (L1, L2, L3, L4, L5 and L9), and prints what it did and what it saw, one section per
// criterion. L6, L7, L8 and L10 are Release's. Run it from the repository root, with TEST_DATABASE_URL naming a
// disposable PostgreSQL server (the integration tests' one) and shared/'s dependencies installed:
//
//   TEST_DATABASE_URL=postgres://... node docs/specs/v1-shared-service/proof-walk-milestone-3/walk.mjs > docs/specs/v1-shared-service/proof-walk-milestone-3/output.txt
//
// It needs shared/'s Node (26 or later), a POSIX shell for its stand-in pnpm, and pnpm on PATH. It exits 0 only when
// every proof is green. It uses Node built-ins, and pg, drizzle-orm and the code under test from shared/ (its
// installed node_modules, its sources, and the synthetic TLS helpers in shared/tests/support/tls.ts).
//
// Its data is synthetic. It creates scratch databases on the TEST_DATABASE_URL server and drops them at the end. A
// proxy on 127.0.0.1 answers PostgreSQL's TLS request with a certificate made for this run by a certificate
// authority made for this run, and passes the bytes on to that plain server, so production's verified TLS is used
// for real. An HTTPS stand-in on 127.0.0.1 plays S3 storage, trusted by the app only through NODE_EXTRA_CA_CERTS. The
// app is the real shared/src/main.ts, started as a child process on loopback ports. Every made-up value that could
// look like a secret carries the marker "pwmark3"; the walk never prints it, nor the tokens, the database URL's
// password or a local path, and it checks that before printing. It never calls OpenRouter, S3, Northflank or GitHub.
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer as createHttpServer } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { createRequire } from 'node:module';
import { createServer as createNetServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const SHARED = join(ROOT, 'shared');
const requireShared = createRequire(join(SHARED, 'package.json'));
const importShared = (relative) => import(pathToFileURL(join(SHARED, relative)).href);
const pg = requireShared('pg');
const { migrate } = await import(pathToFileURL(requireShared.resolve('drizzle-orm/node-postgres/migrator')).href);
const { loadConfig, loadMigrationConfig } = await importShared('src/config.ts');
const { databasePoolOptions, migrationsFolder } = await importShared('src/db/client.ts');
const { createUploadObjectStore } = await importShared('src/uploads/objects.ts');
const { createTestCertificates, startTlsProxy } = await importShared('tests/support/tls.ts');
const SCRATCH = mkdtempSync(join(tmpdir(), 'proof-walk-m3-'));

// ------------------------------------------------------------------ synthetic data
const MARK = 'pwmark3';
const DB_URL = process.env.TEST_DATABASE_URL ?? '';
const ADMIN_TOKEN = randomBytes(32).toString('base64url');
const ENCRYPTION_SECRET = randomBytes(32).toString('base64');
const PLAYBACK_SECRET = randomBytes(32).toString('base64url');
const S3_ACCESS = `${MARK}-access-id`;
const S3_SECRET = `${MARK}-secret-key`;
const BUCKET = `${MARK}-bucket`;
const FAKE_PASSWORD = `${MARK}-db-password`;
const certificates = createTestCertificates();
const CA_FILE = join(SCRATCH, 'walk-ca.pem');
writeFileSync(CA_FILE, `${certificates.caPem}\n`);
// Values no output may hold. The smoke token is added when the smoke user exists.
const SECRETS = [MARK, ADMIN_TOKEN, ENCRYPTION_SECRET, PLAYBACK_SECRET, FAKE_PASSWORD, SCRATCH, ROOT.replace(/[\\/]$/, '')];
if (DB_URL !== '' && URL.canParse(DB_URL) && new URL(DB_URL).password !== '') {
  SECRETS.push(decodeURIComponent(new URL(DB_URL).password));
}
const leaksIn = (text) => SECRETS.filter((secret) => secret !== '' && text.includes(secret));

// ------------------------------------------------------------------ output, buffered per section
const sections = [];
function makeSection(id, title) {
  const s = { id, title, lines: [`\n== ${id}: ${title}`], failures: [] };
  s.did = (text) => s.lines.push(`  did:  ${text}`);
  s.saw = (text) => s.lines.push(`  saw:  ${text}`);
  s.note = (text) => s.lines.push(`  note: ${text}`);
  s.expect = (ok, text) => {
    s.lines.push(`  ${ok ? 'ok  ' : 'FAIL'}  ${text}`);
    if (!ok) s.failures.push(text);
    return ok;
  };
  sections.push(s);
  return s;
}
const json = (value) => JSON.stringify(value);

// ------------------------------------------------------------------ processes and ports
function freePort() {
  return new Promise((resolve, reject) => {
    const server = createNetServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

const baseProcessEnv = () => {
  const env = {};
  for (const name of ['PATH', 'SYSTEMROOT', 'SystemRoot']) if (process.env[name] !== undefined) env[name] = process.env[name];
  return env;
};

/** Runs a command to completion with exactly `env` (plus PATH): its exit code and both streams. */
function run(command, args, env, { cwd = ROOT, timeoutMs = 60_000, inheritPath = true, shell = false } = {}) {
  const merged = { ...(inheritPath ? baseProcessEnv() : {}), ...env };
  for (const [name, value] of Object.entries(merged)) if (value === undefined) delete merged[name];
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env: merged, shell, stdio: ['ignore', 'pipe', 'pipe'] });
    const out = [];
    const err = [];
    child.stdout.on('data', (chunk) => out.push(chunk));
    child.stderr.on('data', (chunk) => err.push(chunk));
    const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs);
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8') });
    });
  });
}

const migrateEntry = (env, args = ['--check']) => run(process.execPath, ['src/db/migrate.ts', ...args], env, { cwd: SHARED });

// ------------------------------------------------------------------ databases
async function adminQuery(statement, url = DB_URL) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    return await client.query(statement);
  } finally {
    await client.end();
  }
}
const scratchDatabases = [];
async function scratchDatabase() {
  const name = `pw3_${randomBytes(5).toString('hex')}`;
  await adminQuery(`create database ${name}`);
  scratchDatabases.push(name);
  const url = new URL(DB_URL);
  url.pathname = `/${name}`;
  return { name, url: url.toString() };
}

/** The relations outside the system schemas and the recorded migrations, read on a connection of its own. */
async function snapshot(url) {
  const relations = await adminQuery(
    `select n.nspname || '.' || c.relname as name from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname not in ('pg_catalog', 'information_schema') and n.nspname not like 'pg\\_toast%' order by 1`,
    url,
  );
  const present = await adminQuery(`select to_regclass('drizzle.__drizzle_migrations') is not null as present`, url);
  const migrations = present.rows[0].present
    ? (await adminQuery('select id, hash from drizzle.__drizzle_migrations order by id', url)).rows
    : null;
  return { relations: relations.rows.map((row) => row.name), migrations };
}

/** A scratch database with every migration but the last applied. */
async function pendingDatabase() {
  const database = await scratchDatabase();
  const copy = await mkdtemp(join(SCRATCH, 'migrations-'));
  await cp(migrationsFolder, copy, { recursive: true });
  const journalPath = join(copy, 'meta', '_journal.json');
  const journal = JSON.parse(await readFile(journalPath, 'utf8'));
  journal.entries = journal.entries.slice(0, -1);
  await writeFile(journalPath, JSON.stringify(journal));
  const pool = new pg.Pool({ connectionString: database.url, max: 1 });
  try {
    const { drizzle } = await import(pathToFileURL(requireShared.resolve('drizzle-orm/node-postgres')).href);
    await migrate(drizzle(pool), { migrationsFolder: copy, migrationsSchema: 'drizzle', migrationsTable: '__drizzle_migrations' });
  } finally {
    await pool.end();
    await rm(copy, { recursive: true, force: true });
  }
  return { ...database, applied: journal.entries.length, total: journal.entries.length + 1 };
}

const upstream = () => {
  const url = new URL(DB_URL);
  return { host: url.hostname, port: Number(url.port || 5432) };
};
/** `database` reached through a TLS proxy on 127.0.0.1, with `query` as the whole query string. */
function through(proxy, database, query = 'sslmode=disable') {
  const url = new URL(database.url);
  url.hostname = '127.0.0.1';
  url.port = String(proxy.port);
  url.search = query;
  return url.toString();
}

// ------------------------------------------------------------------ the S3 stand-in (HTTPS, in memory)
async function startS3() {
  const objects = new Map();
  const requests = [];
  let version = 0;
  const server = createHttpsServer({ cert: certificates.loopback.cert, key: certificates.loopback.key }, (req, res) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      const url = new URL(req.url, 'https://127.0.0.1');
      requests.push({ method: req.method, bucket: url.pathname.split('/')[1], bytes: body.length, type: req.headers['content-type'] ?? null });
      // The SDK adds `?x-id=PutObject`; an object is kept by its path.
      if (req.method === 'PUT') {
        const id = `v${++version}`;
        objects.set(url.pathname, { body, id, type: req.headers['content-type'] });
        res.writeHead(200, { etag: '"walk"', 'x-amz-version-id': id });
        res.end();
        return;
      }
      const stored = objects.get(url.pathname);
      if (req.method === 'GET' && stored) {
        res.writeHead(200, { 'content-length': stored.body.length, 'content-type': stored.type, 'x-amz-version-id': stored.id });
        res.end(stored.body);
        return;
      }
      res.writeHead(500, { 'content-type': 'application/xml' });
      res.end('<Error><Code>InternalError</Code></Error>');
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    origin: `https://127.0.0.1:${server.address().port}`,
    requests: () => [...requests],
    close: () => new Promise((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }),
  };
}

// ------------------------------------------------------------------ the app, the real main.ts
const apps = [];
// A walk stopped from outside still stops the apps it started.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    for (const { child } of apps) child.kill('SIGTERM');
    process.exit(1);
  });
}
/** Starts shared/src/main.ts with `env` on `port`, and waits for its `listening` line or its exit. */
async function startApp(env, port) {
  const child = spawn(process.execPath, ['src/main.ts'], {
    cwd: SHARED,
    env: { ...baseProcessEnv(), NODE_EXTRA_CA_CERTS: CA_FILE, HOST: '127.0.0.1', PORT: String(port), LOG_LEVEL: 'info', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const app = { origin: `http://127.0.0.1:${port}`, port, records: [], stderr: '', code: undefined };
  apps.push({ app, child });
  let buffered = '';
  const exited = new Promise((resolve) => child.on('close', (code) => { app.code = code; resolve(code); }));
  const listening = new Promise((resolve) => {
    child.stdout.on('data', (chunk) => {
      buffered += chunk.toString('utf8');
      const lines = buffered.split('\n');
      buffered = lines.pop();
      for (const line of lines) {
        try {
          const record = JSON.parse(line);
          app.records.push(record);
          if (record.msg === 'listening') resolve(true);
        } catch {
          // Not a log line.
        }
      }
    });
  });
  child.stderr.on('data', (chunk) => { app.stderr += chunk.toString('utf8'); });
  const timeout = new Promise((resolve) => setTimeout(() => resolve('timeout'), 30_000));
  app.started = (await Promise.race([listening, exited.then(() => false), timeout])) === true;
  app.exited = exited;
  app.stop = async () => {
    if (app.code === undefined) child.kill('SIGTERM');
    await exited;
  };
  return app;
}

const appEnv = (databaseUrl, extra = {}) => ({
  NODE_ENV: 'production',
  MEDIA_PROVIDER: 'fake',
  ADMIN_BEARER_TOKEN: ADMIN_TOKEN,
  OPENROUTER_KEY_ENCRYPTION_SECRET: ENCRYPTION_SECRET,
  PLAYBACK_SIGNING_SECRET: PLAYBACK_SECRET,
  DATABASE_URL: databaseUrl,
  DATABASE_CA_CERT: certificates.caPem,
  ...extra,
});
const s3Env = (s3) => ({
  S3_BUCKET: BUCKET,
  S3_ENDPOINT: s3.origin,
  AWS_REGION: 'walk-region-1',
  AWS_ACCESS_KEY_ID: S3_ACCESS,
  AWS_SECRET_ACCESS_KEY: S3_SECRET,
});

// ------------------------------------------------------------------ a small MCP client, raw JSON-RPC over HTTP
function messagesOf(contentType, text) {
  if (contentType.startsWith('application/json')) return [JSON.parse(text)];
  const messages = [];
  for (const event of text.split(/\r?\n\r?\n/)) {
    const data = event.split(/\r?\n/).filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trimStart());
    if (data.length > 0) messages.push(JSON.parse(data.join('\n')));
  }
  return messages;
}
async function mcpSession(origin, token) {
  let id = 0;
  const post = async (message, initialize = false) => {
    const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'x-api-key': token };
    if (!initialize) headers['mcp-protocol-version'] = '2025-06-18';
    const response = await fetch(`${origin}/mcp`, { method: 'POST', headers, body: JSON.stringify(message), signal: AbortSignal.timeout(15_000) });
    const text = await response.text();
    if (message.id === undefined) return null;
    return messagesOf(response.headers.get('content-type') ?? '', text).find((reply) => reply.id === message.id);
  };
  await post({ jsonrpc: '2.0', id: ++id, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'proof-walk', version: '1' } } }, true);
  await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
  return {
    call: async (name, args = {}) => (await post({ jsonrpc: '2.0', id: ++id, method: 'tools/call', params: { name, arguments: args } }))?.result?.structuredContent,
  };
}
async function createUser(origin, label) {
  const response = await fetch(`${origin}/admin/users`, {
    method: 'POST',
    headers: { authorization: `Bearer ${ADMIN_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ label }),
    signal: AbortSignal.timeout(15_000),
  });
  return { status: response.status, ...(await response.json()) };
}
async function getText(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  return { status: response.status, body: await response.text() };
}

// ------------------------------------------------------------------ the smoke script
const CHECK_NAMES = ['health-and-readiness', 'mcp-refuses-bad-key', 'admin-refuses-no-token', 'admin-refuses-user-token', 'mcp-tool-list', 'service-info', 'account', 'openrouter-key-status', 'upload', 'persistence', 'fixture-playback-range'];
const expectedLines = (mode, failing = []) => [
  ...CHECK_NAMES.slice(0, mode === 'basic' ? 3 : 11).map((name, index) => `smoke: check ${index + 1} ${name}: ${failing.includes(index + 1) ? 'fail' : 'pass'}`),
  failing.length === 0 ? 'smoke: passed' : 'smoke: failed',
];
let smokeRunCounter = 7000;
/** The script as release.yml runs it: this Node, no argument, the repository root, only the smoke names in its env. */
async function smoke(values) {
  const env = { SMOKE_CHECKS: 'full', SMOKE_PERSIST_FROM: '', SMOKE_RUN_ID: String(++smokeRunCounter), SMOKE_ALLOW_LOOPBACK_HTTP: '1', ...values };
  for (const [name, value] of Object.entries(env)) if (value === undefined) delete env[name];
  const result = await run(process.execPath, ['shared/scripts/smoke-live.mjs'], env, { inheritPath: false, timeoutMs: 60_000 });
  const stdout = result.stdout.endsWith('\n') ? result.stdout.slice(0, -1).split('\n') : [result.stdout];
  return {
    ...result,
    results: stdout.filter((line) => !line.startsWith('::add-mask::')),
    masks: stdout.filter((line) => line.startsWith('::add-mask::')).map((line) => line.slice('::add-mask::'.length)),
    errors: result.stderr === '' ? [] : result.stderr.replace(/\n$/, '').split('\n'),
  };
}
const RESULT_LINE = /^smoke: (check ([1-9]|1[01]) [a-z0-9-]+: (pass|fail)|passed|failed|refused: [a-z0-9-]+)$/;
const ERROR_LINE = /^smoke-live: check ([1-9]|1[01]) (timeout|network|status|reply|value|link)$/;
/** The rules every run keeps: only result lines and masks on stdout, only reason lines on stderr, no secret, the origin only inside masks. */
function outputRulesHold(result, origin, extra = []) {
  const masksOk = result.masks.every((link) => link.startsWith(`${origin}/`) && !/\s/.test(link));
  const linesOk = result.results.every((line) => RESULT_LINE.test(line) && !line.includes(origin)) && result.errors.every((line) => ERROR_LINE.test(line));
  const leaks = [...SECRETS, ...extra].filter((value) => value && (result.stdout.includes(value) || result.stderr.includes(value)));
  return masksOk && linesOk && leaks.length === 0 && !result.stderr.includes(origin);
}
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

// ------------------------------------------------------------------ the stub in front of an app, for the broken cases
function rewriteMessages(contentType, text, edit) {
  if (contentType.startsWith('application/json')) {
    const message = JSON.parse(text);
    edit(message);
    return JSON.stringify(message);
  }
  return text
    .split(/\r?\n\r?\n/)
    .map((event) => {
      const lines = event.split(/\r?\n/);
      const data = lines.filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trimStart());
      if (data.length === 0) return event;
      const message = JSON.parse(data.join('\n'));
      edit(message);
      return [...lines.filter((line) => !line.startsWith('data:')), `data: ${JSON.stringify(message)}`].join('\n');
    })
    .join('\n\n');
}
async function startStub(port) {
  let target = null;
  let breakage = 'none';
  let smokeToken = '';
  const server = createHttpServer((req, res) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', async () => {
      try {
        const body = Buffer.concat(chunks);
        const url = new URL(req.url, 'http://127.0.0.1');
        const headers = { ...req.headers };
        for (const name of ['host', 'connection', 'content-length']) delete headers[name];
        const answerJson = (status, value) => {
          res.writeHead(status, { 'content-type': 'application/json', 'x-walk-marker': MARK });
          res.end(JSON.stringify(value));
        };
        let rpc = {};
        try {
          if (url.pathname === '/mcp' && body.length > 0) rpc = JSON.parse(body.toString('utf8'));
        } catch {
          rpc = {};
        }
        if (breakage === 'readyz-reason' && url.pathname === '/readyz') return answerJson(200, { status: 'ready', reason: 'migrations_pending' });
        if (breakage === 'admin-no-token' && url.pathname === '/admin/users' && !headers.authorization) return answerJson(200, { users: [] });
        if (breakage === 'admin-user-token' && url.pathname === '/admin/users' && headers.authorization === `Bearer ${smokeToken}`) return answerJson(200, { users: [] });
        if (breakage === 'any-key' && url.pathname === '/mcp') headers['x-api-key'] = smokeToken;
        if (breakage === 'no-range' && url.pathname.startsWith('/playback/')) delete headers.range;
        const response = await fetch(`${target}${req.url}`, {
          method: req.method,
          headers,
          body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
          redirect: 'manual',
        });
        let text = Buffer.from(await response.arrayBuffer());
        const type = response.headers.get('content-type') ?? '';
        if (breakage === 'extra-tool' && rpc.method === 'tools/list') {
          text = Buffer.from(rewriteMessages(type, text.toString('utf8'), (message) => message.result?.tools?.push({ name: 'extra_tool', inputSchema: { type: 'object' } })));
        }
        if (breakage === 'no-settings-link' && rpc.method === 'tools/call' && rpc.params?.name === 'get_openrouter_key_status') {
          text = Buffer.from(rewriteMessages(type, text.toString('utf8'), (message) => {
            const payload = { ...message.result.structuredContent };
            delete payload.settings_url;
            message.result.structuredContent = payload;
            message.result.content = [{ type: 'text', text: JSON.stringify(payload) }];
          }));
        }
        if (breakage === 'unseen-upload' && req.method === 'POST' && url.pathname === '/uploads/open' && response.status === 201) {
          return answerJson(201, { reference: `mmup_${randomUUID()}` });
        }
        const out = {};
        response.headers.forEach((value, name) => {
          if (!['content-length', 'content-encoding', 'transfer-encoding', 'connection', 'keep-alive'].includes(name)) out[name] = value;
        });
        res.writeHead(response.status, { ...out, 'x-walk-marker': MARK });
        res.end(text);
      } catch {
        res.writeHead(502);
        res.end();
      }
    });
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return {
    origin: `http://127.0.0.1:${port}`,
    set: (next) => {
      ({ target = target, breakage = breakage, smokeToken = smokeToken } = next);
    },
    close: () => new Promise((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }),
  };
}

// A loopback server that counts the requests it gets, for the refusals: a refused run sends none.
async function countingServer() {
  let count = 0;
  const server = createHttpServer((_req, res) => { count += 1; res.writeHead(500); res.end(); });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { origin: `http://127.0.0.1:${server.address().port}`, count: () => count, close: () => new Promise((resolve) => server.close(() => resolve())) };
}

// ------------------------------------------------------------------ L1
const syntheticUrl = `postgres://walk:${FAKE_PASSWORD}@db.example.test:5432/media?sslmode=disable&application_name=walk&sslrootcert=/x.pem`;
const shownOptions = (options) => {
  const shown = { ...options };
  if (typeof shown.connectionString === 'string') shown.connectionString = shown.connectionString.replace(FAKE_PASSWORD, '<password>');
  if (shown.ssl?.ca) shown.ssl = { ...shown.ssl, ca: `<the CA, ${shown.ssl.ca.length} characters>` };
  return shown;
};
const serviceVariables = {
  ADMIN_BEARER_TOKEN: ADMIN_TOKEN,
  OPENROUTER_KEY_ENCRYPTION_SECRET: ENCRYPTION_SECRET,
  PLAYBACK_SIGNING_SECRET: PLAYBACK_SECRET,
  PUBLIC_ORIGIN: 'https://media.example.test',
  UPLOAD_STORAGE_ALLOW_MEMORY: 'true',
};

async function walkL1(tls, emptyDb) {
  const s = makeSection('L1', 'in production the service and the migration entry point always connect with full verification; only DATABASE_ALLOW_PLAINTEXT=true turns it off');
  s.did('called the real loadConfig and loadMigrationConfig with NODE_ENV=production and a DATABASE_URL holding sslmode=disable and sslrootcert, then the real databasePoolOptions on each');
  const both = (env) => [databasePoolOptions(loadConfig({ ...serviceVariables, ...env })), databasePoolOptions(loadMigrationConfig(env))];
  const [service, migration] = both({ NODE_ENV: 'production', DATABASE_URL: syntheticUrl });
  s.saw(`the service's pool options: ${json(shownOptions(service))}`);
  s.expect(same(service, migration), 'the migration entry point gets the same options');
  s.expect(same(service.ssl, { rejectUnauthorized: true }) && !/[?&](ssl|sslmode|sslrootcert)=/i.test(service.connectionString) && service.connectionString.includes('application_name=walk'), 'every ssl* parameter is removed, the rest of the URL is kept, and ssl is exactly { rejectUnauthorized: true }');
  const [withCa, withCaMigration] = both({ NODE_ENV: 'production', DATABASE_URL: syntheticUrl, DATABASE_CA_CERT: certificates.caPem.replaceAll('\n', '\\n') });
  s.saw(`with DATABASE_CA_CERT (given with \\n escapes, as a one-line secret): ssl ${json(shownOptions(withCa).ssl)}`);
  s.expect(same(withCa, withCaMigration) && withCa.ssl.rejectUnauthorized === true && withCa.ssl.ca === certificates.caPem, 'the CA is added, decoded to real newlines, beside rejectUnauthorized true, from both loaders');
  const [plain] = both({ NODE_ENV: 'production', DATABASE_URL: syntheticUrl, DATABASE_ALLOW_PLAINTEXT: 'true' });
  const [development] = both({ NODE_ENV: 'development', DATABASE_URL: syntheticUrl });
  s.saw(`with DATABASE_ALLOW_PLAINTEXT=true: ${json(shownOptions(plain))}`);
  s.expect(plain.ssl === undefined && plain.connectionString === syntheticUrl && development.ssl === undefined && development.connectionString === syntheticUrl, 'only DATABASE_ALLOW_PLAINTEXT=true, or a NODE_ENV other than production, leaves the URL as written with no ssl option');
  let refused = '';
  try {
    loadMigrationConfig({ NODE_ENV: 'production', DATABASE_URL: syntheticUrl, DATABASE_ALLOW_PLAINTEXT: 'yes' });
  } catch (error) {
    refused = error.message;
  }
  s.saw(`DATABASE_ALLOW_PLAINTEXT=yes -> "${refused}"`);
  s.expect(refused === 'Invalid configuration (DATABASE_ALLOW_PLAINTEXT: invalid_value)', 'any value other than true, false or empty is refused, naming the variable only');

  s.did('ran the real `node src/db/migrate.ts --check` in production against a scratch database, through a proxy on 127.0.0.1 that speaks TLS with a certificate for 127.0.0.1 from a certificate authority made for this run');
  for (const query of ['sslmode=disable', 'sslmode=no-verify']) {
    const before = tls.openings().length;
    const result = await migrateEntry({ NODE_ENV: 'production', DATABASE_URL: through(tls, emptyDb, query) });
    s.saw(`no DATABASE_CA_CERT, ${query} in the URL -> exit ${result.code}, stdout ${json(result.stdout)}, stderr ${json(result.stderr)}; the proxy saw ${json(tls.openings().slice(before))}`);
    s.expect(result.code === 1 && result.stderr === 'connection check failed: tls_certificate\n' && same(tls.openings().slice(before), ['tls']), `the URL's ${query} is ignored: it asks for TLS and refuses the unknown authority`);
  }
  const trusted = await migrateEntry({ NODE_ENV: 'production', DATABASE_URL: through(tls, emptyDb), DATABASE_CA_CERT: certificates.caPem });
  s.saw(`DATABASE_CA_CERT set to that authority, sslmode=disable in the URL -> exit ${trusted.code}, stdout ${json(trusted.stdout)}`);
  s.expect(trusted.code === 0 && trusted.stdout === 'connected\n0 applied\n', 'with the CA it connects over TLS');
  const otherHost = await startTlsProxy(upstream(), certificates.otherHost);
  try {
    const wrongHost = await migrateEntry({ NODE_ENV: 'production', DATABASE_URL: through(otherHost, emptyDb), DATABASE_CA_CERT: certificates.caPem });
    s.saw(`the same authority's certificate for another host name -> exit ${wrongHost.code}, stderr ${json(wrongHost.stderr)}`);
    s.expect(wrongHost.code === 1 && wrongHost.stderr === 'connection check failed: tls_certificate\n', 'the host name is verified too: full verification');
  } finally {
    await otherHost.close();
  }
  const optedOut = await migrateEntry({ NODE_ENV: 'production', DATABASE_URL: through(tls, emptyDb), DATABASE_ALLOW_PLAINTEXT: 'true' });
  s.saw(`DATABASE_ALLOW_PLAINTEXT=true through the same proxy -> exit ${optedOut.code}; the proxy saw ${json(tls.openings().at(-1))}`);
  s.expect(optedOut.code === 1 && tls.openings().at(-1) === 'plaintext', 'the opt-out alone sends plaintext (which this proxy refuses)');
  s.note('the service itself runs in production through this proxy with the CA in L3, L4 and L5: every app below has no DATABASE_ALLOW_PLAINTEXT');
  s.note("the Compose part (`pnpm run smoke:compose`, which sets the opt-outs) is the owner's run on the owner's machine, not this walk's");
  return s;
}

// ------------------------------------------------------------------ L9
async function walkL9(tls, emptyDb) {
  const s = makeSection('L9', 'migrate.js --check connects with the production TLS options, reports the applied count, changes nothing, and prints no URL or server message on failure');
  s.note('the image runs `node dist/db/migrate.js --check`; this walk runs the same entry point from source, `node src/db/migrate.ts --check`, as dist is not built here');
  const env = (database) => ({ NODE_ENV: 'production', DATABASE_URL: through(tls, database), DATABASE_CA_CERT: certificates.caPem });
  const emptyBefore = await snapshot(emptyDb.url);
  const empty = await migrateEntry(env(emptyDb));
  const emptyAfter = await snapshot(emptyDb.url);
  s.did('ran it in production, with the CA, through the TLS proxy, on an empty scratch database');
  s.saw(`exit ${empty.code}, stdout ${json(empty.stdout)}, stderr ${json(empty.stderr)}; relations before ${emptyBefore.relations.length}, after ${emptyAfter.relations.length}; migrations table ${emptyAfter.migrations === null ? 'absent' : 'present'}`);
  s.expect(empty.code === 0 && empty.stdout === 'connected\n0 applied\n' && empty.stderr === '', 'it prints "connected" and "0 applied", and nothing else');
  s.expect(same(emptyBefore, emptyAfter) && emptyAfter.migrations === null, 'the empty database is unchanged: no schema, no migrations table');

  const pending = await pendingDatabase();
  const pendingBefore = await snapshot(pending.url);
  const checked = await migrateEntry(env(pending));
  const pendingAfter = await snapshot(pending.url);
  s.did(`ran it on a scratch database with ${pending.applied} of the ${pending.total} migrations applied`);
  s.saw(`exit ${checked.code}, stdout ${json(checked.stdout)}; relations ${pendingBefore.relations.length} -> ${pendingAfter.relations.length}; recorded migrations ${pendingBefore.migrations.length} -> ${pendingAfter.migrations.length}`);
  s.expect(checked.code === 0 && checked.stdout === `connected\n${pending.applied} applied\n`, 'it reports the applied count');
  s.expect(same(pendingBefore, pendingAfter), 'it applies nothing: the relations and the recorded migrations are the same');

  s.did('ran it with four broken settings; each URL holds a user, a password, a host, a port and a database name that must not be printed');
  const admin = new URL(DB_URL);
  const wrongPassword = new URL(pending.url);
  wrongPassword.password = `${MARK}-wrong`;
  const missing = new URL(pending.url);
  missing.pathname = `/${MARK}_missing`;
  const cases = [
    ['a refused connection', { NODE_ENV: 'test', DATABASE_URL: `postgres://${MARK}user:${MARK}pass@127.0.0.1:1/${MARK}db` }, 'connection_refused', [`${MARK}user`, '127.0.0.1']],
    ['a database that does not exist', { NODE_ENV: 'test', DATABASE_URL: missing.toString() }, 'database_not_found', ['does not exist', admin.hostname, admin.port]],
    ['a wrong password', { NODE_ENV: 'test', DATABASE_URL: wrongPassword.toString() }, 'authentication_failed', ['password authentication failed', decodeURIComponent(admin.username)]],
    ['a certificate from an unknown authority', { NODE_ENV: 'production', DATABASE_URL: through(tls, pending) }, 'tls_certificate', ['127.0.0.1', String(tls.port), 'self-signed', 'unable to verify', 'CERT']],
  ];
  for (const [name, variables, failure, markers] of cases) {
    const result = await migrateEntry(variables);
    const leaked = [...markers.filter(Boolean), MARK, pending.name].filter((marker) => result.stdout.includes(marker) || result.stderr.includes(marker));
    s.saw(`${name} -> exit ${result.code}, stdout ${json(result.stdout)}, stderr ${json(result.stderr)}`);
    s.expect(result.code === 1 && result.stdout === '' && result.stderr === `connection check failed: ${failure}\n` && leaked.length === 0, `${name}: only the class ${failure}, no URL, credentials, host or server message`);
  }
  return s;
}

// ------------------------------------------------------------------ L2
/** The node_modules folder shared/ resolves its packages from: its own, or the nearest one above it. */
function installedModules() {
  for (let folder = SHARED; ; folder = dirname(folder)) {
    if (existsSync(join(folder, 'node_modules', 'pg', 'package.json'))) return join(folder, 'node_modules');
    if (dirname(folder) === folder) throw new Error("shared/'s dependencies are not installed");
  }
}

function writeStandInPnpm(bin) {
  mkdirSync(bin, { recursive: true });
  // The installed oxlint's own entry script, run with this Node.
  const oxlintPackage = requireShared.resolve('oxlint/package.json');
  const oxlint = join(oxlintPackage, '..', JSON.parse(readFileSync(oxlintPackage, 'utf8')).bin.oxlint);
  const forwarder = join(bin, 'pnpm-stand-in.cjs');
  writeFileSync(
    forwarder,
    `// Stand-in pnpm for the lint copy: it only runs "pnpm exec oxlint ...", with the installed oxlint, so pnpm never
// runs in a copy whose node_modules is a link to the real one.
const { spawnSync } = require('node:child_process');
const args = process.argv.slice(2);
if (args[0] !== 'exec' || args[1] !== 'oxlint') { process.stderr.write('stand-in pnpm: only exec oxlint\\n'); process.exit(97); }
const result = spawnSync(process.execPath, [${json(oxlint)}, ...args.slice(2)], { stdio: 'inherit' });
process.exit(result.status ?? 1);
`,
  );
  writeFileSync(join(bin, 'pnpm'), `#!/bin/sh\nexec "${process.execPath}" "${forwarder}" "$@"\n`);
  chmodSync(join(bin, 'pnpm'), 0o755);
  writeFileSync(join(bin, 'pnpm.cmd'), `@"${process.execPath}" "${forwarder}" %*\r\n`);
}

async function walkL2() {
  const s = makeSection('L2', 'every FROM that names an image is pinned by digest and no syntax line pulls a frontend by tag, enforced by the lint check');
  const dockerfile = readFileSync(join(SHARED, 'Dockerfile'), 'utf8');
  const froms = dockerfile.split('\n').filter((line) => /^\s*from\s/i.test(line)).map((line) => line.replace(/@sha256:[0-9a-f]{64}/, '@sha256:<64 hex>'));
  s.did('read shared/Dockerfile');
  s.saw(`its FROM lines: ${json(froms)}; a syntax line: ${/^\s*#\s*syntax\s*=/im.test(dockerfile) ? 'yes' : 'none'}`);
  s.did('ran the real `pnpm run lint` in shared/');
  const real = await run('pnpm', ['run', 'lint'], { ...process.env, TEST_DATABASE_URL: undefined }, { cwd: SHARED, timeoutMs: 180_000, shell: process.platform === 'win32' });
  const passedLine = real.stdout.split('\n').find((line) => line.startsWith('Lint passed')) ?? '';
  s.saw(`exit ${real.code}, "${passedLine}"`);
  s.expect(real.code === 0 && passedLine !== '', 'the lint check passes the real Dockerfile, whose image FROMs are pinned and whose stage FROMs name earlier stages');

  s.did('copied shared/ without node_modules to a scratch folder and ran its real scripts/lint.mjs there, once per Dockerfile below; the installed node_modules is linked beside the copy, not in it, so the linter does not walk into it, and a stand-in pnpm on PATH only forwards `pnpm exec oxlint` to the installed oxlint, so pnpm never runs there');
  const copy = join(SCRATCH, 'lint-copy', 'shared');
  cpSync(SHARED, copy, { recursive: true, filter: (source) => !/[\\/](node_modules|dist|\.review-[^\\/]*)$/.test(source) });
  symlinkSync(installedModules(), join(SCRATCH, 'lint-copy', 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
  const bin = join(SCRATCH, 'bin');
  writeStandInPnpm(bin);
  const runtimeFrom = dockerfile.split('\n').find((line) => /^FROM node:\S+@sha256:[0-9a-f]{64} AS runtime$/.test(line)) ?? '';
  const lineOf = (text, line) => text.split('\n').indexOf(line) + 1;
  const variants = [
    ['the real Dockerfile, unchanged', dockerfile, null],
    ['the runtime FROM with its digest removed', dockerfile.replace(runtimeFrom, runtimeFrom.replace(/@sha256:[0-9a-f]{64}/, '')), `Dockerfile:${lineOf(dockerfile, runtimeFrom)} FROM names an image without an @sha256 digest`],
    ['a `# syntax=docker/dockerfile:1` line put back at the top', `# syntax=docker/dockerfile:1\n${dockerfile}`, 'Dockerfile:1 a # syntax= directive pulls a frontend image by tag'],
    ['the base FROM naming its image through an ARG', dockerfile.replace(/^FROM node:\S+ AS base$/m, 'ARG BASE=node:26-bookworm-slim\nFROM ${BASE} AS base'), 'Dockerfile:2 FROM names its image through a variable, which cannot be pinned'],
  ];
  for (const [name, text, problem] of variants) {
    writeFileSync(join(copy, 'Dockerfile'), text);
    const result = await run(process.execPath, ['scripts/lint.mjs'], { PATH: `${bin}${process.platform === 'win32' ? ';' : ':'}${process.env.PATH}` }, { cwd: copy, timeoutMs: 180_000, inheritPath: false });
    const reported = result.stderr.split('\n').map((line) => line.trim()).filter((line) => line.startsWith('Dockerfile:'));
    const summary = (result.stdout + result.stderr).split('\n').find((line) => /^Lint (passed|failed)/.test(line)) ?? '';
    s.saw(`${name} -> exit ${result.code}, "${summary}"${reported.length ? `, ${json(reported)}` : ''}`);
    if (problem === null) s.expect(result.code === 0 && reported.length === 0, 'the copy itself passes, so a failure below is the Dockerfile\'s');
    else s.expect(result.code === 1 && same(reported, [problem]), `the lint check fails, naming "${problem}"`);
  }
  s.note("building the image from the pinned digest is the Release workflow's `Build image` job after the merge, not this walk's");
  return s;
}

// ------------------------------------------------------------------ L3, L4, L5 on the running app
async function walkApps(tls, migratedDb, emptyDb) {
  const l3 = makeSection('L3', 'public /readyz gives no reason');
  const l4 = makeSection('L4', 'fixture mode with storage settings uses S3; production without them fails to start unless UPLOAD_STORAGE_ALLOW_MEMORY=true; get_service_info reports the store in use');
  const l5 = makeSection('L5', 'the smoke script prints only check names and results, masks every link, refuses a non-HTTPS origin outside its loopback allowance, and each of its eleven checks can fail');
  const s3 = await startS3();
  const stub = await startStub(await freePort());
  try {
    // L4: production without storage settings.
    l4.did('started the real shared/src/main.ts in production (fixture mode, verified TLS to the database) with no S3 settings and no UPLOAD_STORAGE_ALLOW_MEMORY');
    const portRefused = await freePort();
    const refused = await startApp(appEnv(through(tls, migratedDb), { PUBLIC_ORIGIN: `http://127.0.0.1:${portRefused}` }), portRefused);
    // An app that started anyway is stopped here, so a broken refusal fails this proof instead of hanging the walk.
    if (refused.started) await refused.stop();
    else await refused.exited;
    const reason = (refused.stderr.match(/Invalid configuration \([^)]*\)/) ?? [''])[0];
    l4.saw(`it ${refused.started ? 'started and listened, and was stopped' : `exited with code ${refused.code} before listening`}; its error: "${reason}"`);
    l4.expect(refused.code !== 0 && !refused.started && reason === 'Invalid configuration (UPLOAD_STORAGE: required)', 'production refuses to start without storage settings');

    l4.did('called the real loadConfig in fixture mode with the five storage settings, and the real createUploadObjectStore on it');
    const fixtureConfig = loadConfig({ ...serviceVariables, NODE_ENV: 'production', UPLOAD_STORAGE_ALLOW_MEMORY: '', MEDIA_PROVIDER: 'fake', DATABASE_URL: syntheticUrl, ...s3Env(s3) });
    const store = createUploadObjectStore(fixtureConfig);
    l4.saw(`mediaProvider ${json(fixtureConfig.mediaProvider)}, uploadStorage set: ${fixtureConfig.uploadStorage !== null}, the store's kind ${json(store.kind)}`);
    l4.expect(fixtureConfig.mediaProvider === 'fake' && fixtureConfig.uploadStorage !== null && store.kind === 's3', 'fixture mode builds the S3 store when the storage settings are present');

    // The apps. A: fixture mode with S3, its own origin. B: the same behind the stub. C: memory storage allowed.
    const portA = await freePort();
    const appA = await startApp(appEnv(through(tls, migratedDb), { ...s3Env(s3), PUBLIC_ORIGIN: `http://127.0.0.1:${portA}` }), portA);
    const appB = await startApp(appEnv(through(tls, migratedDb), { ...s3Env(s3), PUBLIC_ORIGIN: stub.origin }), await freePort());
    const portC = await freePort();
    const appC = await startApp(appEnv(through(tls, migratedDb), { UPLOAD_STORAGE_ALLOW_MEMORY: 'true', PUBLIC_ORIGIN: `http://127.0.0.1:${portC}` }), portC);
    const portD = await freePort();
    const tlsD = await startTlsProxy(upstream(), certificates.loopback);
    const appD = await startApp(appEnv(through(tlsD, emptyDb), { UPLOAD_STORAGE_ALLOW_MEMORY: 'true', PUBLIC_ORIGIN: `http://127.0.0.1:${portD}` }), portD);
    const started = [appA, appB, appC, appD].every((app) => app.started);
    l4.saw(`four apps started in production with verified TLS to the database: ${started}`);
    if (!started) throw new Error('an app did not start');
    stub.set({ target: appB.origin });

    // L3
    l3.did('asked GET /readyz of the real app: on the migrated database (A), on an empty one (D), and on D after its database proxy was closed');
    const ready = await getText(`${appA.origin}/readyz`);
    l3.saw(`A: GET /readyz -> ${ready.status} ${ready.body}`);
    l3.expect(ready.status === 200 && ready.body === '{"status":"ready"}', 'ready answers exactly {"status":"ready"}');
    const notReadyLines = () => appD.records.filter((record) => record.msg === 'not ready');
    /** The `not ready` line a request writes, once the child's output has arrived (up to 5 s). */
    const nextNotReady = async (seen) => {
      for (let waited = 0; notReadyLines().length <= seen && waited < 5000; waited += 50) await new Promise((resolve) => setTimeout(resolve, 50));
      return notReadyLines()[seen];
    };
    const notReady = await getText(`${appD.origin}/readyz`);
    const pendingLog = await nextNotReady(0);
    l3.saw(`D: GET /readyz -> ${notReady.status} ${notReady.body}; D's log: ${json({ level: pendingLog?.level, msg: pendingLog?.msg, reason: pendingLog?.reason })}`);
    l3.expect(notReady.status === 503 && notReady.body === '{"status":"not_ready"}' && pendingLog?.reason === 'migrations_pending', 'pending migrations: 503 with no reason in the body; the reason is in the log');
    await tlsD.close();
    const unreachable = await getText(`${appD.origin}/readyz`);
    const unreachableLog = await nextNotReady(1);
    l3.saw(`D, database unreachable: GET /readyz -> ${unreachable.status} ${unreachable.body}; D's log reason: ${json(unreachableLog?.reason)}`);
    l3.expect(unreachable.status === 503 && unreachable.body === '{"status":"not_ready"}' && unreachableLog?.reason === 'database_unreachable', 'an unreachable database gives the same body; the reason is in the log');

    // The users.
    const smokeUser = await createUser(appA.origin, 'smoke');
    const otherUser = await createUser(appA.origin, 'smoke-other');
    const token = smokeUser.token;
    SECRETS.push(token, otherUser.token, smokeUser.user?.id ?? MARK, otherUser.user?.id ?? MARK);
    stub.set({ smokeToken: token });

    // L4: get_service_info through MCP.
    l4.did('called get_service_info through MCP (raw JSON-RPC over HTTP) on A (fixture mode, S3 settings) and on C (production, UPLOAD_STORAGE_ALLOW_MEMORY=true, no S3 settings)');
    const infoA = await (await mcpSession(appA.origin, token)).call('get_service_info');
    const infoC = await (await mcpSession(appC.origin, token)).call('get_service_info');
    l4.saw(`A: ${json(infoA)}`);
    l4.saw(`C: ${json(infoC)}`);
    l4.expect(infoA?.provider_mode === 'fake' && infoA?.upload_storage === 's3', 'A reports upload_storage "s3" beside provider_mode "fake"');
    l4.expect(appC.started && infoC?.upload_storage === 'memory', 'with UPLOAD_STORAGE_ALLOW_MEMORY=true production starts, and reports "memory"');

    // L5: the clean runs against A.
    l5.did('ran the real `node shared/scripts/smoke-live.mjs` from the repository root against A, as release.yml runs it, with SMOKE_ALLOW_LOOPBACK_HTTP=1 (the tests\' loopback allowance) and the smoke user\'s token');
    const s3Before = s3.requests().filter((request) => request.method === 'PUT').length;
    const full = await smoke({ SMOKE_ORIGIN: appA.origin, SMOKE_MCP_TOKEN: token, SMOKE_VERSION: 'v1.0.0' });
    const puts = s3.requests().filter((request) => request.method === 'PUT').slice(s3Before);
    for (const line of full.results) l5.saw(line);
    l5.saw(`exit ${full.code}; stderr ${json(full.stderr)}; ${full.masks.length} ::add-mask:: lines, for the paths ${json(full.masks.map((link) => new URL(link).pathname.replace(/[0-9]+$/, '<n>')))}`);
    l5.expect(full.code === 0 && same(full.results, expectedLines('full')) && full.stderr === '', 'checks: full passes all eleven checks');
    l5.expect(full.masks.length === 4 && outputRulesHold(full, appA.origin), 'stdout holds only the result lines and the masked links (each on the origin); no token, secret, reply value or origin elsewhere');
    l4.saw(`during that run the S3 stand-in received ${puts.length} PUT(s) into the bucket: ${json(puts.map((put) => ({ bytes: put.bytes, type: put.type, bucket: put.bucket === BUCKET ? '<the bucket>' : 'another' })))}`);
    l4.expect(puts.length === 1 && puts[0].bytes === 107 && puts[0].type === 'image/png' && puts[0].bucket === BUCKET, 'the smoke upload (107-byte PNG) was written to the S3 store, not to memory');
    const persisted = await smoke({ SMOKE_ORIGIN: appA.origin, SMOKE_MCP_TOKEN: token, SMOKE_VERSION: 'v1.0.1', SMOKE_PERSIST_FROM: 'v1.0.0' });
    l5.saw(`the next version, v1.0.1 with persist_from v1.0.0 -> exit ${persisted.code}, last line "${persisted.results.at(-1)}"`);
    l5.expect(persisted.code === 0 && same(persisted.results, expectedLines('full')) && outputRulesHold(persisted, appA.origin), 'check 10 finds the job the earlier version submitted');
    const basic = await smoke({ SMOKE_ORIGIN: appA.origin, SMOKE_CHECKS: 'basic', SMOKE_VERSION: 'v1.0.1' });
    l5.saw(`checks: basic with no token -> exit ${basic.code}, ${json(basic.results)}`);
    l5.expect(basic.code === 0 && same(basic.results, expectedLines('basic')), 'basic runs checks 1 to 3 only, without a token');

    // L5: the refusals.
    l5.did('ran it with an origin that is not HTTPS, against a loopback server that counts requests');
    const counter = await countingServer();
    try {
      for (const [name, values] of [
        ['loopback http without the allowance', { SMOKE_ORIGIN: counter.origin, SMOKE_ALLOW_LOOPBACK_HTTP: undefined }],
        ['http://localhost with the allowance', { SMOKE_ORIGIN: counter.origin.replace('127.0.0.1', 'localhost') }],
        ['plain http on another host with the allowance', { SMOKE_ORIGIN: 'http://media.example.test' }],
      ]) {
        const refusedRun = await smoke({ SMOKE_MCP_TOKEN: token, SMOKE_VERSION: 'v1.0.1', ...values });
        l5.saw(`${name} -> exit ${refusedRun.code}, stdout ${json(refusedRun.stdout)}`);
        l5.expect(refusedRun.code === 2 && refusedRun.stdout === 'smoke: refused: origin-not-https\n' && refusedRun.stderr === '', `${name}: refused with origin-not-https`);
      }
      l5.expect(counter.count() === 0, 'a refused run sends no request');
    } finally {
      await counter.close();
    }

    // L5: one broken case per check.
    l5.did('ran it once per check with that check broken: through a stub in front of B for checks 1 to 5, 8, 9 and 11, against C (memory storage) for 6, with another user\'s token for 7, and with a persist_from no run ever submitted for 10');
    const broken = [
      [1, '/readyz answering ready with a reason', { origin: stub.origin, breakage: 'readyz-reason' }],
      [2, '/mcp accepting a missing or wrong key', { origin: stub.origin, breakage: 'any-key' }],
      [3, '/admin/users answering without a token', { origin: stub.origin, breakage: 'admin-no-token' }],
      [4, "/admin/users answering the smoke user's token", { origin: stub.origin, breakage: 'admin-user-token' }],
      [5, 'an extra tool in tools/list', { origin: stub.origin, breakage: 'extra-tool' }],
      [6, 'upload_storage "memory" (app C)', { origin: appC.origin }],
      [7, "another user's account (label smoke-other)", { origin: appA.origin, token: otherUser.token }],
      [8, 'no settings link', { origin: stub.origin, breakage: 'no-settings-link' }],
      [9, 'an upload that inspect_upload does not see', { origin: stub.origin, breakage: 'unseen-upload' }],
      [10, 'no persistence job for persist_from', { origin: appA.origin, persistFrom: 'v9.9.9' }],
      [11, 'a playback link that ignores ranges', { origin: stub.origin, breakage: 'no-range' }],
    ];
    for (const [n, name, setting] of broken) {
      stub.set({ breakage: setting.breakage ?? 'none' });
      const result = await smoke({ SMOKE_ORIGIN: setting.origin, SMOKE_MCP_TOKEN: setting.token ?? token, SMOKE_VERSION: `v3.${n}.0`, SMOKE_PERSIST_FROM: setting.persistFrom ?? '' });
      const failing = result.results.filter((line) => line.endsWith(': fail')).map((line) => line.replace(/^smoke: check /, '').replace(/: fail$/, ''));
      l5.saw(`check ${n} broken (${name}) -> exit ${result.code}, failing ${json(failing)}, stderr ${json(result.errors)}`);
      l5.expect(result.code === 1 && same(result.results, expectedLines('full', [n])) && result.errors.length === 1 && result.errors[0].startsWith(`smoke-live: check ${n} `) && outputRulesHold(result, setting.origin, ['migrations_pending', 'extra_tool']), `check ${n} fails, and only it`);
    }
    stub.set({ breakage: 'none' });
  } finally {
    for (const { app } of apps) await app.stop();
    await stub.close();
    await s3.close();
  }
  return [l3, l4, l5];
}

// ------------------------------------------------------------------ run
console.log('Proof Walk, Milestone 3 (TASK-25, Live service). Synthetic data only; no OpenRouter, S3, Northflank or GitHub call.');
let stopped = null;
const tls = DB_URL === '' ? null : await startTlsProxy(upstream(), certificates.loopback).catch(() => null);
try {
  if (DB_URL === '' || tls === null) throw new Error('TEST_DATABASE_URL must name a reachable PostgreSQL server');
  const emptyForL1 = await scratchDatabase();
  await walkL1(tls, emptyForL1);
  const emptyForL9 = await scratchDatabase();
  await walkL9(tls, emptyForL9);
  await walkL2();
  const migrated = await scratchDatabase();
  const migration = await migrateEntry({ NODE_ENV: 'production', DATABASE_URL: through(tls, migrated), DATABASE_CA_CERT: certificates.caPem }, []);
  if (migration.code !== 0) throw new Error('the migration of the apps\' database failed');
  const emptyForApps = await scratchDatabase();
  await walkApps(tls, migrated, emptyForApps);
} catch (error) {
  stopped = error;
} finally {
  for (const { app } of apps) await app.stop().catch(() => undefined);
  await tls?.close();
  for (const name of scratchDatabases) await adminQuery(`drop database if exists ${name} with (force)`).catch(() => undefined);
  rmSync(SCRATCH, { recursive: true, force: true });
}

const ORDER = ['L1', 'L2', 'L3', 'L4', 'L5', 'L9'];
sections.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
// Nothing secret or local is printed: a line that would hold one is replaced, and its section fails.
for (const s of sections) {
  for (const line of s.lines) {
    const leaks = leaksIn(line);
    if (leaks.length > 0) {
      console.log('  FAIL  <a line held a value the walk must not print; it is not shown>');
      s.failures.push('a leaked value');
    } else console.log(line);
  }
  console.log(`  ${s.id}: ${s.failures.length === 0 ? 'GREEN' : `RED (${s.failures.length} failing)`}`);
}
if (stopped) {
  const message = String(stopped.message);
  console.log(`\n  the walk stopped: ${leaksIn(message).length > 0 ? '<message not shown: it held a value the walk must not print>' : message}`);
}
console.log('\n== L6, L7, L8, L10');
console.log("  note: not shown by this walk: the live smoke runs, the owner's phone check, the memory and spend readings, and the live connection check are Release's");
console.log('\n== Summary');
for (const { id, failures } of sections) console.log(`  ${id}: ${failures.length === 0 ? 'GREEN' : 'RED'}`);
console.log('  L6, L7, L8, L10: Release only, not by this walk');
const red = sections.filter((s) => s.failures.length > 0);
const green = !stopped && red.length === 0 && sections.length === ORDER.length;
console.log(green ? '  All proofs green.' : `  Not green: ${stopped ? 'the walk stopped; ' : ''}${red.map((s) => s.id).join(', ') || 'a section did not run'}`);
process.exitCode = green ? 0 : 1;
