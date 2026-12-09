import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Tests for TASK-24.1 (scripts/northflank-deploy.mjs), written from its Task Contract, clauses C1 to C10:
// mode deploy reads the service, the job and the job's runs, refuses on an active migration run,
// prints the previous digest before any write, then starts and polls the migration run.
// Tests for TASK-24.2, written from its Task Contract, clauses C11 to C18: after the migration passed,
// deploy sets the service's image by digest, resumes the service and polls the rollout.
// Tests for TASK-24.3, written from its Task Contract, clauses C19 to C30: mode summary reads the deploy
// output, the schema journal (from the checkout, or from git for a rollback) and the smoke output, and
// writes the run summary, printing only validated values. Its files and git come through injected deps.
// Tests for TASK-24.4, written from its Task Contract, clauses C31 to C35: mode smoke-precheck refuses
// checks full with no smoke token, from SMOKE_CHECKS and SMOKE_TOKEN_SET only, and never falls back to basic.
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

// Amended by TASK-24.3 (C19's change to C1): node:fs/promises and node:child_process are also allowed.
test('C1/C19: every static and dynamic import is node:url, node:fs/promises or node:child_process', async () => {
  await load();
  const text = readFileSync(scriptPath, 'utf8');
  const specifiers = [
    ...text.matchAll(/\bimport\s*(?:[\w$*{}\s,]+?\s*from\s*)?['"]([^'"]+)['"]/g),
    ...text.matchAll(/\bimport\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g),
  ].map((match) => match[1]);
  assert.ok(specifiers.length >= 1);
  for (const specifier of specifiers) assert.ok(['node:url', 'node:fs/promises', 'node:child_process'].includes(specifier), `import of ${specifier}`);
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
// Amended by TASK-24.3 (C19's change to C12): STEPS then ends with the three summary steps.
// Amended by TASK-24.4 (C31's change to C12): STEPS then ends with the two smoke precheck steps.
test('C3/C12/C19/C31: the constants, frozen where the contract says', async () => {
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
    'summary-config',
    'summary',
    'summary-write',
    'smoke-precheck-config',
    'smoke-precheck',
  ]);
  for (const name of ['RUN_STATUSES', 'DEPLOYMENT_STATUSES', 'STEPS']) assert.ok(Object.isFrozen(m[name]), `${name} is frozen`);
  for (const name of ['readConfig', 'readState', 'runMigration', 'deploy', 'smokePrecheck', 'main']) assert.equal(typeof m[name], 'function', name);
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

// Runs node with `args` in a child process, with only the base env and `env`, in `cwd` when given.
const runNode = (args, env = {}, cwd = undefined) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd, env: { ...baseEnv(), ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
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
// Amended by TASK-24.3 (C19's change to C1): they also record the summary's env names, and any use of
// node:fs/promises' readFile and appendFile and node:child_process, which only realDeps may use.
const TRAPS = `
import trapFsp from 'node:fs/promises';
import trapCp from 'node:child_process';
import { syncBuiltinESMExports as trapSync } from 'node:module';
const seen = [];
const saved = {
  env: process.env,
  fetch: globalThis.fetch,
  now: Date.now,
  setTimeout: globalThis.setTimeout,
  out: process.stdout.write.bind(process.stdout),
  err: process.stderr.write.bind(process.stderr),
  readFile: trapFsp.readFile,
  appendFile: trapFsp.appendFile,
  execFile: trapCp.execFile,
  spawn: trapCp.spawn,
  exec: trapCp.exec,
};
const OURS = /^(NORTHFLANK_|DEPLOY_|SUMMARY_|SMOKE_|GITHUB_STEP_SUMMARY)/;
const installFiles = () => {
  trapFsp.readFile = async () => { seen.push('fs.readFile'); throw new Error('trap'); };
  trapFsp.appendFile = async () => { seen.push('fs.appendFile'); throw new Error('trap'); };
  trapCp.execFile = () => { seen.push('child_process.execFile'); throw new Error('trap'); };
  trapCp.spawn = () => { seen.push('child_process.spawn'); throw new Error('trap'); };
  trapCp.exec = () => { seen.push('child_process.exec'); throw new Error('trap'); };
  trapSync();
};
const restoreFiles = () => {
  trapFsp.readFile = saved.readFile;
  trapFsp.appendFile = saved.appendFile;
  trapCp.execFile = saved.execFile;
  trapCp.spawn = saved.spawn;
  trapCp.exec = saved.exec;
  trapSync();
};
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
  installFiles();
};
const restore = () => {
  restoreFiles();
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

// Amended by TASK-24.3 (C19's change to C2): summary is now accepted, so only its near misses fail usage.
// Amended by TASK-24.4 (C31's change to C2): smoke-precheck is now accepted, so only its near misses fail
// usage; smoke is no longer a later word but refused for good, as the script gets no smoke mode.
for (const argv of [
  [],
  ['deploy', 'deploy'],
  ['deploy', ''],
  ['rollback'],
  ['pause'],
  ['smoke'],
  ['smoke-precheck', 'x'],
  ['smoke-precheck', 'smoke-precheck'],
  ['smoke-precheck', 'deploy'],
  ['Smoke-precheck'],
  ['smoke-precheck '],
  ['smoke_precheck'],
  ['precheck'],
  ['Deploy'],
  ['deploy '],
  [''],
  ['zzmark-arg'],
  ['summary', 'summary'],
  ['summary', 'deploy'],
  ['Summary'],
  ['summary '],
]) {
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

// Amended by TASK-24.4 (C31): smoke, and smoke-precheck with an argument after it, fail usage too.
for (const args of [[], ['rollback'], ['deploy', 'deploy'], ['zzmark-arg'], ['smoke'], ['smoke-precheck', 'x']]) {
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

// =================================================================================================
// TASK-24.3: mode summary (C19 to C30)
// =================================================================================================

// --- C30's fixtures, reference env, deploy output and smoke output ---------------------------------

const FIXTURES = fileURLToPath(new URL('./fixtures/northflank-deploy/', import.meta.url));
const JOURNAL_DEPLOY = readFileSync(join(FIXTURES, 'journal-deploy.json'), 'utf8');
const JOURNAL_ROLLBACK = readFileSync(join(FIXTURES, 'journal-rollback.json'), 'utf8');
const JOURNAL = 'shared/migrations/meta/_journal.json';
const MAX_CHARS = 1048576;
const C64 = 'c'.repeat(64);
const D64 = 'd'.repeat(64);
const STARTED = '2026-12-09T13:35:21Z';
const P = { deploy: '/zzmark-dir-20/deploy.txt', smoke: '/zzmark-dir-20/smoke.txt', summary: '/zzmark-dir-20/summary.md' };
// C22's names, in their order.
const SUMMARY_NAMES = [
  'SUMMARY_MODE',
  'SUMMARY_VERSION',
  'SUMMARY_STARTED_AT',
  'SUMMARY_ROLLED_BACK_FROM',
  'SUMMARY_DEPLOY_OUTPUT',
  'SUMMARY_CHECKS',
  'SUMMARY_SMOKE_EXIT',
  'SUMMARY_SMOKE_OUTPUT',
  'GITHUB_STEP_SUMMARY',
];

const SUMMARY_ENV = Object.freeze({
  ...REF_ENV,
  SMOKE_MCP_TOKEN: 'zzmark-smoke-21',
  SUMMARY_MODE: 'deploy',
  SUMMARY_VERSION: 'v1.4.0',
  SUMMARY_STARTED_AT: STARTED,
  SUMMARY_CHECKS: 'full',
  SUMMARY_SMOKE_EXIT: '0',
  SUMMARY_DEPLOY_OUTPUT: P.deploy,
  SUMMARY_SMOKE_OUTPUT: P.smoke,
  GITHUB_STEP_SUMMARY: P.summary,
});
const ROLLBACK_ENV = Object.freeze({ ...SUMMARY_ENV, SUMMARY_MODE: 'rollback', SUMMARY_ROLLED_BACK_FROM: 'v1.5.0' });
const SMOKE_ENV = Object.freeze({ ...SUMMARY_ENV, SUMMARY_MODE: 'smoke' });

const summaryEnvWith = (changes = {}, base = SUMMARY_ENV) => {
  const env = { ...base };
  for (const [key, value] of Object.entries(changes)) {
    if (value === UNSET) delete env[key];
    else env[key] = value;
  }
  return env;
};

// C30: the deploy output is C18's out lines, with a marker line before each of the first five.
const DEPLOY_MARKERS = [
  'northflank-deploy: read service: zzmark-23',
  ' northflank-deploy: previous digest: sha256:' + C64,
  'northflank-deploy: new digest: sha256:' + D64 + ' zzmark-24',
  'northflank-deploy: previous digest: sha256:' + 'C'.repeat(64),
  'northflank-deploy: failed: zzmark-25',
];
const deployText = (lines = FULL_OUT, eol = '\n') => {
  const all = [];
  lines.forEach((line, i) => {
    if (i < DEPLOY_MARKERS.length) all.push(DEPLOY_MARKERS[i]);
    all.push(line);
  });
  return all.join(eol) + eol;
};
const PREVIOUS_LINE = L('previous digest: sha256:' + A64);
const NEW_LINE = L('new digest: sha256:' + B64);

// C30: the smoke output.
const CHECK_NAMES = ['health', 'mcp-key', 'admin-no-token', 'admin-smoke-token', 'tool-list', 'service-info', 'account', 'key-status', 'upload', 'persistence', 'playback'];
const SMOKE_MARKERS = ['::add-mask::zzmark-link-26', 'smoke: check 1 health: pass zzmark-27', 'smoke: check 01 zzmark: pass', 'smoke: check 4 ZZMARK: pass', 'smoke: note zzmark-28'];
const checkLine = (n, outcome = 'pass', name = CHECK_NAMES[n - 1]) => `smoke: check ${n} ${name}: ${outcome}`;
// Check lines 1 to count, all pass unless `outcomes` says otherwise, leaving out the numbers in `absent`.
const checkLines = (count = 11, { outcomes = {}, absent = [] } = {}) =>
  Array.from({ length: count }, (_, i) => i + 1)
    .filter((n) => !absent.includes(n))
    .map((n) => checkLine(n, outcomes[n] ?? 'pass'));
// The mask line first, a marker after each of the first four lines, and a final-looking marker last.
const smokeText = (lines, eol = '\n') => {
  const all = [SMOKE_MARKERS[0]];
  lines.forEach((line, i) => {
    all.push(line);
    if (i < 4) all.push(SMOKE_MARKERS[i + 1]);
  });
  all.push('smoke: passed zzmark-29');
  return all.join(eol) + eol;
};
const SMOKE_PASSED = () => [...checkLines(11), 'smoke: passed'];

const refFiles = () => ({ [P.deploy]: deployText(), [JOURNAL]: JOURNAL_DEPLOY, [P.smoke]: smokeText(SMOKE_PASSED()) });

// --- C30's fake deps and recording env --------------------------------------------------------------

const fileRejects = (error = new Error('zzmark-error-30 read failed at /zzmark-dir-20')) => ({ reject: error });
const fileValue = (value) => ({ value });
const gitAnswer = (stdout, status = 0) => ({ value: { status, stdout } });
const gitRejects = (error = new Error('zzmark-error-31 git failed')) => ({ reject: error });

// One ordered log shared by readFile, git, appendFile, out, err, and fetch, now and sleep (never to be called).
const makeSummaryDeps = ({ files = refFiles(), git = gitAnswer(JOURNAL_ROLLBACK), append = 'ok' } = {}) => {
  const log = [];
  const deps = {
    readFile: async (path) => {
      log.push({ type: 'readFile', path });
      if (!Object.hasOwn(files, path)) throw new Error('zzmark-error-32 no such file');
      const a = files[path];
      if (a !== null && typeof a === 'object' && 'reject' in a) throw a.reject;
      if (a !== null && typeof a === 'object' && 'value' in a) return a.value;
      return a;
    },
    appendFile: async (path, text) => {
      log.push({ type: 'appendFile', path, text });
      if (append === 'reject') throw new Error('zzmark-error-33 append failed');
    },
    git: async (args) => {
      log.push({ type: 'git', args: Array.isArray(args) ? [...args] : args });
      if ('reject' in git) throw git.reject;
      return git.value;
    },
    out: (line) => log.push({ type: 'out', line }),
    err: (line) => log.push({ type: 'err', line }),
    fetch: async () => {
      log.push({ type: 'fetch' });
      throw new Error('zzmark-error-34 no network');
    },
    now: () => {
      log.push({ type: 'now' });
      return T0;
    },
    sleep: async () => {
      log.push({ type: 'sleep' });
    },
  };
  return {
    deps,
    log,
    outLines: () => log.filter((e) => e.type === 'out').map((e) => e.line),
    errLines: () => log.filter((e) => e.type === 'err').map((e) => e.line),
    reads: () => log.filter((e) => ['readFile', 'git', 'appendFile'].includes(e.type)).map((e) => (e.type === 'git' ? ['git', e.args] : [e.type, e.path])),
    appends: () => log.filter((e) => e.type === 'appendFile').map(({ path, text }) => ({ path, text })),
  };
};

// C30: an env Proxy whose get, has and getOwnPropertyDescriptor traps record the keys asked for.
const recordingEnv = (values) => {
  const keys = [];
  const record = (key) => {
    if (typeof key === 'string') keys.push(key);
  };
  const env = new Proxy(
    { ...values },
    {
      get(target, key) {
        record(key);
        return target[key];
      },
      has(target, key) {
        record(key);
        return key in target;
      },
      getOwnPropertyDescriptor(target, key) {
        record(key);
        return Reflect.getOwnPropertyDescriptor(target, key);
      },
    },
  );
  return { env, keys };
};

// --- C27 and C28: the expected out lines and Markdown -------------------------------------------------

const WORDS = new Set(['missing', 'unreadable']);
const VALID_MODES = ['deploy', 'rollback', 'smoke'];
const rowsFor = (count = 11, { outcomes = {}, absent = [] } = {}) =>
  Array.from({ length: count }, (_, i) => i + 1).map((n) => (absent.includes(n) ? [n, null, null] : [n, CHECK_NAMES[n - 1], outcomes[n] ?? 'pass']));
const REF_FACTS = Object.freeze({
  mode: 'deploy',
  version: 'v1.4.0',
  rolledBackFrom: null,
  started: STARTED,
  previous: 'sha256:' + A64,
  next: 'sha256:' + B64,
  schema: '0002_settings_access',
  checks: 'full',
  rows: rowsFor(11),
  result: 'passed',
});
const ROLLBACK_FACTS = Object.freeze({ ...REF_FACTS, mode: 'rollback', rolledBackFrom: 'v1.5.0', schema: '0003_upload_lifecycle' });
const SMOKE_FACTS = Object.freeze({ ...REF_FACTS, mode: 'smoke' });
const hasTable = (f) => f.result === 'passed' || f.result === 'failed';

const summaryOut = (f) => {
  const S = (text) => L('summary ' + text);
  const lines = [S(`mode: ${f.mode}`), S(`version: ${f.version}`)];
  if (f.mode === 'rollback') lines.push(S(`rolled back from: ${f.rolledBackFrom}`));
  lines.push(S(`started: ${f.started}`));
  if (!VALID_MODES.includes(f.mode)) return lines;
  if (f.mode !== 'smoke') lines.push(S(`previous digest: ${f.previous}`), S(`new digest: ${f.next}`), S(`schema state: ${f.schema}`));
  lines.push(S(`smoke checks: ${f.checks}`));
  if (hasTable(f)) {
    for (const [n, name, outcome] of f.rows) lines.push(name === null ? S(`smoke check ${n}: missing`) : S(`smoke check ${n} ${name}: ${outcome}`));
  }
  lines.push(S(`smoke result: ${f.result}`));
  return lines;
};

const tick = (value) => (WORDS.has(value) ? value : '`' + value + '`');
const summaryMarkdown = (f) => {
  const lines = ['## Release run summary', '', `- Mode: ${f.mode}`, `- Version: ${tick(f.version)}`];
  if (f.mode === 'rollback') lines.push(`- Rolled back from: ${tick(f.rolledBackFrom)}`);
  lines.push(`- Started: ${tick(f.started)}`);
  if (VALID_MODES.includes(f.mode)) {
    if (f.mode !== 'smoke') lines.push(`- Previous digest: ${tick(f.previous)}`, `- New digest: ${tick(f.next)}`, `- Schema state: ${tick(f.schema)}`);
    lines.push(`- Smoke checks: ${f.checks}`, `- Smoke result: ${f.result}`);
    if (hasTable(f)) {
      lines.push('', '| # | Check | Result |', '|---|---|---|');
      for (const [n, name, outcome] of f.rows) lines.push(name === null ? `| ${n} | - | missing |` : `| ${n} | ${name} | ${outcome} |`);
    }
  }
  return lines.join('\n') + '\n';
};

// C9 as C19 amends it, and C27: a summary failure line has no suffix.
const summaryFail = (step, detail) => `northflank-deploy: failed: ${step}${detail === null ? '' : ` (${detail})`}`;

// The reads (C23) of the reference runs.
const R = {
  deploy: ['readFile', P.deploy],
  journal: ['readFile', JOURNAL],
  smoke: ['readFile', P.smoke],
  append: ['appendFile', P.summary],
  git: (tag) => ['git', ['show', `refs/tags/${tag}:${JOURNAL}`]],
};
const REF_READS = [R.deploy, R.journal, R.smoke, R.append];
const ROLLBACK_READS = [R.deploy, R.git('v1.5.0'), R.smoke, R.append];
const SMOKE_READS = [R.smoke, R.append];

// Runs summary(env, deps) and main(['summary'], env, deps) on fresh fakes, checks they agree, and the
// rules every case shares: no network or clock (C20), only C22's env names (C20, C30), each read at most
// once (C23), and nothing printed, appended or returned holds `zzmark` (C29, C30).
const runSummary = async (m, { env = SUMMARY_ENV, files = refFiles(), git, append } = {}) => {
  const a = recordingEnv(env);
  const h = makeSummaryDeps({ files, git, append });
  const result = await m.summary(a.env, h.deps);
  const b = recordingEnv(env);
  const h2 = makeSummaryDeps({ files, git, append });
  const code = await m.main(['summary'], b.env, h2.deps);
  assert.deepEqual(h2.log, h.log, 'main reads, prints and appends as summary does');
  assert.equal(code, result.ok === true ? 0 : 1);
  assert.deepEqual(
    h.log.filter((e) => ['fetch', 'now', 'sleep'].includes(e.type)),
    [],
    'summary never calls fetch, now or sleep',
  );
  for (const key of [...a.keys, ...b.keys]) assert.ok(SUMMARY_NAMES.includes(key), `summary read the env name ${key}`);
  const seen = new Set();
  for (const read of h.reads()) {
    const id = JSON.stringify(read[0] === 'git' ? ['git'] : read);
    assert.ok(!seen.has(id), `made twice: ${id}`);
    seen.add(id);
  }
  assert.ok(h.appends().length <= 1, 'appendFile is called at most once');
  assertNoLeak([...h.outLines(), ...h.errLines()], result, code);
  for (const { text } of h.appends()) {
    assert.equal(typeof text, 'string');
    assert.ok(!text.includes('zzmark'), `the summary text leaks a marker: ${JSON.stringify(text)}`);
  }
  return { ...h, result, code, keys: a.keys };
};

// The outcome of a run: its out lines (C27), the final line, the result and code, and the appended text
// (C28), made after out lines 1 to 10 and before the final line.
const expectSummary = (r, facts, failure = null, { appended = true } = {}) => {
  const lines = summaryOut(facts);
  if (failure === null) {
    assert.deepEqual(r.outLines(), [...lines, L('summary passed')]);
    assert.deepEqual(r.errLines(), []);
    assert.deepEqual(r.result, { ok: true, step: null, detail: null });
    assert.equal(r.code, 0);
  } else {
    assert.deepEqual(r.outLines(), lines);
    assert.deepEqual(r.errLines(), [summaryFail(failure[0], failure[1])]);
    assert.deepEqual(r.result, { ok: false, step: failure[0], detail: failure[1] });
    assert.equal(r.code, 1);
  }
  const finalAt = r.log.length - 1;
  assert.ok(['out', 'err'].includes(r.log[finalAt].type), 'the final line is the last thing done');
  if (appended) {
    assert.deepEqual(r.appends(), [{ path: P.summary, text: summaryMarkdown(facts) }]);
    const appendAt = r.log.findIndex((e) => e.type === 'appendFile');
    const lastOutAt = r.log.findLastIndex((e, i) => e.type === 'out' && i < finalAt);
    assert.ok(appendAt > lastOutAt, 'the append comes after out lines 1 to 10');
    assert.ok(appendAt < finalAt, 'the append comes before the final line');
  } else {
    assert.deepEqual(r.appends(), []);
  }
};

// --- C21. New exports ------------------------------------------------------------------------------------

test('C21: JOURNAL_PATH, MAX_INPUT_CHARS and SMOKE_CHECK_COUNTS, frozen; summary and the three parsers exported', async () => {
  const m = await load();
  assert.equal(m.JOURNAL_PATH, 'shared/migrations/meta/_journal.json');
  assert.equal(m.MAX_INPUT_CHARS, 1048576);
  assert.deepEqual(m.SMOKE_CHECK_COUNTS, { basic: 3, full: 11 });
  assert.ok(Object.isFrozen(m.SMOKE_CHECK_COUNTS), 'SMOKE_CHECK_COUNTS is frozen');
  for (const name of ['summary', 'parseDigests', 'parseJournal', 'parseSmokeOutput']) assert.equal(typeof m[name], 'function', name);
});

// --- C19. C1 and C2 as amended ----------------------------------------------------------------------------

test('C19: realDeps runs git with execFile, the one name taken from node:child_process, and no shell', async () => {
  await load();
  const text = readFileSync(scriptPath, 'utf8');
  assert.match(text, /\bexecFile\s*\(\s*['"]git['"]/);
  assert.doesNotMatch(text, /\bshell\s*:/);
  const imports = [...text.matchAll(/\bimport\s+([^;]*?)\s+from\s*['"]node:child_process['"]/g)].map((match) => match[1]);
  assert.equal(imports.length, 1, 'one import from node:child_process');
  assert.match(imports[0], /^\{\s*execFile\s*\}$/, 'only execFile is imported from node:child_process');
});

test('C1/C19: summary and the three parsers reach the outside only through deps', async () => {
  await load();
  const files = refFiles();
  await withTempDir(async (dir) => {
    const child = join(dir, 'summary-through-deps.mjs');
    writeFileSync(
      child,
      `${TRAPS}
const mod = await import(${JSON.stringify(scriptUrl)});
const ENV = ${JSON.stringify(SUMMARY_ENV)};
const RB = ${JSON.stringify(ROLLBACK_ENV)};
const files = ${JSON.stringify(files)};
const mk = () => ({
  readFile: async (path) => { if (!Object.hasOwn(files, path)) throw new Error('none'); return files[path]; },
  appendFile: async () => {},
  git: async () => ({ status: 0, stdout: ${JSON.stringify(JOURNAL_ROLLBACK)} }),
  out: () => {},
  err: () => {},
});
const results = {};
install();
try {
  results.deploy = (await mod.summary(ENV, mk())).ok;
  results.rollback = (await mod.summary(RB, mk())).ok;
  results.main = await mod.main(['summary'], ENV, mk());
  results.digests = mod.parseDigests(files[${JSON.stringify(P.deploy)}]);
  results.journal = mod.parseJournal(files[${JSON.stringify(JOURNAL)}]);
  results.smoke = mod.parseSmokeOutput(files[${JSON.stringify(P.smoke)}], 11).ok;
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
      results: {
        deploy: true,
        rollback: true,
        main: 0,
        digests: { previous: 'sha256:' + A64, next: 'sha256:' + B64 },
        journal: '0002_settings_access',
        smoke: true,
      },
    });
  });
});

// --- C24. parseDigests ----------------------------------------------------------------------------------

test('C24: parseDigests reads the two digest lines of the reference deploy output and ignores the markers', async () => {
  const m = await load();
  assert.deepEqual(m.parseDigests(deployText()), { previous: 'sha256:' + A64, next: 'sha256:' + B64 });
  assert.deepEqual(m.parseDigests(deployText(FULL_OUT, '\r\n')), { previous: 'sha256:' + A64, next: 'sha256:' + B64 });
  assert.deepEqual(m.parseDigests([PREVIOUS_LINE, NEW_LINE].join('\n')), { previous: 'sha256:' + A64, next: 'sha256:' + B64 });
});

test('C24: no matching line gives missing; the marker lines alone match nothing', async () => {
  const m = await load();
  assert.deepEqual(m.parseDigests(''), { previous: 'missing', next: 'missing' });
  assert.deepEqual(m.parseDigests(DEPLOY_MARKERS.join('\n') + '\n'), { previous: 'missing', next: 'missing' });
  assert.deepEqual(m.parseDigests(deployText(FULL_OUT.filter((l) => l !== PREVIOUS_LINE))), { previous: 'missing', next: 'sha256:' + B64 });
  assert.deepEqual(m.parseDigests(deployText(FULL_OUT.filter((l) => l !== NEW_LINE))), { previous: 'sha256:' + A64, next: 'missing' });
});

test('C24: two or more matching lines give unreadable for that digest, even when they agree', async () => {
  const m = await load();
  assert.deepEqual(m.parseDigests(deployText([...FULL_OUT, NEW_LINE])), { previous: 'sha256:' + A64, next: 'unreadable' });
  assert.deepEqual(m.parseDigests(deployText([...FULL_OUT, L('new digest: sha256:' + D64)])), { previous: 'sha256:' + A64, next: 'unreadable' });
  assert.deepEqual(m.parseDigests(deployText([...FULL_OUT, L('previous digest: sha256:' + C64)])), { previous: 'unreadable', next: 'sha256:' + B64 });
  assert.deepEqual(m.parseDigests([PREVIOUS_LINE, PREVIOUS_LINE, PREVIOUS_LINE].join('\n')), { previous: 'unreadable', next: 'missing' });
});

for (const [label, line] of [
  ['a leading space', ' ' + PREVIOUS_LINE],
  ['a trailing space', PREVIOUS_LINE + ' '],
  ['two trailing carriage returns', PREVIOUS_LINE + '\r\r'],
  ['upper-case hex', L('previous digest: sha256:' + 'A'.repeat(64))],
  ['63 hex', L('previous digest: sha256:' + 'a'.repeat(63))],
  ['65 hex', L('previous digest: sha256:' + 'a'.repeat(65))],
  ['no prefix', 'previous digest: sha256:' + A64],
  ['another algorithm', L('previous digest: sha512:' + A64)],
  ['a tab before the digest', L('previous digest:\tsha256:' + A64)],
]) {
  test(`C24: a previous digest line with ${label} is not used`, async () => {
    const m = await load();
    assert.deepEqual(m.parseDigests([line, NEW_LINE].join('\n')), { previous: 'missing', next: 'sha256:' + B64 });
  });
}

test('C24: text that is not a string, or longer than MAX_INPUT_CHARS, gives unreadable for both; never throws', async () => {
  const m = await load();
  const both = { previous: 'unreadable', next: 'unreadable' };
  const throwing = {
    toString() {
      throw new Error('zzmark');
    },
  };
  for (const value of [undefined, null, 42, Buffer.from(deployText()), [deployText()], throwing]) assert.deepEqual(m.parseDigests(value), both);
  const text = deployText();
  assert.deepEqual(m.parseDigests(text + '\n'.repeat(MAX_CHARS - text.length + 1)), both);
  assert.deepEqual(m.parseDigests(text + '\n'.repeat(MAX_CHARS - text.length)), { previous: 'sha256:' + A64, next: 'sha256:' + B64 });
});

// --- C25. parseJournal ----------------------------------------------------------------------------------

test('C25/C30: parseJournal gives the tag of the highest idx in each fixture journal', async () => {
  const m = await load();
  assert.equal(m.parseJournal(JOURNAL_DEPLOY), '0002_settings_access');
  // idx 3 is listed before idx 1, and the last entry in the array is idx 2.
  assert.equal(m.parseJournal(JOURNAL_ROLLBACK), '0003_upload_lifecycle');
});

test('C25: the tag rule and the idx rule at their edges', async () => {
  const m = await load();
  const journal = (entries) => JSON.stringify({ entries });
  assert.equal(m.parseJournal(journal([{ idx: 0, tag: '0000_a' }])), '0000_a');
  assert.equal(m.parseJournal(journal([{ idx: 0, tag: '0000_' + 'a'.repeat(60) }])), '0000_' + 'a'.repeat(60));
  assert.equal(m.parseJournal(journal([{ idx: 5, tag: '0005_b' }, { idx: Number.MAX_SAFE_INTEGER, tag: '9999_top' }, { idx: 0, tag: 'not checked' }])), '9999_top');
  assert.equal(m.parseJournal(journal([{ idx: 1, tag: '0001_a_b_9' }, { idx: 0 }])), '0001_a_b_9');
});

const MALFORMED_JOURNALS = [
  ['not JSON', 'zzmark not json'],
  ['[]', '[]'],
  ['{}', '{}'],
  ['null', 'null'],
  ['{"entries":[]}', '{"entries":[]}'],
  ['entries an object', JSON.stringify({ entries: { 0: { idx: 0, tag: '0000_zzmark' } } })],
  ['an entry without idx', JSON.stringify({ entries: [{ idx: 0, tag: '0000_zzmark' }, { tag: '0001_zzmark' }] })],
  ['idx -1', JSON.stringify({ entries: [{ idx: -1, tag: '0000_zzmark' }] })],
  ['idx 1.5', JSON.stringify({ entries: [{ idx: 0, tag: '0000_zzmark' }, { idx: 1.5, tag: '0001_zzmark' }] })],
  ['idx "2"', JSON.stringify({ entries: [{ idx: 0, tag: '0000_zzmark' }, { idx: '2', tag: '0002_zzmark' }] })],
  ['idx not a safe integer', '{"entries":[{"idx":9007199254740992,"tag":"0000_zzmark"}]}'],
  ['a duplicate idx', JSON.stringify({ entries: [{ idx: 0, tag: '0000_zzmark' }, { idx: 1, tag: '0001_zzmark' }, { idx: 1, tag: '0001_zzmark_b' }] })],
  ['an entry null', JSON.stringify({ entries: [{ idx: 0, tag: '0000_zzmark' }, null] })],
  ['an entry an array', JSON.stringify({ entries: [{ idx: 0, tag: '0000_zzmark' }, [1]] })],
  ['the last tag ZZMARK', JSON.stringify({ entries: [{ idx: 0, tag: '0000_ok' }, { idx: 1, tag: 'ZZMARK' }] })],
  ['the last tag zzmark', JSON.stringify({ entries: [{ idx: 0, tag: '0000_ok' }, { idx: 1, tag: 'zzmark' }] })],
  ['the last tag 0002_Zzmark', JSON.stringify({ entries: [{ idx: 0, tag: '0000_ok' }, { idx: 2, tag: '0002_Zzmark' }] })],
  ['the last tag with a 61-character suffix', JSON.stringify({ entries: [{ idx: 0, tag: '0000_ok' }, { idx: 1, tag: '0001_zzmark' + 'a'.repeat(55) }] })],
  ['the last tag a number', JSON.stringify({ entries: [{ idx: 0, tag: '0000_ok' }, { idx: 1, tag: 2 }] })],
  ['the last tag missing', JSON.stringify({ entries: [{ idx: 0, tag: '0000_ok' }, { idx: 1, note: 'zzmark' }] })],
  ['the last tag with a hyphen', JSON.stringify({ entries: [{ idx: 0, tag: '0000-zzmark' }] })],
  ['the last tag with a trailing newline', JSON.stringify({ entries: [{ idx: 0, tag: '0000_zzmark\n' }] })],
  ['the highest idx not last, with a bad tag', JSON.stringify({ entries: [{ idx: 2, tag: 'zzmark' }, { idx: 1, tag: '0001_ok' }] })],
];

for (const [label, text] of MALFORMED_JOURNALS) {
  test(`C25: parseJournal on ${label} gives unreadable`, async () => {
    const m = await load();
    assert.equal(m.parseJournal(text), 'unreadable');
  });
}

test('C25: parseJournal on a value that is not a string gives unreadable and never throws', async () => {
  const m = await load();
  for (const value of [undefined, null, 42, { entries: [{ idx: 0, tag: '0000_a' }] }, Buffer.from(JOURNAL_DEPLOY)]) assert.equal(m.parseJournal(value), 'unreadable');
});

// --- C26. parseSmokeOutput -----------------------------------------------------------------------------

const checksOf = (count = 11, { outcomes = {}, absent = [] } = {}) =>
  rowsFor(count, { outcomes, absent })
    .filter(([, name]) => name !== null)
    .map(([n, name, outcome]) => ({ n, name, outcome }));

test('C26/C30: parseSmokeOutput reads the reference full output, ignoring every marker line', async () => {
  const m = await load();
  const expected = { ok: true, checks: checksOf(11), final: 'passed' };
  assert.deepEqual(m.parseSmokeOutput(smokeText(SMOKE_PASSED()), 11), expected);
  assert.deepEqual(m.parseSmokeOutput(smokeText(SMOKE_PASSED(), '\r\n'), 11), expected);
});

test('C26: parseSmokeOutput lists only the checks present, in ascending n, with fail outcomes and final failed', async () => {
  const m = await load();
  assert.deepEqual(m.parseSmokeOutput(smokeText([...checkLines(11, { absent: [7], outcomes: { 3: 'fail' } }), 'smoke: failed']), 11), {
    ok: true,
    checks: checksOf(11, { absent: [7], outcomes: { 3: 'fail' } }),
    final: 'failed',
  });
  assert.deepEqual(m.parseSmokeOutput(smokeText(checkLines(3)), 3), { ok: true, checks: checksOf(3), final: null });
  assert.deepEqual(m.parseSmokeOutput('', 11), { ok: true, checks: [], final: null });
});

test('C26: a refusal gives final refused, and the refusal word is never returned', async () => {
  const m = await load();
  const result = m.parseSmokeOutput(smokeText(['smoke: refused: zzmark-word']), 11);
  assert.deepEqual(result, { ok: true, checks: [], final: 'refused' });
  assert.ok(!JSON.stringify(result).includes('zzmark'));
});

for (const [label, lines] of [
  ['a check numbered 12', [...checkLines(11), 'smoke: check 12 extra: pass', 'smoke: passed']],
  ['a check numbered 0', ['smoke: check 0 zero: pass', ...checkLines(11), 'smoke: passed']],
  ['a check with an upper-case name', [checkLine(1), 'smoke: check 2 Mcp-key: fail', ...checkLines(11).slice(1), 'smoke: passed']],
  ['a name of 41 characters', ['smoke: check 1 ' + 'a'.repeat(41) + ': pass', ...checkLines(11), 'smoke: passed']],
  ['an outcome PASS', [...checkLines(11), 'smoke: check 11 playback: PASS', 'smoke: passed']],
  ['a refusal with an upper-case word', [...checkLines(11), 'smoke: passed', 'smoke: refused: ZZMARK']],
  ['a final line with a trailing space', [...checkLines(11), 'smoke: passed ', 'smoke: passed']],
]) {
  test(`C26: a line that does not match exactly is ignored: ${label}`, async () => {
    const m = await load();
    assert.deepEqual(m.parseSmokeOutput(smokeText(lines), 11), { ok: true, checks: checksOf(11), final: 'passed' });
  });
}

for (const [label, lines, count] of [
  ['basic with a check 4 line', [...checkLines(4), 'smoke: passed'], 3],
  ['full with checks out of order', [checkLine(2), checkLine(1), ...checkLines(11).slice(2), 'smoke: passed'], 11],
  ['a duplicate check number', [...checkLines(3), checkLine(3), 'smoke: passed'], 11],
  ['two final lines', [...checkLines(11), 'smoke: passed', 'smoke: passed'], 11],
  ['passed and failed', [...checkLines(11), 'smoke: failed', 'smoke: passed'], 11],
  ['a final line and a refusal', [...checkLines(3), 'smoke: refused: no-token', 'smoke: failed'], 11],
  ['a check after the final line', [...checkLines(10), 'smoke: passed', checkLine(11)], 11],
]) {
  test(`C26: parseSmokeOutput gives ok false for ${label}`, async () => {
    const m = await load();
    assert.deepEqual(m.parseSmokeOutput(smokeText(lines), count), { ok: false });
  });
}

test('C26: parseSmokeOutput on text that is not a string, or longer than MAX_INPUT_CHARS, gives ok false and never throws', async () => {
  const m = await load();
  for (const value of [undefined, null, 42, Buffer.from(smokeText(SMOKE_PASSED())), [smokeText(SMOKE_PASSED())]]) assert.deepEqual(m.parseSmokeOutput(value, 11), { ok: false });
  const text = smokeText(SMOKE_PASSED());
  assert.deepEqual(m.parseSmokeOutput(text + '\n'.repeat(MAX_CHARS - text.length + 1), 11), { ok: false });
  assert.deepEqual(m.parseSmokeOutput(text + '\n'.repeat(MAX_CHARS - text.length), 11), { ok: true, checks: checksOf(11), final: 'passed' });
});

// --- C30. The reference runs ---------------------------------------------------------------------------

test('C30: the reference deploy summary passes, with its reads in order, its lines and its Markdown', async () => {
  const m = await load();
  const r = await runSummary(m);
  expectSummary(r, REF_FACTS);
  assert.deepEqual(r.reads(), REF_READS);
  assert.ok(!r.keys.includes('SUMMARY_ROLLED_BACK_FROM'), 'deploy never reads SUMMARY_ROLLED_BACK_FROM');
});

test('C28: the reference Markdown, written out in full', async () => {
  const m = await load();
  const r = await runSummary(m);
  const expected = [
    '## Release run summary',
    '',
    '- Mode: deploy',
    '- Version: `v1.4.0`',
    '- Started: `2026-12-09T13:35:21Z`',
    '- Previous digest: `sha256:' + A64 + '`',
    '- New digest: `sha256:' + B64 + '`',
    '- Schema state: `0002_settings_access`',
    '- Smoke checks: full',
    '- Smoke result: passed',
    '',
    '| # | Check | Result |',
    '|---|---|---|',
    '| 1 | health | pass |',
    '| 2 | mcp-key | pass |',
    '| 3 | admin-no-token | pass |',
    '| 4 | admin-smoke-token | pass |',
    '| 5 | tool-list | pass |',
    '| 6 | service-info | pass |',
    '| 7 | account | pass |',
    '| 8 | key-status | pass |',
    '| 9 | upload | pass |',
    '| 10 | persistence | pass |',
    '| 11 | playback | pass |',
    '',
  ].join('\n');
  assert.deepEqual(r.appends(), [{ path: P.summary, text: expected }]);
});

test('C27: the reference out lines, written out in full', async () => {
  const m = await load();
  const r = await runSummary(m);
  assert.deepEqual(r.outLines(), [
    'northflank-deploy: summary mode: deploy',
    'northflank-deploy: summary version: v1.4.0',
    'northflank-deploy: summary started: 2026-12-09T13:35:21Z',
    'northflank-deploy: summary previous digest: sha256:' + A64,
    'northflank-deploy: summary new digest: sha256:' + B64,
    'northflank-deploy: summary schema state: 0002_settings_access',
    'northflank-deploy: summary smoke checks: full',
    ...CHECK_NAMES.map((name, i) => `northflank-deploy: summary smoke check ${i + 1} ${name}: pass`),
    'northflank-deploy: summary smoke result: passed',
    'northflank-deploy: summary passed',
  ]);
});

test('C30: the reference rollback reads the schema from git show of the tag, with the exact argument list', async () => {
  const m = await load();
  const r = await runSummary(m, { env: ROLLBACK_ENV });
  expectSummary(r, ROLLBACK_FACTS);
  assert.deepEqual(r.reads(), ROLLBACK_READS);
  const gitCalls = r.log.filter((e) => e.type === 'git');
  assert.equal(gitCalls.length, 1);
  assert.deepEqual(gitCalls[0].args, ['show', 'refs/tags/v1.5.0:shared/migrations/meta/_journal.json']);
});

test('C30: mode smoke reads no deploy output, makes no git call and prints no digest or schema line', async () => {
  const m = await load();
  const env = summaryEnvWith({ SUMMARY_ROLLED_BACK_FROM: 'zzmark-tag' }, SMOKE_ENV);
  const r = await runSummary(m, { env, files: { ...refFiles(), [P.deploy]: fileRejects() } });
  expectSummary(r, SMOKE_FACTS);
  assert.deepEqual(r.reads(), SMOKE_READS);
  for (const name of ['SUMMARY_DEPLOY_OUTPUT', 'SUMMARY_ROLLED_BACK_FROM']) assert.ok(!r.keys.includes(name), `smoke never reads ${name}`);
});

test('C22: mode smoke passes with SUMMARY_DEPLOY_OUTPUT missing or invalid, since it is never read', async () => {
  const m = await load();
  for (const value of [UNSET, '', '/zzmark\n/deploy.txt']) {
    const r = await runSummary(m, { env: summaryEnvWith({ SUMMARY_DEPLOY_OUTPUT: value }, SMOKE_ENV) });
    expectSummary(r, SMOKE_FACTS);
  }
});

test('C22: deploy passes with SUMMARY_ROLLED_BACK_FROM set to anything, since it is never read', async () => {
  const m = await load();
  for (const value of ['zzmark', 'v1.5.0', '']) {
    const r = await runSummary(m, { env: summaryEnvWith({ SUMMARY_ROLLED_BACK_FROM: value }) });
    expectSummary(r, REF_FACTS);
    assert.ok(!r.keys.includes('SUMMARY_ROLLED_BACK_FROM'));
  }
});

test('C3/C19: main(["summary"]) runs summary with deps that hold only its five members', async () => {
  const m = await load();
  const h = makeSummaryDeps();
  const { readFile, appendFile, git, out, err } = h.deps;
  assert.equal(await m.main(['summary'], { ...SUMMARY_ENV }, { readFile, appendFile, git, out, err }), 0);
  assert.deepEqual(h.outLines().at(-1), L('summary passed'));
});

// --- C22. The env names, one changed at a time (criterion 3) ---------------------------------------------

// Each case changes the reference deploy env (or `base`) and gives the facts shown, the failure and reads.
const EVERY_LINE_ONLY_MODE = ['SUMMARY_MODE', 'SUMMARY_VERSION', 'SUMMARY_STARTED_AT', 'GITHUB_STEP_SUMMARY'];
const ENV_CASES = [];
for (const value of [UNSET, '', undefined]) {
  ENV_CASES.push({ label: `SUMMARY_MODE ${value === UNSET ? 'unset' : JSON.stringify(value) ?? 'undefined'}`, env: { SUMMARY_MODE: value }, facts: { mode: 'missing' }, fail: ['summary-config', 'SUMMARY_MODE'], reads: [R.append], onlyKeys: EVERY_LINE_ONLY_MODE });
}
for (const value of ['zzmark-mode', 'Deploy', 'deploy ', 'pause', 'summary', 5]) {
  ENV_CASES.push({ label: `SUMMARY_MODE ${JSON.stringify(value)}`, env: { SUMMARY_MODE: value }, facts: { mode: 'unreadable' }, fail: ['summary-config', 'SUMMARY_MODE'], reads: [R.append], onlyKeys: EVERY_LINE_ONLY_MODE });
}
ENV_CASES.push({
  label: 'SUMMARY_MODE invalid, with the other mode-dependent names invalid too',
  env: { SUMMARY_MODE: 'zzmark', SUMMARY_CHECKS: 'zzmark', SUMMARY_SMOKE_EXIT: 'zzmark', SUMMARY_DEPLOY_OUTPUT: '' },
  facts: { mode: 'unreadable' },
  fail: ['summary-config', 'SUMMARY_MODE'],
  reads: [R.append],
  onlyKeys: EVERY_LINE_ONLY_MODE,
});
ENV_CASES.push({ label: 'SUMMARY_MODE invalid and SUMMARY_VERSION missing', env: { SUMMARY_MODE: 'zzmark', SUMMARY_VERSION: UNSET }, facts: { mode: 'unreadable', version: 'missing' }, fail: ['summary-config', 'SUMMARY_MODE'], reads: [R.append], onlyKeys: EVERY_LINE_ONLY_MODE });
ENV_CASES.push({ label: 'SUMMARY_MODE missing and GITHUB_STEP_SUMMARY missing', env: { SUMMARY_MODE: UNSET, GITHUB_STEP_SUMMARY: UNSET }, facts: { mode: 'missing' }, fail: ['summary-config', 'SUMMARY_MODE'], reads: [], appended: false, onlyKeys: EVERY_LINE_ONLY_MODE });

for (const value of [UNSET, '', undefined]) {
  ENV_CASES.push({ label: `SUMMARY_VERSION ${value === UNSET ? 'unset' : JSON.stringify(value) ?? 'undefined'}`, env: { SUMMARY_VERSION: value }, facts: { version: 'missing' }, fail: ['summary-config', 'SUMMARY_VERSION'], reads: REF_READS });
}
for (const value of ['v1.4.0-zzmark', '1.4.0', 'v1.4', 'zzmark', 'v1.4.0\n', 'V1.4.0', 140]) {
  ENV_CASES.push({ label: `SUMMARY_VERSION ${JSON.stringify(value)}`, env: { SUMMARY_VERSION: value }, facts: { version: 'unreadable' }, fail: ['summary-config', 'SUMMARY_VERSION'], reads: REF_READS });
}

ENV_CASES.push({ label: 'SUMMARY_STARTED_AT unset', env: { SUMMARY_STARTED_AT: UNSET }, facts: { started: 'missing' }, fail: ['summary-config', 'SUMMARY_STARTED_AT'], reads: REF_READS });
for (const value of [
  'zzmark',
  '2026-02-29T00:00:00Z',
  '2100-02-29T00:00:00Z',
  '2026-13-01T00:00:00Z',
  '2026-00-01T00:00:00Z',
  '2026-04-31T00:00:00Z',
  '2026-12-00T00:00:00Z',
  '2026-12-09T24:00:00Z',
  '2026-12-09T13:60:00Z',
  '2026-12-09T13:35:60Z',
  '2026-12-09T13:35:21+24:00',
  '2026-12-09T13:35:21+05:60',
  '2026-12-09 13:35:21Z',
  '2026-12-09T13:35:21',
  '2026-12-09T13:35:21.1234567890Z',
  '2026-12-09T13:35:21z',
  ' 2026-12-09T13:35:21Z',
  1765287321000,
]) {
  ENV_CASES.push({ label: `SUMMARY_STARTED_AT ${JSON.stringify(value)}`, env: { SUMMARY_STARTED_AT: value }, facts: { started: 'unreadable' }, fail: ['summary-config', 'SUMMARY_STARTED_AT'], reads: REF_READS });
}
for (const value of ['2028-02-29T00:00:00Z', '2000-02-29T23:59:59-23:59', '2026-12-09T13:35:21.123456789+05:30', '2026-12-31T00:00:00.5Z']) {
  ENV_CASES.push({ label: `SUMMARY_STARTED_AT ${JSON.stringify(value)} is valid and shown`, env: { SUMMARY_STARTED_AT: value }, facts: { started: value }, fail: null, reads: REF_READS });
}

// The word on the digest lines when SUMMARY_DEPLOY_OUTPUT fails is taken from the run: see the report.
for (const value of [UNSET, '']) {
  ENV_CASES.push({ label: `SUMMARY_DEPLOY_OUTPUT ${value === UNSET ? 'unset' : '""'}`, env: { SUMMARY_DEPLOY_OUTPUT: value }, digestWord: true, fail: ['summary-config', 'SUMMARY_DEPLOY_OUTPUT'], reads: [R.journal, R.smoke, R.append] });
}
for (const [label, value] of [
  ['with a newline', '/zzmark\n/deploy.txt'],
  ['with a NUL', '/zzmark\u0000'],
  ['with 0x1f', '/zzmark\u001f'],
  ['with 0x7f', '/zzmark\u007f'],
  ['of 4097 characters', '/zzmark' + 'x'.repeat(4090)],
  ['a number', 7],
]) {
  ENV_CASES.push({ label: `SUMMARY_DEPLOY_OUTPUT ${label}`, env: { SUMMARY_DEPLOY_OUTPUT: value }, digestWord: true, fail: ['summary-config', 'SUMMARY_DEPLOY_OUTPUT'], reads: [R.journal, R.smoke, R.append] });
}
{
  const long = '/zzmark-dir-20/' + 'x'.repeat(4096 - 15);
  ENV_CASES.push({ label: 'SUMMARY_DEPLOY_OUTPUT of 4096 characters is a valid path', env: { SUMMARY_DEPLOY_OUTPUT: long }, files: { [long]: deployText() }, facts: {}, fail: null, reads: [['readFile', long], R.journal, R.smoke, R.append] });
  const spaced = '/zzmark-dir-20/a b~é.txt';
  ENV_CASES.push({ label: 'SUMMARY_DEPLOY_OUTPUT with a space and non-ASCII is a valid path', env: { SUMMARY_DEPLOY_OUTPUT: spaced }, files: { [spaced]: deployText() }, facts: {}, fail: null, reads: [['readFile', spaced], R.journal, R.smoke, R.append] });
}

for (const value of [UNSET, '']) {
  ENV_CASES.push({ label: `SUMMARY_CHECKS ${value === UNSET ? 'unset' : '""'}`, env: { SUMMARY_CHECKS: value }, facts: { checks: 'missing', result: 'unreadable' }, fail: ['summary-config', 'SUMMARY_CHECKS'], reads: [R.deploy, R.journal, R.append] });
}
for (const value of ['zzmark', 'Full', 'full ', 'basic,full', 3]) {
  ENV_CASES.push({ label: `SUMMARY_CHECKS ${JSON.stringify(value)}`, env: { SUMMARY_CHECKS: value }, facts: { checks: 'unreadable', result: 'unreadable' }, fail: ['summary-config', 'SUMMARY_CHECKS'], reads: [R.deploy, R.journal, R.append] });
}
ENV_CASES.push({ label: 'SUMMARY_CHECKS invalid with SUMMARY_SMOKE_EXIT "": the smoke did not run', env: { SUMMARY_CHECKS: 'zzmark', SUMMARY_SMOKE_EXIT: '' }, facts: { checks: 'unreadable', result: 'not run' }, fail: ['summary-config', 'SUMMARY_CHECKS'], reads: [R.deploy, R.journal, R.append] });

for (const value of [UNSET, '', undefined]) {
  ENV_CASES.push({
    label: `SUMMARY_SMOKE_EXIT ${value === UNSET ? 'unset' : JSON.stringify(value) ?? 'undefined'}: not run`,
    env: { SUMMARY_SMOKE_EXIT: value, SUMMARY_SMOKE_OUTPUT: '/zzmark\n' },
    facts: { result: 'not run' },
    fail: ['summary', 'smoke'],
    reads: [R.deploy, R.journal, R.append],
    notRead: ['SUMMARY_SMOKE_OUTPUT'],
  });
}
// Whether the smoke file is read when the exit is invalid is left open by C23: see the report.
for (const value of ['abc', 'zzmark', '1234', '-1', ' 0', '0\n', '1.0', 0]) {
  ENV_CASES.push({ label: `SUMMARY_SMOKE_EXIT ${JSON.stringify(value)}`, env: { SUMMARY_SMOKE_EXIT: value }, facts: { result: 'unreadable' }, fail: ['summary-config', 'SUMMARY_SMOKE_EXIT'] });
}
ENV_CASES.push({ label: 'SUMMARY_SMOKE_EXIT "00": failed', env: { SUMMARY_SMOKE_EXIT: '00' }, facts: { result: 'failed' }, fail: ['summary', 'smoke'], reads: REF_READS });
ENV_CASES.push({ label: 'SUMMARY_SMOKE_EXIT "1" with every check passed: failed', env: { SUMMARY_SMOKE_EXIT: '1' }, facts: { result: 'failed' }, fail: ['summary', 'smoke'], reads: REF_READS });
ENV_CASES.push({ label: 'SUMMARY_SMOKE_EXIT "255" with every check passed: failed', env: { SUMMARY_SMOKE_EXIT: '255' }, facts: { result: 'failed' }, fail: ['summary', 'smoke'], reads: REF_READS });

for (const value of [UNSET, '']) {
  ENV_CASES.push({ label: `SUMMARY_SMOKE_OUTPUT ${value === UNSET ? 'unset' : '""'}`, env: { SUMMARY_SMOKE_OUTPUT: value }, facts: { result: 'missing' }, fail: ['summary-config', 'SUMMARY_SMOKE_OUTPUT'], reads: [R.deploy, R.journal, R.append] });
}
for (const [label, value] of [
  ['with a newline', '/zzmark\n'],
  ['with a tab', '/zzmark\t/smoke.txt'],
  ['of 4097 characters', '/zzmark' + 'x'.repeat(4090)],
  ['an object', { path: '/zzmark' }],
]) {
  ENV_CASES.push({ label: `SUMMARY_SMOKE_OUTPUT ${label}`, env: { SUMMARY_SMOKE_OUTPUT: value }, facts: { result: 'unreadable' }, fail: ['summary-config', 'SUMMARY_SMOKE_OUTPUT'], reads: [R.deploy, R.journal, R.append] });
}

for (const [label, value] of [
  ['unset', UNSET],
  ['""', ''],
  ['with 0x1f', '/zzmark\u001f'],
  ['with a carriage return', '/zzmark\r'],
  ['of 4097 characters', '/zzmark' + 'x'.repeat(4090)],
  ['a number', 1],
]) {
  ENV_CASES.push({ label: `GITHUB_STEP_SUMMARY ${label}: no append`, env: { GITHUB_STEP_SUMMARY: value }, facts: {}, fail: ['summary-config', 'GITHUB_STEP_SUMMARY'], reads: [R.deploy, R.journal, R.smoke], appended: false });
}

// Rollback's own name.
for (const value of ['v1.5.0;zzmark', '1.5.0', '--output=zzmark', 'v1.5', 'refs/tags/v1.5.0', 15]) {
  ENV_CASES.push({
    label: `rollback with SUMMARY_ROLLED_BACK_FROM ${JSON.stringify(value)}: no git call`,
    base: ROLLBACK_ENV,
    env: { SUMMARY_ROLLED_BACK_FROM: value },
    facts: { ...ROLLBACK_FACTS, rolledBackFrom: 'unreadable', schema: 'unreadable' },
    fail: ['summary-config', 'SUMMARY_ROLLED_BACK_FROM'],
    reads: [R.deploy, R.smoke, R.append],
  });
}
for (const value of [UNSET, '']) {
  ENV_CASES.push({
    label: `rollback with SUMMARY_ROLLED_BACK_FROM ${value === UNSET ? 'unset' : '""'}: no git call`,
    base: ROLLBACK_ENV,
    env: { SUMMARY_ROLLED_BACK_FROM: value },
    facts: { ...ROLLBACK_FACTS, rolledBackFrom: 'missing', schema: 'missing' },
    fail: ['summary-config', 'SUMMARY_ROLLED_BACK_FROM'],
    reads: [R.deploy, R.smoke, R.append],
  });
}

// A config failure comes before a fact failure, and before summary-write.
ENV_CASES.push({ label: 'SUMMARY_VERSION missing and the journal unreadable: the config failure is named', env: { SUMMARY_VERSION: UNSET }, files: { [JOURNAL]: 'zzmark' }, facts: { version: 'missing', schema: 'unreadable' }, fail: ['summary-config', 'SUMMARY_VERSION'], reads: REF_READS });
ENV_CASES.push({ label: 'SUMMARY_VERSION missing and the append rejecting: the config failure is named', env: { SUMMARY_VERSION: UNSET }, append: 'reject', facts: { version: 'missing' }, fail: ['summary-config', 'SUMMARY_VERSION'], reads: REF_READS });

for (const c of ENV_CASES) {
  test(`C22/C27/C28: ${c.label}`, async () => {
    const m = await load();
    const base = c.base ?? SUMMARY_ENV;
    const r = await runSummary(m, { env: summaryEnvWith(c.env, base), files: { ...refFiles(), ...(c.files ?? {}) }, append: c.append });
    let facts = { ...(base === ROLLBACK_ENV ? ROLLBACK_FACTS : REF_FACTS), ...c.facts };
    if (c.digestWord) {
      const word = r.outLines()[3]?.replace(L('summary previous digest: '), '');
      assert.ok(WORDS.has(word), `the previous digest is missing or unreadable: ${word}`);
      facts = { ...facts, previous: word, next: word };
    }
    expectSummary(r, facts, c.fail, { appended: c.appended ?? true });
    if (c.reads) assert.deepEqual(r.reads(), c.reads);
    if (c.onlyKeys) for (const key of r.keys) assert.ok(c.onlyKeys.includes(key), `with the mode failing, ${key} is read`);
    for (const name of c.notRead ?? []) assert.ok(!r.keys.includes(name), `${name} is read`);
  });
}

test('C22: the names are checked in order: fixing each failing one names the next', async () => {
  const m = await load();
  const env = {
    ...ROLLBACK_ENV,
    SUMMARY_MODE: 'zzmark',
    SUMMARY_VERSION: 'zzmark',
    SUMMARY_STARTED_AT: 'zzmark',
    SUMMARY_ROLLED_BACK_FROM: 'zzmark',
    SUMMARY_DEPLOY_OUTPUT: '',
    SUMMARY_CHECKS: 'zzmark',
    SUMMARY_SMOKE_EXIT: 'zzmark',
    SUMMARY_SMOKE_OUTPUT: '',
    GITHUB_STEP_SUMMARY: '',
  };
  for (const name of SUMMARY_NAMES) {
    const r = await runSummary(m, { env: { ...env } });
    assert.deepEqual(r.result, { ok: false, step: 'summary-config', detail: name });
    assert.deepEqual(r.errLines(), [summaryFail('summary-config', name)]);
    env[name] = ROLLBACK_ENV[name];
  }
  const r = await runSummary(m, { env });
  expectSummary(r, ROLLBACK_FACTS);
});

// --- C23, C24, C25. The deploy output and the journal (criteria 1 and 3) ------------------------------------

const textOver = (text, pad = '\n') => text + pad.repeat(MAX_CHARS - text.length + 1);
const FILE_CASES = [
  ['the deploy file rejects', { [P.deploy]: fileRejects() }, { previous: 'unreadable', next: 'unreadable' }, ['summary', 'previous-digest']],
  ['the deploy file is over the limit', { [P.deploy]: textOver(deployText()) }, { previous: 'unreadable', next: 'unreadable' }, ['summary', 'previous-digest']],
  ['the deploy file is not a string', { [P.deploy]: fileValue(Buffer.from(deployText())) }, { previous: 'unreadable', next: 'unreadable' }, ['summary', 'previous-digest']],
  ['the deploy file resolves to undefined', { [P.deploy]: fileValue(undefined) }, { previous: 'unreadable', next: 'unreadable' }, ['summary', 'previous-digest']],
  ['the deploy file is exactly at the limit', { [P.deploy]: deployText() + '\n'.repeat(MAX_CHARS - deployText().length) }, {}, null],
  ['the deploy file uses CRLF', { [P.deploy]: deployText(FULL_OUT, '\r\n') }, {}, null],
  ['the deploy file is empty', { [P.deploy]: '' }, { previous: 'missing', next: 'missing' }, ['summary', 'previous-digest']],
  ['the previous digest line is absent', { [P.deploy]: deployText(FULL_OUT.filter((l) => l !== PREVIOUS_LINE)) }, { previous: 'missing' }, ['summary', 'previous-digest']],
  ['the new digest line is absent', { [P.deploy]: deployText(FULL_OUT.filter((l) => l !== NEW_LINE)) }, { next: 'missing' }, ['summary', 'new-digest']],
  ['two new digest lines', { [P.deploy]: deployText([...FULL_OUT, NEW_LINE]) }, { next: 'unreadable' }, ['summary', 'new-digest']],
  ['two previous digest lines', { [P.deploy]: deployText([...FULL_OUT, L('previous digest: sha256:' + C64)]) }, { previous: 'unreadable' }, ['summary', 'previous-digest']],
  ['a failed deploy output with only the digest lines', { [P.deploy]: deployText([...FULL_OUT.slice(0, 5), 'northflank-deploy: failed: migration (FAILED); service not changed']) }, {}, null],
  ['the journal rejects', { [JOURNAL]: fileRejects() }, { schema: 'unreadable' }, ['summary', 'schema']],
  ['the journal is not a string', { [JOURNAL]: fileValue(Buffer.from(JOURNAL_DEPLOY)) }, { schema: 'unreadable' }, ['summary', 'schema']],
  ['the journal is over the limit', { [JOURNAL]: textOver(JOURNAL_DEPLOY, ' ') }, { schema: 'unreadable' }, ['summary', 'schema']],
  ['the journal is the rollback fixture', { [JOURNAL]: JOURNAL_ROLLBACK }, { schema: '0003_upload_lifecycle' }, null],
  ['the deploy file and the journal both unreadable: previous-digest is named', { [P.deploy]: fileRejects(), [JOURNAL]: 'zzmark' }, { previous: 'unreadable', next: 'unreadable', schema: 'unreadable' }, ['summary', 'previous-digest']],
  ['the new digest and the journal both unreadable: new-digest is named', { [P.deploy]: deployText([...FULL_OUT, NEW_LINE]), [JOURNAL]: 'zzmark' }, { next: 'unreadable', schema: 'unreadable' }, ['summary', 'new-digest']],
  ['the journal unreadable and the smoke failed: schema is named', { [JOURNAL]: 'zzmark', [P.smoke]: smokeText([...checkLines(11), 'smoke: failed']) }, { schema: 'unreadable', result: 'failed' }, ['summary', 'schema']],
];
for (const [label, text] of MALFORMED_JOURNALS) FILE_CASES.push([`the journal is ${label}`, { [JOURNAL]: text }, { schema: 'unreadable' }, ['summary', 'schema']]);

for (const [label, files, facts, fail] of FILE_CASES) {
  test(`C23/C24/C25/C27: deploy, ${label}`, async () => {
    const m = await load();
    const r = await runSummary(m, { files: { ...refFiles(), ...files } });
    expectSummary(r, { ...REF_FACTS, ...facts }, fail);
    assert.deepEqual(r.reads(), REF_READS);
  });
}

// --- C23 and C25. The rollback's git answer (criterion 2) ---------------------------------------------------

const GIT_CASES = [
  ['status 128', gitAnswer(JOURNAL_ROLLBACK, 128), 'unreadable'],
  ['status 1 with no output', gitAnswer('', 1), 'unreadable'],
  ['a rejection', gitRejects(), 'unreadable'],
  ['stdout undefined', { value: { status: 0 } }, 'unreadable'],
  ['stdout a number', gitAnswer(42), 'unreadable'],
  ['stdout null', gitAnswer(null), 'unreadable'],
  ['stdout a Buffer', gitAnswer(Buffer.from(JOURNAL_ROLLBACK)), 'unreadable'],
  ["stdout 'zzmark-git-22'", gitAnswer('zzmark-git-22'), 'unreadable'],
  ['stdout over the limit', gitAnswer(textOver(JOURNAL_ROLLBACK, ' ')), 'unreadable'],
  ['stdout a malformed journal', gitAnswer('{"entries":[]}'), 'unreadable'],
  ['stdout the deploy fixture', gitAnswer(JOURNAL_DEPLOY), '0002_settings_access'],
];
for (const [label, git, schema] of GIT_CASES) {
  test(`C23/C25/C30: rollback, git ${label}: schema ${schema}`, async () => {
    const m = await load();
    const r = await runSummary(m, { env: ROLLBACK_ENV, git });
    expectSummary(r, { ...ROLLBACK_FACTS, schema }, schema === 'unreadable' ? ['summary', 'schema'] : null);
    assert.deepEqual(r.reads(), ROLLBACK_READS);
  });
}

test('C23: rollback never reads JOURNAL_PATH from the checkout, even when it holds another journal', async () => {
  const m = await load();
  const r = await runSummary(m, { env: ROLLBACK_ENV, files: { ...refFiles(), [JOURNAL]: JOURNAL_DEPLOY } });
  expectSummary(r, ROLLBACK_FACTS);
  assert.ok(!r.reads().some(([type, path]) => type === 'readFile' && path === JOURNAL));
});

test('C23: the git tag comes from SUMMARY_ROLLED_BACK_FROM', async () => {
  const m = await load();
  const r = await runSummary(m, { env: summaryEnvWith({ SUMMARY_ROLLED_BACK_FROM: 'v10.0.12' }, ROLLBACK_ENV) });
  expectSummary(r, { ...ROLLBACK_FACTS, rolledBackFrom: 'v10.0.12' });
  assert.deepEqual(r.reads(), [R.deploy, R.git('v10.0.12'), R.smoke, R.append]);
});

// --- C26. The smoke result in summary (criterion 3) ----------------------------------------------------------

const SMOKE_CASES = [
  {
    label: 'exit 1 with one fail line: failed, row fail',
    env: { SUMMARY_SMOKE_EXIT: '1' },
    smoke: [...checkLines(11, { outcomes: { 5: 'fail' } }), 'smoke: failed'],
    facts: { result: 'failed', rows: rowsFor(11, { outcomes: { 5: 'fail' } }) },
  },
  {
    label: 'exit 1 stopping after a failed check 3: the rest missing',
    env: { SUMMARY_SMOKE_EXIT: '1' },
    smoke: [...checkLines(3, { outcomes: { 3: 'fail' } }), 'smoke: failed'],
    facts: { result: 'failed', rows: rowsFor(11, { outcomes: { 3: 'fail' }, absent: [4, 5, 6, 7, 8, 9, 10, 11] }) },
  },
  { label: 'exit 0 but smoke: failed', smoke: [...checkLines(11), 'smoke: failed'], facts: { result: 'failed' } },
  { label: 'exit 0, every check passed, no final line', smoke: checkLines(11), facts: { result: 'failed' } },
  { label: 'exit 0, smoke: passed, check 7 absent', smoke: [...checkLines(11, { absent: [7] }), 'smoke: passed'], facts: { result: 'failed', rows: rowsFor(11, { absent: [7] }) } },
  { label: 'exit 0, smoke: passed, one check fail', smoke: [...checkLines(11, { outcomes: { 11: 'fail' } }), 'smoke: passed'], facts: { result: 'failed', rows: rowsFor(11, { outcomes: { 11: 'fail' } }) } },
  { label: 'exit 0 with an empty smoke file', files: { [P.smoke]: '' }, facts: { result: 'failed', rows: rowsFor(11, { absent: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }) } },
  { label: 'exit 0 with only marker lines', files: { [P.smoke]: SMOKE_MARKERS.join('\n') + '\nsmoke: passed zzmark-29\n' }, facts: { result: 'failed', rows: rowsFor(11, { absent: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }) } },
  { label: 'exit 2 with a refusal: refused, no table', env: { SUMMARY_SMOKE_EXIT: '2' }, smoke: ['smoke: refused: zzmark-word'], facts: { result: 'refused' } },
  { label: 'exit 2 with every check passed: refused', env: { SUMMARY_SMOKE_EXIT: '2' }, smoke: SMOKE_PASSED(), facts: { result: 'refused' } },
  { label: 'exit 0 with a refusal line: failed', smoke: ['smoke: refused: zzmark-word'], facts: { result: 'failed', rows: rowsFor(11, { absent: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }) } },
  { label: 'basic with checks 1 to 3: passed', env: { SUMMARY_CHECKS: 'basic' }, smoke: [...checkLines(3), 'smoke: passed'], facts: { checks: 'basic', rows: rowsFor(3) }, pass: true },
  { label: 'basic with a check 4 line: unreadable', env: { SUMMARY_CHECKS: 'basic' }, smoke: [...checkLines(4), 'smoke: passed'], facts: { checks: 'basic', result: 'unreadable' } },
  { label: 'basic with check 2 absent: failed', env: { SUMMARY_CHECKS: 'basic' }, smoke: [checkLine(1), checkLine(3), 'smoke: passed'], facts: { checks: 'basic', result: 'failed', rows: rowsFor(3, { absent: [2] }) } },
  { label: 'out-of-order numbers: unreadable', smoke: [checkLine(2), checkLine(1), ...checkLines(11).slice(2), 'smoke: passed'], facts: { result: 'unreadable' } },
  { label: 'a duplicate number: unreadable', smoke: [...checkLines(5), checkLine(5), ...checkLines(11).slice(5), 'smoke: passed'], facts: { result: 'unreadable' } },
  { label: 'two final lines: unreadable', smoke: [...checkLines(11), 'smoke: passed', 'smoke: passed'], facts: { result: 'unreadable' } },
  { label: 'a check after the final line: unreadable', smoke: [...checkLines(10), 'smoke: passed', checkLine(11)], facts: { result: 'unreadable' } },
  { label: 'exit 2 with two final lines: unreadable', env: { SUMMARY_SMOKE_EXIT: '2' }, smoke: ['smoke: refused: no-token', 'smoke: refused: no-token'], facts: { result: 'unreadable' } },
  { label: 'the smoke file rejects: unreadable', files: { [P.smoke]: fileRejects() }, facts: { result: 'unreadable' } },
  { label: 'the smoke file is not a string: unreadable', files: { [P.smoke]: fileValue(Buffer.from(smokeText(SMOKE_PASSED()))) }, facts: { result: 'unreadable' } },
  { label: 'the smoke file is over the limit: unreadable', files: { [P.smoke]: textOver(smokeText(SMOKE_PASSED())) }, facts: { result: 'unreadable' } },
  { label: 'the smoke file uses CRLF: passed', files: { [P.smoke]: smokeText(SMOKE_PASSED(), '\r\n') }, facts: {}, pass: true },
  { label: 'the smoke file is exactly at the limit: passed', files: { [P.smoke]: smokeText(SMOKE_PASSED()) + '\n'.repeat(MAX_CHARS - smokeText(SMOKE_PASSED()).length) }, facts: {}, pass: true },
];
for (const c of SMOKE_CASES) {
  test(`C26/C27/C28: smoke ${c.label}`, async () => {
    const m = await load();
    const files = { ...refFiles(), ...(c.smoke ? { [P.smoke]: smokeText(c.smoke) } : {}), ...(c.files ?? {}) };
    const r = await runSummary(m, { env: summaryEnvWith(c.env ?? {}), files });
    expectSummary(r, { ...REF_FACTS, ...c.facts }, c.pass ? null : ['summary', 'smoke']);
    assert.deepEqual(r.reads(), REF_READS);
  });
}

test('C26: exit 2 with a refusal prints no check line and no table, and never the word', async () => {
  const m = await load();
  const r = await runSummary(m, { env: summaryEnvWith({ SUMMARY_SMOKE_EXIT: '2' }), files: { ...refFiles(), [P.smoke]: smokeText(['smoke: refused: zzmark-word']) } });
  assert.ok(!r.outLines().some((line) => line.includes('smoke check ')));
  assert.ok(!r.appends()[0].text.includes('| # |'));
  assert.ok(r.outLines().includes(L('summary smoke result: refused')));
});

test('C26/C30: check 7 absent prints its missing line and row', async () => {
  const m = await load();
  const r = await runSummary(m, { files: { ...refFiles(), [P.smoke]: smokeText([...checkLines(11, { absent: [7] }), 'smoke: passed']) } });
  assert.ok(r.outLines().includes(L('summary smoke check 7: missing')));
  assert.ok(r.appends()[0].text.includes('\n| 7 | - | missing |\n'));
  assert.ok(r.outLines().includes(L('summary smoke result: failed')));
});

test('C30: mode smoke with the smoke failed fails summary (smoke) only, with no digest fact', async () => {
  const m = await load();
  const r = await runSummary(m, { env: SMOKE_ENV, files: { [P.smoke]: smokeText([...checkLines(11, { outcomes: { 2: 'fail' } }), 'smoke: failed']) } });
  expectSummary(r, { ...SMOKE_FACTS, result: 'failed', rows: rowsFor(11, { outcomes: { 2: 'fail' } }) }, ['summary', 'smoke']);
  assert.deepEqual(r.reads(), SMOKE_READS);
});

// --- C27 and C28. The write ----------------------------------------------------------------------------------

test('C27/C30: appendFile rejecting prints every out line, then failed: summary-write', async () => {
  const m = await load();
  const r = await runSummary(m, { append: 'reject' });
  expectSummary(r, REF_FACTS, ['summary-write', null]);
  assert.deepEqual(r.reads(), REF_READS);
});

test('C27: appendFile rejecting after a fact failure: the fact is named', async () => {
  const m = await load();
  const r = await runSummary(m, { env: summaryEnvWith({ SUMMARY_SMOKE_EXIT: '' }), append: 'reject' });
  expectSummary(r, { ...REF_FACTS, result: 'not run' }, ['summary', 'smoke']);
});

// --- C20. deps, and never rejecting ----------------------------------------------------------------------

for (const member of ['readFile', 'appendFile', 'git', 'out', 'err']) {
  for (const value of [undefined, 'zzmark-not-a-function', 42]) {
    test(`C20/C30: deps.${member} = ${JSON.stringify(value) ?? 'undefined'} fails error before reading the env or calling anything`, async () => {
      const m = await load();
      const a = recordingEnv(SUMMARY_ENV);
      const h = makeSummaryDeps();
      h.deps[member] = value;
      const result = await m.summary(a.env, h.deps);
      assert.deepEqual(result, { ok: false, step: 'error', detail: null });
      assert.deepEqual(a.keys, []);
      assert.deepEqual(h.reads(), []);
      assert.deepEqual(h.outLines(), []);
      assert.deepEqual(h.errLines(), member === 'err' ? [] : ['northflank-deploy: failed: error']);
      const b = recordingEnv(SUMMARY_ENV);
      const h2 = makeSummaryDeps();
      h2.deps[member] = value;
      assert.equal(await m.main(['summary'], b.env, h2.deps), 1);
      assert.deepEqual(b.keys, []);
      assert.deepEqual(h2.reads(), []);
      assertNoLeak(h.errLines(), result);
    });
  }
}

test('C20: no deps at all: summary resolves to error and main to 1', async () => {
  const m = await load();
  assert.deepEqual(await m.summary({ ...SUMMARY_ENV }, undefined), { ok: false, step: 'error', detail: null });
  assert.deepEqual(await m.summary({ ...SUMMARY_ENV }, null), { ok: false, step: 'error', detail: null });
  assert.equal(await m.main(['summary'], { ...SUMMARY_ENV }, undefined), 1);
});

test('C20: out throwing makes summary resolve to error, with the error line printed last and no suffix', async () => {
  const m = await load();
  const h = makeSummaryDeps();
  h.deps.out = () => {
    throw new Error('zzmark-error-35 out failed');
  };
  const result = await m.summary({ ...SUMMARY_ENV }, h.deps);
  assert.deepEqual(result, { ok: false, step: 'error', detail: null });
  assert.deepEqual(h.errLines(), ['northflank-deploy: failed: error']);
  assert.equal(h.log.at(-1).type, 'err');
  const h2 = makeSummaryDeps();
  h2.deps.out = h.deps.out;
  assert.equal(await m.main(['summary'], { ...SUMMARY_ENV }, h2.deps), 1);
  assertNoLeak(h.errLines(), result);
});

test('C20: err throwing on every call: summary and main still resolve', async () => {
  const m = await load();
  const throwing = () => {
    throw new Error('zzmark-error-36 err failed');
  };
  const env = summaryEnvWith({ SUMMARY_VERSION: UNSET });
  const h = makeSummaryDeps();
  h.deps.err = throwing;
  const result = await m.summary(env, h.deps);
  assert.equal(result.ok, false);
  assertNoLeak([], result);
  const h2 = makeSummaryDeps();
  h2.deps.err = throwing;
  assert.equal(await m.main(['summary'], env, h2.deps), 1);
});

// --- C29 and C30. No leak (criterion 4) -----------------------------------------------------------------------

test('C29/C30: the reference rollback output holds no path, no journal field and no other line of the inputs', async () => {
  // C30: every value given that is not to be printed carries a marker.
  assert.ok(Object.entries(SUMMARY_ENV).filter(([k]) => /^(NORTHFLANK_|DEPLOY_IMAGE|SMOKE_)/.test(k)).every(([, v]) => v.includes('zzmark')));
  for (const path of Object.values(P)) assert.ok(path.includes('zzmark'));
  assert.ok(JOURNAL_DEPLOY.includes('zzmark-dialect') && JOURNAL_DEPLOY.includes('zzmark-note'));
  assert.ok(JOURNAL_ROLLBACK.includes('zzmark-dialect') && JOURNAL_ROLLBACK.includes('zzmark-note'));
  assert.equal(JSON.parse(JOURNAL_ROLLBACK).entries.at(-1).idx, 2, 'the last entry in the array is not the highest idx');
  for (const marker of [...DEPLOY_MARKERS, ...SMOKE_MARKERS]) assert.ok(marker.toLowerCase().includes('zzmark') || /sha256:(c{64}|C{64})/.test(marker));
  const m = await load();
  const r = await runSummary(m, { env: ROLLBACK_ENV });
  const text = [...r.outLines(), ...r.errLines(), r.appends()[0].text].join('\n');
  for (const value of ['/zzmark-dir-20', 'deploy.txt', 'smoke.txt', 'summary.md', '_journal.json', 'dialect', 'note', '0000_', '0001_', '0002_', 'sha256:' + C64, 'sha256:' + D64, 'sha256:' + 'C'.repeat(64), '::add-mask::', 'read service', 'migration', 'rollout', 'refs/tags']) {
    assert.ok(!text.includes(value), `output holds ${value}`);
  }
});

// --- C30. The command line --------------------------------------------------------------------------------

// A working directory holding the journal at JOURNAL_PATH, the deploy and smoke files and an empty summary
// file. Its path carries a marker, which must never be printed.
const withSummaryDir = (fn) =>
  withTempDir(async (dir) => {
    const work = join(dir, 'zzmark-dir-20');
    mkdirSync(join(work, 'shared', 'migrations', 'meta'), { recursive: true });
    writeFileSync(join(work, ...JOURNAL.split('/')), JOURNAL_DEPLOY);
    writeFileSync(join(work, 'deploy.txt'), deployText());
    writeFileSync(join(work, 'smoke.txt'), smokeText(SMOKE_PASSED()));
    writeFileSync(join(work, 'summary.md'), '');
    const env = {
      ...SUMMARY_ENV,
      HOME: dir,
      SUMMARY_DEPLOY_OUTPUT: join(work, 'deploy.txt'),
      SUMMARY_SMOKE_OUTPUT: join(work, 'smoke.txt'),
      GITHUB_STEP_SUMMARY: join(work, 'summary.md'),
    };
    return fn(work, env, dir);
  });

const passedStdout = (facts) => [...summaryOut(facts), L('summary passed')].join('\n') + '\n';

test('C30: the command summary in a working directory exits 0 and appends the summary', async () => {
  await load();
  await withSummaryDir(async (work, env) => {
    const { code, stdout, stderr } = await runNode([scriptPath, 'summary'], env, work);
    assert.equal(stderr, '');
    assert.equal(code, 0);
    assert.equal(stdout, passedStdout(REF_FACTS));
    const written = readFileSync(join(work, 'summary.md'), 'utf8');
    assert.equal(written, summaryMarkdown(REF_FACTS));
    assertNoMarker(stdout, stderr, written);
  });
});

// git in the test's own setup, with no user or system config.
const gitIn = (cwd, home, ...args) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', '-c', 'init.defaultBranch=main', ...args], {
    cwd,
    env: { ...baseEnv(), HOME: home, GIT_CONFIG_NOSYSTEM: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

// A git repository where tag v1.5.0 holds the rollback fixture, and the checkout then holds the deploy one.
const withRollbackRepo = (fn) =>
  withSummaryDir(async (work, env, dir) => {
    writeFileSync(join(work, ...JOURNAL.split('/')), JOURNAL_ROLLBACK);
    gitIn(work, dir, 'init', '-q');
    gitIn(work, dir, 'add', JOURNAL);
    gitIn(work, dir, 'commit', '-q', '-m', 'journal');
    gitIn(work, dir, 'tag', 'v1.5.0');
    writeFileSync(join(work, ...JOURNAL.split('/')), JOURNAL_DEPLOY);
    return fn(work, { ...env, SUMMARY_MODE: 'rollback', SUMMARY_ROLLED_BACK_FROM: 'v1.5.0' }, dir);
  });

test('C30: the command summary for a rollback reads the schema from tag v1.5.0 with git', async () => {
  await load();
  await withRollbackRepo(async (work, env) => {
    const { code, stdout, stderr } = await runNode([scriptPath, 'summary'], env, work);
    assert.equal(stderr, '');
    assert.equal(code, 0);
    assert.equal(stdout, passedStdout(ROLLBACK_FACTS));
    assert.ok(stdout.includes(L('summary schema state: 0003_upload_lifecycle')));
    const written = readFileSync(join(work, 'summary.md'), 'utf8');
    assert.equal(written, summaryMarkdown(ROLLBACK_FACTS));
    assertNoMarker(stdout, stderr, written);
  });
});

test('C19/C23: the command summary for a rollback to a tag that does not exist names the schema unreadable, and never prints git stderr', async () => {
  await load();
  await withRollbackRepo(async (work, env) => {
    const { code, stdout, stderr } = await runNode([scriptPath, 'summary'], { ...env, SUMMARY_ROLLED_BACK_FROM: 'v9.9.9' }, work);
    assert.equal(code, 1);
    assert.equal(stderr, 'northflank-deploy: failed: summary (schema)\n');
    const facts = { ...ROLLBACK_FACTS, rolledBackFrom: 'v9.9.9', schema: 'unreadable' };
    assert.equal(stdout, summaryOut(facts).join('\n') + '\n');
    assert.equal(readFileSync(join(work, 'summary.md'), 'utf8'), summaryMarkdown(facts));
    assert.doesNotMatch(stdout + stderr, /fatal|invalid|v9\.9\.9:|refs\/tags/);
  });
});

test('C30: the command summary with SUMMARY_MODE=zzmark exits 1 with the summary-config line and no marker', async () => {
  await load();
  await withSummaryDir(async (work, env) => {
    const { code, stdout, stderr } = await runNode([scriptPath, 'summary'], { ...env, SUMMARY_MODE: 'zzmark' }, work);
    assert.equal(code, 1);
    assert.equal(stderr, 'northflank-deploy: failed: summary-config (SUMMARY_MODE)\n');
    const facts = { ...REF_FACTS, mode: 'unreadable' };
    assert.equal(stdout, summaryOut(facts).join('\n') + '\n');
    const written = readFileSync(join(work, 'summary.md'), 'utf8');
    assert.equal(written, summaryMarkdown(facts));
    assertNoMarker(stdout, stderr, written);
  });
});

// =================================================================================================
// TASK-24.4: mode smoke-precheck (C31 to C35)
// =================================================================================================

// --- C35's reference env and fake deps -------------------------------------------------------------

// C32: the only names smokePrecheck may read.
const PRECHECK_NAMES = ['SMOKE_CHECKS', 'SMOKE_TOKEN_SET'];
// C35: the reference env, with C10's markers, the smoke token and a summary name beside the two it reads.
const PRECHECK_ENV = Object.freeze({
  ...REF_ENV,
  SMOKE_MCP_TOKEN: 'zzmark-smoke-21',
  SUMMARY_MODE: 'zzmark-summary-30',
  SMOKE_CHECKS: 'full',
  SMOKE_TOKEN_SET: 'true',
});
const precheckEnvWith = (changes = {}) => summaryEnvWith(changes, PRECHECK_ENV);

const PRECHECK_FORBIDDEN = ['fetch', 'now', 'sleep', 'readFile', 'appendFile', 'git'];
// C32: the steps a failed smokePrecheck may name.
const STEPS_OF_PRECHECK = ['smoke-precheck-config', 'smoke-precheck', 'error'];

// C35: out and err record lines in one ordered log; the other members record calls and must never be called.
const makePrecheckDeps = () => {
  const log = [];
  const deps = {
    out: (line) => log.push({ type: 'out', line }),
    err: (line) => log.push({ type: 'err', line }),
  };
  for (const name of PRECHECK_FORBIDDEN) {
    deps[name] = (...args) => {
      log.push({ type: 'forbidden', name });
      if (name === 'now') return T0;
      if (name === 'git') return Promise.resolve({ status: 0, stdout: '' });
      return Promise.reject(new Error(`zzmark-error-37 ${name} called`));
    };
  }
  return {
    deps,
    log,
    outLines: () => log.filter((e) => e.type === 'out').map((e) => e.line),
    errLines: () => log.filter((e) => e.type === 'err').map((e) => e.line),
    forbidden: () => log.filter((e) => e.type === 'forbidden').map((e) => e.name),
  };
};

const PRECHECK_PASSED = L('smoke precheck passed');
const precheckLine = (checks, tokenSet) => L(`smoke precheck: checks ${checks}, token ${tokenSet ? 'set' : 'not set'}`);
const precheckFail = (step, detail) => summaryFail(step, detail);

// Runs smokePrecheck(env, deps) and main(['smoke-precheck'], env, deps) on fresh fakes, checks they agree,
// and the rules every case shares: no other deps member called (C32), only C32's two env names read
// (C32, C35), and nothing printed or returned holds `zzmark` (C34, C35).
const runPrecheck = async (m, values) => {
  const a = recordingEnv(values);
  const h = makePrecheckDeps();
  const result = await m.smokePrecheck(a.env, h.deps);
  const b = recordingEnv(values);
  const h2 = makePrecheckDeps();
  const code = await m.main(['smoke-precheck'], b.env, h2.deps);
  assert.deepEqual(h2.log, h.log, 'main prints as smokePrecheck does');
  assert.equal(code, result.ok === true ? 0 : 1);
  assert.deepEqual(h.forbidden(), [], 'smokePrecheck called a member other than out and err');
  assert.deepEqual(h2.forbidden(), [], 'main called a member other than out and err');
  for (const key of [...a.keys, ...b.keys]) assert.ok(PRECHECK_NAMES.includes(key), `smokePrecheck read the env name ${key}`);
  assertNoLeak([...h.outLines(), ...h.errLines(), ...h2.outLines(), ...h2.errLines()], result, code);
  return { result, code, h, keys: [...a.keys, ...b.keys] };
};

const expectPrecheckPass = async (m, values, checks, tokenSet) => {
  const r = await runPrecheck(m, values);
  assert.deepEqual(r.result, { ok: true, step: null, detail: null });
  assert.equal(r.code, 0);
  assert.deepEqual(r.h.outLines(), [precheckLine(checks, tokenSet), PRECHECK_PASSED]);
  assert.deepEqual(r.h.errLines(), []);
  return r;
};

const expectPrecheckFailure = async (m, values, step, detail) => {
  const r = await runPrecheck(m, values);
  assert.deepEqual(r.result, { ok: false, step, detail });
  assert.equal(r.code, 1);
  assert.deepEqual(r.h.outLines(), []);
  assert.deepEqual(r.h.errLines(), [precheckFail(step, detail)]);
  return r;
};

const shownValue = (value) => (value === UNSET ? 'unset' : value === undefined ? 'undefined' : `${typeof value} ${JSON.stringify(value)}`);

// --- C31. What changes in the earlier contracts -------------------------------------------------------

test('C31: the file header names the smoke-precheck mode and its env names', async () => {
  await load();
  const text = readFileSync(scriptPath, 'utf8');
  const header = [];
  for (const line of text.split('\n')) {
    if (!line.startsWith('//')) break;
    header.push(line);
  }
  const comment = header.join('\n');
  for (const word of ['smoke-precheck', 'SMOKE_CHECKS', 'SMOKE_TOKEN_SET']) assert.ok(comment.includes(word), `the header does not name ${word}`);
});

test('C1/C31: smokePrecheck and main(smoke-precheck) reach the outside only through deps', async () => {
  await load();
  await withTempDir(async (dir) => {
    const child = join(dir, 'precheck-through-deps.mjs');
    writeFileSync(
      child,
      `${TRAPS}
const mod = await import(${JSON.stringify(scriptUrl)});
const ENV = ${JSON.stringify(PRECHECK_ENV)};
const lines = [];
const mk = () => ({ out: (line) => lines.push(line), err: (line) => lines.push(line) });
const results = {};
install();
try {
  results.pass = await mod.smokePrecheck(ENV, mk());
  results.refused = await mod.smokePrecheck({ ...ENV, SMOKE_TOKEN_SET: 'false' }, mk());
  results.main = await mod.main(['smoke-precheck'], ENV, mk());
  results.mainRefused = await mod.main(['smoke-precheck'], { ...ENV, SMOKE_TOKEN_SET: 'false' }, mk());
} finally {
  restore();
}
saved.out('RESULT ' + JSON.stringify({ seen, results, lines }) + '\\n');
`,
    );
    const { code, stdout, stderr } = await runNode([child], {});
    assert.equal(stderr, '');
    assert.equal(code, 0);
    const result = JSON.parse(stdout.split('\n').find((line) => line.startsWith('RESULT ')).slice(7));
    assert.deepEqual(result, {
      seen: [],
      results: {
        pass: { ok: true, step: null, detail: null },
        refused: { ok: false, step: 'smoke-precheck', detail: 'no-smoke-token' },
        main: 0,
        mainRefused: 1,
      },
      lines: [
        precheckLine('full', true),
        PRECHECK_PASSED,
        precheckFail('smoke-precheck', 'no-smoke-token'),
        precheckLine('full', true),
        PRECHECK_PASSED,
        precheckFail('smoke-precheck', 'no-smoke-token'),
      ],
    });
  });
});

// --- C33 and C34. The rule and the output ---------------------------------------------------------------

test('C33/C34: full with a token passes, with the checks line and the passed line, code 0', async () => {
  const m = await load();
  await expectPrecheckPass(m, precheckEnvWith(), 'full', true);
});

test('C33/C34: basic with a token passes, code 0', async () => {
  const m = await load();
  await expectPrecheckPass(m, precheckEnvWith({ SMOKE_CHECKS: 'basic' }), 'basic', true);
});

test('C33/C34: basic with no token passes: checks 1 to 3 need none, code 0', async () => {
  const m = await load();
  await expectPrecheckPass(m, precheckEnvWith({ SMOKE_CHECKS: 'basic', SMOKE_TOKEN_SET: 'false' }), 'basic', false);
});

test('C33/C34: full with no token fails smoke-precheck (no-smoke-token), never falling back to basic, code 1', async () => {
  const m = await load();
  const r = await expectPrecheckFailure(m, precheckEnvWith({ SMOKE_TOKEN_SET: 'false' }), 'smoke-precheck', 'no-smoke-token');
  assert.deepEqual(r.h.errLines(), ['northflank-deploy: failed: smoke-precheck (no-smoke-token)']);
  for (const entry of r.h.log) assert.ok(!JSON.stringify(entry).includes('basic'), `a line holds basic: ${JSON.stringify(entry)}`);
});

const BAD_CHECKS = [UNSET, undefined, '', 'FULL', 'Full', 'BASIC', 'full ', ' full', 'basic\n', 'zzmark-checks-31', 3, true, null];

for (const value of BAD_CHECKS) {
  for (const tokenSet of ['true', 'false', UNSET]) {
    test(`C33/C34: SMOKE_CHECKS ${shownValue(value)}, SMOKE_TOKEN_SET ${shownValue(tokenSet)}: fails smoke-precheck-config (SMOKE_CHECKS), code 1`, async () => {
      const m = await load();
      await expectPrecheckFailure(m, precheckEnvWith({ SMOKE_CHECKS: value, SMOKE_TOKEN_SET: tokenSet }), 'smoke-precheck-config', 'SMOKE_CHECKS');
    });
  }
}

const BAD_TOKEN_SET = [UNSET, undefined, '', 'True', 'TRUE', 'False', '1', '0', 'yes', 'true ', 'false\n', 'zzmark-set-32', true, false, 1, null];

for (const value of BAD_TOKEN_SET) {
  for (const checks of ['full', 'basic']) {
    test(`C33/C34: SMOKE_TOKEN_SET ${shownValue(value)} with ${checks}: fails smoke-precheck-config (SMOKE_TOKEN_SET), code 1`, async () => {
      const m = await load();
      await expectPrecheckFailure(m, precheckEnvWith({ SMOKE_CHECKS: checks, SMOKE_TOKEN_SET: value }), 'smoke-precheck-config', 'SMOKE_TOKEN_SET');
    });
  }
}

test('C33: both invalid names the SMOKE_CHECKS line', async () => {
  const m = await load();
  await expectPrecheckFailure(m, precheckEnvWith({ SMOKE_CHECKS: 'FULL', SMOKE_TOKEN_SET: 'zzmark-set-32' }), 'smoke-precheck-config', 'SMOKE_CHECKS');
  await expectPrecheckFailure(m, precheckEnvWith({ SMOKE_CHECKS: UNSET, SMOKE_TOKEN_SET: UNSET }), 'smoke-precheck-config', 'SMOKE_CHECKS');
});

test('C32/C35: an env with only the two names gives the same results, and no other name is ever read', async () => {
  const m = await load();
  await expectPrecheckPass(m, { SMOKE_CHECKS: 'full', SMOKE_TOKEN_SET: 'true' }, 'full', true);
  await expectPrecheckFailure(m, { SMOKE_CHECKS: 'full', SMOKE_TOKEN_SET: 'false' }, 'smoke-precheck', 'no-smoke-token');
  const r = await expectPrecheckFailure(m, {}, 'smoke-precheck-config', 'SMOKE_CHECKS');
  for (const key of r.keys) assert.ok(PRECHECK_NAMES.includes(key), key);
});

// --- C32. The deps it uses, and never rejecting ---------------------------------------------------------

test('C32: smokePrecheck touches no deps member but out and err, on a pass and on a failure', async () => {
  const m = await load();
  for (const values of [precheckEnvWith(), precheckEnvWith({ SMOKE_TOKEN_SET: 'false' }), precheckEnvWith({ SMOKE_CHECKS: '' })]) {
    const h = makePrecheckDeps();
    const touched = [];
    const deps = new Proxy(h.deps, {
      get(target, key) {
        if (typeof key === 'string') touched.push(key);
        return target[key];
      },
      has(target, key) {
        if (typeof key === 'string') touched.push(key);
        return key in target;
      },
    });
    await m.smokePrecheck({ ...values }, deps);
    for (const key of touched) assert.ok(key === 'out' || key === 'err', `smokePrecheck touched deps.${key}`);
    assert.deepEqual(h.forbidden(), []);
  }
});

test('C32: deps with only out and err is enough for a pass and for a refusal', async () => {
  const m = await load();
  const log = [];
  const deps = { out: (line) => log.push(['out', line]), err: (line) => log.push(['err', line]) };
  assert.deepEqual(await m.smokePrecheck({ ...PRECHECK_ENV }, deps), { ok: true, step: null, detail: null });
  assert.equal(await m.main(['smoke-precheck'], { ...PRECHECK_ENV, SMOKE_TOKEN_SET: 'false' }, deps), 1);
  assert.deepEqual(log, [
    ['out', precheckLine('full', true)],
    ['out', PRECHECK_PASSED],
    ['err', precheckFail('smoke-precheck', 'no-smoke-token')],
  ]);
});

for (const [member, value] of [
  ['out', UNSET],
  ['out', 'zzmark-out-38'],
  ['out', null],
  ['err', UNSET],
  ['err', 'zzmark-err-39'],
  ['err', {}],
]) {
  test(`C32/C34: deps.${member} ${value === UNSET ? 'missing' : `a ${value === null ? 'null' : typeof value}`}: fails error before reading the env`, async () => {
    const m = await load();
    const a = recordingEnv(PRECHECK_ENV);
    const h = makePrecheckDeps();
    if (value === UNSET) delete h.deps[member];
    else h.deps[member] = value;
    const result = await m.smokePrecheck(a.env, h.deps);
    assert.deepEqual(result, { ok: false, step: 'error', detail: null });
    assert.deepEqual(a.keys, []);
    assert.deepEqual(h.forbidden(), []);
    assert.deepEqual(h.outLines(), []);
    // With out alone missing, the error line goes to err; with err missing it goes nowhere (C34: nothing to out).
    assert.deepEqual(h.errLines(), member === 'err' ? [] : ['northflank-deploy: failed: error']);
    const b = recordingEnv(PRECHECK_ENV);
    const h2 = makePrecheckDeps();
    if (value === UNSET) delete h2.deps[member];
    else h2.deps[member] = value;
    assert.equal(await m.main(['smoke-precheck'], b.env, h2.deps), 1);
    assert.deepEqual(b.keys, []);
    assert.deepEqual(h2.forbidden(), []);
    assertNoLeak(h.errLines(), result);
  });
}

test('C32: no deps at all: smokePrecheck resolves to error and main to 1, reading no env', async () => {
  const m = await load();
  for (const deps of [undefined, null]) {
    const a = recordingEnv(PRECHECK_ENV);
    assert.deepEqual(await m.smokePrecheck(a.env, deps), { ok: false, step: 'error', detail: null });
    assert.deepEqual(a.keys, []);
    assert.equal(await m.main(['smoke-precheck'], { ...PRECHECK_ENV }, deps), 1);
  }
});

test('C32/C34: out throwing on a pass makes smokePrecheck resolve to error, with the error line printed', async () => {
  const m = await load();
  const h = makePrecheckDeps();
  h.deps.out = () => {
    throw new Error('zzmark-error-40 out failed');
  };
  const result = await m.smokePrecheck({ ...PRECHECK_ENV }, h.deps);
  assert.deepEqual(result, { ok: false, step: 'error', detail: null });
  assert.deepEqual(h.errLines(), ['northflank-deploy: failed: error']);
  const h2 = makePrecheckDeps();
  h2.deps.out = h.deps.out;
  assert.equal(await m.main(['smoke-precheck'], { ...PRECHECK_ENV }, h2.deps), 1);
  assertNoLeak(h.errLines(), result);
});

test('C32: an env that throws on read makes smokePrecheck resolve to error, the thrown message never printed', async () => {
  const m = await load();
  const env = new Proxy(
    {},
    {
      get() {
        throw new Error('zzmark-error-41 env failed');
      },
      has() {
        throw new Error('zzmark-error-41 env failed');
      },
      getOwnPropertyDescriptor() {
        throw new Error('zzmark-error-41 env failed');
      },
    },
  );
  const h = makePrecheckDeps();
  const result = await m.smokePrecheck(env, h.deps);
  assert.deepEqual(result, { ok: false, step: 'error', detail: null });
  assert.deepEqual(h.outLines(), []);
  assert.deepEqual(h.errLines(), ['northflank-deploy: failed: error']);
  const h2 = makePrecheckDeps();
  assert.equal(await m.main(['smoke-precheck'], env, h2.deps), 1);
  assertNoLeak(h.errLines(), result);
});

test('C32: err throwing on every call: smokePrecheck and main still resolve, to a failure and 1', async () => {
  const m = await load();
  const throwing = () => {
    throw new Error('zzmark-error-42 err failed');
  };
  for (const values of [precheckEnvWith({ SMOKE_TOKEN_SET: 'false' }), precheckEnvWith({ SMOKE_CHECKS: 'zzmark-checks-31' })]) {
    const h = makePrecheckDeps();
    h.deps.err = throwing;
    const result = await m.smokePrecheck({ ...values }, h.deps);
    assert.equal(result.ok, false);
    assert.ok(STEPS_OF_PRECHECK.includes(result.step), `step ${result.step}`);
    assertNoLeak([], result);
    const h2 = makePrecheckDeps();
    h2.deps.err = throwing;
    assert.equal(await m.main(['smoke-precheck'], { ...values }, h2.deps), 1);
  }
});

// --- C35. The command line --------------------------------------------------------------------------------

test('C35: the command with checks full and no token exits 1 with the no-smoke-token line on stderr only', async () => {
  await load();
  const { code, stdout, stderr } = await runNode([scriptPath, 'smoke-precheck'], {
    SMOKE_CHECKS: 'full',
    SMOKE_TOKEN_SET: 'false',
    SMOKE_MCP_TOKEN: 'zzmark-smoke-21',
  });
  assert.equal(code, 1);
  assert.equal(stdout, '');
  assert.equal(stderr, 'northflank-deploy: failed: smoke-precheck (no-smoke-token)\n');
  assertNoMarker(stdout, stderr);
});

test('C35: the command with checks basic and no token exits 0 with the two pass lines', async () => {
  await load();
  const { code, stdout, stderr } = await runNode([scriptPath, 'smoke-precheck'], { SMOKE_CHECKS: 'basic', SMOKE_TOKEN_SET: 'false' });
  assert.equal(stderr, '');
  assert.equal(code, 0);
  assert.equal(stdout, `${precheckLine('basic', false)}\n${PRECHECK_PASSED}\n`);
});

test('C35: the command with checks full and a token exits 0 with the two pass lines', async () => {
  await load();
  const { code, stdout, stderr } = await runNode([scriptPath, 'smoke-precheck'], { SMOKE_CHECKS: 'full', SMOKE_TOKEN_SET: 'true', SMOKE_MCP_TOKEN: 'zzmark-smoke-21' });
  assert.equal(stderr, '');
  assert.equal(code, 0);
  assert.equal(stdout, `${precheckLine('full', true)}\n${PRECHECK_PASSED}\n`);
  assertNoMarker(stdout, stderr);
});
