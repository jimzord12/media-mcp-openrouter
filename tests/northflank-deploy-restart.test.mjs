import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Tests for TASK-24.7 (scripts/northflank-deploy.mjs, mode restart), written from its Task Contract,
// clauses C57 to C65: restart reads the service and refuses unless its deployment is COMPLETED, makes one
// Northflank restart POST, then polls every 10 s until a round sees the deployment COMPLETED (image
// unchanged) and the public /readyz answers 200 right after, within 5 minutes. The harness is this file's
// own (C65): a recording mock fetch whose answers are recording proxies, an injected clock, a recording env.
// No test reaches the network: the command line talks to a node:http server on 127.0.0.1.

const scriptPath = fileURLToPath(new URL('../scripts/northflank-deploy.mjs', import.meta.url));
const scriptUrl = pathToFileURL(scriptPath).href;
// Imported inside each test, so a missing mode fails every test on its own.
const load = () => import(scriptUrl);

// --- C65's reference env ---------------------------------------------------------------------------

const UNSET = Symbol('unset');
const T0 = 1800000000000;
const A64 = 'a'.repeat(64);
const BASE = 'https://zzmark-origin-6.example/v1';
const DEFAULT_BASE = 'https://api.northflank.com/v1';
const ORIGIN = 'https://zzmark-public-54.example';
const ALLOWANCE = 'SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP';
const SERVICE_PATH = '/projects/zzmark-project-2/services/zzmark-service-3';
const RESTART_PATH = SERVICE_PATH + '/restart';
const urlsFor = (base = BASE, origin = ORIGIN) => ({ svc: base + SERVICE_PATH, rst: base + RESTART_PATH, rz: origin + '/readyz' });
const U = urlsFor();

const ENV = Object.freeze({
  NORTHFLANK_API_TOKEN: 'zzmark-token-1',
  NORTHFLANK_PROJECT_ID: 'zzmark-project-2',
  NORTHFLANK_SERVICE_ID: 'zzmark-service-3',
  NORTHFLANK_API_URL: BASE,
  SERVICE_PUBLIC_ORIGIN: ORIGIN,
  // Never read: markers.
  NORTHFLANK_JOB_ID: 'zzmark-job-4',
  DEPLOY_IMAGE: 'ghcr.io/zzmark-owner-5/media-mcp',
  DEPLOY_DIGEST: 'sha256:' + 'b'.repeat(64),
  ROLLBACK_REPOSITORY: 'ZzMark-Owner-5/zzmark-repo-46',
  GH_TOKEN: 'zzmark-gh-49',
  SMOKE_MCP_TOKEN: 'zzmark-smoke-21',
  SMOKE_ORIGIN: 'https://zzmark-smoke-origin-55.example',
  SUMMARY_MODE: 'zzmark-summary-30',
});
const READABLE = ['NORTHFLANK_API_TOKEN', 'NORTHFLANK_PROJECT_ID', 'NORTHFLANK_SERVICE_ID', 'SERVICE_PUBLIC_ORIGIN', 'NORTHFLANK_API_URL', ALLOWANCE];
const envWith = (changes = {}) => {
  const env = { ...ENV };
  for (const [key, value] of Object.entries(changes)) {
    if (value === UNSET) delete env[key];
    else env[key] = value;
  }
  return env;
};

// An env Proxy recording every key asked for (C30's).
const recordingEnv = (values) => {
  const keys = [];
  const record = (key) => keys.push(String(key));
  const env = new Proxy(
    { ...values },
    {
      get: (t, k) => (record(k), t[k]),
      has: (t, k) => (record(k), k in t),
      ownKeys: (t) => (record('ownKeys'), Reflect.ownKeys(t)),
      getOwnPropertyDescriptor: (t, k) => (record(k), Reflect.getOwnPropertyDescriptor(t, k)),
    },
  );
  return { env, keys };
};

// --- C65's reference answers --------------------------------------------------------------------------

const IMAGE = 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + A64;
const serviceBody = (status, imagePath = IMAGE) => ({
  data: {
    id: 'zzmark-service-3',
    name: 'zzmark-name-7',
    deployment: { external: { imagePath }, instances: 1 },
    status: { deployment: { status, reason: 'zzmark-reason-16' } },
  },
});
const RESTART_BODY = '{"data":{},"note":"zzmark-restart-63"}';
const READYZ_UP_BODY = '{"status":"ready","note":"zzmark-readyz-64"}';
const READYZ_DOWN_BODY = '{"status":"not_ready","reason":"zzmark-readyz-65 database"}';
const ERR_BODY = '{"message":"zzmark-error-66"}';
const ERR_409_BODY = '{"message":"zzmark-error-67 restart in progress"}';

// Answer specs. A spec becomes a recording proxy (below) unless it rejects, throws or is raw.
const res = (status, text = ERR_BODY) => ({ status, text });
const svc = (status, imagePath) => res(200, JSON.stringify(serviceBody(status, imagePath)));
const svcText = (text) => res(200, text);
const svcWith = (edit) => {
  const body = serviceBody('COMPLETED');
  edit(body);
  return svcText(JSON.stringify(body));
};
const noStatus = (text = ERR_BODY) => ({ noStatus: true, text });
const rej = (error) => ({ reject: error });
const thr = (error) => ({ throwSync: error });
const raw = (value) => ({ raw: value });
const rzUp = () => res(200, READYZ_UP_BODY);
const rzDown = () => res(503, READYZ_DOWN_BODY);
const RESTART_OK = () => res(200, RESTART_BODY);
const times = (n, make) => Array.from({ length: n }, make);

// C65's recording answers: every property read is recorded, besides status and then; text() calls are counted.
const recordingAnswer = (spec, record) => {
  const marker = spec.text;
  const target = {
    body: marker,
    headers: { get: () => marker, marker },
    text: async () => {
      record.textCalls += 1;
      return marker;
    },
    json: async () => ({ marker }),
    arrayBuffer: async () => new TextEncoder().encode(marker).buffer,
    blob: async () => marker,
    formData: async () => marker,
  };
  if (!spec.noStatus) target.status = spec.status;
  const ignored = (key) => key === 'status' || key === 'then';
  return new Proxy(target, {
    get(t, key, receiver) {
      if (!ignored(key)) record.reads.push(String(key));
      return Reflect.get(t, key, receiver);
    },
    has(t, key) {
      if (!ignored(key)) record.reads.push(`has ${String(key)}`);
      return Reflect.has(t, key);
    },
  });
};

// C65's mock deps: one ordered log for fetch, sleep, out and err. The GET service URL gives `service` in
// turn (the read first, then the rounds; the last repeats), the /readyz URL `readyz` in turn (the last
// repeats), the restart URL `restart`. The C10 clock, a variant `advance`, or a given `now`.
const REF_SERVICE = [svc('COMPLETED'), svc('IN_PROGRESS'), svc('COMPLETED'), svc('COMPLETED')];
const REF_READYZ = [rzDown(), rzUp()];
const makeDeps = ({ service = REF_SERVICE, restart = RESTART_OK(), readyz = REF_READYZ, urls = U, advance = (ms) => ms, now } = {}) => {
  const log = [];
  const answers = [];
  const state = { t: T0, runaway: false };
  const served = { svc: 0, rz: 0 };
  const next = (list, key) => list[Math.min(served[key]++, list.length - 1)];
  const fetch = (url, init) => {
    const entry = { type: 'fetch', method: init?.method, url: String(url), init };
    log.push(entry);
    if (log.filter((e) => e.type === 'fetch').length > 200) {
      state.runaway = true;
      throw new Error('more than 200 requests');
    }
    let spec;
    let kind;
    if (entry.method === 'GET' && entry.url === urls.svc) [spec, kind] = [next(service, 'svc'), 'service'];
    else if (entry.method === 'POST' && entry.url === urls.rst) [spec, kind] = [restart, 'restart'];
    else if (entry.method === 'GET' && entry.url === urls.rz) [spec, kind] = [next(readyz, 'rz'), 'readyz'];
    else [spec, kind] = [res(404, '{"message":"zzmark-error-71 no such route"}'), 'other'];
    if (spec.throwSync) throw spec.throwSync;
    return new Promise((resolve) => setImmediate(resolve)).then(() => {
      if (spec.reject) throw spec.reject;
      if ('raw' in spec) return spec.raw;
      const record = { kind, status: spec.status, reads: [], textCalls: 0 };
      answers.push(record);
      return recordingAnswer(spec, record);
    });
  };
  const deps = {
    fetch,
    now: now ?? (() => state.t),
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
    answers,
    state,
    fetches,
    sleeps: () => log.filter((e) => e.type === 'sleep').map((e) => e.ms),
    outLines: () => log.filter((e) => e.type === 'out').map((e) => e.line),
    errLines: () => log.filter((e) => e.type === 'err').map((e) => e.line),
  };
};

// --- C64's lines and C65's log --------------------------------------------------------------------

const L = (text) => 'northflank-deploy: ' + text;
const SUFFIX = {
  config: '; service not changed',
  'read-service': '; service not changed',
  'service-state': '; service not changed',
  'service-restart': '; service may have changed',
  'restart-poll': '; service changed',
  restart: '; service changed',
};
const failLine = (step, detail) => (step === 'error' ? L('failed: error') : L(`failed: ${step}${detail === null ? '' : ` (${detail})`}${SUFFIX[step]}`));
const PASSED = { ok: true, step: null, detail: null };
const ERROR = { ok: false, step: 'error', detail: null };
const TIMEOUT = { ok: false, step: 'restart', detail: 'timeout' };

const F = (method, url) => ({ type: 'fetch', method, url });
const O = (text) => ({ type: 'out', line: L(text) });
const S = (ms = 10000) => ({ type: 'sleep', ms });
const E = (step, detail) => ({ type: 'err', line: failLine(step, detail) });
const KNOWN = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED'];

// The log up to the restart answer's line.
const preLog = ({ status = 200, urls = U } = {}) => [
  F('GET', urls.svc),
  O('read service: HTTP 200, deployment COMPLETED'),
  F('POST', urls.rst),
  O(`service restart: HTTP ${status}`),
];
// One round at `s` seconds: its status line (an enum status only), then, given a label, the /readyz request and its line.
const round = (status, s, readyzLabel, urls = U) => [
  S(),
  F('GET', urls.svc),
  ...(KNOWN.includes(status) ? [O(`rollout: ${status}, ${s} s`)] : []),
  ...(readyzLabel ? [F('GET', urls.rz), O(`readyz: ${readyzLabel}, ${s} s`)] : []),
];
const passTail = (seen) => [O('readyz ready'), O(`rollout seen in progress: ${seen ? 'yes' : 'no'}`), O('restart passed')];
const REF_LOG = [
  ...preLog(),
  ...round('IN_PROGRESS', 10),
  ...round('COMPLETED', 20, 'HTTP 503'),
  ...round('COMPLETED', 30, 'HTTP 200'),
  ...passTail(true),
];
const shape = (log) => log.map(({ type, method, url, ms, line }) => ({ type, method, url, ms, line }));
const assertLog = (h, entries) => assert.deepEqual(shape(h.log), shape(entries));

// C64: every line has the prefix and no newline; nothing printed or returned holds a marker or a URL.
const assertNoLeak = (lines, ...values) => {
  for (const line of lines) {
    assert.equal(typeof line, 'string');
    assert.ok(line.startsWith('northflank-deploy: '), `line without the prefix: ${JSON.stringify(line)}`);
    assert.ok(!line.includes('\n'), 'a line holds a newline');
    assert.doesNotMatch(line, /zzmark/i, `a line leaks a marker: ${JSON.stringify(line)}`);
    assert.ok(!line.includes('://') && !line.includes('/readyz') && !line.includes('sha256'), `a line holds a URL or digest: ${JSON.stringify(line)}`);
  }
  for (const value of values) assert.doesNotMatch(String(JSON.stringify(value)), /zzmark/i, `a result leaks a marker: ${JSON.stringify(value)}`);
};

// C65's recording answers: nothing read from the restart and /readyz answers but status; from a service
// GET answered 200 at most text (called once); from one answered otherwise nothing.
const assertReads = (h) => {
  for (const a of h.answers) {
    if (a.kind === 'service' && a.status === 200) {
      assert.deepEqual(
        a.reads.filter((key) => key !== 'text' && key !== 'has text'),
        [],
        'a service answer member other than text was read',
      );
      assert.ok(a.textCalls <= 1, 'text() was called more than once');
    } else {
      assert.deepEqual(a.reads, [], `a ${a.kind} answer (status ${a.status}) member other than status was read`);
    }
  }
};

// C60, C63 and C65: the inits of the service GETs, the restart POST and the /readyz requests.
const assertInits = (h, urls = U, token = ENV.NORTHFLANK_API_TOKEN) => {
  const auth = { Authorization: 'Bearer ' + token, Accept: 'application/json' };
  for (const e of h.fetches()) {
    const init = e.init;
    assert.equal(typeof init, 'object');
    assert.equal(init.redirect, 'error');
    assert.ok(init.signal instanceof AbortSignal, 'init.signal is an AbortSignal');
    assert.ok(init.body === undefined || init.body === null, `${e.method} ${e.url} has a body`);
    const keys = Object.keys(init)
      .filter((key) => !(key === 'body' && init.body == null))
      .sort();
    if (e.url === urls.rz) {
      assert.equal(init.method, 'GET');
      assert.deepEqual(keys, ['method', 'redirect', 'signal'], 'a /readyz init has headers or a body');
    } else {
      assert.equal(init.method, e.url === urls.rst ? 'POST' : 'GET');
      assert.deepEqual({ ...init.headers }, auth);
      assert.deepEqual(keys, ['headers', 'method', 'redirect', 'signal']);
    }
  }
};

// Runs restart(env, deps) and main(['restart'], env, deps) on fresh mocks and recording envs, and checks
// that they agree, that nothing leaks, what was read from the answers and the env, and every init.
const run = async (m, opts = {}) => {
  const values = opts.env ?? ENV;
  const urls = opts.urls ?? U;
  const e1 = recordingEnv(values);
  const h = makeDeps(opts);
  const result = await m.restart(e1.env, h.deps);
  const e2 = recordingEnv(values);
  const h2 = makeDeps(opts);
  const code = await m.main(['restart'], e2.env, h2.deps);
  assert.deepEqual(shape(h2.log), shape(h.log), 'main prints and calls as restart does');
  assert.equal(code, result?.ok === true ? 0 : 1);
  for (const x of [h, h2]) {
    assertNoLeak([...x.outLines(), ...x.errLines()], result, code);
    assertReads(x);
    assert.equal(x.state.runaway, false, 'more than 200 requests');
  }
  for (const key of [...e1.keys, ...e2.keys]) assert.ok(READABLE.includes(key), `env key ${key} read`);
  assertInits(h, urls, typeof values.NORTHFLANK_API_TOKEN === 'string' ? values.NORTHFLANK_API_TOKEN : '');
  return { ...h, result, code, keys: e1.keys };
};

const expectPass = async (m, opts, entries) => {
  const r = await run(m, opts);
  assert.deepEqual(r.result, PASSED);
  assert.equal(r.code, 0);
  assertLog(r, entries);
  return r;
};
// A failure: the result, the one err line last, and the log exactly `entries` (ending with that line).
const expectFail = async (m, opts, step, detail, entries) => {
  const r = await run(m, opts);
  assert.deepEqual(r.result, { ok: false, step, detail });
  assert.equal(r.code, 1);
  assert.deepEqual(r.errLines(), [failLine(step, detail)]);
  assert.equal(r.log.at(-1).type, 'err', 'nothing comes after the failure line');
  if (entries) assertLog(r, [...entries, E(step, detail)]);
  return r;
};
// A config failure: no call at all, no line but the failure line.
const expectConfigFailure = async (m, env, name) => {
  const r = await expectFail(m, { env }, 'config', name, []);
  assert.deepEqual(r.fetches(), []);
  assert.deepEqual(r.sleeps(), []);
};

const waitConfig = (m) => m.readPauseConfig({ ...ENV }).config;

// --- C57 / C58. The exports -----------------------------------------------------------------------

test('C58: the restart constants and functions are exported, and the reused ones are unchanged', async () => {
  const m = await load();
  assert.equal(m.RESTART_LIMIT_MS, 300000);
  assert.equal(m.MAX_RESTART_POLLS, 30);
  assert.equal(m.READYZ_PATH, '/readyz');
  assert.equal(m.POLL_INTERVAL_MS, 10000);
  assert.equal(m.HEALTHZ_TIMEOUT_MS, 5000);
  assert.equal(m.REQUEST_TIMEOUT_MS, 30000);
  assert.deepEqual(m.DEPLOYMENT_STATUSES, KNOWN);
  for (const name of ['waitForRestart', 'restart', 'readPauseConfig', 'main']) assert.equal(typeof m[name], 'function', name);
});

// --- C65. The reference run (criterion 1) ---------------------------------------------------------

test('C59/C64/C65 reference: restart reads, restarts, polls three rounds and passes, with the exact log and lines', async () => {
  const m = await load();
  const r = await expectPass(m, {}, REF_LOG);
  assert.deepEqual(Object.keys(r.deps).sort(), ['err', 'fetch', 'now', 'out', 'sleep'], 'a deps with only the five members');
  assert.deepEqual(r.sleeps(), [10000, 10000, 10000]);
  assert.deepEqual(r.outLines(), [
    L('read service: HTTP 200, deployment COMPLETED'),
    L('service restart: HTTP 200'),
    L('rollout: IN_PROGRESS, 10 s'),
    L('rollout: COMPLETED, 20 s'),
    L('readyz: HTTP 503, 20 s'),
    L('rollout: COMPLETED, 30 s'),
    L('readyz: HTTP 200, 30 s'),
    L('readyz ready'),
    L('rollout seen in progress: yes'),
    L('restart passed'),
  ]);
  assert.deepEqual(r.errLines(), []);
});

test('C59/C65 reference: the requests under the API base are four service GETs and one restart POST; the rest GET /readyz, none /healthz', async () => {
  const m = await load();
  const r = await run(m);
  const api = r.fetches().filter((e) => e.url.startsWith(BASE));
  assert.deepEqual(
    api.map((e) => [e.method, e.url]),
    [['GET', U.svc], ['POST', U.rst], ['GET', U.svc], ['GET', U.svc], ['GET', U.svc]],
  );
  const rest = r.fetches().filter((e) => !e.url.startsWith(BASE));
  assert.equal(rest.length, 2);
  for (const e of rest) assert.deepEqual([e.method, e.url], ['GET', U.rz]);
  assert.ok(r.fetches().every((e) => !e.url.includes('/healthz')), 'a request went to /healthz');
});

test('C5/C60/C63/C65 reference: each service request and the restart POST time out at 30000 ms, each /readyz request at 5000 ms', async () => {
  const m = await load();
  const original = AbortSignal.timeout;
  const timeouts = [];
  const h = makeDeps();
  AbortSignal.timeout = (ms) => {
    timeouts.push(ms);
    return original.call(AbortSignal, ms);
  };
  try {
    assert.deepEqual(await m.restart({ ...ENV }, h.deps), PASSED);
  } finally {
    AbortSignal.timeout = original;
  }
  const expected = h.fetches().map((e) => (e.url === U.rz ? 5000 : 30000));
  assert.deepEqual(timeouts, expected);
});

// --- C59 step 3 / C65. The read before the restart ------------------------------------------------

const readFails = (detail) => async (m, spec) => {
  const r = await expectFail(m, { service: [spec] }, 'read-service', detail, [F('GET', U.svc)]);
  assert.deepEqual(r.sleeps(), []);
};

for (const status of [404, 500]) {
  test(`C59/C65 read: the service read answering ${status} fails read-service (HTTP ${status}) before any POST`, async () => {
    await readFails(`HTTP ${status}`)(await load(), res(status, ERR_BODY));
  });
}

test('C59/C65 read: a rejecting fetch on the service read fails read-service (network)', async () => {
  await readFails('network')(await load(), rej(new TypeError('zzmark-fetch-72 at zzmark-origin-6.example')));
});

for (const [label, spec] of [
  ['a body that is not JSON', svcText('zzmark-not-json {')],
  ['{"data":[]}', svcText('{"data":[]}')],
  ['[]', svcText('[]')],
  ['a missing imagePath', svcWith((b) => delete b.data.deployment.external.imagePath)],
  ['a missing status', svcWith((b) => delete b.data.status.deployment.status)],
  ['a status that is not a string', svcWith((b) => (b.data.status.deployment.status = 3))],
  ['the status zzmark-status-18', svc('zzmark-status-18')],
  ['data.status as an array', svcWith((b) => (b.data.status = []))],
]) {
  test(`C59/C65 read: ${label} fails read-service (body) before any POST`, async () => {
    await readFails('body')(await load(), spec);
  });
}

for (const [label, imagePath] of [
  ['an upper-case owner', 'ghcr.io/Zzmark-Owner-5/media-mcp@sha256:' + A64],
  ['a tag, not a digest', 'ghcr.io/zzmark-owner-5/media-mcp:v1'],
  ['another repository', 'ghcr.io/zzmark-owner-5/other@sha256:' + A64],
  ['a digest of 63 hex', 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + 'a'.repeat(63)],
]) {
  test(`C59/C65 read: an imagePath with ${label} fails read-service (image) before any POST`, async () => {
    await readFails('image')(await load(), svc('COMPLETED', imagePath));
  });
}

// --- TASK-64.1 K5 / K6 / K7 / K8. restart's first read of a paused, waiting or unknown service ---------

// serviceBody('COMPLETED') with `data.deployment.instances` and `data.status` set; `edit` changes the body after.
const firstReadSpec = (instances, status, edit) => {
  const body = serviceBody('COMPLETED');
  body.data.deployment.instances = instances;
  if (status !== undefined) body.data.status = status;
  if (edit) edit(body);
  return svcText(JSON.stringify(body));
};

for (const [label, spec] of [
  ['S1 (instances 0, status {})', () => firstReadSpec(0, {})],
  ['S3 (instances 0, status PENDING)', () => firstReadSpec(0, { deployment: { status: 'PENDING', reason: 'zzmark-reason-80', lastTransitionTime: 'zzmark-time-81' } })],
  ['COMPLETED with instances 0', () => firstReadSpec(0)],
]) {
  test(`TASK-64.1 K5/K6/K7/K8: restart on ${label} prints deployment paused, then fails service-state (paused) with no restart, sleep or /readyz`, async () => {
    const m = await load();
    const r = await expectFail(m, { service: [spec()] }, 'service-state', 'paused', [F('GET', U.svc), O('read service: HTTP 200, deployment paused')]);
    assert.deepEqual(r.errLines(), [L('failed: service-state (paused); service not changed')]);
    assert.deepEqual(r.sleeps(), []);
    assert.ok(!r.fetches().some((e) => e.url === U.rst || e.url === U.rz), 'a restart or /readyz request was made');
    assert.ok(!r.outLines().some((line) => line.includes('service restart') || line.includes('deployment PENDING')));
  });
}

for (const [label, spec] of [
  ['S2 (instances 1, status {})', () => firstReadSpec(1, {})],
  ['U1 (S1 with no status)', () => firstReadSpec(0, {}, (b) => delete b.data.status)],
  ['U2 (S1 with status null)', () => firstReadSpec(0, null)],
  ['U2 (S1 with status [])', () => firstReadSpec(0, [])],
  ['U3 (S1 with status.deployment null)', () => firstReadSpec(0, { deployment: null })],
  ['U4 (S1 with status { deployment: {} })', () => firstReadSpec(0, { deployment: {} })],
  ['U5 (S1 with a numeric deployment status)', () => firstReadSpec(0, { deployment: { status: 5 } })],
  ['U6 (S1 with an unknown deployment status)', () => firstReadSpec(0, { deployment: { status: 'zzmark-status-82' } })],
  ['U7 (COMPLETED with no instances)', () => firstReadSpec(1, undefined, (b) => delete b.data.deployment.instances)],
  ['U8 (COMPLETED with instances 1.5)', () => firstReadSpec(1.5)],
  ["U8 (COMPLETED with instances '1')", () => firstReadSpec('1')],
  ['U9 (COMPLETED with instances -1)', () => firstReadSpec(-1)],
  ['U10 (S1 with no imagePath)', () => firstReadSpec(0, {}, (b) => delete b.data.deployment.external.imagePath)],
]) {
  test(`TASK-64.1 K5/K6/K7/K8: restart on ${label} fails read-service (body) with no read service line and nothing after the GET`, async () => {
    const m = await load();
    const r = await expectFail(m, { service: [spec()] }, 'read-service', 'body', [F('GET', U.svc)]);
    assert.deepEqual(r.errLines(), [L('failed: read-service (body); service not changed')]);
    assert.deepEqual(r.sleeps(), []);
  });
}

test('TASK-64.1 K5: the image comes before the state: S1 with another repository fails read-service (image), not service-state (paused)', async () => {
  await readFails('image')(await load(), firstReadSpec(0, {}, (b) => (b.data.deployment.external.imagePath = 'ghcr.io/zzmark-owner-5/other@sha256:' + A64)));
});

for (const status of ['PENDING', 'IN_PROGRESS', 'FAILED']) {
  test(`C59/C62/C65 state: a service read with deployment ${status} fails service-state (${status}) before any write`, async () => {
    const m = await load();
    const r = await expectFail(m, { service: [svc(status)] }, 'service-state', status, [F('GET', U.svc), O(`read service: HTTP 200, deployment ${status}`)]);
    assert.deepEqual(r.sleeps(), []);
  });
}

test('C59/C62/C65 read: an imagePath with another lower-case owner is accepted, and the rounds compare with it', async () => {
  const m = await load();
  const other = 'ghcr.io/zzmark-other-68/media-mcp@sha256:' + 'c'.repeat(64);
  await expectPass(m, { service: [svc('COMPLETED', other), svc('COMPLETED', other)], readyz: [rzUp()] }, [
    ...preLog(),
    ...round('COMPLETED', 10, 'HTTP 200'),
    ...passTail(false),
  ]);
  // The reference image in a round is then a changed image.
  await expectFail(m, { service: [svc('COMPLETED', other), svc('COMPLETED')], readyz: [rzUp()] }, 'restart-poll', 'image', [...preLog(), S(), F('GET', U.svc)]);
});

// --- C60 / C65. The restart call ------------------------------------------------------------------

for (const status of [200, 201, 202, 204, 299]) {
  test(`C60/C65 restart call: ${status} prints service restart: HTTP ${status} and goes on to the rounds`, async () => {
    const m = await load();
    await expectPass(m, { restart: res(status, RESTART_BODY) }, [
      ...preLog({ status }),
      ...round('IN_PROGRESS', 10),
      ...round('COMPLETED', 20, 'HTTP 503'),
      ...round('COMPLETED', 30, 'HTTP 200'),
      ...passTail(true),
    ]);
  });
}

const restartFails = async (m, spec, detail) => {
  const r = await expectFail(m, { restart: spec }, 'service-restart', detail, [F('GET', U.svc), O('read service: HTTP 200, deployment COMPLETED'), F('POST', U.rst)]);
  assert.deepEqual(r.sleeps(), []);
  assert.ok(!r.outLines().some((line) => line.includes('service restart')), 'a service restart line was printed');
};

for (const status of [409, 100, 301, 302, 400, 401, 403, 404, 422, 500, 502]) {
  test(`C60/C65 restart call: ${status} fails service-restart (HTTP ${status}); service may have changed`, async () => {
    await restartFails(await load(), res(status, status === 409 ? ERR_409_BODY : ERR_BODY), `HTTP ${status}`);
  });
}

for (const [label, spec] of [
  ['a rejecting fetch', rej(new TypeError('zzmark-fetch-73 at zzmark-origin-6.example'))],
  ['a fetch that throws synchronously', thr(new Error('zzmark-throw-74'))],
  ["status '200'", res('200', RESTART_BODY)],
  ['status 200.5', res(200.5, RESTART_BODY)],
  ['status 0', res(0, RESTART_BODY)],
  ['status 600', res(600, RESTART_BODY)],
  ['no status', noStatus(RESTART_BODY)],
]) {
  test(`C60/C65 restart call: ${label} fails service-restart (network)`, async () => {
    await restartFails(await load(), spec, 'network');
  });
}

// --- C61 / C62 / C65. The rounds (criterion 1) ----------------------------------------------------

test('C61/C62/C65 rounds case 1: COMPLETED at the first round with /readyz 200 passes, polls 1, rollout seen in progress: no', async () => {
  const m = await load();
  const r = await expectPass(m, { service: [svc('COMPLETED')], readyz: [rzUp()] }, [...preLog(), ...round('COMPLETED', 10, 'HTTP 200'), ...passTail(false)]);
  assert.deepEqual(r.sleeps(), [10000]);
  // waitForRestart on its own: its first request is a round's, so the mock serves it COMPLETED.
  const h = makeDeps({ service: [svc('COMPLETED')], readyz: [rzUp()] });
  assert.deepEqual(await m.waitForRestart(waitConfig(m), IMAGE, h.deps), { ok: true, polls: 1, inProgressSeen: false });
  assertLog(h, [...round('COMPLETED', 10, 'HTTP 200'), O('readyz ready')]);
});

test('C61/C62/C65 rounds case 2: every round COMPLETED, /readyz 503 four times then 200, passes at round 5', async () => {
  const m = await load();
  const r = await expectPass(m, { service: [svc('COMPLETED')], readyz: [...times(4, rzDown), rzUp()] }, [
    ...preLog(),
    ...round('COMPLETED', 10, 'HTTP 503'),
    ...round('COMPLETED', 20, 'HTTP 503'),
    ...round('COMPLETED', 30, 'HTTP 503'),
    ...round('COMPLETED', 40, 'HTTP 503'),
    ...round('COMPLETED', 50, 'HTTP 200'),
    ...passTail(false),
  ]);
  assert.equal(r.fetches().filter((e) => e.url === U.rz).length, 5);
});

for (const status of ['IN_PROGRESS', 'PENDING']) {
  test(`C61/C65 rounds case 3: every round ${status} makes 30 rounds and fails restart (timeout), with no /readyz request`, async () => {
    const m = await load();
    const r = await expectFail(m, { service: [svc('COMPLETED'), svc(status)] }, 'restart', 'timeout', [
      ...preLog(),
      ...Array.from({ length: 30 }, (_, i) => round(status, (i + 1) * 10)).flat(),
    ]);
    assert.equal(r.outLines().at(-1), L(`rollout: ${status}, 300 s`));
    assert.deepEqual(r.sleeps(), times(30, () => 10000));
    assert.ok(!r.fetches().some((e) => e.url === U.rz), 'a /readyz request was made');
  });
}

test('C61/C65 rounds case 4: every round COMPLETED with /readyz 503 makes 30 rounds and 30 /readyz requests, then fails restart (timeout)', async () => {
  const m = await load();
  const r = await expectFail(m, { service: [svc('COMPLETED')], readyz: [rzDown()] }, 'restart', 'timeout', [
    ...preLog(),
    ...Array.from({ length: 30 }, (_, i) => round('COMPLETED', (i + 1) * 10, 'HTTP 503')).flat(),
  ]);
  assert.equal(r.outLines().at(-1), L('readyz: HTTP 503, 300 s'));
  assert.equal(r.fetches().filter((e) => e.url === U.rz).length, 30);
});

test('C61/C65 rounds case 5: 29 rounds IN_PROGRESS then COMPLETED with /readyz 200 at 300 s passes, polls 30', async () => {
  const m = await load();
  const service = [svc('COMPLETED'), ...times(29, () => svc('IN_PROGRESS')), svc('COMPLETED')];
  const r = await expectPass(m, { service, readyz: [rzUp()] }, [
    ...preLog(),
    ...Array.from({ length: 29 }, (_, i) => round('IN_PROGRESS', (i + 1) * 10)).flat(),
    ...round('COMPLETED', 300, 'HTTP 200'),
    ...passTail(true),
  ]);
  assert.ok(r.outLines().includes(L('readyz: HTTP 200, 300 s')));
  const h = makeDeps({ service: service.slice(1), readyz: [rzUp()] });
  assert.deepEqual(await m.waitForRestart(waitConfig(m), IMAGE, h.deps), { ok: true, polls: 30, inProgressSeen: true });
});

test('C61/C62/C65 rounds case 6: the limit is measured by the clock: 60 s per sleep fails restart (timeout) at round 5', async () => {
  const m = await load();
  await expectFail(m, { service: [svc('COMPLETED'), svc('IN_PROGRESS')], advance: () => 60000 }, 'restart', 'timeout', [
    ...preLog(),
    ...[60, 120, 180, 240, 300].flatMap((s) => round('IN_PROGRESS', s)),
  ]);
});

test('C61/C65 rounds case 7: FAILED at round 2 prints its line and fails restart (FAILED), with no /readyz request', async () => {
  const m = await load();
  await expectFail(m, { service: [svc('COMPLETED'), svc('IN_PROGRESS'), svc('FAILED')] }, 'restart', 'FAILED', [
    ...preLog(),
    ...round('IN_PROGRESS', 10),
    ...round('FAILED', 20),
  ]);
});

test('C61/C65 rounds case 8: an unknown status fails restart (status), with no line for that round and no /readyz request', async () => {
  const m = await load();
  await expectFail(m, { service: [svc('COMPLETED'), svc('zzmark-status-18')] }, 'restart', 'status', [...preLog(), S(), F('GET', U.svc)]);
});

for (const [label, spec, detail] of [
  ['HTTP 500', res(500, ERR_BODY), 'HTTP 500'],
  ['a rejecting fetch', rej(new TypeError('zzmark-fetch-75 at zzmark-origin-6.example')), 'network'],
  ['a body that is not JSON', svcText('zzmark-not-json {'), 'body'],
  ['a missing imagePath', svcWith((b) => delete b.data.deployment.external.imagePath), 'body'],
  ['a missing status', svcWith((b) => delete b.data.status.deployment.status), 'body'],
  ['a status that is not a string', svcWith((b) => (b.data.status.deployment.status = 3)), 'body'],
  ['data.status as an array', svcWith((b) => (b.data.status = [])), 'body'],
  ['a changed image, COMPLETED', svc('COMPLETED', 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + 'b'.repeat(64)), 'image'],
]) {
  test(`C61/C65 rounds case 9: ${label} in round 1 fails restart-poll (${detail}), with no line for that round`, async () => {
    const m = await load();
    await expectFail(m, { service: [svc('COMPLETED'), spec] }, 'restart-poll', detail, [...preLog(), S(), F('GET', U.svc)]);
  });
}

for (const [label, spec, printed] of [
  ['rejecting with a TimeoutError', rej(new DOMException('zzmark-timeout-69', 'TimeoutError')), 'no answer'],
  ['rejecting with a TypeError', rej(new TypeError('zzmark-fetch-70')), 'no answer'],
  ['throwing synchronously', thr(new Error('zzmark-throw-76')), 'no answer'],
  ['resolving to null', raw(null), 'no answer'],
  ['resolving to {}', raw({}), 'no answer'],
  ["answering status '200'", res('200', READYZ_UP_BODY), 'no answer'],
  ['answering status 0', res(0, READYZ_UP_BODY), 'no answer'],
  ['answering status 600', res(600, READYZ_UP_BODY), 'no answer'],
  ['answering 204', res(204, READYZ_UP_BODY), 'HTTP 204'],
  ['answering 301', res(301, READYZ_DOWN_BODY), 'HTTP 301'],
  ['answering 404', res(404, READYZ_DOWN_BODY), 'HTTP 404'],
]) {
  test(`C61/C63/C65 rounds case 10: a /readyz ${label} prints readyz: ${printed} and does not pass; the next round does`, async () => {
    const m = await load();
    await expectPass(m, { service: [svc('COMPLETED')], readyz: [spec, rzUp()] }, [
      ...preLog(),
      ...round('COMPLETED', 10, printed),
      ...round('COMPLETED', 20, 'HTTP 200'),
      ...passTail(false),
    ]);
  });
}

test('C61/C62/C65 rounds case 11: COMPLETED with /readyz 503, then IN_PROGRESS, then COMPLETED with 200 passes, seen in progress: yes', async () => {
  const m = await load();
  await expectPass(m, { service: [svc('COMPLETED'), svc('COMPLETED'), svc('IN_PROGRESS'), svc('COMPLETED')], readyz: [rzDown(), rzUp()] }, [
    ...preLog(),
    ...round('COMPLETED', 10, 'HTTP 503'),
    ...round('IN_PROGRESS', 20),
    ...round('COMPLETED', 30, 'HTTP 200'),
    ...passTail(true),
  ]);
});

// --- TASK-64.2 (P3, P5, P6 T1 to T6). Waiting and paused restart rounds --------------------------------

const OTHER_ROUND_IMAGE = 'ghcr.io/zzmark-owner-5/media-mcp@sha256:' + 'b'.repeat(64);
// Round answers built on firstReadSpec, each with fresh markers: S2 and S1 hold an extra key in data.status.
const roundS2 = (imagePath = IMAGE) => firstReadSpec(1, { note: 'zzmark-round-650' }, (b) => (b.data.deployment.external.imagePath = imagePath));
const roundS1 = (imagePath = IMAGE) => firstReadSpec(0, { note: 'zzmark-round-651' }, (b) => (b.data.deployment.external.imagePath = imagePath));
const roundS3 = () => firstReadSpec(0, { deployment: { status: 'PENDING', reason: 'zzmark-round-652', lastTransitionTime: 'zzmark-round-653' } });
const roundDone = (instances, edit) =>
  firstReadSpec(instances, { deployment: { status: 'COMPLETED', reason: 'zzmark-round-654', lastTransitionTime: 'zzmark-round-655' } }, edit);
// A round read waiting or paused: its line, and no /readyz request.
const wordRound = (word, s) => [S(), F('GET', U.svc), O(`rollout: ${word}, ${s} s`)];

test('TASK-64.2 P3/P6 T1: S2, then COMPLETED with /readyz 200, prints rollout: waiting, 10 s and passes, seen in progress: yes', async () => {
  const m = await load();
  const rounds = [roundS2(), svc('COMPLETED')];
  const r = await expectPass(m, { service: [svc('COMPLETED'), ...rounds], readyz: [rzUp()] }, [
    ...preLog(),
    ...wordRound('waiting', 10),
    ...round('COMPLETED', 20, 'HTTP 200'),
    ...passTail(true),
  ]);
  assert.equal(r.fetches().filter((e) => e.url === U.rz).length, 1);
  const h = makeDeps({ service: rounds, readyz: [rzUp()] });
  assert.deepEqual(await m.waitForRestart(waitConfig(m), IMAGE, h.deps), { ok: true, polls: 2, inProgressSeen: true });
});

for (const [name, make] of [
  ['T2: S3', roundS3],
  ['T3: COMPLETED with instances 0', () => roundDone(0)],
]) {
  test(`TASK-64.2 P3/P6 ${name}, then COMPLETED with /readyz 200, prints rollout: paused, 10 s and passes, seen in progress: no`, async () => {
    const m = await load();
    const rounds = [make(), svc('COMPLETED')];
    const r = await expectPass(m, { service: [svc('COMPLETED'), ...rounds], readyz: [rzUp()] }, [
      ...preLog(),
      ...wordRound('paused', 10),
      ...round('COMPLETED', 20, 'HTTP 200'),
      ...passTail(false),
    ]);
    assert.equal(r.fetches().filter((e) => e.url === U.rz).length, 1);
    const h = makeDeps({ service: rounds, readyz: [rzUp()] });
    assert.deepEqual(await m.waitForRestart(waitConfig(m), IMAGE, h.deps), { ok: true, polls: 2, inProgressSeen: false });
  });
}

test('TASK-64.2 P1/P3/P6 T4: S2 on every round makes 30 rounds, rollout: waiting from 10 s to 300 s, and fails restart (timeout)', async () => {
  const m = await load();
  const r = await expectFail(m, { service: [svc('COMPLETED'), roundS2()] }, 'restart', 'timeout', [
    ...preLog(),
    ...Array.from({ length: 30 }, (_, i) => wordRound('waiting', (i + 1) * 10)).flat(),
  ]);
  assert.equal(r.outLines().at(-1), L('rollout: waiting, 300 s'));
  assert.ok(!r.fetches().some((e) => e.url === U.rz), 'a /readyz request was made');
});

for (const [name, spec] of [
  ['instances deleted', () => roundDone(1, (b) => delete b.data.deployment.instances)],
  ['instances -1', () => roundDone(-1)],
  ['instances 1.5', () => roundDone(1.5)],
]) {
  test(`TASK-64.2 P3/P6 T5: a round COMPLETED with ${name} fails restart-poll (body), with no line for the round and no /readyz`, async () => {
    const m = await load();
    await expectFail(m, { service: [svc('COMPLETED'), spec()], readyz: [rzUp()] }, 'restart-poll', 'body', [...preLog(), S(), F('GET', U.svc)]);
  });
}

for (const [name, spec] of [
  ['S2 (waiting)', () => roundS2(OTHER_ROUND_IMAGE)],
  ['S1 (paused)', () => roundS1(OTHER_ROUND_IMAGE)],
]) {
  test(`TASK-64.2 P3/P6 T6: a round ${name} with another image fails restart-poll (image), with no line for the round and no /readyz`, async () => {
    const m = await load();
    await expectFail(m, { service: [svc('COMPLETED'), spec()], readyz: [rzUp()] }, 'restart-poll', 'image', [...preLog(), S(), F('GET', U.svc)]);
  });
}

// --- TASK-64 edge (Harden). What the T cases leave open in the restart poll ----------------------------

test('TASK-64 edge: image before status (P4): a round with an unknown status and another image fails restart-poll (image), not restart (status)', async () => {
  const m = await load();
  await expectFail(m, { service: [svc('COMPLETED'), svc('zzmark-status-660', OTHER_ROUND_IMAGE)], readyz: [rzUp()] }, 'restart-poll', 'image', [
    ...preLog(),
    S(),
    F('GET', U.svc),
  ]);
});

test('TASK-64 edge: paused on every round is bounded by the clock: 60 s per sleep fails restart (timeout) at round 5, with no /readyz', async () => {
  const m = await load();
  const r = await expectFail(m, { service: [svc('COMPLETED'), roundDone(0)], readyz: [rzUp()], advance: () => 60000 }, 'restart', 'timeout', [
    ...preLog(),
    ...[60, 120, 180, 240, 300].flatMap((s) => wordRound('paused', s)),
  ]);
  assert.ok(!r.fetches().some((e) => e.url === U.rz), 'a /readyz request was made');
});

for (const [label, make] of [
  ['NaN always (at t0)', () => () => NaN],
  ['finite at first, then NaN (at a round)', () => {
    let n = 0;
    return () => (n++ === 0 ? T0 : NaN);
  }],
]) {
  test(`C58/C65 rounds case 12: now ${label} fails error, and waitForRestart resolves to error without rejecting`, async () => {
    const m = await load();
    const h = makeDeps({ now: make() });
    const result = await m.restart({ ...ENV }, h.deps);
    assert.deepEqual(result, ERROR);
    assert.deepEqual(h.errLines(), [L('failed: error')]);
    assert.equal(h.log.at(-1).type, 'err', 'nothing comes after the failure line');
    assert.ok(!h.outLines().includes(L('restart passed')));
    assertNoLeak([...h.outLines(), ...h.errLines()], result);
    assert.equal(await m.main(['restart'], { ...ENV }, makeDeps({ now: make() }).deps), 1);
    const w = makeDeps({ service: [svc('COMPLETED')], readyz: [rzUp()], now: make() });
    assert.deepEqual(await m.waitForRestart(waitConfig(m), IMAGE, w.deps), ERROR);
    assert.deepEqual(w.errLines(), [], 'waitForRestart printed a failure line (A2)');
  });
}

test('C58: waitForRestart resolves to restart (timeout) and prints no failure line (A2)', async () => {
  const m = await load();
  const h = makeDeps({ service: [svc('IN_PROGRESS')] });
  assert.deepEqual(await m.waitForRestart(waitConfig(m), IMAGE, h.deps), TIMEOUT);
  assert.deepEqual(h.errLines(), []);
  assert.equal(h.fetches().length, 30);
});

// --- C50 / C57 / C65. Config ---------------------------------------------------------------------

test('C59/C65 config: each required name missing, and an invalid NORTHFLANK_API_URL, fail config (<NAME>) with no call', async () => {
  const m = await load();
  for (const name of ['NORTHFLANK_API_TOKEN', 'NORTHFLANK_PROJECT_ID', 'NORTHFLANK_SERVICE_ID', 'SERVICE_PUBLIC_ORIGIN']) {
    await expectConfigFailure(m, envWith({ [name]: UNSET }), name);
  }
  await expectConfigFailure(m, envWith({ NORTHFLANK_API_URL: 'http://zzmark-origin-6.example/v1' }), 'NORTHFLANK_API_URL');
});

test("C50/C65 config: each of C50's refused origins fails config (SERVICE_PUBLIC_ORIGIN) with no call", async () => {
  const m = await load();
  for (const [origin, allowance] of [
    [''],
    ['zzmark-public-54.example'],
    ['http://zzmark-public-54.example'],
    ['https://zzmark-public-54.example/'],
    ['https://zzmark-public-54.example/readyz'],
    ['https://zzmark-public-54.example?x=1'],
    ['https://zzmark-public-54.example#x'],
    ['https://zzmark:pw@zzmark-public-54.example'],
    ['https://zzmark-public-54.example:'],
    ['https://zzmark-public-54.example:0'],
    ['https://zzmark-public-54.example:65536'],
    ['https://zzmark-public-54.example:08443'],
    ['https://-zzmark.example'],
    ['https://zzmark-.example'],
    ['https://zzmark..example'],
    ['https://zzmark-public-54.example.'],
    ['HTTPS://zzmark-public-54.example'],
    [' https://zzmark-public-54.example'],
    ['https://zzmark-public-54.example\n'],
    ['https://[::1]:8443'],
    [54],
    ['http://127.0.0.1:8080', UNSET],
    ['http://localhost:8080', '1'],
    ['http://127.0.0.1', '1'],
    ['http://127.0.0.1:8080/', '1'],
    ['http://127.0.0.1:65536', '1'],
  ]) {
    await expectConfigFailure(m, envWith({ SERVICE_PUBLIC_ORIGIN: origin, [ALLOWANCE]: allowance ?? UNSET }), 'SERVICE_PUBLIC_ORIGIN');
  }
});

test('C50/C65 config: the first failing name wins: an invalid token with an invalid origin fails config (NORTHFLANK_API_TOKEN)', async () => {
  const m = await load();
  await expectConfigFailure(m, envWith({ NORTHFLANK_API_TOKEN: '', SERVICE_PUBLIC_ORIGIN: 'zzmark' }), 'NORTHFLANK_API_TOKEN');
});

test('C57/C65 config: a loopback origin with the allowance 1 is accepted, and every /readyz request goes to it', async () => {
  const m = await load();
  const urls = urlsFor(BASE, 'http://127.0.0.1:8080');
  const r = await expectPass(m, { env: envWith({ SERVICE_PUBLIC_ORIGIN: 'http://127.0.0.1:8080', [ALLOWANCE]: '1' }), urls }, [
    ...preLog({ urls }),
    ...round('IN_PROGRESS', 10, undefined, urls),
    ...round('COMPLETED', 20, 'HTTP 503', urls),
    ...round('COMPLETED', 30, 'HTTP 200', urls),
    ...passTail(true),
  ]);
  const rz = r.fetches().filter((e) => !e.url.startsWith(BASE));
  assert.ok(rz.length > 0 && rz.every((e) => e.url === 'http://127.0.0.1:8080/readyz'));
});

test("C57/C65 config: with the allowance '', '0', 'true', ' 1' or '1\\n', a loopback origin fails config (SERVICE_PUBLIC_ORIGIN)", async () => {
  const m = await load();
  for (const allowance of ['', '0', 'true', ' 1', '1\n']) {
    await expectConfigFailure(m, envWith({ SERVICE_PUBLIC_ORIGIN: 'http://127.0.0.1:8080', [ALLOWANCE]: allowance }), 'SERVICE_PUBLIC_ORIGIN');
  }
});

test('C59/C65 config: with NORTHFLANK_API_URL unset every Northflank URL starts with https://api.northflank.com/v1/projects/', async () => {
  const m = await load();
  const urls = urlsFor(DEFAULT_BASE);
  const r = await expectPass(m, { env: envWith({ NORTHFLANK_API_URL: UNSET }), urls }, [
    ...preLog({ urls }),
    ...round('IN_PROGRESS', 10, undefined, urls),
    ...round('COMPLETED', 20, 'HTTP 503', urls),
    ...round('COMPLETED', 30, 'HTTP 200', urls),
    ...passTail(true),
  ]);
  for (const e of r.fetches().filter((x) => x.url !== U.rz)) assert.ok(e.url.startsWith(DEFAULT_BASE + '/projects/'), 'a Northflank URL off the default base');
});

// --- C59 step 1 / C65. Deps (A1, A11) ---------------------------------------------------------------

for (const member of ['fetch', 'now', 'sleep', 'out', 'err']) {
  for (const [label, value] of [
    ['missing', UNSET],
    ['not a function', 'zzmark-not-a-function'],
  ]) {
    test(`C59/C65 deps: ${member} ${label} fails error before any env read and any call`, async () => {
      const m = await load();
      const h = makeDeps();
      const deps = { ...h.deps };
      if (value === UNSET) delete deps[member];
      else deps[member] = value;
      const e = recordingEnv(ENV);
      assert.deepEqual(await m.restart(e.env, deps), ERROR);
      assert.deepEqual(e.keys, [], 'an env key was read');
      assert.deepEqual(h.fetches(), []);
      assert.deepEqual(h.sleeps(), []);
      assert.deepEqual(h.outLines(), []);
      assert.deepEqual(h.errLines(), member === 'err' ? [] : [L('failed: error')]);
      assert.equal(await m.main(['restart'], { ...ENV }, deps), 1);
    });
  }
}

// --- C57 / C65. main --------------------------------------------------------------------------------

test("C57/C65 main: main(['restart', 'x']) and main(['operate']) fail usage; main(['restart']) resolves to 0 on the reference", async () => {
  const m = await load();
  assert.equal(await m.main(['restart'], { ...ENV }, makeDeps().deps), 0);
  for (const argv of [['restart', 'x'], ['operate']]) {
    const e = recordingEnv(ENV);
    const h = makeDeps();
    assert.equal(await m.main(argv, e.env, h.deps), 1);
    assert.deepEqual(e.keys, [], `${JSON.stringify(argv)} read the env`);
    assert.deepEqual(h.fetches(), []);
    assert.deepEqual(h.outLines(), []);
    assert.deepEqual(h.errLines(), [L('failed: usage; service not changed')]);
  }
});

// --- C65. The command line ---------------------------------------------------------------------------

const baseEnv = () => {
  const env = {};
  for (const name of ['PATH', 'Path', 'SystemRoot', 'SYSTEMROOT', 'TEMP', 'TMP']) {
    if (process.env[name] !== undefined) env[name] = process.env[name];
  }
  return env;
};

// Runs the script in a child process with a built-from-scratch env.
const runNode = (args, env = {}) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath, ...args], { env: { ...baseEnv(), ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => (stdout += chunk));
    child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
    const timer = setTimeout(() => child.kill('SIGKILL'), 35_000);
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });

// A node:http server on 127.0.0.1 standing for both the API and the origin.
const withServer = async (restartStatus, fn) => {
  const requests = [];
  const server = createServer((req, res) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      requests.push({ method: req.method, url: req.url, authorization: req.headers.authorization, body });
      let status = 404;
      let text = '{"message":"zzmark-error-71 no such route"}';
      if (req.method === 'GET' && req.url === SERVICE_PATH) [status, text] = [200, JSON.stringify(serviceBody('COMPLETED'))];
      else if (req.method === 'POST' && req.url === RESTART_PATH) [status, text] = [restartStatus, restartStatus === 200 ? RESTART_BODY : ERR_BODY];
      else if (req.method === 'GET' && req.url === '/readyz') [status, text] = [200, READYZ_UP_BODY];
      res.writeHead(status, { 'content-type': 'application/json', 'x-zzmark': 'zzmark-header-77' });
      res.end(text);
    });
  });
  server.keepAliveTimeout = 500;
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    return await fn(`http://127.0.0.1:${server.address().port}`, requests);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
};

const cliEnv = (origin) => ({
  NORTHFLANK_API_TOKEN: 'zzmark-token-1',
  NORTHFLANK_PROJECT_ID: 'zzmark-project-2',
  NORTHFLANK_SERVICE_ID: 'zzmark-service-3',
  NORTHFLANK_API_URL: origin,
  SERVICE_PUBLIC_ORIGIN: origin,
  [ALLOWANCE]: '1',
});

test('C65 command line 1: restart with only PATH set exits 1 with the NORTHFLANK_API_TOKEN config line', async () => {
  await load();
  const { code, stdout, stderr } = await runNode(['restart']);
  assert.equal(code, 1);
  assert.equal(stdout, '');
  assert.equal(stderr, 'northflank-deploy: failed: config (NORTHFLANK_API_TOKEN); service not changed\n');
});

test('C65 command line 2: restart against a loopback server passes after one round', { timeout: 40_000 }, async () => {
  await load();
  await withServer(200, async (origin, requests) => {
    const { code, stdout, stderr } = await runNode(['restart'], cliEnv(origin));
    assert.equal(stderr, '');
    assert.equal(code, 0);
    const lines = stdout.split('\n');
    assert.equal(lines.pop(), '', 'stdout ends with a newline');
    assert.equal(lines.length, 7, stdout);
    assert.equal(lines[0], L('read service: HTTP 200, deployment COMPLETED'));
    assert.equal(lines[1], L('service restart: HTTP 200'));
    assert.match(lines[2], /^northflank-deploy: rollout: COMPLETED, \d+ s$/);
    assert.match(lines[3], /^northflank-deploy: readyz: HTTP 200, \d+ s$/);
    assert.equal(lines[4], L('readyz ready'));
    assert.equal(lines[5], L('rollout seen in progress: no'));
    assert.equal(lines[6], L('restart passed'));
    assert.doesNotMatch(stdout + stderr, /zzmark/i);
    assert.deepEqual(requests, [
      { method: 'GET', url: SERVICE_PATH, authorization: 'Bearer zzmark-token-1', body: '' },
      { method: 'POST', url: RESTART_PATH, authorization: 'Bearer zzmark-token-1', body: '' },
      { method: 'GET', url: SERVICE_PATH, authorization: 'Bearer zzmark-token-1', body: '' },
      { method: 'GET', url: '/readyz', authorization: undefined, body: '' },
    ]);
  });
});

test('C65 command line 3: restart against a server answering the restart 500 exits 1, with no request after the POST', { timeout: 40_000 }, async () => {
  await load();
  await withServer(500, async (origin, requests) => {
    const { code, stdout, stderr } = await runNode(['restart'], cliEnv(origin));
    assert.equal(code, 1);
    assert.equal(stderr, 'northflank-deploy: failed: service-restart (HTTP 500); service may have changed\n');
    assert.doesNotMatch(stdout + stderr, /zzmark/i);
    assert.deepEqual(
      requests.map((r) => [r.method, r.url]),
      [
        ['GET', SERVICE_PATH],
        ['POST', RESTART_PATH],
      ],
    );
  });
});
