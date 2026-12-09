import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Tests for TASK-24.1 (scripts/northflank-deploy.mjs), written from its Task Contract, clauses C1 to C10:
// mode deploy reads the service, the job and the job's runs, refuses on an active migration run,
// prints the previous digest before any write, then starts and polls the migration run.
// Tests for TASK-24.2, written from its Task Contract, clauses C11 to C18: after the migration passed,
// deploy sets the service's image by digest, resumes the service and polls the rollout.
// No test reaches the network: the module gets a recording mock fetch and an injected clock, and the
// command line talks to a node:http server on 127.0.0.1.

const scriptPath = fileURLToPath(new URL('../scripts/northflank-deploy.mjs', import.meta.url));
const scriptUrl = pathToFileURL(scriptPath).href;
// Imported inside each test, so a missing script fails every test on its own.
const load = () => import(scriptUrl);

// --- C10's reference env and answers ------------------------------------------------------------

const A64 = 'a'.repeat(64);
const B64 = 'b'.repeat(64);
const DEFAULT_API_URL = 'https://api.northflank.com/v1';
const BASE = 'https://zzmark-origin-6.example/v1';
const CURSOR = 'zzmarkcursor000000000001';
const RUN_ID = 'zzmark-run-13';
const T0 = 1800000000000;
const UNSET = Symbol('unset');

const REF_ENV = Object.freeze({
  NORTHFLANK_API_TOKEN: 'zzmark-token-1',
  NORTHFLANK_PROJECT_ID: 'zzmark-project-2',
  NORTHFLANK_SERVICE_ID: 'zzmark-service-3',
  NORTHFLANK_JOB_ID: 'zzmark-job-4',
  DEPLOY_IMAGE: 'ghcr.io/zzmark-owner-5/media-mcp',
  DEPLOY_DIGEST: 'sha256:' + B64,
  NORTHFLANK_API_URL: BASE,
});
const ENV_ORDER = [
  'NORTHFLANK_API_TOKEN',
  'NORTHFLANK_PROJECT_ID',
  'NORTHFLANK_SERVICE_ID',
  'NORTHFLANK_JOB_ID',
  'DEPLOY_IMAGE',
  'DEPLOY_DIGEST',
  'NORTHFLANK_API_URL',
];

const envWith = (changes = {}) => {
  const env = { ...REF_ENV };
  for (const [key, value] of Object.entries(changes)) {
    if (value === UNSET) delete env[key];
    else env[key] = value;
  }
  return env;
};

const SERVICE = () => ({
  data: {
    id: 'zzmark-service-3',
    name: 'zzmark-name-7',
    deployment: { external: { imagePath: 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + A64 } },
    status: { deployment: { status: 'COMPLETED', reason: 'zzmark-reason-8' } },
  },
});
const JOB = () => ({ data: { id: 'zzmark-job-4', name: 'zzmark-jobname-9' } });
const PAGE1 = () => ({
  data: {
    runs: [
      { id: 'zzmark-run-10', status: 'SUCCESS', concluded: true, active: 0 },
      { id: 'zzmark-run-11', status: 'FAILED', concluded: true, active: 0 },
    ],
  },
  pagination: { hasNextPage: true, cursor: CURSOR },
});
const PAGE2 = () => ({
  data: { runs: [{ id: 'zzmark-run-12', status: 'SUCCESS', concluded: true, active: 0 }] },
  pagination: { hasNextPage: false },
});
const START = () => ({ data: { id: RUN_ID } });
const POLL = (status, concluded) => ({ data: { id: RUN_ID, name: 'zzmark-runname-15', status, concluded } });

// Error answers carry marker bodies.
const MARK_ERR = JSON.stringify({ message: 'zzmark-error-14' });

// --- C18's reference answers for the image change, the resume and the rollout polls ----------------

const IMAGE_A = 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + A64;
const IMAGE_B = 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + B64;
const PATCHED = () => ({ data: { id: 'zzmark-service-3', name: 'zzmark-name-7', deployment: { external: { imagePath: IMAGE_B } } } });
const RESUMED = () => ({ data: { id: 'zzmark-service-3', note: 'zzmark-resume-15' } });
const ROLL = (status, imagePath = IMAGE_B) => ({
  data: { id: 'zzmark-service-3', deployment: { external: { imagePath } }, status: { deployment: { status, reason: 'zzmark-reason-16' } } },
});
const PATCH_BODY = { deployment: { external: { imagePath: IMAGE_B } } };
const MARK_409 = JSON.stringify({ message: 'zzmark-error-17 not paused' });

// --- answers -------------------------------------------------------------------------------------

const answer = (status, body) => ({ status, body });
const ok = (value, status = 200) => answer(status, JSON.stringify(value));
const rejects = (error = new Error('zzmark-error-16 rejected at zzmark-origin-6.example')) => ({ reject: error });
const resolvesTo = (value) => ({ value });
const textRejects = (status = 200, body = MARK_ERR) => ({ status, body, textRejects: true });
// text() that throws at once, rather than rejecting.
const textThrows = (status = 200, body = MARK_ERR) => ({ status, body, textThrows: true });
const asResponse = (status, value) => ({ response: true, status, body: JSON.stringify(value) });

// --- URLs (C5) -----------------------------------------------------------------------------------

const urls = (base = BASE, env = REF_ENV) => {
  const p = `${base}/projects/${env.NORTHFLANK_PROJECT_ID}`;
  const j = `${p}/jobs/${env.NORTHFLANK_JOB_ID}`;
  return {
    service: `${p}/services/${env.NORTHFLANK_SERVICE_ID}`,
    patch: `${p}/services/deployment/${env.NORTHFLANK_SERVICE_ID}`,
    resume: `${p}/services/${env.NORTHFLANK_SERVICE_ID}/resume`,
    job: j,
    runs1: `${j}/runs?per_page=100`,
    runsAfter: (cursor) => `${j}/runs?per_page=100&cursor=${encodeURIComponent(cursor)}`,
    start: `${j}/runs`,
    run: (id) => `${j}/runs/${encodeURIComponent(id)}`,
  };
};
const U = urls();
const K = {
  service: `GET ${U.service}`,
  job: `GET ${U.job}`,
  runs1: `GET ${U.runs1}`,
  runs2: `GET ${U.runsAfter(CURSOR)}`,
  start: `POST ${U.start}`,
  poll: `GET ${U.run(RUN_ID)}`,
  patch: `PATCH ${U.patch}`,
  resume: `POST ${U.resume}`,
};

// C18: the rollout polls the reference run's GET service URL gives after its first (C6) answer.
const ROLL_POLLS = () => [ok(ROLL('PENDING')), ok(ROLL('IN_PROGRESS')), ok(ROLL('COMPLETED'))];

// Routes are `${method} ${url}` -> answer, or an array of answers served in turn (the last repeats).
const refRoutes = (u = U) => ({
  [`GET ${u.service}`]: [ok(SERVICE()), ...ROLL_POLLS()],
  [`GET ${u.job}`]: ok(JOB()),
  [`GET ${u.runs1}`]: ok(PAGE1()),
  [`GET ${u.runsAfter(CURSOR)}`]: ok(PAGE2()),
  [`POST ${u.start}`]: ok(START()),
  [`GET ${u.run(RUN_ID)}`]: [ok(POLL('RUNNING', false)), ok(POLL('RUNNING', false)), ok(POLL('SUCCESS', true))],
  [`PATCH ${u.patch}`]: ok(PATCHED()),
  [`POST ${u.resume}`]: ok(RESUMED()),
});
// A single answer given for the GET service URL is its first (C6) answer; the rollout polls follow it (C18).
const routesWith = (changes) => {
  const routes = { ...refRoutes(), ...changes };
  if (K.service in changes && !Array.isArray(changes[K.service])) routes[K.service] = [changes[K.service], ...ROLL_POLLS()];
  return routes;
};
// The reference routes with the rollout's answers changed: `polls` are the GET service answers after the first.
const rolloutRoutes = ({ patch, resume, polls, changes = {} } = {}) => {
  const routes = routesWith(changes);
  if (patch !== undefined) routes[K.patch] = patch;
  if (resume !== undefined) routes[K.resume] = resume;
  if (polls !== undefined) routes[K.service] = [ok(SERVICE()), ...polls];
  return routes;
};

// --- the reference run (C10) ---------------------------------------------------------------------

const L = (text) => 'northflank-deploy: ' + text;
const REF_CALLS = [
  ['GET', U.service],
  ['GET', U.job],
  ['GET', U.runs1],
  ['GET', U.runsAfter(CURSOR)],
  ['POST', U.start],
  ['GET', U.run(RUN_ID)],
  ['GET', U.run(RUN_ID)],
  ['GET', U.run(RUN_ID)],
];
const REF_OUT = [
  L('read service: HTTP 200, deployment COMPLETED'),
  L('read job: HTTP 200'),
  L('read job runs: HTTP 200, pages 2, runs 3, active 0'),
  L('previous digest: sha256:' + A64),
  L('new digest: sha256:' + B64),
  L('migration run started: HTTP 200'),
  L('migration run: RUNNING, 10 s'),
  L('migration run: RUNNING, 20 s'),
  L('migration run: SUCCESS, 30 s'),
  L('migration passed'),
];
const START_BODY = {
  deployment: {
    external: { imagePath: 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + B64 },
    docker: { configType: 'customCommand', customCommand: 'node dist/db/migrate.js' },
  },
};
// C18: the rollout's calls and lines after C10's.
const rolloutCalls = (polls, u = U) => [['PATCH', u.patch], ['POST', u.resume], ...Array.from({ length: polls }, () => ['GET', u.service])];
const IMAGE_SET = L('service image set: HTTP 200');
const RESUME_LINE = (status = 200) => L(`service resume: HTTP ${status}`);
const ROLL_LINE = (status, seconds) => L(`rollout: ${status}, ${seconds} s`);
const ROLLOUT_OUT = [IMAGE_SET, RESUME_LINE(200), ROLL_LINE('PENDING', 10), ROLL_LINE('IN_PROGRESS', 20), ROLL_LINE('COMPLETED', 30), L('rollout completed')];
const FULL_CALLS = [...REF_CALLS, ...rolloutCalls(3)];
const FULL_OUT = [...REF_OUT, ...ROLLOUT_OUT, L('deploy passed')];

// C9 and C17: each step's suffix.
const SUFFIX = {
  'service-update': '; service may have changed',
  'service-resume': '; service changed',
  'rollout-poll': '; service changed',
  rollout: '; service changed',
};
const failLine = (step, detail) =>
  step === 'error'
    ? 'northflank-deploy: failed: error'
    : `northflank-deploy: failed: ${step}${detail === null ? '' : ` (${detail})`}${SUFFIX[step] ?? '; service not changed'}`;

// --- the recording mock deps (C10) ---------------------------------------------------------------

// One ordered log shared by fetch, sleep, out and err; a clock that sleep advances by `advance(ms)`.
const makeDeps = ({ routes = refRoutes(), advance = (ms) => ms } = {}) => {
  const log = [];
  const state = { t: T0, inFlight: 0, maxInFlight: 0 };
  const served = new Map();
  const build = (a, entry) => {
    if (a.reject) throw a.reject;
    if ('value' in a) return a.value;
    if (a.response) return new Response(a.body, { status: a.status });
    if (a.textThrows) {
      return {
        status: a.status,
        text: () => {
          entry.textReads += 1;
          throw new Error('zzmark-error-19 text threw');
        },
      };
    }
    return {
      status: a.status,
      text: async () => {
        entry.textReads += 1;
        if (a.textRejects) throw new Error('zzmark-error-17 text failed');
        return a.body;
      },
    };
  };
  const fetch = async (url, init) => {
    const entry = { type: 'fetch', method: init?.method, url: String(url), headers: init?.headers, body: init?.body, init, textReads: 0 };
    log.push(entry);
    state.inFlight += 1;
    state.maxInFlight = Math.max(state.maxInFlight, state.inFlight);
    try {
      await new Promise((resolve) => setImmediate(resolve));
      // A run that never stops would loop for ever: stop it here, so the test fails instead.
      if (fetches().length > 200) throw new Error('more than 200 requests');
      const key = `${entry.method} ${entry.url}`;
      let a = routes[key];
      if (Array.isArray(a)) {
        const n = served.get(key) ?? 0;
        served.set(key, n + 1);
        a = a[Math.min(n, a.length - 1)];
      }
      if (a === undefined) a = answer(404, JSON.stringify({ message: 'zzmark-error-18 no such route' }));
      return build(a, entry);
    } finally {
      state.inFlight -= 1;
    }
  };
  const deps = {
    fetch,
    now: () => state.t,
    sleep: async (ms) => {
      log.push({ type: 'sleep', ms });
      state.t += advance(ms);
    },
    out: (line) => log.push({ type: 'out', line }),
    err: (line) => log.push({ type: 'err', line }),
  };
  const fetches = () => log.filter((e) => e.type === 'fetch');
  return {
    deps,
    log,
    state,
    fetches,
    calls: () => fetches().map((e) => [e.method, e.url]),
    sleeps: () => log.filter((e) => e.type === 'sleep').map((e) => e.ms),
    outLines: () => log.filter((e) => e.type === 'out').map((e) => e.line),
    errLines: () => log.filter((e) => e.type === 'err').map((e) => e.line),
  };
};

// C9: every line starts with the prefix and holds no newline; C10: nothing printed or returned holds `zzmark`.
const assertNoLeak = (lines, ...values) => {
  for (const line of lines) {
    assert.equal(typeof line, 'string');
    assert.ok(line.startsWith('northflank-deploy: '), `line without the prefix: ${JSON.stringify(line)}`);
    assert.ok(!line.includes('\n'), 'a line holds a newline');
    assert.ok(!line.includes('zzmark'), `a line leaks a marker: ${JSON.stringify(line)}`);
  }
  for (const value of values) {
    assert.ok(!String(JSON.stringify(value)).includes('zzmark'), `a result leaks a marker: ${JSON.stringify(value)}`);
  }
};

// C5, as C11 amends it: every request's init. A body, and Content-Type, only on the migration-start POST
// and the PATCH; the resume POST has neither.
const isResume = (e) => e.method === 'POST' && e.url.endsWith('/resume');
const assertInits = (h, token = REF_ENV.NORTHFLANK_API_TOKEN) => {
  for (const e of h.fetches()) {
    assert.ok(e.method === 'GET' || e.method === 'POST' || e.method === 'PATCH', `method ${e.method}`);
    const hasBody = e.method === 'PATCH' || (e.method === 'POST' && !isResume(e));
    const headers = { Authorization: 'Bearer ' + token, Accept: 'application/json' };
    if (hasBody) headers['Content-Type'] = 'application/json';
    assert.deepEqual({ ...e.init.headers }, headers);
    if (e.method === 'GET') assert.equal(e.init.body, undefined);
    else if (isResume(e)) assert.ok(e.init.body === undefined || e.init.body === null, 'the resume has no body');
    else assert.equal(typeof e.init.body, 'string');
    assert.equal(e.init.redirect, 'error');
    assert.ok(e.init.signal instanceof AbortSignal, 'init.signal is an AbortSignal');
  }
  assert.ok(h.state.maxInFlight <= 1, 'requests are made one at a time');
};

const shape = (log) => log.map(({ type, method, url, ms, line }) => ({ type, method, url, ms, line }));

// Runs deploy(env, deps) and main(['deploy'], env, deps) on fresh mocks, checks they agree, and that
// nothing leaks.
const runCase = async (m, { env = REF_ENV, routes = refRoutes(), advance } = {}) => {
  const h = makeDeps({ routes, advance });
  const result = await m.deploy(env, h.deps);
  const h2 = makeDeps({ routes, advance });
  const code = await m.main(['deploy'], env, h2.deps);
  assert.deepEqual(shape(h2.log), shape(h.log), 'main prints and calls as deploy does');
  assert.equal(code, result.ok ? 0 : 1);
  assertNoLeak([...h.outLines(), ...h.errLines(), ...h2.outLines(), ...h2.errLines()], result, code);
  const token = env.NORTHFLANK_API_TOKEN;
  assertInits(h, token);
  return { ...h, result, code };
};

const writeCalls = (h) => h.fetches().filter((e) => e.method !== 'GET');

// A failure case: the result, the call log ending at the failing call, the out lines, and one last err line.
const expectFailure = async (m, { env, routes, advance, calls, out, step, detail, writes = 0 }) => {
  const r = await runCase(m, { env, routes, advance });
  assert.deepEqual(r.result, { ok: false, step, detail });
  assert.deepEqual(r.calls(), calls);
  assert.equal(writeCalls(r).length, writes);
  assert.deepEqual(r.outLines(), out);
  assert.deepEqual(r.errLines(), [failLine(step, detail)]);
  assert.equal(r.log.at(-1).type, 'err', 'nothing comes after the failure line');
  return r;
};

// C8 failures: no /services/ call after the first GET.
const assertOneServiceCall = (r) => {
  const serviceCalls = r.fetches().filter((e) => e.url.includes('/services/'));
  assert.equal(serviceCalls.length, 1);
  assert.equal(r.fetches()[0].url, U.service);
  assert.equal(r.fetches()[0].method, 'GET');
};

// --- C1. Module and dependencies -----------------------------------------------------------------

test('C1: every static and dynamic import is node:url alone', async () => {
  await load();
  const text = readFileSync(scriptPath, 'utf8');
  const specifiers = [
    ...text.matchAll(/\bimport\s*(?:[\w$*{}\s,]+?\s*from\s*)?['"]([^'"]+)['"]/g),
    ...text.matchAll(/\bimport\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g),
  ].map((match) => match[1]);
  assert.ok(specifiers.length >= 1);
  for (const specifier of specifiers) assert.equal(specifier, 'node:url');
  assert.doesNotMatch(text, /\brequire\s*\(/);
});

test('C1: it uses no API added after Node 20.0', async () => {
  await load();
  const text = readFileSync(scriptPath, 'utf8');
  for (const pattern of [
    /Promise\.withResolvers/,
    /Array\.fromAsync/,
    /Object\.groupBy/,
    /Map\.groupBy/,
    /AbortSignal\.any/,
    /URL\.parse\b/,
    /Promise\.try/,
    /RegExp\.escape/,
    /Error\.isError/,
    /Iterator\.from/,
    /getBuiltinModule/,
    /import\.meta\.(dirname|filename)/,
    /\.(union|intersection|symmetricDifference|isSubsetOf|isSupersetOf|isDisjointFrom)\(/,
    /Math\.sumPrecise/,
    /fromBase64|toBase64/,
  ]) {
    assert.doesNotMatch(text, pattern);
  }
});

// Amended by TASK-24.2 (C12): STEPS now ends with the four rollout steps.
test('C3/C12: the constants, frozen where the contract says', async () => {
  const m = await load();
  assert.equal(m.DEFAULT_API_URL, 'https://api.northflank.com/v1');
  assert.equal(m.MIGRATION_COMMAND, 'node dist/db/migrate.js');
  assert.equal(m.POLL_INTERVAL_MS, 10000);
  assert.equal(m.MIGRATION_LIMIT_MS, 600000);
  assert.equal(m.MAX_MIGRATION_POLLS, 60);
  assert.equal(m.RUNS_PER_PAGE, 100);
  assert.equal(m.MAX_RUN_PAGES, 50);
  assert.equal(m.REQUEST_TIMEOUT_MS, 30000);
  assert.deepEqual(m.RUN_STATUSES, ['SUCCESS', 'RUNNING', 'FAILED']);
  assert.deepEqual(m.DEPLOYMENT_STATUSES, ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED']);
  assert.deepEqual(m.STEPS, [
    'usage',
    'config',
    'read-service',
    'read-job',
    'read-job-runs',
    'migration-active',
    'migration-start',
    'migration-poll',
    'migration',
    'error',
    'service-update',
    'service-resume',
    'rollout-poll',
    'rollout',
  ]);
  for (const name of ['RUN_STATUSES', 'DEPLOYMENT_STATUSES', 'STEPS']) assert.ok(Object.isFrozen(m[name]), `${name} is frozen`);
  for (const name of ['readConfig', 'readState', 'runMigration', 'deploy', 'main']) assert.equal(typeof m[name], 'function', name);
});

test('C12/C13: ROLLOUT_LIMIT_MS, MAX_ROLLOUT_POLLS and runRollout are exported', async () => {
  const m = await load();
  assert.equal(m.ROLLOUT_LIMIT_MS, 600000);
  assert.equal(m.MAX_ROLLOUT_POLLS, 60);
  assert.equal(m.POLL_INTERVAL_MS, 10000);
  assert.equal(typeof m.runRollout, 'function');
});

// Calls fn with a new temporary directory, removed afterwards.
const withTempDir = async (fn) => {
  const dir = mkdtempSync(join(tmpdir(), 'northflank-deploy-test-'));
  try {
    return await fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

// The env a child process starts from, built from scratch.
const baseEnv = () => {
  const env = {};
  for (const name of ['PATH', 'Path', 'SystemRoot', 'SYSTEMROOT', 'TEMP', 'TMP']) {
    if (process.env[name] !== undefined) env[name] = process.env[name];
  }
  return env;
};

// Runs node with `args` in a child process, with only the base env and `env`.
const runNode = (args, env = {}) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { env: { ...baseEnv(), ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => (stdout += chunk));
    child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
    const timer = setTimeout(() => child.kill('SIGKILL'), 20_000);
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal, stdout, stderr });
    });
  });

// Child-side traps: they record the contract's env names read through process.env (Node itself reads
// others), and any use of globalThis.fetch, Date.now, setTimeout and process.stdout / stderr.
const TRAPS = `
const seen = [];
const saved = {
  env: process.env,
  fetch: globalThis.fetch,
  now: Date.now,
  setTimeout: globalThis.setTimeout,
  out: process.stdout.write.bind(process.stdout),
  err: process.stderr.write.bind(process.stderr),
};
const OURS = /^(NORTHFLANK_|DEPLOY_)/;
const install = () => {
  Object.defineProperty(process, 'env', {
    configurable: true,
    writable: true,
    value: new Proxy(saved.env, {
      get(target, key) { if (typeof key === 'string' && OURS.test(key)) seen.push('process.env.' + key); return target[key]; },
      has(target, key) { if (typeof key === 'string' && OURS.test(key)) seen.push('process.env has ' + key); return key in target; },
      ownKeys(target) { seen.push('process.env keys'); return Reflect.ownKeys(target); },
    }),
  });
  globalThis.fetch = async () => { seen.push('globalThis.fetch'); throw new Error('trap'); };
  Date.now = () => { seen.push('Date.now'); return saved.now(); };
  globalThis.setTimeout = (...args) => { seen.push('setTimeout'); return saved.setTimeout(...args); };
  process.stdout.write = () => { seen.push('process.stdout'); return true; };
  process.stderr.write = () => { seen.push('process.stderr'); return true; };
};
const restore = () => {
  Object.defineProperty(process, 'env', { configurable: true, writable: true, value: saved.env });
  globalThis.fetch = saved.fetch;
  Date.now = saved.now;
  globalThis.setTimeout = saved.setTimeout;
  process.stdout.write = saved.out;
  process.stderr.write = saved.err;
};
`;

test('C1: importing the module reads no env, makes no call, prints nothing and sets no exit code', async () => {
  await load();
  await withTempDir(async (dir) => {
    const child = join(dir, 'import-only.mjs');
    writeFileSync(
      child,
      `${TRAPS}
const before = process.exitCode;
install();
let mod;
try {
  mod = await import(${JSON.stringify(scriptUrl)});
  await new Promise((resolve) => saved.setTimeout(resolve, 300));
} finally {
  restore();
}
saved.out('RESULT ' + JSON.stringify({ seen, before: before ?? null, after: process.exitCode ?? null, deploy: typeof mod.deploy }) + '\\n');
`,
    );
    // A valid env, so that a script that ran on import would read it and make a request.
    const { code, stdout, stderr } = await runNode([child], { ...REF_ENV, NORTHFLANK_API_URL: 'http://127.0.0.1:9' });
    assert.equal(stderr, '');
    assert.equal(code, 0);
    const lines = stdout.split('\n').filter(Boolean);
    assert.equal(lines.length, 1, `only the RESULT line: ${JSON.stringify(stdout)}`);
    const result = JSON.parse(lines[0].replace(/^RESULT /, ''));
    assert.deepEqual(result, { seen: [], before: null, after: null, deploy: 'function' });
  });
});

// Amended by TASK-24.2 (C11's change to C1): runRollout joins the list.
test('C1/C11: readConfig, readState, runMigration, runRollout, deploy and main reach the outside only through deps', async () => {
  await load();
  const routes = Object.fromEntries(
    Object.entries(refRoutes()).map(([key, value]) => [key, Array.isArray(value) ? value.map((a) => ({ status: a.status, body: a.body })) : { status: value.status, body: value.body }]),
  );
  await withTempDir(async (dir) => {
    const child = join(dir, 'through-deps.mjs');
    writeFileSync(
      child,
      `${TRAPS}
const mod = await import(${JSON.stringify(scriptUrl)});
const ENV = ${JSON.stringify(REF_ENV)};
const routes = ${JSON.stringify(routes)};
let served = {};
let t = ${T0};
const lines = [];
const deps = {
  fetch: async (url, init) => {
    const key = init.method + ' ' + String(url);
    let a = routes[key];
    if (Array.isArray(a)) { const n = served[key] ?? 0; served[key] = n + 1; a = a[Math.min(n, a.length - 1)]; }
    if (!a) a = { status: 404, body: '{}' };
    return { status: a.status, text: async () => a.body };
  },
  now: () => t,
  sleep: async (ms) => { t += ms; },
  out: (line) => lines.push(line),
  err: (line) => lines.push(line),
};
const results = {};
install();
try {
  const config = mod.readConfig(ENV, 'deploy');
  results.config = config.ok;
  served = {};
  results.state = (await mod.readState(config.config, deps)).ok;
  served = {};
  results.migration = (await mod.runMigration(config.config, deps)).ok;
  // runRollout's GETs take the poll answers, after the service's first (C6) answer.
  served = { ${JSON.stringify(K.service)}: 1 };
  results.rollout = (await mod.runRollout(config.config, deps)).ok;
  served = {};
  results.deploy = (await mod.deploy(ENV, deps)).ok;
  served = {};
  results.main = await mod.main(['deploy'], ENV, deps);
  results.usage = await mod.main([], ENV, deps);
} finally {
  restore();
}
saved.out('RESULT ' + JSON.stringify({ seen, results }) + '\\n');
`,
    );
    const { code, stdout, stderr } = await runNode([child], {});
    assert.equal(stderr, '');
    assert.equal(code, 0);
    const result = JSON.parse(stdout.split('\n').find((line) => line.startsWith('RESULT ')).slice(7));
    assert.deepEqual(result, {
      seen: [],
      results: { config: true, state: true, migration: true, rollout: true, deploy: true, main: 0, usage: 1 },
    });
  });
});

// --- C3. Exports and their shapes ----------------------------------------------------------------

test('C3: readConfig returns the config for the reference env', async () => {
  const m = await load();
  assert.deepEqual(m.readConfig({ ...REF_ENV }, 'deploy'), {
    ok: true,
    config: {
      token: 'zzmark-token-1',
      projectId: 'zzmark-project-2',
      serviceId: 'zzmark-service-3',
      jobId: 'zzmark-job-4',
      apiUrl: BASE,
      image: 'ghcr.io/zzmark-owner-5/media-mcp',
      digest: 'sha256:' + B64,
    },
  });
});

test('C3/C4: readConfig on an empty env names NORTHFLANK_API_TOKEN, and never throws on a value that is not a string', async () => {
  const m = await load();
  assert.deepEqual(m.readConfig({}, 'deploy'), { ok: false, name: 'NORTHFLANK_API_TOKEN' });
  assert.deepEqual(m.readConfig(envWith({ NORTHFLANK_API_TOKEN: undefined }), 'deploy'), { ok: false, name: 'NORTHFLANK_API_TOKEN' });
  assert.deepEqual(m.readConfig(envWith({ NORTHFLANK_API_TOKEN: Symbol('zzmark') }), 'deploy'), { ok: false, name: 'NORTHFLANK_API_TOKEN' });
  assert.deepEqual(m.readConfig(envWith({ NORTHFLANK_JOB_ID: {} }), 'deploy'), { ok: false, name: 'NORTHFLANK_JOB_ID' });
});

test('C3/C6: readState makes the read calls, prints their lines and returns the state', async () => {
  const m = await load();
  const h = makeDeps();
  const { config } = m.readConfig({ ...REF_ENV }, 'deploy');
  const result = await m.readState(config, h.deps);
  assert.deepEqual(result, { ok: true, previousDigest: 'sha256:' + A64, deploymentStatus: 'COMPLETED', pages: 2, runs: 3, active: 0 });
  assert.deepEqual(h.calls(), REF_CALLS.slice(0, 4));
  assert.deepEqual(h.outLines(), REF_OUT.slice(0, 3));
  assert.deepEqual(h.errLines(), []);
  assertInits(h);
});

test('C3/C7: readState does not refuse on active runs; it counts them', async () => {
  const m = await load();
  const page = PAGE1();
  page.data.runs[0] = { id: 'zzmark-run-10', status: 'RUNNING', concluded: false, active: 1 };
  const h = makeDeps({ routes: routesWith({ [K.runs1]: ok(page) }) });
  const { config } = m.readConfig({ ...REF_ENV }, 'deploy');
  const result = await m.readState(config, h.deps);
  assert.deepEqual(result, { ok: true, previousDigest: 'sha256:' + A64, deploymentStatus: 'COMPLETED', pages: 2, runs: 3, active: 1 });
  assert.equal(writeCalls(h).length, 0);
});

test('C3: readState returns the failing step and detail', async () => {
  const m = await load();
  const h = makeDeps({ routes: routesWith({ [K.job]: answer(500, MARK_ERR) }) });
  const { config } = m.readConfig({ ...REF_ENV }, 'deploy');
  const result = await m.readState(config, h.deps);
  assert.deepEqual(result, { ok: false, step: 'read-job', detail: 'HTTP 500' });
  assert.deepEqual(h.calls(), REF_CALLS.slice(0, 2));
});

test('C3/C8: runMigration starts and polls the run, prints its lines and returns the polls', async () => {
  const m = await load();
  const h = makeDeps();
  const { config } = m.readConfig({ ...REF_ENV }, 'deploy');
  const result = await m.runMigration(config, h.deps);
  assert.deepEqual(result, { ok: true, polls: 3 });
  assert.deepEqual(h.calls(), REF_CALLS.slice(4));
  assert.deepEqual(h.outLines(), REF_OUT.slice(5));
  assert.deepEqual(h.sleeps(), [10000, 10000, 10000]);
  assert.deepEqual(h.errLines(), []);
  assertInits(h);
});

test('C3/C8: runMigration returns the failing step and detail', async () => {
  const m = await load();
  const h = makeDeps({ routes: routesWith({ [K.poll]: ok(POLL('FAILED', true)) }) });
  const { config } = m.readConfig({ ...REF_ENV }, 'deploy');
  assert.deepEqual(await m.runMigration(config, h.deps), { ok: false, step: 'migration', detail: 'FAILED' });
  const h2 = makeDeps({ routes: routesWith({ [K.poll]: ok(POLL('RUNNING', false)) }) });
  assert.deepEqual(await m.runMigration(config, h2.deps), { ok: false, step: 'migration', detail: 'timeout' });
});

// --- C10. The reference run ----------------------------------------------------------------------

// Amended by TASK-24.2 (C11, C18): the reference run goes on past `migration passed` to the rollout.
test('C10/C18: the reference run passes, with the calls, sleeps and lines in order', async () => {
  const m = await load();
  const r = await runCase(m);
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.equal(r.code, 0);
  assert.deepEqual(r.calls(), FULL_CALLS);
  assert.deepEqual(r.sleeps(), [10000, 10000, 10000, 10000, 10000, 10000]);
  assert.deepEqual(r.outLines(), FULL_OUT);
  assert.deepEqual(r.errLines(), []);
});

// Amended by TASK-24.2 (C11): the PATCH and the resume are write calls too; the migration start is still one.
test('C8: the POST body starts the migration on the new digest with node dist/db/migrate.js', async () => {
  const m = await load();
  const r = await runCase(m);
  const starts = writeCalls(r).filter((e) => e.url === U.start);
  assert.equal(starts.length, 1, 'exactly one migration start');
  assert.equal(starts[0].method, 'POST');
  assert.deepEqual(JSON.parse(starts[0].body), START_BODY);
  assert.equal(writeCalls(r)[0], starts[0], 'the migration start is the first write call');
});

test('C7/C10: the digest lines come after the reads and before the POST, in the one shared log', async () => {
  const m = await load();
  const r = await runCase(m);
  const index = (predicate) => r.log.findIndex(predicate);
  const previous = index((e) => e.type === 'out' && e.line === L('previous digest: sha256:' + A64));
  const next = index((e) => e.type === 'out' && e.line === L('new digest: sha256:' + B64));
  const lastRead = index((e) => e.type === 'fetch' && e.url === U.runsAfter(CURSOR));
  const post = index((e) => e.type === 'fetch' && e.method === 'POST');
  assert.ok(lastRead >= 0 && previous > lastRead, 'previous digest after the last read');
  assert.ok(next === previous + 1, 'new digest right after the previous digest');
  assert.ok(post > next, 'the POST after both digest lines');
});

// Amended by TASK-24.2 (C11, C16): after the migration's polls come the PATCH, the resume and the rollout polls,
// each of which also sleeps first.
test('C8/C16: each poll sleeps first, then reads the run or the service', async () => {
  const m = await load();
  const r = await runCase(m);
  const tail = r.log.slice(r.log.findIndex((e) => e.type === 'fetch' && e.method === 'POST'));
  const kinds = tail.filter((e) => e.type !== 'out').map((e) => (e.type === 'sleep' ? 'sleep' : e.method));
  assert.deepEqual(kinds, ['POST', 'sleep', 'GET', 'sleep', 'GET', 'sleep', 'GET', 'PATCH', 'POST', 'sleep', 'GET', 'sleep', 'GET', 'sleep', 'GET']);
});

// Amended by TASK-24.2 (C11): the run passes only after the rollout, so the rollout's answers are Responses too.
test('C5: answers given as a Response are read the same way', async () => {
  const m = await load();
  const routes = {
    [K.service]: [asResponse(200, SERVICE()), asResponse(200, ROLL('IN_PROGRESS')), asResponse(200, ROLL('COMPLETED'))],
    [K.job]: asResponse(200, JOB()),
    [K.runs1]: asResponse(200, PAGE1()),
    [K.runs2]: asResponse(200, PAGE2()),
    [K.start]: asResponse(201, START()),
    [K.poll]: [asResponse(200, POLL('RUNNING', false)), asResponse(200, POLL('SUCCESS', true))],
    [K.patch]: asResponse(200, PATCHED()),
    [K.resume]: asResponse(202, RESUMED()),
  };
  const r = await runCase(m, { routes });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.deepEqual(r.outLines(), [
    ...REF_OUT.slice(0, 5),
    L('migration run started: HTTP 201'),
    L('migration run: RUNNING, 10 s'),
    L('migration run: SUCCESS, 20 s'),
    L('migration passed'),
    IMAGE_SET,
    RESUME_LINE(202),
    ROLL_LINE('IN_PROGRESS', 10),
    ROLL_LINE('COMPLETED', 20),
    L('rollout completed'),
    L('deploy passed'),
  ]);
});

// --- C2 / C3. main -------------------------------------------------------------------------------

// Amended by TASK-24.2 (C11, C18): main resolves to 0 only after the rollout passed.
test('C2/C3: main resolves to 0 for the reference run', async () => {
  const m = await load();
  const h = makeDeps();
  assert.equal(await m.main(['deploy'], { ...REF_ENV }, h.deps), 0);
  assert.deepEqual(h.outLines(), FULL_OUT);
});

for (const argv of [[], ['deploy', 'deploy'], ['deploy', ''], ['rollback'], ['pause'], ['smoke'], ['Deploy'], ['deploy '], [''], ['zzmark-arg']]) {
  test(`C2: main(${JSON.stringify(argv)}) fails usage before any env read and before any call`, async () => {
    const m = await load();
    const reads = [];
    const env = new Proxy(
      { ...REF_ENV },
      {
        get(target, key) {
          reads.push(String(key));
          return target[key];
        },
        has(target, key) {
          reads.push(String(key));
          return key in target;
        },
        ownKeys(target) {
          reads.push('ownKeys');
          return Reflect.ownKeys(target);
        },
        getOwnPropertyDescriptor(target, key) {
          reads.push(String(key));
          return Reflect.getOwnPropertyDescriptor(target, key);
        },
      },
    );
    const h = makeDeps();
    const code = await m.main(argv, env, h.deps);
    assert.equal(code, 1);
    assert.deepEqual(reads, []);
    assert.deepEqual(h.calls(), []);
    assert.deepEqual(h.outLines(), []);
    assert.deepEqual(h.errLines(), ['northflank-deploy: failed: usage; service not changed']);
    assertNoLeak(h.errLines(), code);
  });
}

test('C2/C3: main resolves to 1 for a failed deploy', async () => {
  const m = await load();
  const h = makeDeps({ routes: routesWith({ [K.service]: answer(500, MARK_ERR) }) });
  assert.equal(await m.main(['deploy'], { ...REF_ENV }, h.deps), 1);
  assert.deepEqual(h.errLines(), ['northflank-deploy: failed: read-service (HTTP 500); service not changed']);
});

// --- C3. deploy never rejects; a throw becomes `error` -------------------------------------------

const expectError = async (m, h, env = REF_ENV) => {
  const result = await m.deploy(env, h.deps);
  assert.deepEqual(result, { ok: false, step: 'error', detail: null });
  assert.equal(h.errLines().at(-1), 'northflank-deploy: failed: error');
  assert.equal(h.log.at(-1).type, 'err', 'nothing after the error line');
  assertNoLeak([...h.outLines(), ...h.errLines()], result);
  return result;
};

test('C3: out throwing makes deploy resolve to error, with the error line printed', async () => {
  const m = await load();
  const h = makeDeps();
  h.deps.out = () => {
    throw new Error('zzmark-error-19 out failed');
  };
  await expectError(m, h);
  assert.deepEqual(h.calls(), REF_CALLS.slice(0, 1));
  assert.deepEqual(h.errLines(), ['northflank-deploy: failed: error']);
});

test('C3: now throwing makes deploy resolve to error', async () => {
  const m = await load();
  const h = makeDeps();
  h.deps.now = () => {
    throw new Error('zzmark-error-20 clock failed');
  };
  await expectError(m, h);
  assert.deepEqual(h.errLines(), ['northflank-deploy: failed: error']);
});

test('C3: sleep rejecting makes deploy resolve to error, with no further poll', async () => {
  const m = await load();
  const h = makeDeps();
  h.deps.sleep = async () => {
    throw new Error('zzmark-error-21 sleep failed');
  };
  await expectError(m, h);
  assert.deepEqual(h.calls(), REF_CALLS.slice(0, 5));
  assert.deepEqual(h.errLines(), ['northflank-deploy: failed: error']);
});

for (const member of ['fetch', 'now', 'sleep', 'out']) {
  for (const value of [undefined, 'zzmark-not-a-function', 42]) {
    test(`C3: deps.${member} = ${JSON.stringify(value) ?? 'undefined'} makes the run fail error`, async () => {
      const m = await load();
      const h = makeDeps();
      h.deps[member] = value;
      await expectError(m, h);
    });
  }
}

test('C3: deps.err not a function, or no deps at all: deploy and main still resolve, to error and 1', async () => {
  const m = await load();
  const h = makeDeps();
  h.deps.err = undefined;
  assert.deepEqual(await m.deploy({ ...REF_ENV }, h.deps), { ok: false, step: 'error', detail: null });
  const h2 = makeDeps();
  h2.deps.err = undefined;
  assert.equal(await m.main(['deploy'], { ...REF_ENV }, h2.deps), 1);
  assert.deepEqual(await m.deploy({ ...REF_ENV }, undefined), { ok: false, step: 'error', detail: null });
  assert.equal(await m.main(['deploy'], { ...REF_ENV }, undefined), 1);
});

test('C3: err throwing on every call: deploy and main still resolve, to error and 1', async () => {
  const m = await load();
  const env = envWith({ NORTHFLANK_API_TOKEN: '' });
  const throwing = () => {
    throw new Error('zzmark-error-22 err failed');
  };
  const h = makeDeps();
  h.deps.err = throwing;
  assert.deepEqual(await m.deploy(env, h.deps), { ok: false, step: 'error', detail: null });
  const h2 = makeDeps();
  h2.deps.err = throwing;
  assert.equal(await m.main(['deploy'], env, h2.deps), 1);
  const h3 = makeDeps();
  h3.deps.err = throwing;
  assert.equal(await m.main([], env, h3.deps), 1);
});

// --- C4. Env names and validation ----------------------------------------------------------------

test('C4: names are checked in order; the first that fails is the one named', async () => {
  const m = await load();
  const bad = {
    NORTHFLANK_API_TOKEN: 'zzmark token',
    NORTHFLANK_PROJECT_ID: 'Zzmark-Project',
    NORTHFLANK_SERVICE_ID: 'zzmark-service-',
    NORTHFLANK_JOB_ID: '',
    DEPLOY_IMAGE: 'ghcr.io/zzmark-owner-5/media-mcp:v1',
    DEPLOY_DIGEST: 'sha256:' + 'B'.repeat(64),
    NORTHFLANK_API_URL: 'http://zzmark-origin-6.example',
  };
  for (let i = 0; i < ENV_ORDER.length; i += 1) {
    const env = { ...REF_ENV };
    for (const name of ENV_ORDER.slice(i)) env[name] = bad[name];
    assert.deepEqual(m.readConfig(env, 'deploy'), { ok: false, name: ENV_ORDER[i] });
    await expectFailure(m, { env, calls: [], out: [], step: 'config', detail: ENV_ORDER[i] });
  }
});

const REFUSED = [
  ['NORTHFLANK_API_TOKEN', ''],
  ['NORTHFLANK_API_TOKEN', UNSET],
  ['NORTHFLANK_API_TOKEN', 'zzmark token'],
  ['NORTHFLANK_API_TOKEN', 'zzmark-token\n'],
  ['NORTHFLANK_API_TOKEN', ' zzmark-token'],
  ['NORTHFLANK_API_TOKEN', 'zzmark\ttoken'],
  ['NORTHFLANK_API_TOKEN', 'zzmark\x7ftoken'],
  ['NORTHFLANK_API_TOKEN', 'zzmark-tokén'],
  ['NORTHFLANK_API_TOKEN', 'zzmark' + '!'.repeat(4091)],
  ...['NORTHFLANK_PROJECT_ID', 'NORTHFLANK_SERVICE_ID', 'NORTHFLANK_JOB_ID'].flatMap((name) => [
    [name, ''],
    [name, UNSET],
    [name, 'Media-MCP'],
    [name, 'media-mcp-'],
    [name, '-zzmark'],
    [name, 'zzmark_id'],
    [name, 'zzmark id'],
    [name, 'zzmark-id\n'],
    [name, ' zzmark-id'],
    [name, 'zzmark' + 'a'.repeat(59)],
  ]),
  ['DEPLOY_IMAGE', ''],
  ['DEPLOY_IMAGE', UNSET],
  ['DEPLOY_IMAGE', 'ghcr.io/Owner/media-mcp'],
  ['DEPLOY_IMAGE', 'ghcr.io/o/media-mcp:v1'],
  ['DEPLOY_IMAGE', 'ghcr.io/o/media-mcp@sha256:' + A64],
  ['DEPLOY_IMAGE', 'ghcr.io/zzmark-owner-5/media-mcp/'],
  ['DEPLOY_IMAGE', 'ghcr.io/zzmark-owner-5/other'],
  ['DEPLOY_IMAGE', 'docker.io/zzmark-owner-5/media-mcp'],
  ['DEPLOY_IMAGE', 'ghcr.io/-zzmark/media-mcp'],
  ['DEPLOY_IMAGE', 'ghcr.io/zzmark' + 'a'.repeat(34) + '/media-mcp'],
  ['DEPLOY_IMAGE', 'ghcr.io/zzmark-owner-5/media-mcp\n'],
  ['DEPLOY_DIGEST', ''],
  ['DEPLOY_DIGEST', UNSET],
  ['DEPLOY_DIGEST', 'sha256:' + 'b'.repeat(63)],
  ['DEPLOY_DIGEST', 'sha256:' + 'b'.repeat(65)],
  ['DEPLOY_DIGEST', 'sha256:' + 'B'.repeat(64)],
  ['DEPLOY_DIGEST', 'b'.repeat(64)],
  ['DEPLOY_DIGEST', 'sha512:' + 'b'.repeat(64)],
  ['DEPLOY_DIGEST', 'sha256:' + 'b'.repeat(64) + '\n'],
  ['NORTHFLANK_API_URL', 'http://example.com'],
  ['NORTHFLANK_API_URL', 'http://zzmark-origin-6.example/v1'],
  ['NORTHFLANK_API_URL', 'https://zzmark-origin-6.example/v1/'],
  ['NORTHFLANK_API_URL', 'https://zzmark-origin-6.example/v1?zzmark=1'],
  ['NORTHFLANK_API_URL', 'https://zzmark@origin-6.example/v1'],
  ['NORTHFLANK_API_URL', 'http://127.0.0.1'],
  ['NORTHFLANK_API_URL', 'http://127.0.0.1:8080/'],
  ['NORTHFLANK_API_URL', 'http://localhost:8080'],
  ['NORTHFLANK_API_URL', ' https://zzmark-origin-6.example/v1'],
  ['NORTHFLANK_API_URL', 'https://zzmark-origin-6.example/v1\n'],
];

for (const [name, value] of REFUSED) {
  const shown = value === UNSET ? 'unset' : JSON.stringify(value.length > 80 ? value.slice(0, 40) + '...' : value);
  test(`C4: ${name} = ${shown} is refused with config (${name}) and no call`, async () => {
    const m = await load();
    const env = envWith({ [name]: value });
    assert.deepEqual(m.readConfig(env, 'deploy'), { ok: false, name });
    await expectFailure(m, { env, calls: [], out: [], step: 'config', detail: name });
  });
}

const ACCEPTED = [
  ['NORTHFLANK_API_TOKEN', '!'.repeat(4096)],
  ['NORTHFLANK_API_TOKEN', 'z'],
  ['NORTHFLANK_API_TOKEN', '!~"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}'],
  ['NORTHFLANK_PROJECT_ID', 'a'],
  ['NORTHFLANK_PROJECT_ID', '0'],
  ['NORTHFLANK_PROJECT_ID', 'a'.repeat(64)],
  ['NORTHFLANK_SERVICE_ID', 'a--b'],
  ['NORTHFLANK_JOB_ID', '9z'],
  ['DEPLOY_IMAGE', 'ghcr.io/o/media-mcp'],
  ['DEPLOY_IMAGE', 'ghcr.io/' + 'o'.repeat(39) + '/media-mcp'],
  ['DEPLOY_IMAGE', 'ghcr.io/0-owner/media-mcp'],
  ['DEPLOY_DIGEST', 'sha256:' + '0123456789abcdef'.repeat(4)],
  ['NORTHFLANK_API_URL', 'https://api.example'],
  ['NORTHFLANK_API_URL', 'https://API.Example-1.test:8443/a/b.c_d~e-f'],
  ['NORTHFLANK_API_URL', 'http://127.0.0.1:8080'],
];

for (const [name, value] of ACCEPTED) {
  test(`C4: ${name} = ${JSON.stringify(value.length > 80 ? value.slice(0, 40) + '...' : value)} is accepted as given`, async () => {
    const m = await load();
    const env = envWith({ [name]: value });
    const result = m.readConfig(env, 'deploy');
    assert.equal(result.ok, true);
    const field = {
      NORTHFLANK_API_TOKEN: 'token',
      NORTHFLANK_PROJECT_ID: 'projectId',
      NORTHFLANK_SERVICE_ID: 'serviceId',
      NORTHFLANK_JOB_ID: 'jobId',
      DEPLOY_IMAGE: 'image',
      DEPLOY_DIGEST: 'digest',
      NORTHFLANK_API_URL: 'apiUrl',
    }[name];
    assert.equal(result.config[field], value);
  });
}

for (const value of [UNSET, '', undefined]) {
  test(`C4: NORTHFLANK_API_URL ${value === UNSET ? 'unset' : JSON.stringify(value) ?? 'undefined'} means DEFAULT_API_URL`, async () => {
    const m = await load();
    const env = envWith({ NORTHFLANK_API_URL: value });
    assert.equal(m.readConfig(env, 'deploy').config.apiUrl, DEFAULT_API_URL);
    const u = urls(DEFAULT_API_URL);
    const r = await runCase(m, { env, routes: refRoutes(u) });
    assert.deepEqual(r.result, { ok: true, step: null, detail: null });
    assert.deepEqual(r.calls()[0], ['GET', u.service]);
    assert.deepEqual(r.calls()[4], ['POST', u.start]);
  });
}

// Amended by TASK-24.2 (C11, C18): the rollout's calls follow, on the same base.
test('C4/C5: the calls go to the base given, with its port and path', async () => {
  const m = await load();
  for (const base of ['http://127.0.0.1:8080', 'https://zzmark-origin-6.example:8443/a/v1']) {
    const env = envWith({ NORTHFLANK_API_URL: base });
    const u = urls(base);
    const r = await runCase(m, { env, routes: refRoutes(u) });
    assert.deepEqual(r.result, { ok: true, step: null, detail: null });
    assert.deepEqual(r.calls(), [
      ['GET', u.service],
      ['GET', u.job],
      ['GET', u.runs1],
      ['GET', u.runsAfter(CURSOR)],
      ['POST', u.start],
      ['GET', u.run(RUN_ID)],
      ['GET', u.run(RUN_ID)],
      ['GET', u.run(RUN_ID)],
      ...rolloutCalls(3, u),
    ]);
  }
});

test('C4/C5: the token is sent as given in the Authorization header', async () => {
  const m = await load();
  const token = 'zzmark!~"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}';
  const env = envWith({ NORTHFLANK_API_TOKEN: token });
  const r = await runCase(m, { env });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  for (const e of r.fetches()) assert.equal(e.headers.Authorization, 'Bearer ' + token);
});

// --- C5 / C6. Read failures ----------------------------------------------------------------------

const READS = [
  { key: K.service, step: 'read-service', calls: 1, out: 0 },
  { key: K.job, step: 'read-job', calls: 2, out: 1 },
  { key: K.runs1, step: 'read-job-runs', calls: 3, out: 2 },
  { key: K.runs2, step: 'read-job-runs', calls: 4, out: 2 },
];

const HTTP_FAILURES = [
  [500, answer(500, MARK_ERR)],
  [404, answer(404, MARK_ERR)],
  [401, answer(401, MARK_ERR)],
  [302, answer(302, MARK_ERR)],
  [201, ok(SERVICE(), 201)],
  [204, answer(204, '')],
  [599, answer(599, MARK_ERR)],
  [100, answer(100, MARK_ERR)],
];

const timeoutError = () => {
  const error = new Error('zzmark-error-23 The operation was aborted due to timeout');
  error.name = 'TimeoutError';
  return error;
};

const NETWORK_FAILURES = [
  ['fetch rejects', rejects()],
  ['fetch rejects with a TimeoutError', rejects(timeoutError())],
  ['fetch rejects with a non-Error', rejects('zzmark-error-24')],
  ['fetch resolves to null', resolvesTo(null)],
  ['fetch resolves to undefined', resolvesTo(undefined)],
  ['fetch resolves to an object with no status', resolvesTo({ text: async () => MARK_ERR })],
  ['status is a string', resolvesTo({ status: '200', text: async () => JSON.stringify(SERVICE()) })],
  ['status is not an integer', resolvesTo({ status: 200.5, text: async () => JSON.stringify(SERVICE()) })],
  ['status is 99', resolvesTo({ status: 99, text: async () => MARK_ERR })],
  ['status is 600', resolvesTo({ status: 600, text: async () => MARK_ERR })],
  ['status is NaN', resolvesTo({ status: NaN, text: async () => MARK_ERR })],
];

const BODY_FAILURES = [
  ['not JSON', answer(200, '{"zzmark": ')],
  ['empty', answer(200, '')],
  ['JSON null', answer(200, 'null')],
  ['a JSON string', answer(200, '"zzmark-body-25"')],
  ['a JSON number', answer(200, '42')],
  ['no data', answer(200, JSON.stringify({ zzmark: 'zzmark-body-26' }))],
  ['data null', answer(200, JSON.stringify({ data: null }))],
  ['data a string', answer(200, JSON.stringify({ data: 'zzmark-body-27' }))],
  ['data a number', answer(200, JSON.stringify({ data: 7 }))],
  ['text() rejects', textRejects()],
];

for (const read of READS) {
  const calls = REF_CALLS.slice(0, read.calls);
  const out = REF_OUT.slice(0, read.out);
  const where = read.key.split(' ')[1].replace(BASE, 'B');

  for (const [status, a] of HTTP_FAILURES) {
    test(`C5/C6: ${where} answering ${status} fails ${read.step} (HTTP ${status}) with no write and its body unread`, async () => {
      const m = await load();
      const r = await expectFailure(m, { routes: routesWith({ [read.key]: a }), calls, out, step: read.step, detail: `HTTP ${status}` });
      assert.equal(r.fetches().at(-1).textReads, 0, 'the body of a refused status is never read');
    });
  }

  for (const [name, a] of NETWORK_FAILURES) {
    test(`C5/C6: ${where}, ${name}: fails ${read.step} (network) with no write`, async () => {
      const m = await load();
      await expectFailure(m, { routes: routesWith({ [read.key]: a }), calls, out, step: read.step, detail: 'network' });
    });
  }

  for (const [name, a] of BODY_FAILURES) {
    test(`C5/C6: ${where}, body ${name}: fails ${read.step} (body) with no write`, async () => {
      const m = await load();
      const r = await expectFailure(m, { routes: routesWith({ [read.key]: a }), calls, out, step: read.step, detail: 'body' });
      if (!a.textRejects) assert.equal(r.fetches().at(-1).textReads, 1, 'the body is read once');
    });
  }
}

test('C5: fetch throwing synchronously counts as network', async () => {
  const m = await load();
  const h = makeDeps();
  h.deps.fetch = (url, init) => {
    h.log.push({ type: 'fetch', method: init?.method, url: String(url), init, textReads: 0 });
    throw new Error('zzmark-error-28 sync');
  };
  const result = await m.deploy({ ...REF_ENV }, h.deps);
  assert.deepEqual(result, { ok: false, step: 'read-service', detail: 'network' });
  assert.deepEqual(h.calls(), REF_CALLS.slice(0, 1));
  assert.deepEqual(h.errLines(), ['northflank-deploy: failed: read-service (network); service not changed']);
  assertNoLeak([...h.outLines(), ...h.errLines()], result);
});

// Amended by TASK-24.2 (C11's change to C5): the resume answer's body is never read.
test('C5/C15: an accepted answer is read once, except the resume, never read; the content type is not checked', async () => {
  const m = await load();
  const r = await runCase(m);
  assert.equal(r.result.ok, true);
  assert.equal(r.fetches().filter(isResume).length, 1);
  for (const e of r.fetches()) assert.equal(e.textReads, isResume(e) ? 0 : 1, `${e.method} ${e.url} read ${isResume(e) ? 'never' : 'once'}`);
});

// --- C6.1 The service ----------------------------------------------------------------------------

const serviceWith = (change) => {
  const value = SERVICE();
  change(value.data);
  return ok(value);
};

const SERVICE_FIELDS = [
  ['no deployment', (d) => delete d.deployment, 'body'],
  ['deployment null', (d) => (d.deployment = null), 'body'],
  ['no external', (d) => delete d.deployment.external, 'body'],
  ['no imagePath', (d) => delete d.deployment.external.imagePath, 'body'],
  ['imagePath null', (d) => (d.deployment.external.imagePath = null), 'body'],
  ['imagePath a number', (d) => (d.deployment.external.imagePath = 5), 'body'],
  ['imagePath an array', (d) => (d.deployment.external.imagePath = ['ghcr.io/zzmark-owner-5/media-mcp@sha256:' + A64]), 'body'],
  ['imagePath of another owner', (d) => (d.deployment.external.imagePath = 'ghcr.io/zzmark-other-29/media-mcp@sha256:' + A64), 'image'],
  ['imagePath of another image', (d) => (d.deployment.external.imagePath = 'ghcr.io/zzmark-owner-5/zzmark-other@sha256:' + A64), 'image'],
  ['imagePath with a tag', (d) => (d.deployment.external.imagePath = 'ghcr.io/zzmark-owner-5/media-mcp:zzmark-tag'), 'image'],
  ['imagePath with tag and digest', (d) => (d.deployment.external.imagePath = 'ghcr.io/zzmark-owner-5/media-mcp:v1@sha256:' + A64), 'image'],
  ['imagePath with upper-case hex', (d) => (d.deployment.external.imagePath = 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + 'A'.repeat(64)), 'image'],
  ['imagePath with 63 hex', (d) => (d.deployment.external.imagePath = 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + 'a'.repeat(63)), 'image'],
  ['imagePath with 65 hex', (d) => (d.deployment.external.imagePath = 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + 'a'.repeat(65)), 'image'],
  ['imagePath with a trailing newline', (d) => (d.deployment.external.imagePath = 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + A64 + '\n'), 'image'],
  ['imagePath with no digest', (d) => (d.deployment.external.imagePath = 'ghcr.io/zzmark-owner-5/media-mcp'), 'image'],
  ['imagePath empty', (d) => (d.deployment.external.imagePath = ''), 'image'],
  ['imagePath upper-case owner', (d) => (d.deployment.external.imagePath = 'ghcr.io/ZZMARK-OWNER-5/media-mcp@sha256:' + A64), 'image'],
  ['no status', (d) => delete d.status, 'body'],
  ['status.deployment null', (d) => (d.status.deployment = null), 'body'],
  ['no deployment status', (d) => delete d.status.deployment.status, 'body'],
  ['an unknown deployment status', (d) => (d.status.deployment.status = 'zzmark-status-30'), 'body'],
  ['a lower-case deployment status', (d) => (d.status.deployment.status = 'completed'), 'body'],
  ['a numeric deployment status', (d) => (d.status.deployment.status = 1), 'body'],
];

for (const [name, change, detail] of SERVICE_FIELDS) {
  test(`C6: the service with ${name} fails read-service (${detail}) with no further call`, async () => {
    const m = await load();
    await expectFailure(m, { routes: routesWith({ [K.service]: serviceWith(change) }), calls: REF_CALLS.slice(0, 1), out: [], step: 'read-service', detail });
  });
}

// Amended by TASK-24.2 (C11, C18): the run goes on through the rollout.
for (const status of ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED']) {
  test(`C6: deployment status ${status} is printed and the run goes on`, async () => {
    const m = await load();
    const r = await runCase(m, { routes: routesWith({ [K.service]: serviceWith((d) => (d.status.deployment.status = status)) }) });
    assert.deepEqual(r.result, { ok: true, step: null, detail: null });
    assert.deepEqual(r.outLines(), [L(`read service: HTTP 200, deployment ${status}`), ...FULL_OUT.slice(1)]);
  });
}

test('C6/C7: the previous digest is the sha256 part of the service imagePath', async () => {
  const m = await load();
  const hex = '0123456789abcdef'.repeat(4);
  const r = await runCase(m, { routes: routesWith({ [K.service]: serviceWith((d) => (d.deployment.external.imagePath = 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + hex)) }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.equal(r.outLines()[3], L('previous digest: sha256:' + hex));
  assert.equal(r.outLines()[4], L('new digest: sha256:' + B64));
});

// --- C6.2 The job --------------------------------------------------------------------------------

for (const [name, change] of [
  ['another id', (d) => (d.id = 'zzmark-job-31')],
  ['no id', (d) => delete d.id],
  ['an id with a trailing space', (d) => (d.id = 'zzmark-job-4 ')],
  ['an upper-case id', (d) => (d.id = 'ZZMARK-JOB-4')],
  ['a numeric id', (d) => (d.id = 4)],
  ['a null id', (d) => (d.id = null)],
]) {
  test(`C6: the job with ${name} fails read-job (body)`, async () => {
    const m = await load();
    const value = JOB();
    change(value.data);
    await expectFailure(m, { routes: routesWith({ [K.job]: ok(value) }), calls: REF_CALLS.slice(0, 2), out: REF_OUT.slice(0, 1), step: 'read-job', detail: 'body' });
  });
}

// --- C6.3 The job runs ---------------------------------------------------------------------------

const RUN_PAGE_FAILURES = [
  ['no data.runs', (p) => delete p.data.runs],
  ['data.runs an object', (p) => (p.data.runs = { zzmark: 1 })],
  ['data.runs null', (p) => (p.data.runs = null)],
  ['a run that is null', (p) => p.data.runs.push(null)],
  ['a run that is a string', (p) => p.data.runs.push('zzmark-run-32')],
  ['a run with no status', (p) => p.data.runs.push({ id: 'zzmark-run-33', concluded: true })],
  ['a run with a numeric status', (p) => p.data.runs.push({ id: 'zzmark-run-33', status: 1, concluded: true })],
  ['a run with no concluded', (p) => p.data.runs.push({ id: 'zzmark-run-33', status: 'SUCCESS' })],
  ['a run with concluded "true"', (p) => p.data.runs.push({ id: 'zzmark-run-33', status: 'SUCCESS', concluded: 'true' })],
  ['a run with concluded 1', (p) => p.data.runs.push({ id: 'zzmark-run-33', status: 'SUCCESS', concluded: 1 })],
  ['a run with active 2', (p) => p.data.runs.push({ id: 'zzmark-run-33', status: 'SUCCESS', concluded: true, active: 2 })],
  ['a run with active "true"', (p) => p.data.runs.push({ id: 'zzmark-run-33', status: 'SUCCESS', concluded: true, active: 'true' })],
  ['a run with active "1"', (p) => p.data.runs.push({ id: 'zzmark-run-33', status: 'SUCCESS', concluded: true, active: '1' })],
  ['a run with active null', (p) => p.data.runs.push({ id: 'zzmark-run-33', status: 'SUCCESS', concluded: true, active: null })],
  ['no pagination', (p) => delete p.pagination],
  ['pagination null', (p) => (p.pagination = null)],
  ['pagination only inside data', (p) => ((p.data.pagination = p.pagination), delete p.pagination)],
  ['no hasNextPage', (p) => (p.pagination = { cursor: 'zzmark-cursor-34' })],
  ['hasNextPage "false"', (p) => (p.pagination = { hasNextPage: 'false' })],
  ['hasNextPage 0', (p) => (p.pagination = { hasNextPage: 0 })],
  ['hasNextPage true and no cursor', (p) => (p.pagination = { hasNextPage: true })],
  ['hasNextPage true and an empty cursor', (p) => (p.pagination = { hasNextPage: true, cursor: '' })],
  ['hasNextPage true and a numeric cursor', (p) => (p.pagination = { hasNextPage: true, cursor: 12345 })],
  ['hasNextPage true and a cursor with a space', (p) => (p.pagination = { hasNextPage: true, cursor: 'zzmark cursor' })],
  ['hasNextPage true and a cursor with a newline', (p) => (p.pagination = { hasNextPage: true, cursor: 'zzmark-cursor\n' })],
  ['hasNextPage true and a non-ASCII cursor', (p) => (p.pagination = { hasNextPage: true, cursor: 'zzmark-cursoré' })],
  ['hasNextPage true and a cursor of 513 characters', (p) => (p.pagination = { hasNextPage: true, cursor: 'zzmark' + 'c'.repeat(507) })],
];

for (const [pageName, key, page, calls] of [
  ['page 1', K.runs1, PAGE1, 3],
  ['page 2', K.runs2, PAGE2, 4],
]) {
  for (const [name, change] of RUN_PAGE_FAILURES) {
    test(`C6: runs ${pageName} with ${name} fails read-job-runs (body) with no further call`, async () => {
      const m = await load();
      const value = page();
      change(value);
      await expectFailure(m, { routes: routesWith({ [key]: ok(value) }), calls: REF_CALLS.slice(0, calls), out: REF_OUT.slice(0, 2), step: 'read-job-runs', detail: 'body' });
    });
  }
}

test('C6: a run with no active field, or active 0 or false, is not active', async () => {
  const m = await load();
  const page = PAGE1();
  page.data.runs = [
    { id: 'zzmark-run-10', status: 'SUCCESS', concluded: true },
    { id: 'zzmark-run-11', status: 'FAILED', concluded: true, active: false },
    { id: 'zzmark-run-35', status: 'SUCCESS', concluded: true, active: 0 },
  ];
  const r = await runCase(m, { routes: routesWith({ [K.runs1]: ok(page) }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.equal(r.outLines()[2], L('read job runs: HTTP 200, pages 2, runs 4, active 0'));
});

// Amended by TASK-24.2 (C11, C18): the rollout's calls follow the migration's.
test('C6: a single page with no runs passes with pages 1, runs 0', async () => {
  const m = await load();
  const r = await runCase(m, { routes: routesWith({ [K.runs1]: ok({ data: { runs: [] }, pagination: { hasNextPage: false } }) }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.deepEqual(r.calls(), [...FULL_CALLS.slice(0, 3), ...FULL_CALLS.slice(4)]);
  assert.equal(r.outLines()[2], L('read job runs: HTTP 200, pages 1, runs 0, active 0'));
});

// Amended by TASK-24.2 (C11, C18): the rollout's calls follow the migration's.
test('C6: hasNextPage false ends the listing even with a cursor', async () => {
  const m = await load();
  const page = PAGE1();
  page.pagination = { hasNextPage: false, cursor: CURSOR };
  const r = await runCase(m, { routes: routesWith({ [K.runs1]: ok(page) }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.equal(r.calls().length, FULL_CALLS.length - 1);
  assert.equal(r.outLines()[2], L('read job runs: HTTP 200, pages 1, runs 2, active 0'));
});

test('C5/C6: the cursor is sent with encodeURIComponent; a cursor of 512 characters is accepted', async () => {
  const m = await load();
  const cursor = ('zzmark/+?&=%#~!' + 'Z'.repeat(512)).slice(0, 512);
  const page = PAGE1();
  page.pagination = { hasNextPage: true, cursor };
  const r = await runCase(m, { routes: routesWith({ [K.runs1]: ok(page), [`GET ${U.runsAfter(cursor)}`]: ok(PAGE2()) }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.equal(r.calls()[3][1], `${U.job}/runs?per_page=100&cursor=${encodeURIComponent(cursor)}`);
});

// A listing of n pages, one SUCCESS run on each; the last says hasNextPage `lastHasNext`.
const pagesRoutes = (n, lastHasNext) => {
  const routes = { ...refRoutes() };
  delete routes[K.runs2];
  const cursor = (i) => `zzmark-c${i}`;
  for (let i = 1; i <= n; i += 1) {
    const hasNext = i < n || lastHasNext;
    const value = { data: { runs: [{ id: `zzmark-run-p${i}`, status: 'SUCCESS', concluded: true }] }, pagination: hasNext ? { hasNextPage: true, cursor: cursor(i) } : { hasNextPage: false } };
    routes[i === 1 ? K.runs1 : `GET ${U.runsAfter(cursor(i - 1))}`] = ok(value);
  }
  return routes;
};

test('C6: 50 pages are read', async () => {
  const m = await load();
  const r = await runCase(m, { routes: pagesRoutes(50, false) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.equal(r.calls().filter(([, url]) => url.includes('/runs?per_page=100')).length, 50);
  assert.equal(r.outLines()[2], L('read job runs: HTTP 200, pages 50, runs 50, active 0'));
});

test('C6: a 51st page needed fails read-job-runs (pages), without asking for it', async () => {
  const m = await load();
  const routes = pagesRoutes(50, true);
  const r = await runCase(m, { routes });
  assert.deepEqual(r.result, { ok: false, step: 'read-job-runs', detail: 'pages' });
  assert.equal(r.calls().length, 52);
  assert.equal(r.calls().filter(([, url]) => url.includes('/runs?per_page=100')).length, 50);
  assert.equal(writeCalls(r).length, 0);
  assert.deepEqual(r.outLines(), REF_OUT.slice(0, 2));
  assert.deepEqual(r.errLines(), ['northflank-deploy: failed: read-job-runs (pages); service not changed']);
});

test('C6: a cursor already used fails read-job-runs (pages), without asking for it again', async () => {
  const m = await load();
  const page2 = PAGE2();
  page2.pagination = { hasNextPage: true, cursor: CURSOR };
  await expectFailure(m, { routes: routesWith({ [K.runs2]: ok(page2) }), calls: REF_CALLS.slice(0, 4), out: REF_OUT.slice(0, 2), step: 'read-job-runs', detail: 'pages' });
});

test('C6: a cursor used two pages earlier fails read-job-runs (pages)', async () => {
  const m = await load();
  const page2 = PAGE2();
  page2.pagination = { hasNextPage: true, cursor: 'zzmark-cursor-36' };
  const page3 = PAGE2();
  page3.pagination = { hasNextPage: true, cursor: CURSOR };
  const routes = routesWith({ [K.runs2]: ok(page2), [`GET ${U.runsAfter('zzmark-cursor-36')}`]: ok(page3) });
  await expectFailure(m, {
    routes,
    calls: [...REF_CALLS.slice(0, 4), ['GET', U.runsAfter('zzmark-cursor-36')]],
    out: REF_OUT.slice(0, 2),
    step: 'read-job-runs',
    detail: 'pages',
  });
});

// --- C7. The active-run refusal ------------------------------------------------------------------

const ACTIVE_CASES = [
  ['RUNNING and not concluded on page 1', K.runs1, PAGE1, { status: 'RUNNING', concluded: false }],
  ['RUNNING and concluded on page 1', K.runs1, PAGE1, { status: 'RUNNING', concluded: true }],
  ['SUCCESS not concluded on page 1', K.runs1, PAGE1, { status: 'SUCCESS', concluded: false }],
  ['FAILED not concluded on page 1', K.runs1, PAGE1, { status: 'FAILED', concluded: false }],
  ['an unknown status on page 1', K.runs1, PAGE1, { status: 'zzmark-status-37', concluded: true }],
  ['status PENDING on page 1', K.runs1, PAGE1, { status: 'PENDING', concluded: true }],
  ['active 1 on page 1', K.runs1, PAGE1, { status: 'SUCCESS', concluded: true, active: 1 }],
  ['active true on page 1', K.runs1, PAGE1, { status: 'FAILED', concluded: true, active: true }],
  ['RUNNING and not concluded on page 2', K.runs2, PAGE2, { status: 'RUNNING', concluded: false }],
  ['an unknown status on page 2', K.runs2, PAGE2, { status: 'zzmark-status-38', concluded: true }],
  ['active 1 on page 2', K.runs2, PAGE2, { status: 'SUCCESS', concluded: true, active: 1 }],
  ['active true on page 2', K.runs2, PAGE2, { status: 'SUCCESS', concluded: true, active: true }],
];

for (const [name, key, page, run] of ACTIVE_CASES) {
  test(`C7: a run with ${name} refuses with migration-active (1), no write and no digest line`, async () => {
    const m = await load();
    const value = page();
    value.data.runs[0] = { id: 'zzmark-run-39', ...run };
    await expectFailure(m, {
      routes: routesWith({ [key]: ok(value) }),
      calls: REF_CALLS.slice(0, 4),
      out: [...REF_OUT.slice(0, 2), L('read job runs: HTTP 200, pages 2, runs 3, active 1')],
      step: 'migration-active',
      detail: '1',
    });
  });
}

test('C7: active runs across both pages are counted together', async () => {
  const m = await load();
  const page1 = PAGE1();
  page1.data.runs.push({ id: 'zzmark-run-40', status: 'RUNNING', concluded: false, active: 1 });
  const page2 = PAGE2();
  page2.data.runs.push({ id: 'zzmark-run-41', status: 'zzmark-status-42', concluded: false });
  await expectFailure(m, {
    routes: routesWith({ [K.runs1]: ok(page1), [K.runs2]: ok(page2) }),
    calls: REF_CALLS.slice(0, 4),
    out: [...REF_OUT.slice(0, 2), L('read job runs: HTTP 200, pages 2, runs 5, active 2')],
    step: 'migration-active',
    detail: '2',
  });
});

// --- C8. The migration run -----------------------------------------------------------------------

const AFTER_START = REF_CALLS.slice(0, 5);
const OUT_TO_DIGESTS = REF_OUT.slice(0, 5);

test('C8: the start answering 201 is accepted and printed', async () => {
  const m = await load();
  const r = await runCase(m, { routes: routesWith({ [K.start]: ok(START(), 201) }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.equal(r.outLines()[5], L('migration run started: HTTP 201'));
});

for (const status of [500, 202, 204, 409, 400]) {
  test(`C8: the start answering ${status} fails migration-start (HTTP ${status}), body unread`, async () => {
    const m = await load();
    const r = await expectFailure(m, { routes: routesWith({ [K.start]: answer(status, MARK_ERR) }), calls: AFTER_START, out: OUT_TO_DIGESTS, step: 'migration-start', detail: `HTTP ${status}`, writes: 1 });
    assert.equal(r.fetches().at(-1).textReads, 0);
    assertOneServiceCall(r);
  });
}

for (const [name, a] of NETWORK_FAILURES) {
  test(`C8: the start, ${name}: fails migration-start (network)`, async () => {
    const m = await load();
    const r = await expectFailure(m, { routes: routesWith({ [K.start]: a }), calls: AFTER_START, out: OUT_TO_DIGESTS, step: 'migration-start', detail: 'network', writes: 1 });
    assertOneServiceCall(r);
  });
}

const START_BODY_FAILURES = [
  ...BODY_FAILURES,
  ['no id', answer(200, JSON.stringify({ data: { name: 'zzmark-name-43' } }))],
  ['an empty id', ok({ data: { id: '' } })],
  ['a numeric id', ok({ data: { id: 13 } })],
  ['an id with a space', ok({ data: { id: 'zzmark run 44' } })],
  ['an id with a slash', ok({ data: { id: 'zzmark/run-45' } })],
  ['an id starting with a dash', ok({ data: { id: '-zzmark-run-46' } })],
  ['an id starting with an underscore', ok({ data: { id: '_zzmark-run-47' } })],
  ['an id of 129 characters', ok({ data: { id: 'zzmark' + 'r'.repeat(123) } })],
  ['an id with a trailing newline', ok({ data: { id: 'zzmark-run-48\n' } })],
];

for (const [name, a] of START_BODY_FAILURES) {
  test(`C8: the start with ${name} fails migration-start (body)`, async () => {
    const m = await load();
    const r = await expectFailure(m, { routes: routesWith({ [K.start]: a }), calls: AFTER_START, out: OUT_TO_DIGESTS, step: 'migration-start', detail: 'body', writes: 1 });
    assertOneServiceCall(r);
  });
}

// Amended by TASK-24.2 (C11, C18): the run poll is now followed by the rollout's calls.
test('C8: a run id of 128 characters with _ and - is accepted and polled', async () => {
  const m = await load();
  const id = ('zzmark_Run-' + 'X9'.repeat(70)).slice(0, 128);
  const r = await runCase(m, { routes: routesWith({ [K.start]: ok({ data: { id } }), [`GET ${U.run(id)}`]: ok(POLL('SUCCESS', true)) }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.deepEqual(r.calls()[5], ['GET', `${U.job}/runs/${encodeURIComponent(id)}`]);
  assert.deepEqual(r.calls().slice(6), rolloutCalls(3));
});

const pollFailure = async (m, { polls, out, detail, step = 'migration', advance }) => {
  const calls = [...AFTER_START, ...Array.from({ length: polls.length }, () => ['GET', U.run(RUN_ID)])];
  const r = await expectFailure(m, { routes: routesWith({ [K.poll]: polls }), advance, calls, out: [...REF_OUT.slice(0, 6), ...out], step, detail, writes: 1 });
  assertOneServiceCall(r);
  assert.deepEqual(r.sleeps(), polls.map(() => 10000));
  return r;
};

test('C8: FAILED and concluded fails migration (FAILED)', async () => {
  const m = await load();
  await pollFailure(m, { polls: [ok(POLL('FAILED', true))], out: [L('migration run: FAILED, 10 s')], detail: 'FAILED' });
});

test('C8: FAILED and not concluded fails migration (FAILED)', async () => {
  const m = await load();
  await pollFailure(m, { polls: [ok(POLL('FAILED', false))], out: [L('migration run: FAILED, 10 s')], detail: 'FAILED' });
});

test('C8: RUNNING, then FAILED, fails migration (FAILED) at 20 s', async () => {
  const m = await load();
  await pollFailure(m, {
    polls: [ok(POLL('RUNNING', false)), ok(POLL('FAILED', true))],
    out: [L('migration run: RUNNING, 10 s'), L('migration run: FAILED, 20 s')],
    detail: 'FAILED',
  });
});

test('C8: SUCCESS not concluded fails migration (status), its line printed', async () => {
  const m = await load();
  await pollFailure(m, { polls: [ok(POLL('SUCCESS', false))], out: [L('migration run: SUCCESS, 10 s')], detail: 'status' });
});

test('C8: RUNNING and concluded fails migration (status), its line printed', async () => {
  const m = await load();
  await pollFailure(m, { polls: [ok(POLL('RUNNING', true))], out: [L('migration run: RUNNING, 10 s')], detail: 'status' });
});

for (const status of ['zzmark-status-49', 'PENDING', 'success', 'COMPLETED', '']) {
  for (const concluded of [true, false]) {
    test(`C8: status ${JSON.stringify(status)} (concluded ${concluded}) fails migration (status), with no poll line`, async () => {
      const m = await load();
      await pollFailure(m, { polls: [ok(POLL(status, concluded))], out: [], detail: 'status' });
    });
  }
}

test('C8: an unexpected status after RUNNING fails migration (status) at the second poll', async () => {
  const m = await load();
  await pollFailure(m, { polls: [ok(POLL('RUNNING', false)), ok(POLL('zzmark-status-50', false))], out: [L('migration run: RUNNING, 10 s')], detail: 'status' });
});

for (const [status, a] of HTTP_FAILURES.filter(([s]) => s !== 201).concat([[201, ok(POLL('SUCCESS', true), 201)]])) {
  test(`C8: a poll answering ${status} fails migration-poll (HTTP ${status}), body unread`, async () => {
    const m = await load();
    const r = await pollFailure(m, { polls: [ok(POLL('RUNNING', false)), a], out: [L('migration run: RUNNING, 10 s')], step: 'migration-poll', detail: `HTTP ${status}` });
    assert.equal(r.fetches().at(-1).textReads, 0);
  });
}

for (const [name, a] of NETWORK_FAILURES) {
  test(`C8: a poll, ${name}: fails migration-poll (network)`, async () => {
    const m = await load();
    await pollFailure(m, { polls: [a], out: [], step: 'migration-poll', detail: 'network' });
  });
}

const POLL_BODY_FAILURES = [
  ...BODY_FAILURES,
  ['no status', ok({ data: { id: RUN_ID, concluded: true } })],
  ['a numeric status', ok({ data: { id: RUN_ID, status: 1, concluded: true } })],
  ['a null status', ok({ data: { id: RUN_ID, status: null, concluded: true } })],
  ['no concluded', ok({ data: { id: RUN_ID, status: 'SUCCESS' } })],
  ['concluded "true"', ok({ data: { id: RUN_ID, status: 'SUCCESS', concluded: 'true' } })],
  ['concluded 1', ok({ data: { id: RUN_ID, status: 'SUCCESS', concluded: 1 } })],
  ['concluded null', ok({ data: { id: RUN_ID, status: 'RUNNING', concluded: null } })],
];

for (const [name, a] of POLL_BODY_FAILURES) {
  test(`C8: a poll with ${name} fails migration-poll (body)`, async () => {
    const m = await load();
    await pollFailure(m, { polls: [a], out: [], step: 'migration-poll', detail: 'body' });
  });
}

const runningLines = (n, secondsAt) => Array.from({ length: n }, (_, i) => L(`migration run: RUNNING, ${secondsAt(i + 1)} s`));

test('C8/C10: always RUNNING makes 60 polls, the last at 600 s, and fails migration (timeout)', async () => {
  const m = await load();
  const r = await pollFailure(m, {
    polls: Array.from({ length: 60 }, () => ok(POLL('RUNNING', false))),
    out: runningLines(60, (n) => n * 10),
    detail: 'timeout',
  });
  assert.equal(r.outLines().at(-1), L('migration run: RUNNING, 600 s'));
});

test('C8: the limit is measured by the clock: 25 s per sleep times out after 24 polls, at 600 s', async () => {
  const m = await load();
  await pollFailure(m, {
    polls: Array.from({ length: 24 }, () => ok(POLL('RUNNING', false))),
    advance: () => 25000,
    out: runningLines(24, (n) => n * 25),
    detail: 'timeout',
  });
});

test('C8: elapsed seconds are floored: 10.5 s per sleep times out after 58 polls, at 609 s', async () => {
  const m = await load();
  await pollFailure(m, {
    polls: Array.from({ length: 58 }, () => ok(POLL('RUNNING', false))),
    advance: () => 10500,
    out: runningLines(58, (n) => Math.floor((n * 10500) / 1000)),
    detail: 'timeout',
  });
});

test('C8: a clock that does not move still stops at the 60th poll', async () => {
  const m = await load();
  await pollFailure(m, {
    polls: Array.from({ length: 60 }, () => ok(POLL('RUNNING', false))),
    advance: () => 0,
    out: runningLines(60, () => 0),
    detail: 'timeout',
  });
});

test('C8: a slow clock (9 s per sleep) still stops at the 60th poll, at 540 s', async () => {
  const m = await load();
  await pollFailure(m, {
    polls: Array.from({ length: 60 }, () => ok(POLL('RUNNING', false))),
    advance: () => 9000,
    out: runningLines(60, (n) => n * 9),
    detail: 'timeout',
  });
});

// Amended by TASK-24.2 (C11, C18): the rollout follows `migration passed`; runMigration itself still calls no
// /services/ URL, so the only service call before the PATCH is C6's GET.
test('C8: SUCCESS on the 60th poll passes', async () => {
  const m = await load();
  const polls = [...Array.from({ length: 59 }, () => ok(POLL('RUNNING', false))), ok(POLL('SUCCESS', true))];
  const r = await runCase(m, { routes: routesWith({ [K.poll]: polls }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.equal(r.calls().length, 5 + 60 + 5);
  assert.deepEqual(r.calls().slice(65), rolloutCalls(3));
  assert.deepEqual(r.outLines().slice(-9, -7), [L('migration run: SUCCESS, 600 s'), L('migration passed')]);
  assert.deepEqual(r.outLines().slice(-7), [...ROLLOUT_OUT, L('deploy passed')]);
  assertOneServiceCall({ fetches: () => r.fetches().slice(0, 65) });
});

// Amended by TASK-24.2 (C11, C18): the rollout follows, with its three sleeps.
test('C8: SUCCESS at once passes after one poll, at 10 s', async () => {
  const m = await load();
  const r = await runCase(m, { routes: routesWith({ [K.poll]: ok(POLL('SUCCESS', true)) }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.deepEqual(r.outLines().slice(5), [L('migration run started: HTTP 200'), L('migration run: SUCCESS, 10 s'), L('migration passed'), ...ROLLOUT_OUT, L('deploy passed')]);
  assert.deepEqual(r.sleeps(), [10000, 10000, 10000, 10000]);
});

// =================================================================================================
// TASK-24.2: the image change, the resume and the rollout (C11 to C18)
// =================================================================================================

const writesIn = (calls) => calls.filter(([method]) => method !== 'GET').length;

// A failure after `migration passed`: C10's calls and lines (or `pre`), then the rollout's.
const expectRolloutFailure = async (m, { routes, advance, rollCalls, rollOut, step, detail, preOut = REF_OUT }) => {
  const calls = [...REF_CALLS, ...rollCalls];
  const r = await expectFailure(m, { routes, advance, calls, out: [...preOut, ...rollOut], step, detail, writes: writesIn(calls) });
  assert.ok(!r.outLines().includes(L('deploy passed')), 'no deploy passed line on a failure');
  return r;
};

const indexIn = (r, predicate) => r.log.findIndex(predicate);
const outIndex = (r, line) => indexIn(r, (e) => e.type === 'out' && e.line === line);
const fetchIndex = (r, method, url, from = 0) => r.log.findIndex((e, i) => i >= from && e.type === 'fetch' && e.method === method && e.url === url);

// --- C13. runRollout and deploy's result -----------------------------------------------------------

const rolloutDeps = (routesChange = {}) => {
  // runRollout on its own: the GET service URL gives the poll answers at once.
  const routes = { ...refRoutes(), [K.service]: ROLL_POLLS(), ...routesChange };
  return makeDeps({ routes });
};
const refConfig = (m) => m.readConfig({ ...REF_ENV }, 'deploy').config;

test('C13: runRollout makes the PATCH, the resume and the polls, prints their lines and resolves to ok, resumeStatus, polls', async () => {
  const m = await load();
  const h = rolloutDeps();
  const result = await m.runRollout(refConfig(m), h.deps);
  assert.deepEqual(result, { ok: true, resumeStatus: 200, polls: 3 });
  assert.deepEqual(h.calls(), rolloutCalls(3));
  assert.deepEqual(h.outLines(), ROLLOUT_OUT);
  assert.deepEqual(h.errLines(), []);
  assert.deepEqual(h.sleeps(), [10000, 10000, 10000]);
  assertInits(h);
  assertNoLeak(h.outLines(), result);
});

test('C13: runRollout resolves to the resume status actually given, and the polls made', async () => {
  const m = await load();
  const h = rolloutDeps({ [K.resume]: answer(409, MARK_409), [K.service]: [ok(ROLL('COMPLETED'))] });
  const result = await m.runRollout(refConfig(m), h.deps);
  assert.deepEqual(result, { ok: true, resumeStatus: 409, polls: 1 });
  assert.deepEqual(h.outLines(), [IMAGE_SET, RESUME_LINE(409), ROLL_LINE('COMPLETED', 10), L('rollout completed')]);
  assertNoLeak(h.outLines(), result);
});

for (const [name, change, step, detail, out] of [
  ['the PATCH answering 500', { [K.patch]: answer(500, MARK_ERR) }, 'service-update', 'HTTP 500', []],
  ['the resume answering 404', { [K.resume]: answer(404, MARK_ERR) }, 'service-resume', 'HTTP 404', [IMAGE_SET]],
  ['a poll answering 500', { [K.service]: [answer(500, MARK_ERR)] }, 'rollout-poll', 'HTTP 500', [IMAGE_SET, RESUME_LINE(200)]],
  ['a poll with FAILED', { [K.service]: [ok(ROLL('FAILED'))] }, 'rollout', 'FAILED', [IMAGE_SET, RESUME_LINE(200), ROLL_LINE('FAILED', 10)]],
]) {
  test(`C13: runRollout with ${name} resolves to ${step} (${detail}) and prints no failure line`, async () => {
    const m = await load();
    const h = rolloutDeps(change);
    const result = await m.runRollout(refConfig(m), h.deps);
    assert.deepEqual(result, { ok: false, step, detail });
    assert.deepEqual(h.outLines(), out);
    assert.deepEqual(h.errLines(), [], 'runRollout never prints the final failure line');
    assertNoLeak(h.outLines(), result);
  });
}

test('C13: runRollout never rejects: deps.now not a finite number, or sleep rejecting, resolves to error', async () => {
  const m = await load();
  for (const value of [NaN, Infinity, '1800000000000', undefined, null]) {
    const h = rolloutDeps();
    h.deps.now = () => value;
    assert.deepEqual(await m.runRollout(refConfig(m), h.deps), { ok: false, step: 'error', detail: null }, `now() = ${String(value)}`);
    assert.deepEqual(h.errLines(), []);
    assert.ok(!h.outLines().includes(L('rollout completed')));
  }
  const h = rolloutDeps();
  h.deps.sleep = async () => {
    throw new Error('zzmark-error-20 sleep failed');
  };
  assert.deepEqual(await m.runRollout(refConfig(m), h.deps), { ok: false, step: 'error', detail: null });
});

test('C13: deploy prints deploy passed last, only after rollout completed, and main resolves to 0', async () => {
  const m = await load();
  const r = await runCase(m);
  assert.equal(r.code, 0);
  assert.equal(r.log.at(-1).type, 'out');
  assert.equal(r.log.at(-1).line, L('deploy passed'));
  assert.equal(outIndex(r, L('deploy passed')), outIndex(r, L('rollout completed')) + 1);
  assert.equal(r.outLines().filter((line) => line === L('deploy passed')).length, 1);
});

test('C13/C17: a rollout failure makes deploy print its line once and main resolve to 1', async () => {
  const m = await load();
  const r = await runCase(m, { routes: rolloutRoutes({ polls: [ok(ROLL('FAILED'))] }) });
  assert.deepEqual(r.result, { ok: false, step: 'rollout', detail: 'FAILED' });
  assert.equal(r.code, 1);
  assert.deepEqual(r.errLines(), ['northflank-deploy: failed: rollout (FAILED); service changed']);
  const h = makeDeps({ routes: rolloutRoutes({ polls: [ok(ROLL('FAILED'))] }) });
  assert.equal(await m.main(['deploy'], { ...REF_ENV }, h.deps), 1);
  assert.deepEqual(h.errLines(), ['northflank-deploy: failed: rollout (FAILED); service changed']);
});

test('C13/C17: deps.now turning non-finite after the PATCH fails error, printed with no suffix', async () => {
  const m = await load();
  const h = makeDeps();
  h.deps.now = () => (h.fetches().some((e) => e.method === 'PATCH') ? NaN : h.state.t);
  const result = await expectError(m, h);
  assert.deepEqual(h.errLines(), ['northflank-deploy: failed: error']);
  assert.ok(!h.outLines().includes(L('rollout completed')));
  assert.ok(!h.outLines().includes(L('deploy passed')));
  assert.deepEqual(result, { ok: false, step: 'error', detail: null });
  const h2 = makeDeps();
  h2.deps.now = () => (h2.fetches().some((e) => e.method === 'PATCH') ? NaN : h2.state.t);
  assert.equal(await m.main(['deploy'], { ...REF_ENV }, h2.deps), 1);
});

test('C13/C17: out throwing on the image line fails error, printed with no suffix', async () => {
  const m = await load();
  const h = makeDeps();
  const out = h.deps.out;
  h.deps.out = (line) => {
    if (line === IMAGE_SET) throw new Error('zzmark-error-21 out failed');
    out(line);
  };
  await expectError(m, h);
  assert.deepEqual(h.errLines(), ['northflank-deploy: failed: error']);
  assert.equal(h.fetches().filter(isResume).length, 0, 'no resume after the error');
});

// --- C11 / C14 / C15 / C18. Order (criterion 1) ----------------------------------------------------

test('C14/C15/C18: the PATCH follows migration passed and the last migration poll; the resume follows the PATCH and its line; the polls follow the resume line', async () => {
  const m = await load();
  const r = await runCase(m);
  const passed = outIndex(r, L('migration passed'));
  const lastMigrationPoll = r.log.findLastIndex((e) => e.type === 'fetch' && e.url === U.run(RUN_ID));
  const patch = fetchIndex(r, 'PATCH', U.patch);
  const imageSet = outIndex(r, IMAGE_SET);
  const resume = fetchIndex(r, 'POST', U.resume);
  const resumeLine = outIndex(r, RESUME_LINE(200));
  const firstPoll = fetchIndex(r, 'GET', U.service, 1);
  assert.ok(passed >= 0 && lastMigrationPoll >= 0);
  assert.ok(patch > passed, 'the PATCH after migration passed');
  assert.ok(patch > lastMigrationPoll, 'the PATCH after the last migration poll');
  assert.ok(imageSet > patch, 'the image line after the PATCH');
  assert.ok(resume > patch && resume > imageSet, 'the resume after the PATCH and the image line');
  assert.ok(resumeLine > resume, 'the resume line after the resume');
  assert.ok(firstPoll > resumeLine, 'the first rollout GET after the resume line');
  assert.deepEqual(r.calls().slice(0, 8), REF_CALLS, 'C4, C6, C7 and C8 come first');
});

test('C16: after the resume the only requests are GETs of the service, each after a sleep of 10000', async () => {
  const m = await load();
  const r = await runCase(m);
  const resume = fetchIndex(r, 'POST', U.resume);
  const tail = r.log.slice(resume + 1).filter((e) => e.type !== 'out');
  assert.deepEqual(
    tail.map((e) => (e.type === 'sleep' ? `sleep ${e.ms}` : `${e.method} ${e.url}`)),
    [`sleep 10000`, K.service, `sleep 10000`, K.service, `sleep 10000`, K.service],
  );
});

// Every C8 failure kind: no PATCH, no resume. (These hold for TASK-24.1's code too: they guard the order.)
for (const [name, routes] of [
  ['the migration FAILED', routesWith({ [K.poll]: ok(POLL('FAILED', true)) })],
  ['an unexpected migration status', routesWith({ [K.poll]: ok(POLL('zzmark-status-22', false)) })],
  ['the migration timing out', routesWith({ [K.poll]: ok(POLL('RUNNING', false)) })],
  ['a migration poll failing', routesWith({ [K.poll]: answer(500, MARK_ERR) })],
  ['the migration start failing', routesWith({ [K.start]: answer(500, MARK_ERR) })],
]) {
  test(`C14/C18: ${name} makes no PATCH and no resume`, async () => {
    const m = await load();
    const r = await runCase(m, { routes });
    assert.equal(r.result.ok, false);
    assert.ok(!r.outLines().includes(L('migration passed')));
    assert.equal(r.fetches().filter((e) => e.method === 'PATCH').length, 0, 'no PATCH');
    assert.equal(r.fetches().filter(isResume).length, 0, 'no resume');
    assert.equal(r.fetches().filter((e) => e.url.includes('/services/')).length, 1, 'only C6 GET of the service');
    assert.match(r.errLines()[0], /; service not changed$/);
  });
}

// --- C14. The image change -------------------------------------------------------------------------

test('C14: exactly one PATCH to services/deployment, with the headers, Content-Type, redirect, signal and the image body', async () => {
  const m = await load();
  const r = await runCase(m);
  const patches = r.fetches().filter((e) => e.method === 'PATCH');
  assert.equal(patches.length, 1);
  const [p] = patches;
  assert.equal(p.url, U.patch);
  assert.deepEqual({ ...p.init.headers }, { Authorization: 'Bearer zzmark-token-1', Accept: 'application/json', 'Content-Type': 'application/json' });
  assert.equal(typeof p.init.body, 'string');
  assert.deepEqual(JSON.parse(p.init.body), PATCH_BODY);
  assert.equal(p.init.redirect, 'error');
  assert.ok(p.init.signal instanceof AbortSignal);
  assert.equal(p.textReads, 1, 'the 200 body is read once');
});

test('C14: the PATCH body carries the image and digest from the env', async () => {
  const m = await load();
  const digest = 'sha256:' + '0123456789abcdef'.repeat(4);
  const env = envWith({ DEPLOY_DIGEST: digest });
  const imagePath = 'ghcr.io/zzmark-owner-5/media-mcp@' + digest;
  const routes = rolloutRoutes({ polls: [ok(ROLL('COMPLETED', imagePath))] });
  const r = await runCase(m, { env, routes });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  const [p] = r.fetches().filter((e) => e.method === 'PATCH');
  assert.deepEqual(JSON.parse(p.init.body), { deployment: { external: { imagePath } } });
});

for (const [name, a] of [
  ['data empty', ok({ data: {} })],
  ['data with the old image', ok({ data: { id: 'zzmark-service-3', deployment: { external: { imagePath: IMAGE_A } } } })],
  ['data with fields of any type', ok({ data: { id: 7, deployment: 'zzmark-x-23' }, extra: ['zzmark-x-24'] })],
]) {
  test(`C14: a PATCH answering 200 with ${name} passes: no field of data is checked`, async () => {
    const m = await load();
    const r = await runCase(m, { routes: rolloutRoutes({ patch: a }) });
    assert.deepEqual(r.result, { ok: true, step: null, detail: null });
    assert.deepEqual(r.outLines(), FULL_OUT);
  });
}

for (const status of [500, 201, 204, 202, 404, 409, 302, 100]) {
  test(`C14/C17: the PATCH answering ${status} fails service-update (HTTP ${status}); service may have changed, body unread, no resume`, async () => {
    const m = await load();
    const r = await expectRolloutFailure(m, {
      routes: rolloutRoutes({ patch: answer(status, status === 201 ? JSON.stringify(PATCHED()) : MARK_ERR) }),
      rollCalls: [['PATCH', U.patch]],
      rollOut: [],
      step: 'service-update',
      detail: `HTTP ${status}`,
    });
    assert.equal(r.fetches().at(-1).textReads, 0);
    assert.equal(r.errLines()[0], `northflank-deploy: failed: service-update (HTTP ${status}); service may have changed`);
  });
}

for (const [name, a] of NETWORK_FAILURES) {
  test(`C14: the PATCH, ${name}: fails service-update (network), not retried, no resume`, async () => {
    const m = await load();
    await expectRolloutFailure(m, { routes: rolloutRoutes({ patch: a }), rollCalls: [['PATCH', U.patch]], rollOut: [], step: 'service-update', detail: 'network' });
  });
}

const PATCH_BODY_FAILURES = [...BODY_FAILURES, ['data an array', ok({ data: [] })], ['an array', ok([])], ['data an array of objects', ok({ data: [{ id: 'zzmark-service-3' }] })]];

for (const [name, a] of PATCH_BODY_FAILURES) {
  test(`C14: the PATCH answering 200 with ${name} fails service-update (body); service may have changed`, async () => {
    const m = await load();
    const r = await expectRolloutFailure(m, { routes: rolloutRoutes({ patch: a }), rollCalls: [['PATCH', U.patch]], rollOut: [], step: 'service-update', detail: 'body' });
    if (!a.textRejects) assert.equal(r.fetches().at(-1).textReads, 1, 'the body is read once');
  });
}

// --- C15. The resume (criterion 2) -----------------------------------------------------------------

test('C15: exactly one resume POST, with Authorization and Accept only, no body, redirect and the signal', async () => {
  const m = await load();
  const r = await runCase(m);
  const resumes = r.fetches().filter(isResume);
  assert.equal(resumes.length, 1);
  const [p] = resumes;
  assert.equal(p.method, 'POST');
  assert.equal(p.url, U.resume);
  assert.deepEqual({ ...p.init.headers }, { Authorization: 'Bearer zzmark-token-1', Accept: 'application/json' });
  assert.ok(p.init.body === undefined || p.init.body === null, 'no body');
  assert.equal(p.init.redirect, 'error');
  assert.ok(p.init.signal instanceof AbortSignal);
  assert.equal(p.textReads, 0, 'the resume body is never read');
});

for (const [status, body] of [
  [200, JSON.stringify(RESUMED())],
  [201, JSON.stringify(RESUMED())],
  [202, JSON.stringify(RESUMED())],
  [204, ''],
  [299, JSON.stringify(RESUMED())],
  [409, MARK_409],
]) {
  test(`C15: the resume answering ${status} passes, prints its line and goes on to the polls, its body never read`, async () => {
    const m = await load();
    const r = await runCase(m, { routes: rolloutRoutes({ resume: answer(status, body) }) });
    assert.deepEqual(r.result, { ok: true, step: null, detail: null });
    assert.equal(r.code, 0);
    assert.deepEqual(r.calls(), FULL_CALLS);
    assert.deepEqual(r.outLines(), [...REF_OUT, IMAGE_SET, RESUME_LINE(status), ...ROLLOUT_OUT.slice(2), L('deploy passed')]);
    assert.equal(r.fetches().find(isResume).textReads, 0);
  });
}

for (const [kind, make] of [
  ['rejects', textRejects],
  ['throws', textThrows],
]) {
  for (const status of [200, 409]) {
    test(`C15: the resume answering ${status} with a text() that ${kind} still passes: the body is never read`, async () => {
      const m = await load();
      const r = await runCase(m, { routes: rolloutRoutes({ resume: make(status, MARK_409) }) });
      assert.deepEqual(r.result, { ok: true, step: null, detail: null });
      assert.equal(r.fetches().find(isResume).textReads, 0);
      assert.ok(r.outLines().includes(RESUME_LINE(status)));
    });
  }
}

test('C15: the resume answering 409 as a Response passes, its body never printed', async () => {
  const m = await load();
  const r = await runCase(m, { routes: rolloutRoutes({ resume: { response: true, status: 409, body: MARK_409 } }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.ok(r.outLines().includes(RESUME_LINE(409)));
});

for (const status of [400, 404, 500, 301, 300, 100, 410, 503]) {
  test(`C15/C17: the resume answering ${status} fails service-resume (HTTP ${status}); service changed, with no poll`, async () => {
    const m = await load();
    const r = await expectRolloutFailure(m, {
      routes: rolloutRoutes({ resume: answer(status, MARK_ERR) }),
      rollCalls: rolloutCalls(0),
      rollOut: [IMAGE_SET],
      step: 'service-resume',
      detail: `HTTP ${status}`,
    });
    assert.equal(r.fetches().at(-1).textReads, 0);
    assert.equal(r.errLines()[0], `northflank-deploy: failed: service-resume (HTTP ${status}); service changed`);
    assert.deepEqual(r.sleeps(), [10000, 10000, 10000], 'no rollout sleep');
  });
}

for (const [name, a] of NETWORK_FAILURES) {
  test(`C15: the resume, ${name}: fails service-resume (network), not retried, with no poll`, async () => {
    const m = await load();
    await expectRolloutFailure(m, { routes: rolloutRoutes({ resume: a }), rollCalls: rolloutCalls(0), rollOut: [IMAGE_SET], step: 'service-resume', detail: 'network' });
  });
}

test('C15: the resume answering 400 with a text() that throws still fails HTTP 400: the body is never read', async () => {
  const m = await load();
  const r = await expectRolloutFailure(m, { routes: rolloutRoutes({ resume: textThrows(400) }), rollCalls: rolloutCalls(0), rollOut: [IMAGE_SET], step: 'service-resume', detail: 'HTTP 400' });
  assert.equal(r.fetches().at(-1).textReads, 0);
});

test('C15/C16: t0 is read after the resume line is printed: time spent in the resume and its line does not count', async () => {
  const m = await load();
  const h = makeDeps();
  const { fetch, out } = h.deps;
  h.deps.fetch = async (url, init) => {
    const res = await fetch(url, init);
    if (String(url) === U.resume) h.state.t += 7000;
    return res;
  };
  h.deps.out = (line) => {
    out(line);
    if (line === RESUME_LINE(200)) h.state.t += 5000;
  };
  const result = await m.deploy({ ...REF_ENV }, h.deps);
  assert.deepEqual(result, { ok: true, step: null, detail: null });
  assert.deepEqual(h.outLines().slice(-5), [ROLL_LINE('PENDING', 10), ROLL_LINE('IN_PROGRESS', 20), ROLL_LINE('COMPLETED', 30), L('rollout completed'), L('deploy passed')]);
});

// --- C16. The rollout poll (criterion 3) -----------------------------------------------------------

const rollLines = (statuses, secondsAt = (n) => n * 10) => statuses.map((s, i) => ROLL_LINE(s, secondsAt(i + 1)));
const PRE_ROLL = [IMAGE_SET, RESUME_LINE(200)];

test('C16: COMPLETED on the first poll passes at 10 s', async () => {
  const m = await load();
  const r = await runCase(m, { routes: rolloutRoutes({ polls: [ok(ROLL('COMPLETED'))] }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.deepEqual(r.calls(), [...REF_CALLS, ...rolloutCalls(1)]);
  assert.deepEqual(r.outLines(), [...REF_OUT, ...PRE_ROLL, ROLL_LINE('COMPLETED', 10), L('rollout completed'), L('deploy passed')]);
});

test('C16/C18: FAILED on the first poll prints rollout: FAILED, 10 s and fails rollout (FAILED); service changed', async () => {
  const m = await load();
  await expectRolloutFailure(m, {
    routes: rolloutRoutes({ polls: [ok(ROLL('FAILED'))] }),
    rollCalls: rolloutCalls(1),
    rollOut: [...PRE_ROLL, ROLL_LINE('FAILED', 10)],
    step: 'rollout',
    detail: 'FAILED',
  });
});

test('C16: IN_PROGRESS, then FAILED, fails rollout (FAILED) at 20 s', async () => {
  const m = await load();
  await expectRolloutFailure(m, {
    routes: rolloutRoutes({ polls: [ok(ROLL('IN_PROGRESS')), ok(ROLL('FAILED'))] }),
    rollCalls: rolloutCalls(2),
    rollOut: [...PRE_ROLL, ...rollLines(['IN_PROGRESS', 'FAILED'])],
    step: 'rollout',
    detail: 'FAILED',
  });
});

for (const status of ['IN_PROGRESS', 'PENDING']) {
  test(`C16/C18: always ${status} makes 60 polls, the last at 600 s, and fails rollout (timeout); service changed`, async () => {
    const m = await load();
    const r = await expectRolloutFailure(m, {
      routes: rolloutRoutes({ polls: [ok(ROLL(status))] }),
      rollCalls: rolloutCalls(60),
      rollOut: [...PRE_ROLL, ...rollLines(Array(60).fill(status))],
      step: 'rollout',
      detail: 'timeout',
    });
    assert.equal(r.outLines().at(-1), ROLL_LINE(status, 600));
    assert.equal(r.errLines()[0], 'northflank-deploy: failed: rollout (timeout); service changed');
    assert.equal(r.sleeps().length, 3 + 60);
  });
}

const migrationLines = (secondsAt) => [
  ...REF_OUT.slice(0, 6),
  L(`migration run: RUNNING, ${secondsAt(1)} s`),
  L(`migration run: RUNNING, ${secondsAt(2)} s`),
  L(`migration run: SUCCESS, ${secondsAt(3)} s`),
  L('migration passed'),
];

test('C16/C18: the limit is measured by the clock: 60000 per sleep times out on the 10th poll, at 600 s', async () => {
  const m = await load();
  await expectRolloutFailure(m, {
    routes: rolloutRoutes({ polls: [ok(ROLL('IN_PROGRESS'))] }),
    advance: () => 60000,
    preOut: migrationLines((n) => n * 60),
    rollCalls: rolloutCalls(10),
    rollOut: [...PRE_ROLL, ...rollLines(Array(10).fill('IN_PROGRESS'), (n) => n * 60)],
    step: 'rollout',
    detail: 'timeout',
  });
});

test('C16: elapsed seconds are floored: 10.5 s per sleep times out after 58 polls, at 609 s', async () => {
  const m = await load();
  const secondsAt = (n) => Math.floor((n * 10500) / 1000);
  await expectRolloutFailure(m, {
    routes: rolloutRoutes({ polls: [ok(ROLL('PENDING'))] }),
    advance: () => 10500,
    preOut: migrationLines(secondsAt),
    rollCalls: rolloutCalls(58),
    rollOut: [...PRE_ROLL, ...rollLines(Array(58).fill('PENDING'), secondsAt)],
    step: 'rollout',
    detail: 'timeout',
  });
});

test('C16: a clock that does not move still stops at the 60th poll', async () => {
  const m = await load();
  await expectRolloutFailure(m, {
    routes: rolloutRoutes({ polls: [ok(ROLL('IN_PROGRESS'))] }),
    advance: () => 0,
    preOut: migrationLines(() => 0),
    rollCalls: rolloutCalls(60),
    rollOut: [...PRE_ROLL, ...rollLines(Array(60).fill('IN_PROGRESS'), () => 0)],
    step: 'rollout',
    detail: 'timeout',
  });
});

test('C16: COMPLETED on the 60th poll passes, at 600 s', async () => {
  const m = await load();
  const polls = [...Array.from({ length: 59 }, (_, i) => ok(ROLL(i % 2 ? 'PENDING' : 'IN_PROGRESS'))), ok(ROLL('COMPLETED'))];
  const r = await runCase(m, { routes: rolloutRoutes({ polls }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.deepEqual(r.calls(), [...REF_CALLS, ...rolloutCalls(60)]);
  assert.deepEqual(r.outLines().slice(-3), [ROLL_LINE('COMPLETED', 600), L('rollout completed'), L('deploy passed')]);
});

for (const status of ['zzmark-status-18', 'completed', '', 'SUCCESS', 'RUNNING', 'COMPLETED ']) {
  test(`C16/C18: rollout status ${JSON.stringify(status)} fails rollout (status) with no line for that poll`, async () => {
    const m = await load();
    await expectRolloutFailure(m, {
      routes: rolloutRoutes({ polls: [ok(ROLL(status))] }),
      rollCalls: rolloutCalls(1),
      rollOut: PRE_ROLL,
      step: 'rollout',
      detail: 'status',
    });
  });
}

test('C16: an unexpected status after PENDING fails rollout (status) on the second poll, its line not printed', async () => {
  const m = await load();
  await expectRolloutFailure(m, {
    routes: rolloutRoutes({ polls: [ok(ROLL('PENDING')), ok(ROLL('zzmark-status-25'))] }),
    rollCalls: rolloutCalls(2),
    rollOut: [...PRE_ROLL, ROLL_LINE('PENDING', 10)],
    step: 'rollout',
    detail: 'status',
  });
});

for (const [status, a] of [
  [500, answer(500, MARK_ERR)],
  [404, answer(404, MARK_ERR)],
  [302, answer(302, MARK_ERR)],
  [201, ok(ROLL('COMPLETED'), 201)],
  [204, answer(204, '')],
  [409, answer(409, MARK_ERR)],
]) {
  test(`C16/C18: a rollout poll answering ${status} fails rollout-poll (HTTP ${status}); service changed, body unread`, async () => {
    const m = await load();
    const r = await expectRolloutFailure(m, {
      routes: rolloutRoutes({ polls: [ok(ROLL('PENDING')), a] }),
      rollCalls: rolloutCalls(2),
      rollOut: [...PRE_ROLL, ROLL_LINE('PENDING', 10)],
      step: 'rollout-poll',
      detail: `HTTP ${status}`,
    });
    assert.equal(r.fetches().at(-1).textReads, 0);
  });
}

for (const [name, a] of NETWORK_FAILURES) {
  test(`C16: a rollout poll, ${name}: fails rollout-poll (network), not retried`, async () => {
    const m = await load();
    await expectRolloutFailure(m, { routes: rolloutRoutes({ polls: [a] }), rollCalls: rolloutCalls(1), rollOut: PRE_ROLL, step: 'rollout-poll', detail: 'network' });
  });
}

const rollWith = (change) => {
  const value = ROLL('COMPLETED');
  change(value.data);
  return ok(value);
};

const ROLL_BODY_FAILURES = [
  ...BODY_FAILURES,
  ['data an array', ok({ data: [] })],
  ['an array', ok([])],
  ['no deployment', rollWith((d) => delete d.deployment)],
  ['deployment null', rollWith((d) => (d.deployment = null))],
  ['deployment an array', rollWith((d) => (d.deployment = [{ external: { imagePath: IMAGE_B } }]))],
  ['no external', rollWith((d) => delete d.deployment.external)],
  ['external a string', rollWith((d) => (d.deployment.external = IMAGE_B))],
  ['external an array', rollWith((d) => (d.deployment.external = [IMAGE_B]))],
  ['no imagePath', rollWith((d) => delete d.deployment.external.imagePath)],
  ['imagePath null', rollWith((d) => (d.deployment.external.imagePath = null))],
  ['imagePath a number', rollWith((d) => (d.deployment.external.imagePath = 5))],
  ['imagePath an array', rollWith((d) => (d.deployment.external.imagePath = [IMAGE_B]))],
  ['no status', rollWith((d) => delete d.status)],
  ['status null', rollWith((d) => (d.status = null))],
  ['status an array', rollWith((d) => (d.status = [{ deployment: { status: 'COMPLETED' } }]))],
  ['status a string', rollWith((d) => (d.status = 'COMPLETED'))],
  ['no status.deployment', rollWith((d) => delete d.status.deployment)],
  ['status.deployment null', rollWith((d) => (d.status.deployment = null))],
  ['status.deployment an array', rollWith((d) => (d.status.deployment = [{ status: 'COMPLETED' }]))],
  ['no deployment status', rollWith((d) => delete d.status.deployment.status)],
  ['a numeric deployment status', rollWith((d) => (d.status.deployment.status = 1))],
  ['a null deployment status', rollWith((d) => (d.status.deployment.status = null))],
  ['a boolean deployment status', rollWith((d) => (d.status.deployment.status = true))],
];

for (const [name, a] of ROLL_BODY_FAILURES) {
  test(`C16/C18: a rollout poll with ${name} fails rollout-poll (body); service changed`, async () => {
    const m = await load();
    const r = await expectRolloutFailure(m, { routes: rolloutRoutes({ polls: [a] }), rollCalls: rolloutCalls(1), rollOut: PRE_ROLL, step: 'rollout-poll', detail: 'body' });
    if (!a.textRejects) assert.equal(r.fetches().at(-1).textReads, 1, 'the body is read once');
  });
}

test('C16: the body checks come before the image check: a missing status with the old image fails body', async () => {
  const m = await load();
  const value = ROLL('COMPLETED', IMAGE_A);
  delete value.data.status;
  await expectRolloutFailure(m, { routes: rolloutRoutes({ polls: [ok(value)] }), rollCalls: rolloutCalls(1), rollOut: PRE_ROLL, step: 'rollout-poll', detail: 'body' });
});

for (const [name, imagePath, status] of [
  ['the old a x 64 digest, with COMPLETED', IMAGE_A, 'COMPLETED'],
  ['the old digest, with PENDING', IMAGE_A, 'PENDING'],
  ['the old digest, with an unexpected status', IMAGE_A, 'zzmark-status-26'],
  ['another owner', 'ghcr.io/zzmark-other-27/media-mcp@sha256:' + B64, 'COMPLETED'],
  ['no digest', 'ghcr.io/zzmark-owner-5/media-mcp', 'COMPLETED'],
  ['a tag', 'ghcr.io/zzmark-owner-5/media-mcp:zzmark-tag-28', 'COMPLETED'],
  ['upper-case hex', 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + 'B'.repeat(64), 'COMPLETED'],
  ['a trailing newline', IMAGE_B + '\n', 'COMPLETED'],
  ['an empty string', '', 'COMPLETED'],
]) {
  test(`C16/C18: a rollout poll whose imagePath has ${name} fails rollout-poll (image), with no line and no pass`, async () => {
    const m = await load();
    const r = await expectRolloutFailure(m, {
      routes: rolloutRoutes({ polls: [ok(ROLL(status, imagePath))] }),
      rollCalls: rolloutCalls(1),
      rollOut: PRE_ROLL,
      step: 'rollout-poll',
      detail: 'image',
    });
    assert.ok(!r.outLines().includes(L('rollout completed')));
  });
}

test('C16: the image check holds on every poll: a good poll, then the old digest, fails rollout-poll (image)', async () => {
  const m = await load();
  await expectRolloutFailure(m, {
    routes: rolloutRoutes({ polls: [ok(ROLL('IN_PROGRESS')), ok(ROLL('COMPLETED', IMAGE_A))] }),
    rollCalls: rolloutCalls(2),
    rollOut: [...PRE_ROLL, ROLL_LINE('IN_PROGRESS', 10)],
    step: 'rollout-poll',
    detail: 'image',
  });
});

test('C16: a rollout poll as a Response is read the same way', async () => {
  const m = await load();
  const r = await runCase(m, { routes: rolloutRoutes({ polls: [asResponse(200, ROLL('PENDING')), asResponse(200, ROLL('COMPLETED'))] }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.deepEqual(r.outLines().slice(-4), [ROLL_LINE('PENDING', 10), ROLL_LINE('COMPLETED', 20), L('rollout completed'), L('deploy passed')]);
});

// --- C17. Output: no value is printed (criterion 4) -------------------------------------------------

test('C17/C18: every new mocked body and ID in the reference run carries a zzmark marker', async () => {
  for (const value of [PATCHED(), RESUMED(), ...['PENDING', 'IN_PROGRESS', 'COMPLETED'].map((s) => ROLL(s))]) {
    assert.match(JSON.stringify(value), /zzmark/);
  }
  assert.match(MARK_409, /zzmark/);
  assert.match(U.patch, /zzmark/);
  assert.match(U.resume, /zzmark/);
});

test('C17: no output line holds the image path, the image, a URL, a reason or the 409 body', async () => {
  const m = await load();
  const r = await runCase(m, { routes: rolloutRoutes({ resume: answer(409, MARK_409), polls: [ok(ROLL('IN_PROGRESS')), ok(ROLL('COMPLETED'))] }) });
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.deepEqual(r.outLines().slice(10), [IMAGE_SET, RESUME_LINE(409), ROLL_LINE('IN_PROGRESS', 10), ROLL_LINE('COMPLETED', 20), L('rollout completed'), L('deploy passed')]);
  const text = [...r.outLines(), ...r.errLines()].join('\n');
  for (const value of ['ghcr.io', 'media-mcp', 'http', '/services/', '/resume', 'reason', 'not paused', 'zzmark']) {
    assert.ok(!text.includes(value), `output holds ${value}`);
  }
});

// --- C2 / C9 / C10. The command line -------------------------------------------------------------

// A node:http server on 127.0.0.1 that answers through `handle(method, url)` and records requests.
const withServer = async (handle, fn) => {
  const requests = [];
  const server = createServer((req, res) => {
    req.resume();
    req.on('end', () => {
      requests.push({ method: req.method, url: req.url, authorization: req.headers.authorization, accept: req.headers.accept });
      const { status, body = '' } = handle(req.method, req.url);
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(body);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    return await fn(`http://127.0.0.1:${server.address().port}`, requests);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
};

const assertNoMarker = (...texts) => {
  for (const text of texts) assert.ok(!text.includes('zzmark'), `output leaks a marker: ${JSON.stringify(text)}`);
};

for (const args of [[], ['rollback'], ['deploy', 'deploy'], ['zzmark-arg']]) {
  test(`C2: the command with ${JSON.stringify(args)} exits 1 with the usage line and makes no call`, async () => {
    await load();
    await withServer(
      () => ({ status: 500, body: MARK_ERR }),
      async (origin, requests) => {
        const { code, stdout, stderr } = await runNode([scriptPath, ...args], { ...REF_ENV, NORTHFLANK_API_URL: origin });
        assert.equal(code, 1);
        assert.equal(stdout, '');
        assert.equal(stderr, 'northflank-deploy: failed: usage; service not changed\n');
        assert.deepEqual(requests, []);
        assertNoMarker(stdout, stderr);
      },
    );
  });
}

test('C2/C4: the command with an env key missing exits 1 with the config line and makes no call', async () => {
  await load();
  await withServer(
    () => ({ status: 500, body: MARK_ERR }),
    async (origin, requests) => {
      const env = envWith({ NORTHFLANK_JOB_ID: UNSET, NORTHFLANK_API_URL: origin });
      const { code, stdout, stderr } = await runNode([scriptPath, 'deploy'], env);
      assert.equal(code, 1);
      assert.equal(stdout, '');
      assert.equal(stderr, 'northflank-deploy: failed: config (NORTHFLANK_JOB_ID); service not changed\n');
      assert.deepEqual(requests, []);
      assertNoMarker(stdout, stderr);
    },
  );
});

test('C2/C6: the command against a server answering 500 exits 1 with the read-service line', async () => {
  await load();
  await withServer(
    () => ({ status: 500, body: MARK_ERR }),
    async (origin, requests) => {
      const { code, stdout, stderr } = await runNode([scriptPath, 'deploy'], { ...REF_ENV, NORTHFLANK_API_URL: origin });
      assert.equal(code, 1);
      assert.equal(stdout, '');
      assert.equal(stderr, 'northflank-deploy: failed: read-service (HTTP 500); service not changed\n');
      assert.deepEqual(requests, [
        { method: 'GET', url: '/projects/zzmark-project-2/services/zzmark-service-3', authorization: 'Bearer zzmark-token-1', accept: 'application/json' },
      ]);
      assertNoMarker(stdout, stderr);
    },
  );
});

test('C2/C6: the command with the job answering 404 prints the service line, then exits 1 with the read-job line', async () => {
  await load();
  await withServer(
    (method, url) => (url === '/projects/zzmark-project-2/services/zzmark-service-3' ? { status: 200, body: JSON.stringify(SERVICE()) } : { status: 404, body: MARK_ERR }),
    async (origin, requests) => {
      const { code, stdout, stderr } = await runNode([scriptPath, 'deploy'], { ...REF_ENV, NORTHFLANK_API_URL: origin });
      assert.equal(code, 1);
      assert.equal(stdout, 'northflank-deploy: read service: HTTP 200, deployment COMPLETED\n');
      assert.equal(stderr, 'northflank-deploy: failed: read-job (HTTP 404); service not changed\n');
      assert.deepEqual(
        requests.map((r) => [r.method, r.url]),
        [
          ['GET', '/projects/zzmark-project-2/services/zzmark-service-3'],
          ['GET', '/projects/zzmark-project-2/jobs/zzmark-job-4'],
        ],
      );
      assertNoMarker(stdout, stderr);
    },
  );
});
