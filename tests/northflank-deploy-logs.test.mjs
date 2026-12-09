import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Tests for TASK-24.8 (scripts/northflank-deploy.mjs, mode logs), written from its Task Contract, clauses
// C67 to C77: logs waits 15 minutes from its own start, walks the runtime log pages forward from LOGS_SINCE
// to the end of the wait without counting a line twice, reads the memory over the same window, prints only
// counts, times and the peak memory, appends the same to the step summary, and ends passed (0), errors
// found (2) or watch could not run (1). The harness is this file's own (C77): a recording mock fetch whose
// answers are recording proxies, an injected clock, a recording env and a recording appendFile. No test
// reaches the network: the command-line tests stop at the config.

const scriptPath = fileURLToPath(new URL('../scripts/northflank-deploy.mjs', import.meta.url));
const scriptUrl = pathToFileURL(scriptPath).href;
// Imported inside each test, so a missing mode fails every test on its own.
const load = () => import(scriptUrl);

// --- C77's reference env ---------------------------------------------------------------------------

const UNSET = Symbol('unset');
const T0 = 1800000000000; // 2027-01-15T08:00:00.000Z
const SINCE_MS = 1799996400000; // 2027-01-15T07:00:00.000Z
const END_MS = T0 + 900000; // 2027-01-15T08:15:00.000Z
const S_ISO = '2027-01-15T07:00:00.000Z';
const E_ISO = '2027-01-15T08:15:00.000Z';
const BASE = 'https://zzmark-origin-6.example/v1';
const DEFAULT_BASE = 'https://api.northflank.com/v1';
const SVC = '/projects/zzmark-project-2/services/zzmark-service-3';
const SUMMARY_PATH = '/tmp/zzmark-summary-79.md';

const ENV = Object.freeze({
  NORTHFLANK_API_TOKEN: 'zzmark-token-1',
  NORTHFLANK_PROJECT_ID: 'zzmark-project-2',
  NORTHFLANK_SERVICE_ID: 'zzmark-service-3',
  NORTHFLANK_API_URL: BASE,
  LOGS_SINCE: '2027-01-15T07:00:00Z',
  // Read, but a marker that must never be printed or written.
  GITHUB_STEP_SUMMARY: SUMMARY_PATH,
  // Never read: markers.
  NORTHFLANK_JOB_ID: 'zzmark-job-4',
  SERVICE_PUBLIC_ORIGIN: 'https://zzmark-public-54.example',
  DEPLOY_IMAGE: 'ghcr.io/zzmark-owner-5/media-mcp',
  GH_TOKEN: 'zzmark-gh-49',
  SMOKE_MCP_TOKEN: 'zzmark-smoke-21',
  SUMMARY_MODE: 'zzmark-summary-30',
});
const READABLE = ['NORTHFLANK_API_TOKEN', 'NORTHFLANK_PROJECT_ID', 'NORTHFLANK_SERVICE_ID', 'LOGS_SINCE', 'NORTHFLANK_API_URL', 'GITHUB_STEP_SUMMARY'];
const envWith = (changes = {}) => {
  const env = { ...ENV };
  for (const [key, value] of Object.entries(changes)) {
    if (value === UNSET) delete env[key];
    else env[key] = value;
  }
  return env;
};

// An env Proxy recording every key asked for.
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

// --- Times and URLs -----------------------------------------------------------------------------------

const iso = (ms) => new Date(ms).toISOString();
// A time on 2027-01-15, in ms.
const at = (h, min, s = 0, ms = 0) => Date.UTC(2027, 0, 15, h, min, s, ms);
const logsUrl = (startMs = SINCE_MS, base = BASE, endMs = END_MS) =>
  `${base}${SVC}/logs?type=runtime&startTime=${encodeURIComponent(iso(startMs))}&endTime=${encodeURIComponent(iso(endMs))}&lineLimit=1000&direction=forward`;
const metricsUrl = (sinceMs = SINCE_MS, base = BASE, endMs = END_MS) =>
  `${base}${SVC}/metrics?queryType=range&metricTypes=memory&startTime=${encodeURIComponent(iso(sinceMs))}&endTime=${encodeURIComponent(iso(endMs))}`;

// --- C77's reference answers --------------------------------------------------------------------------

let lineCount = 0;
// line(ts, json, containerId): a log entry whose log is the JSON, carrying a marker msg.
const line = (ts, json, containerId = 'zzmark-container-73') => ({
  ts,
  containerId,
  log: JSON.stringify({ msg: `zzmark-line-71 ${++lineCount}`, ...json }),
});
// An entry whose log text is given whole.
const rawLine = (ts, log, containerId = 'zzmark-container-73') => ({ ts, containerId, log });
const pageText = (entries) => JSON.stringify({ data: entries, note: 'zzmark-logs-74' });

const REF_LINES = () => [
  line('2027-01-15T07:10:00Z', { level: 30 }),
  rawLine('2027-01-15T07:11:00Z', `stdout F ${JSON.stringify({ level: 40, msg: `zzmark-line-71 ${++lineCount}` })}`),
  line('2027-01-15T07:12:00Z', { level: 'info' }),
];
const ERR_TS_1 = '2027-01-15T07:30:00.123456789Z';
const ERR_TS_2 = '2027-01-15T07:31:00Z';
const ERR_LINES = () => [
  line(ERR_TS_1, { level: 50, msg: 'zzmark-line-72 database gone' }),
  rawLine(ERR_TS_2, `stderr F ${JSON.stringify({ level: 'fatal', msg: 'zzmark-line-72 out of memory' })}`),
];
const METRICS = {
  data: {
    memory: {
      metricInfo: { metricUnit: 'pct' },
      values: [{ data: [{ value: 12.5, ts: 'zzmark-ts-75' }, { value: 37.4, ts: 1 }] }, { data: [{ value: 20, ts: 2 }] }],
    },
  },
};
const ERR_BODY = '{"message":"zzmark-error-66"}';

// Answer specs. A spec becomes a recording proxy unless it rejects, throws or is raw.
const res = (status, text = ERR_BODY) => ({ status, text });
const page = (entries) => res(200, pageText(entries));
const metrics = (body = METRICS) => res(200, typeof body === 'string' ? body : JSON.stringify(body));
const rej = (error) => ({ reject: error });
const thr = (error) => ({ throwSync: error });
const REF_PAGE = () => page(REF_LINES());
const ERRORS_PAGE = () => page([...REF_LINES(), ...ERR_LINES()]);
// The page that ends a walk: a short page is no end, so each walk ends on a GET that brings no new line.
const END_PAGE = () => page([]);
const REF_PAGES = () => [REF_PAGE(), END_PAGE()];
const ERRORS_PAGES = () => [ERRORS_PAGE(), END_PAGE()];

// Every answer: every property read is recorded, besides status and then; text() calls are counted.
const recordingAnswer = (spec, record) => {
  const text = spec.text;
  const target = {
    body: 'zzmark-body-81',
    headers: { get: () => 'zzmark-header-82', marker: 'zzmark-header-82' },
    text: async () => {
      record.textCalls += 1;
      return text;
    },
    json: async () => ({ marker: 'zzmark-json-83' }),
    arrayBuffer: async () => new TextEncoder().encode(text).buffer,
    blob: async () => text,
    formData: async () => text,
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

// C77's mock deps: one ordered log for fetch, sleep, appendFile, out and err. The log pages are given in
// sequence (a GET past the list gets a 404); the metrics URL gets `metrics`. The C10 clock, a variant
// `advance`, or a `now` factory. appendFile records and resolves, or rejects, throws, or resolves to a value.
const makeDeps = ({ pages = REF_PAGES(),metricsAnswer = metrics(), base = BASE, advance = (ms) => ms, makeNow, append = 'ok' } = {}) => {
  const log = [];
  const answers = [];
  const state = { t: T0, runaway: false, pageIndex: 0 };
  const fetch = (url, init) => {
    const entry = { type: 'fetch', method: init?.method, url: String(url), init };
    log.push(entry);
    if (log.filter((e) => e.type === 'fetch').length > 60) {
      state.runaway = true;
      throw new Error('more than 60 requests');
    }
    let spec;
    let kind;
    if (entry.url.startsWith(`${base}${SVC}/logs?`)) {
      [spec, kind] = [pages[state.pageIndex] ?? res(404, '{"message":"zzmark-error-71 no more pages"}'), 'logs'];
      state.pageIndex += 1;
    } else if (entry.url.startsWith(`${base}${SVC}/metrics?`)) [spec, kind] = [metricsAnswer, 'metrics'];
    else [spec, kind] = [res(404, '{"message":"zzmark-error-71 no such route"}'), 'other'];
    if (spec.throwSync) throw spec.throwSync;
    return new Promise((resolve) => setImmediate(resolve)).then(() => {
      if (spec.reject) throw spec.reject;
      const record = { kind, status: spec.status, reads: [], textCalls: 0 };
      answers.push(record);
      return recordingAnswer(spec, record);
    });
  };
  const appendFile = (path, text) => {
    log.push({ type: 'append', path, text });
    if (append === 'throw') throw new Error('zzmark-append-80 thrown');
    if (append === 'reject') return Promise.reject(new Error('zzmark-append-80 rejected'));
    if (append === 'value') return Promise.resolve('zzmark-append-81 value');
    return Promise.resolve();
  };
  const deps = {
    fetch,
    now: makeNow ? makeNow() : () => state.t,
    sleep: async (ms) => {
      log.push({ type: 'sleep', ms });
      state.t += advance(ms);
    },
    appendFile,
    out: (text) => log.push({ type: 'out', line: text }),
    err: (text) => log.push({ type: 'err', line: text }),
  };
  return {
    deps,
    log,
    answers,
    state,
    fetches: () => log.filter((e) => e.type === 'fetch'),
    sleeps: () => log.filter((e) => e.type === 'sleep').map((e) => e.ms),
    appends: () => log.filter((e) => e.type === 'append'),
    outLines: () => log.filter((e) => e.type === 'out').map((e) => e.line),
    errLines: () => log.filter((e) => e.type === 'err').map((e) => e.line),
  };
};

// --- C74's lines and C76's step summary -------------------------------------------------------------

const L = (text) => 'northflank-deploy: ' + text;
const failLine = (step, detail) => {
  if (step === 'error') return L('failed: error');
  if (step === 'logs') return L(`failed: logs (${detail})`);
  return L(`failed: ${step} (${detail}); watch could not run`);
};
const NOTICE_PATH = L('step summary not written: GITHUB_STEP_SUMMARY');
const NOTICE_APPEND = L('step summary not written: append');
const WINDOW_LINE = L(`watch window: ${S_ISO} to ${E_ISO}`);

const PASSED = { ok: true, step: null, detail: null, ending: 'passed', summaryWritten: true };
const ERRORS_FOUND = { ok: false, step: 'logs', detail: 'errors found', ending: 'errors found', summaryWritten: true };
const couldNotRun = (step, detail, summaryWritten = true) => ({ ok: false, step, detail, ending: 'watch could not run', summaryWritten });
const ERROR = couldNotRun('error', null, false);

// The step summary's text: the lines that apply, joined with \n, ending with \n.
const summaryText = ({ window = [S_ISO, E_ISO], pages, lines, outside, points, errors, peak, ending }) => {
  const out = ['## Log watch', ''];
  if (window) out.push(`- Window: \`${window[0]}\` to \`${window[1]}\``);
  if (pages !== undefined) out.push(`- Log pages read: ${pages}, lines: ${lines}`);
  if (outside !== undefined) out.push(`- Lines outside window: ${outside}`);
  if (points !== undefined) out.push(`- Memory points read: ${points}`);
  if (errors !== undefined) {
    out.push(`- Error lines: ${errors.length}`);
    for (const ts of errors) out.push(`- Error line at: \`${ts}\``);
  }
  if (peak !== undefined) out.push(`- Peak memory: ${peak} %`);
  out.push(`- Ending: ${ending}`);
  return out.join('\n') + '\n';
};

const F = (url) => ({ type: 'fetch', method: 'GET', url });
const O = (text) => ({ type: 'out', line: L(text) });
const S = (ms = 900000) => ({ type: 'sleep', ms });
const A = (text) => ({ type: 'append', path: SUMMARY_PATH, text });
const ERR = (text) => ({ type: 'err', line: text });
const shape = (log) => log.map(({ type, method, url, ms, line: text, path, text: appended }) => ({ type, method, url, ms, line: text, path, text: appended }));
const assertLog = (h, entries) => assert.deepEqual(shape(h.log), shape(entries));
const RESULT_LINE = /^northflank-deploy: (error lines|error line at|peak memory)/;

// C74 and C76: every line has the prefix and no newline; nothing printed, appended or returned holds a
// marker or a URL; the appended path is checked by equality only.
const assertNoLeak = (h, ...values) => {
  for (const text of [...h.outLines(), ...h.errLines()]) {
    assert.equal(typeof text, 'string');
    assert.ok(text.startsWith('northflank-deploy: '), `line without the prefix: ${JSON.stringify(text)}`);
    assert.ok(!text.includes('\n'), 'a line holds a newline');
    assert.doesNotMatch(text, /zzmark/i, `a line leaks a marker: ${JSON.stringify(text)}`);
    assert.ok(!text.includes('://'), `a line holds a URL: ${JSON.stringify(text)}`);
  }
  for (const a of h.appends()) {
    assert.equal(a.path, SUMMARY_PATH, 'appended to another path');
    assert.equal(typeof a.text, 'string');
    assert.doesNotMatch(a.text, /zzmark/i, `the step summary leaks a marker: ${JSON.stringify(a.text)}`);
    assert.ok(!a.text.includes('://'), 'the step summary holds a URL');
  }
  for (const value of values) assert.doesNotMatch(String(JSON.stringify(value)), /zzmark/i, `a result leaks a marker: ${JSON.stringify(value)}`);
};

// C77: from a 200 answer at most text (called once); from any other answer nothing.
const assertReads = (h) => {
  for (const a of h.answers) {
    if (a.status === 200) {
      assert.deepEqual(
        a.reads.filter((key) => key !== 'text' && key !== 'has text'),
        [],
        `a ${a.kind} answer member other than text was read`,
      );
      assert.ok(a.textCalls <= 1, 'text() was called more than once');
    } else {
      assert.deepEqual(a.reads, [], `a ${a.kind} answer (status ${a.status}) member other than status was read`);
    }
  }
};

// C5 and C77: every request is a GET under the API base with exactly the two headers, no body.
const assertInits = (h, base, token) => {
  for (const e of h.fetches()) {
    assert.equal(e.method, 'GET');
    assert.ok(e.url.startsWith(`${base}${SVC}/`), `a request off the service's API path: ${e.url}`);
    const init = e.init;
    assert.equal(typeof init, 'object');
    assert.equal(init.redirect, 'error');
    assert.ok(init.signal instanceof AbortSignal, 'init.signal is an AbortSignal');
    assert.ok(init.body === undefined || init.body === null, `${e.url} has a body`);
    assert.deepEqual({ ...init.headers }, { Authorization: 'Bearer ' + token, Accept: 'application/json' });
    const keys = Object.keys(init)
      .filter((key) => !(key === 'body' && init.body == null))
      .sort();
    assert.deepEqual(keys, ['headers', 'method', 'redirect', 'signal']);
  }
};

const codeOf = (result) => (result?.ending === 'passed' ? 0 : result?.ending === 'errors found' ? 2 : 1);

// Runs logs(env, deps) and main(['logs'], env, deps) on fresh mocks and recording envs, and checks that
// they agree, that main's code follows the ending (C3), that nothing leaks, what was read from the answers
// and the env, every init, and that appendFile was called at most once (C76, step summary case 7).
const run = async (m, opts = {}) => {
  const values = opts.env ?? ENV;
  const base = opts.base ?? BASE;
  const e1 = recordingEnv(values);
  const h = makeDeps(opts);
  const result = await m.logs(e1.env, h.deps);
  const e2 = recordingEnv(values);
  const h2 = makeDeps(opts);
  const code = await m.main(['logs'], e2.env, h2.deps);
  assert.deepEqual(shape(h2.log), shape(h.log), 'main prints and calls as logs does');
  assert.equal(code, codeOf(result));
  for (const x of [h, h2]) {
    assertNoLeak(x, result, code);
    assertReads(x);
    assert.equal(x.state.runaway, false, 'more than 60 requests');
    assert.ok(x.appends().length <= 1, 'appendFile was called more than once');
  }
  for (const key of [...e1.keys, ...e2.keys]) assert.ok(READABLE.includes(key), `env key ${key} read`);
  assertInits(h, base, typeof values.NORTHFLANK_API_TOKEN === 'string' ? values.NORTHFLANK_API_TOKEN : '');
  return { ...h, result, code, keys: e1.keys };
};

// A read or config failure: the result, exit 1, the one failure line last, the append just before it,
// nothing but those two after the last request, and no result line.
const expectCouldNotRun = async (m, opts, step, detail) => {
  const r = await run(m, opts);
  assert.deepEqual(r.result, couldNotRun(step, detail));
  assert.equal(r.code, 1);
  assert.deepEqual(r.errLines(), [failLine(step, detail)]);
  assert.equal(r.log.at(-1).type, 'err', 'nothing comes after the failure line');
  assert.equal(r.log.at(-2).type, 'append', 'the step summary is appended just before the failure line');
  assert.ok(r.appends()[0].text.endsWith(`- Ending: watch could not run (${step}: ${detail})\n`), r.appends()[0].text);
  assert.ok(!r.outLines().some((text) => RESULT_LINE.test(text)), 'a result line was printed');
  assert.ok(!r.appends()[0].text.includes('- Error lines'), 'the step summary holds a count');
  assert.ok(!r.outLines().includes(L('logs passed')));
  const lastFetch = r.log.findLastIndex((e) => e.type === 'fetch');
  if (lastFetch >= 0) assert.deepEqual(r.log.slice(lastFetch + 1).map((e) => e.type), ['append', 'err'], 'something came after the failing GET');
  return r;
};

const expectReadLogsFailure = async (m, pages, detail) => {
  const r = await expectCouldNotRun(m, { pages }, 'read-logs', detail);
  assert.ok(r.fetches().every((e) => e.url.includes('/logs?')), 'a metrics GET after a read-logs failure');
  return r;
};

const expectConfigFailure = async (m, env, name) => {
  const r = await expectCouldNotRun(m, { env }, 'logs-config', name);
  assert.deepEqual(r.fetches(), []);
  assert.deepEqual(r.sleeps(), []);
  assert.deepEqual(r.outLines(), []);
  assert.equal(r.appends()[0].text, summaryText({ window: null, ending: `watch could not run (logs-config: ${name})` }));
  return r;
};

// --- C68. The exports ------------------------------------------------------------------------------

test('C68: the logs constants and functions are exported', async () => {
  const m = await load();
  assert.equal(m.LOG_WATCH_MS, 900000);
  assert.equal(m.LOG_LINE_LIMIT, 1000);
  assert.equal(m.MAX_LOG_PAGES, 20);
  assert.equal(m.MAX_WAIT_SLEEPS, 10);
  assert.equal(m.ERROR_LEVEL, 50);
  assert.equal(m.MAX_MEMORY_PERCENT, 1000);
  assert.equal(m.REQUEST_TIMEOUT_MS, 30000);
  assert.equal(m.DEFAULT_API_URL, DEFAULT_BASE);
  for (const name of ['readLogsConfig', 'readSummaryPath', 'isErrorLine', 'logs', 'main']) assert.equal(typeof m[name], 'function', name);
});

test('C67 (C12): STEPS ends with logs-config, read-logs, read-metrics and logs, after restart', async () => {
  const m = await load();
  assert.deepEqual(m.STEPS.slice(-5), ['restart', 'logs-config', 'read-logs', 'read-metrics', 'logs']);
});

// --- C77. The reference runs (criteria 1 to 3) ----------------------------------------------------------

const PASS_OUT = [
  WINDOW_LINE,
  L('read logs: HTTP 200, pages 2, lines 3'),
  L('lines outside window: 0'),
  L('read memory: HTTP 200, points 3'),
  L('error lines: 0'),
  L('peak memory: 37.4 %'),
  L('logs passed'),
];
const PASS_TEXT =
  '## Log watch\n\n- Window: `2027-01-15T07:00:00.000Z` to `2027-01-15T08:15:00.000Z`\n- Log pages read: 2, lines: 3\n- Lines outside window: 0\n- Memory points read: 3\n- Error lines: 0\n- Peak memory: 37.4 %\n- Ending: passed\n';
const PASS_LOG = [
  O(`watch window: ${S_ISO} to ${E_ISO}`),
  S(900000),
  F(logsUrl()),
  F(logsUrl(at(7, 12))),
  O('read logs: HTTP 200, pages 2, lines 3'),
  O('lines outside window: 0'),
  F(metricsUrl()),
  O('read memory: HTTP 200, points 3'),
  O('error lines: 0'),
  O('peak memory: 37.4 %'),
  A(PASS_TEXT),
  O('logs passed'),
];

test('C70/C74/C76/C77 reference passed: waits, reads one page and the memory, prints the counts, appends the summary and passes', async () => {
  const m = await load();
  const r = await run(m);
  assert.deepEqual(r.result, PASSED);
  assert.equal(r.code, 0);
  assertLog(r, PASS_LOG);
  assert.deepEqual(r.outLines(), PASS_OUT);
  assert.deepEqual(r.errLines(), []);
  assert.deepEqual(r.sleeps(), [900000]);
  assert.deepEqual(Object.keys(r.deps).sort(), ['appendFile', 'err', 'fetch', 'now', 'out', 'sleep'], 'a deps with only the six members');
  assert.equal(r.appends().length, 1);
  assert.equal(r.appends()[0].path, SUMMARY_PATH);
  assert.equal(r.appends()[0].text, PASS_TEXT);
});

test('C70/C77 reference passed: the exact query URLs of the logs and metrics GETs', async () => {
  const m = await load();
  const r = await run(m);
  assert.deepEqual(
    r.fetches().map((e) => e.url),
    [
      'https://zzmark-origin-6.example/v1/projects/zzmark-project-2/services/zzmark-service-3/logs?type=runtime&startTime=2027-01-15T07%3A00%3A00.000Z&endTime=2027-01-15T08%3A15%3A00.000Z&lineLimit=1000&direction=forward',
      'https://zzmark-origin-6.example/v1/projects/zzmark-project-2/services/zzmark-service-3/logs?type=runtime&startTime=2027-01-15T07%3A12%3A00.000Z&endTime=2027-01-15T08%3A15%3A00.000Z&lineLimit=1000&direction=forward',
      'https://zzmark-origin-6.example/v1/projects/zzmark-project-2/services/zzmark-service-3/metrics?queryType=range&metricTypes=memory&startTime=2027-01-15T07%3A00%3A00.000Z&endTime=2027-01-15T08%3A15%3A00.000Z',
    ],
  );
});

test('C69/C77 reference passed: the env keys read are among the six names, each read at most once', async () => {
  const m = await load();
  const r = await run(m);
  for (const key of READABLE) assert.ok(r.keys.filter((k) => k === key).length <= 1, `${key} read more than once`);
  for (const key of ['NORTHFLANK_API_TOKEN', 'NORTHFLANK_PROJECT_ID', 'NORTHFLANK_SERVICE_ID', 'LOGS_SINCE', 'GITHUB_STEP_SUMMARY']) {
    assert.ok(r.keys.includes(key), `${key} not read`);
  }
});

test('C5/C77 reference passed: each request times out at 30000 ms', async () => {
  const m = await load();
  const original = AbortSignal.timeout;
  const timeouts = [];
  const h = makeDeps();
  AbortSignal.timeout = (ms) => {
    timeouts.push(ms);
    return original.call(AbortSignal, ms);
  };
  try {
    assert.deepEqual(await m.logs({ ...ENV }, h.deps), PASSED);
  } finally {
    AbortSignal.timeout = original;
  }
  assert.deepEqual(timeouts, [30000, 30000, 30000]);
});

const ERRORS_TEXT =
  '## Log watch\n\n- Window: `2027-01-15T07:00:00.000Z` to `2027-01-15T08:15:00.000Z`\n- Log pages read: 2, lines: 5\n- Lines outside window: 0\n- Memory points read: 3\n- Error lines: 2\n- Error line at: `2027-01-15T07:30:00.123456789Z`\n- Error line at: `2027-01-15T07:31:00Z`\n- Peak memory: 37.4 %\n- Ending: errors found\n';
const ERRORS_OUT = [
  WINDOW_LINE,
  L('read logs: HTTP 200, pages 2, lines 5'),
  L('lines outside window: 0'),
  L('read memory: HTTP 200, points 3'),
  L('error lines: 2'),
  L(`error line at ${ERR_TS_1}`),
  L(`error line at ${ERR_TS_2}`),
  L('peak memory: 37.4 %'),
];

test('C70/C74/C75/C76/C77 reference errors found: two error lines, their times, no text, exit 2, the summary before the failure line', async () => {
  const m = await load();
  const r = await run(m, { pages: ERRORS_PAGES() });
  assert.deepEqual(r.result, ERRORS_FOUND);
  assert.equal(r.code, 2);
  assert.deepEqual(r.outLines(), ERRORS_OUT);
  assert.deepEqual(r.errLines(), [L('failed: logs (errors found)')]);
  assert.equal(r.appends().length, 1);
  assert.equal(r.appends()[0].text, ERRORS_TEXT);
  assertLog(r, [
    O(`watch window: ${S_ISO} to ${E_ISO}`),
    S(900000),
    F(logsUrl()),
    F(logsUrl(at(7, 31))),
    ...ERRORS_OUT.slice(1, 3).map((text) => ({ type: 'out', line: text })),
    F(metricsUrl()),
    ...ERRORS_OUT.slice(3).map((text) => ({ type: 'out', line: text })),
    A(ERRORS_TEXT),
    ERR(L('failed: logs (errors found)')),
  ]);
  const all = [...r.outLines(), ...r.errLines(), r.appends()[0].text].join('\n');
  for (const word of ['zzmark-line-71', 'zzmark-line-72', 'database gone', 'out of memory', 'fatal', 'msg']) assert.ok(!all.includes(word), `the output holds ${word}`);
});

test('C70/C76 the append is awaited: the final line comes only after appendFile resolves', async () => {
  const m = await load();
  const h = makeDeps();
  const plain = h.deps.appendFile;
  h.deps.appendFile = (path, text) => {
    const p = plain(path, text);
    return p.then(
      () =>
        new Promise((resolve) =>
          setImmediate(() =>
            setImmediate(() => {
              h.log.push({ type: 'appended' });
              resolve();
            }),
          ),
        ),
    );
  };
  assert.deepEqual(await m.logs({ ...ENV }, h.deps), PASSED);
  assert.deepEqual(
    h.log.slice(-3).map((e) => e.type),
    ['append', 'appended', 'out'],
  );
  assert.equal(h.log.at(-1).line, L('logs passed'));
});

// --- C76. The step summary ---------------------------------------------------------------------------

test('C76 summary 1: errors found survives a missing or invalid GITHUB_STEP_SUMMARY (unset, empty, a newline, 4097 characters)', async () => {
  const m = await load();
  for (const value of [UNSET, '', 'a\nb', 'x'.repeat(4097)]) {
    const r = await run(m, { pages: ERRORS_PAGES(), env: envWith({ GITHUB_STEP_SUMMARY: value }) });
    assert.deepEqual(r.result, { ...ERRORS_FOUND, summaryWritten: false });
    assert.equal(r.code, 2);
    assert.deepEqual(r.appends(), []);
    assert.deepEqual(r.outLines(), ERRORS_OUT);
    assert.deepEqual(r.errLines(), [NOTICE_PATH, L('failed: logs (errors found)')]);
    assert.equal(r.log.at(-1).line, L('failed: logs (errors found)'));
  }
});

test('C76 summary 2: errors found survives an appendFile that rejects or throws synchronously', async () => {
  const m = await load();
  for (const append of ['reject', 'throw']) {
    const r = await run(m, { pages: ERRORS_PAGES(), append });
    assert.deepEqual(r.result, { ...ERRORS_FOUND, summaryWritten: false }, append);
    assert.equal(r.code, 2);
    assert.equal(r.appends().length, 1, 'the append is never retried');
    assert.deepEqual(r.outLines(), ERRORS_OUT);
    assert.deepEqual(r.errLines(), [NOTICE_APPEND, L('failed: logs (errors found)')]);
    assert.deepEqual(
      r.log.slice(-3).map((e) => e.type),
      ['append', 'err', 'err'],
    );
  }
});

test('C76 summary: an appendFile resolving to a value is a written summary; the value is ignored', async () => {
  const m = await load();
  const r = await run(m, { append: 'value' });
  assert.deepEqual(r.result, PASSED);
  assert.deepEqual(r.outLines(), PASS_OUT);
  assert.deepEqual(r.errLines(), []);
});

test('C76 summary 3: passed with no GITHUB_STEP_SUMMARY stays passed: the same out lines, the notice, exit 0', async () => {
  const m = await load();
  const r = await run(m, { env: envWith({ GITHUB_STEP_SUMMARY: UNSET }) });
  assert.deepEqual(r.result, { ...PASSED, summaryWritten: false });
  assert.equal(r.code, 0);
  assert.deepEqual(r.appends(), []);
  assert.deepEqual(r.outLines(), PASS_OUT);
  assert.deepEqual(r.errLines(), [NOTICE_PATH]);
  assert.deepEqual(
    r.log.slice(-2).map((e) => [e.type, e.line]),
    [
      ['err', NOTICE_PATH],
      ['out', L('logs passed')],
    ],
  );
});

test('C76 summary 4: could not run is written too: a logs GET answering 500, and a metrics unit failure', async () => {
  const m = await load();
  const r1 = await expectReadLogsFailure(m, [res(500)], 'HTTP 500');
  assert.equal(r1.appends()[0].text, summaryText({ ending: 'watch could not run (read-logs: HTTP 500)' }));
  assertLog(r1, [O(`watch window: ${S_ISO} to ${E_ISO}`), S(), F(logsUrl()), A(r1.appends()[0].text), ERR(failLine('read-logs', 'HTTP 500'))]);
  const body = structuredClone(METRICS);
  body.data.memory.metricInfo.metricUnit = 'bytes';
  const r2 = await expectCouldNotRun(m, { pages: [page([line('2027-01-15T07:10:00Z', { level: 50 })]), END_PAGE()], metricsAnswer: metrics(body) }, 'read-metrics', 'unit');
  assert.equal(r2.appends()[0].text, summaryText({ pages: 2, lines: 1, outside: 0, ending: 'watch could not run (read-metrics: unit)' }));
});

test('C76 summary 5: a config failure is written: LOGS_SINCE in the future gives the heading and the ending, no sleep, no fetch', async () => {
  const m = await load();
  const r = await expectConfigFailure(m, envWith({ LOGS_SINCE: '2027-01-15T08:00:01Z' }), 'LOGS_SINCE');
  assert.equal(r.appends()[0].text, '## Log watch\n\n- Ending: watch could not run (logs-config: LOGS_SINCE)\n');
});

test('C76 summary 6: no append on error: a non-finite now at t0, and a clock that never advances', async () => {
  const m = await load();
  const r1 = await run(m, { makeNow: () => () => NaN });
  assert.deepEqual(r1.result, ERROR);
  assert.deepEqual(r1.appends(), []);
  assert.deepEqual(r1.errLines(), [L('failed: error')]);
  const r2 = await run(m, { advance: () => 0 });
  assert.deepEqual(r2.result, ERROR);
  assert.deepEqual(r2.appends(), []);
  assert.deepEqual(r2.errLines(), [L('failed: error')]);
});

// --- C70 / C77. The window (criterion 1) ------------------------------------------------------------------

test('C69/C77 window 1: LOGS_SINCE 2027-01-15T08:00:00+01:00 gives the window start 07:00:00.000Z and the reference URLs', async () => {
  const m = await load();
  const r = await run(m, { env: envWith({ LOGS_SINCE: '2027-01-15T08:00:00+01:00' }) });
  assert.deepEqual(r.result, PASSED);
  assertLog(r, PASS_LOG);
  const all = [...r.outLines(), ...r.errLines(), r.appends()[0].text].join('\n');
  assert.ok(!all.includes('+01:00') && !all.includes('08:00:00+'), 'LOGS_SINCE is printed as given');
});

test('C69/C77 window 2: LOGS_SINCE with nine fraction digits gives startTime truncated to the millisecond', async () => {
  const m = await load();
  const since = at(7, 0, 0, 123);
  const r = await run(m, { env: envWith({ LOGS_SINCE: '2027-01-15T07:00:00.123456789Z' }) });
  assert.deepEqual(r.result, PASSED);
  assert.equal(r.fetches()[0].url, logsUrl(since));
  assert.ok(r.fetches()[0].url.includes('startTime=2027-01-15T07%3A00%3A00.123Z&'));
  assert.equal(r.fetches()[2].url, metricsUrl(since));
  assert.equal(r.outLines()[0], L(`watch window: 2027-01-15T07:00:00.123Z to ${E_ISO}`));
});

test('C69/C77 window 3: LOGS_SINCE equal to t0 is accepted', async () => {
  const m = await load();
  const r = await run(m, { env: envWith({ LOGS_SINCE: '2027-01-15T08:00:00Z' }), pages: [page([line('2027-01-15T08:05:00Z', { level: 30 })]), END_PAGE()] });
  assert.deepEqual(r.result, PASSED);
  assert.equal(r.outLines()[0], L(`watch window: 2027-01-15T08:00:00.000Z to ${E_ISO}`));
  assert.equal(r.fetches()[0].url, logsUrl(T0));
  assert.equal(r.fetches()[1].url, logsUrl(at(8, 5)));
  assert.equal(r.fetches()[2].url, metricsUrl(T0));
  assert.ok(r.outLines().includes(L('read logs: HTTP 200, pages 2, lines 1')));
});

test('C70/C77 window 4: a sleep that wakes 1000 ms early is followed by a sleep of the rest, and the reads come after it', async () => {
  const m = await load();
  const r = await run(m, { advance: (ms) => (ms === 900000 ? ms - 1000 : ms) });
  assert.deepEqual(r.result, PASSED);
  assert.deepEqual(r.sleeps(), [900000, 1000]);
  const lastSleep = r.log.findLastIndex((e) => e.type === 'sleep');
  const firstFetch = r.log.findIndex((e) => e.type === 'fetch');
  assert.ok(firstFetch > lastSleep, 'a request came before the wait was over');
  assert.equal(r.fetches()[0].url, logsUrl());
});

test('C70/C77 window 5: a clock that never advances gives 10 sleeps, then failed: error, no fetch, exit 1', async () => {
  const m = await load();
  const r = await run(m, { advance: () => 0 });
  assert.deepEqual(r.result, ERROR);
  assert.equal(r.code, 1);
  assert.deepEqual(r.sleeps(), Array(10).fill(900000));
  assert.deepEqual(r.fetches(), []);
  assert.deepEqual(r.errLines(), [L('failed: error')]);
  assert.equal(r.log.at(-1).type, 'err');
  assert.deepEqual(r.outLines(), [WINDOW_LINE]);
});

test('C70/C77 window 6: now not finite at t0, or in the wait, fails error with no fetch and no append', async () => {
  const m = await load();
  for (const bad of [NaN, Infinity, 'zzmark-now']) {
    const r = await run(m, { makeNow: () => () => bad });
    assert.deepEqual(r.result, ERROR);
    assert.deepEqual(r.fetches(), []);
    assert.deepEqual(r.sleeps(), []);
    assert.deepEqual(r.outLines(), []);
    assert.deepEqual(r.errLines(), [L('failed: error')]);
  }
  const r = await run(m, {
    makeNow: () => {
      let calls = 0;
      return () => (++calls === 1 ? T0 : NaN);
    },
  });
  assert.deepEqual(r.result, ERROR);
  assert.deepEqual(r.fetches(), []);
  assert.deepEqual(r.appends(), []);
  assert.deepEqual(r.errLines(), [L('failed: error')]);
});

// --- C71 / C77. The walk (criterion 1) ---------------------------------------------------------------------

// n entries at distinct seconds from `startMs`, each a level-30 line.
const filler = (n, startMs, step = 1000) => Array.from({ length: n }, (_, i) => line(iso(startMs + i * step), { level: 30 }));

test('C71/C77 walk 1: two pages with a repeat: page 2 starts at the last line\'s instant, the repeats are skipped', async () => {
  const m = await load();
  const last = [
    line('2027-01-15T07:40:00.5Z', { level: 30 }),
    line('2027-01-15T07:40:00.5Z', { level: 50 }),
    line('2027-01-15T07:40:00.5Z', { level: 30 }),
  ];
  const page1 = [...filler(997, at(7, 10)), ...last];
  const page2 = [...last, line('2027-01-15T07:41:00Z', { level: 30 }), line('2027-01-15T07:42:00Z', { level: 30 })];
  const r = await run(m, { pages: [page(page1), page(page2), END_PAGE()] });
  assert.deepEqual(r.result, ERRORS_FOUND);
  assert.deepEqual(
    r.fetches().map((e) => e.url),
    [logsUrl(), logsUrl(at(7, 40, 0, 500)), logsUrl(at(7, 42)), metricsUrl()],
  );
  assert.ok(r.fetches()[1].url.includes('startTime=2027-01-15T07%3A40%3A00.500Z&'));
  assert.ok(r.outLines().includes(L('read logs: HTTP 200, pages 3, lines 1002')));
  assert.ok(r.outLines().includes(L('error lines: 1')));
  assert.ok(r.outLines().includes(L('error line at 2027-01-15T07:40:00.5Z')));
});

test('C71/C77 walk 2: a repeat within the same millisecond is counted once', async () => {
  const m = await load();
  const x = line('2027-01-15T07:40:00.5001Z', { level: 50 });
  const lastLine = line('2027-01-15T07:40:00.5004Z', { level: 30 });
  const page1 = [...filler(998, at(7, 10)), x, lastLine];
  const page2 = [x, lastLine, line('2027-01-15T07:41:00Z', { level: 30 })];
  const r = await run(m, { pages: [page(page1), page(page2), END_PAGE()] });
  assert.deepEqual(r.result, ERRORS_FOUND);
  assert.ok(r.fetches()[1].url.includes('startTime=2027-01-15T07%3A40%3A00.500Z&'));
  assert.ok(r.outLines().includes(L('read logs: HTTP 200, pages 3, lines 1001')));
  assert.deepEqual(
    r.outLines().filter((text) => text.startsWith(L('error line'))),
    [L('error lines: 1'), L('error line at 2027-01-15T07:40:00.5001Z')],
  );
});

test('C71/C77 walk 3: a full page all at the since instant cannot move forward: read-logs (pages), no metrics GET', async () => {
  const m = await load();
  const entries = Array.from({ length: 1000 }, () => line('2027-01-15T07:00:00Z', { level: 30 }));
  const r = await expectReadLogsFailure(m, [page(entries)], 'pages');
  assert.equal(r.fetches().length, 1);
  assertLog(r, [O(`watch window: ${S_ISO} to ${E_ISO}`), S(), F(logsUrl()), A(r.appends()[0].text), ERR(failLine('read-logs', 'pages'))]);
});

test('C71/C77 walk 4: 20 full pages fail read-logs (pages) after the 20th GET; 18 full pages, a 19th of 5 lines and an empty 20th pass; 19 full pages and a 20th of 5 lines fail', async () => {
  const m = await load();
  const fullPages = (count) =>
    Array.from({ length: count }, (_, k) => {
      const start = SINCE_MS + k * 1000;
      const entries = Array.from({ length: 999 }, () => line(iso(start), { level: 30 }));
      entries.push(line(iso(start + 1000), { level: 30 }));
      return page(entries);
    });
  const r1 = await expectReadLogsFailure(m, fullPages(20), 'pages');
  assert.equal(r1.fetches().length, 20, 'not exactly 20 GETs');
  assert.deepEqual(
    r1.fetches().map((e) => e.url),
    Array.from({ length: 20 }, (_, k) => logsUrl(SINCE_MS + k * 1000)),
  );
  const tail = (startMs) => page(Array.from({ length: 5 }, (_, i) => line(iso(startMs + i), { level: 30 })));
  const r2 = await run(m, { pages: [...fullPages(18), tail(SINCE_MS + 18000), END_PAGE()] });
  assert.deepEqual(r2.result, PASSED);
  assert.equal(r2.fetches().length, 21);
  assert.ok(r2.outLines().includes(L('read logs: HTTP 200, pages 20, lines 18005')), r2.outLines().join('\n'));
  // A 20th page that brings new lines leaves the end unconfirmed within the cap.
  const r3 = await expectReadLogsFailure(m, [...fullPages(19), tail(SINCE_MS + 19000)], 'pages');
  assert.equal(r3.fetches().length, 20, 'not exactly 20 GETs');
});

test('C71/C77 walk 5: an empty page passes with pages 1, lines 0, outside 0, error lines 0', async () => {
  const m = await load();
  const r = await run(m, { pages: [page([])] });
  assert.deepEqual(r.result, PASSED);
  assert.deepEqual(r.outLines(), [
    WINDOW_LINE,
    L('read logs: HTTP 200, pages 1, lines 0'),
    L('lines outside window: 0'),
    L('read memory: HTTP 200, points 3'),
    L('error lines: 0'),
    L('peak memory: 37.4 %'),
    L('logs passed'),
  ]);
});

test('C71/C77 walk 6: two identical lines from different containers are both counted', async () => {
  const m = await load();
  const a = line('2027-01-15T07:20:00Z', { level: 50 }, 'zzmark-container-73');
  const b = { ...a, containerId: 'zzmark-container-74' };
  const r = await run(m, { pages: [page([a, b]), END_PAGE()] });
  assert.deepEqual(r.result, ERRORS_FOUND);
  assert.ok(r.outLines().includes(L('read logs: HTTP 200, pages 2, lines 2')));
  assert.ok(r.outLines().includes(L('error lines: 2')));
});

test('C71/C77 walk 7: lines outside the window are skipped and counted, never as error lines; lines at since and end are inside', async () => {
  const m = await load();
  const r1 = await run(m, {
    pages: [
      page([
        line('2027-01-15T06:59:59.999Z', { level: 50 }),
        line('2027-01-15T07:10:00Z', { level: 30 }),
        line('2027-01-15T08:15:00.001Z', { level: 60 }),
      ]),
    ],
  });
  assert.deepEqual(r1.result, PASSED);
  assert.equal(r1.code, 0);
  assert.deepEqual(r1.outLines(), [
    WINDOW_LINE,
    L('read logs: HTTP 200, pages 1, lines 1'),
    L('lines outside window: 2'),
    L('read memory: HTTP 200, points 3'),
    L('error lines: 0'),
    L('peak memory: 37.4 %'),
    L('logs passed'),
  ]);
  assert.equal(r1.appends()[0].text, summaryText({ pages: 1, lines: 1, outside: 2, points: 3, errors: [], peak: '37.4', ending: 'passed' }));
  const all = [...r1.outLines(), ...r1.errLines(), r1.appends()[0].text].join('\n');
  assert.ok(!all.includes('06:59:59') && !all.includes('08:15:00.001'), 'an outside line\'s ts is printed or written');
  const r2 = await run(m, { pages: [page([line('2027-01-15T07:00:00Z', { level: 50 }), line('2027-01-15T08:15:00Z', { level: 50 })]), END_PAGE()] });
  assert.deepEqual(r2.result, ERRORS_FOUND);
  assert.ok(r2.outLines().includes(L('lines outside window: 0')));
  assert.ok(r2.outLines().includes(L('error lines: 2')));
});

test('C71/C77 walk 8: a repeated outside line is counted once', async () => {
  const m = await load();
  const last = [line('2027-01-15T07:40:00.5Z', { level: 30 }), line('2027-01-15T07:40:00.5Z', { level: 30 }), line('2027-01-15T07:40:00.5Z', { level: 30 })];
  const after = line('2027-01-15T08:20:00Z', { level: 60 });
  const r1 = await run(m, { pages: [page([...filler(997, at(7, 10)), ...last]), page([...last, after])] });
  assert.deepEqual(r1.result, PASSED);
  assert.ok(r1.outLines().includes(L('lines outside window: 1')));
  assert.ok(r1.outLines().includes(L('read logs: HTTP 200, pages 2, lines 1000')));
  // And an outside line that comes again on the next page (a startTime rounded down) is counted once.
  const before = line('2027-01-15T06:59:59Z', { level: 50 });
  const r2 = await run(m, { pages: [page([before, ...filler(996, at(7, 10)), ...last]), page([before, ...last, after])] });
  assert.deepEqual(r2.result, PASSED);
  assert.ok(r2.outLines().includes(L('lines outside window: 2')), r2.outLines().join('\n'));
  assert.ok(r2.outLines().includes(L('read logs: HTTP 200, pages 2, lines 999')));
});

test('C71/C77 walk 9: a full page whose last lines are after end completes the walk', async () => {
  const m = await load();
  const afterEnd = Array.from({ length: 10 }, (_, i) => line(iso(END_MS + 1 + i), { level: 60 }));
  const r = await run(m, { pages: [page([...filler(990, at(7, 10)), ...afterEnd])] });
  assert.deepEqual(r.result, PASSED);
  assert.deepEqual(
    r.fetches().map((e) => e.url),
    [logsUrl(), metricsUrl()],
  );
  assert.ok(r.outLines().includes(L('read logs: HTTP 200, pages 1, lines 990')));
  assert.ok(r.outLines().includes(L('lines outside window: 10')));
});

test('C71/C77 walk 10: a full page wholly before since cannot move forward: read-logs (pages)', async () => {
  const m = await load();
  const entries = Array.from({ length: 1000 }, () => line('2027-01-15T06:00:00Z', { level: 50 }));
  const r = await expectReadLogsFailure(m, [page(entries)], 'pages');
  assert.equal(r.fetches().length, 1);
});

test('Review walk 11: an API that answers at most 500 lines a page: a short page is no end, the error line at 600 is found', async () => {
  const m = await load();
  // 700 lines a second apart from 07:10, the 600th an error line; each page is what such an API
  // answers from its startTime: at most 500 lines at or after it.
  const entries = Array.from({ length: 700 }, (_, i) => line(iso(at(7, 10) + i * 1000), { level: i === 599 ? 50 : 30 }));
  const r = await run(m, { pages: [page(entries.slice(0, 500)), page(entries.slice(499)), page(entries.slice(699))] });
  assert.deepEqual(r.result, ERRORS_FOUND);
  assert.equal(r.code, 2);
  assert.deepEqual(
    r.fetches().map((e) => e.url),
    [logsUrl(), logsUrl(at(7, 10) + 499 * 1000), logsUrl(at(7, 10) + 699 * 1000), metricsUrl()],
  );
  assert.ok(r.outLines().includes(L('read logs: HTTP 200, pages 3, lines 700')), r.outLines().join('\n'));
  assert.ok(r.outLines().includes(L('error lines: 1')));
  assert.ok(r.outLines().includes(L(`error line at ${iso(at(7, 10) + 599 * 1000)}`)));
});

test('Review walk 12: a short page whose last line is at its start asks again from the same start and ends when nothing new comes', async () => {
  const m = await load();
  const a = line('2027-01-15T07:00:00Z', { level: 30 });
  const b = line('2027-01-15T07:00:00Z', { level: 50 });
  // The API answers one line at the since instant, then the next one, then only repeats.
  const r = await run(m, { pages: [page([a]), page([a, b]), page([a, b])] });
  assert.deepEqual(r.result, ERRORS_FOUND);
  assert.deepEqual(
    r.fetches().map((e) => e.url),
    [logsUrl(), logsUrl(), logsUrl(), metricsUrl()],
  );
  assert.ok(r.outLines().includes(L('read logs: HTTP 200, pages 3, lines 2')));
  // One that keeps bringing a new line at the same instant ends at the page cap: read-logs (pages).
  const same = Array.from({ length: 20 }, (_, k) => page([line('2027-01-15T07:00:00Z', { level: 30, k })]));
  const r2 = await expectReadLogsFailure(m, same, 'pages');
  assert.equal(r2.fetches().length, 20);
});

// --- C71 / C72 / C77. Read failures (criterion 3)---------------------------------------------------------

test('C71/C77 read-logs: a logs GET answering 401, 404 or 500 fails read-logs (HTTP <n>)', async () => {
  const m = await load();
  for (const status of [401, 404, 500]) {
    const r = await expectReadLogsFailure(m, [res(status)], `HTTP ${status}`);
    assert.equal(r.fetches().length, 1);
  }
});

test('C5/C71/C77 read-logs: a rejecting fetch, a synchronous throw, a status "200" or 600 fail read-logs (network)', async () => {
  const m = await load();
  for (const spec of [rej(new Error('zzmark-network-84')), thr(new Error('zzmark-network-85')), res('200', pageText(REF_LINES())), res(600, pageText(REF_LINES()))]) {
    const r = await expectReadLogsFailure(m, [spec], 'network');
    assert.equal(r.fetches().length, 1);
  }
});

const ERROR_FIRST = () => line('2027-01-15T07:05:00Z', { level: 50 });
const okLine = () => line('2027-01-15T07:10:00Z', { level: 30 });
const BODY_CASES = [
  ['not JSON', () => res(200, 'zzmark-not-json-75 {')],
  ['an array', () => res(200, '[]')],
  ['data an object', () => res(200, '{"data":{}}')],
  ['data null', () => res(200, '{"data":null}')],
  ['1001 entries', () => page(filler(1001, at(7, 10), 1))],
  ['an entry not an object (after an error line)', () => page([ERROR_FIRST(), 42])],
  ['log missing', () => page([ERROR_FIRST(), { ts: '2027-01-15T07:10:00Z', containerId: 'zzmark-container-73' }])],
  ['log not a string', () => page([{ ...okLine(), log: 42 }])],
  ['ts missing', () => page([ERROR_FIRST(), { containerId: 'zzmark-container-73', log: '{"level":30}' }])],
  ['ts not a string', () => page([{ ...okLine(), ts: 1 }])],
  ['containerId missing', () => page([ERROR_FIRST(), { ts: '2027-01-15T07:10:00Z', log: '{"level":30}' }])],
  ['containerId not a string', () => page([{ ...okLine(), containerId: 7 }])],
  ['ts 2027-02-30', () => page([ERROR_FIRST(), { ...okLine(), ts: '2027-02-30T00:00:00Z' }])],
  ['ts a marker', () => page([{ ...okLine(), ts: 'zzmark-ts-76' }])],
  ['two inside entries out of order (after an error line)', () => page([ERROR_FIRST(), line('2027-01-15T07:20:00Z', { level: 30 }), line('2027-01-15T07:10:00Z', { level: 30 })])],
  ['an entry before since after an inside entry', () => page([ERROR_FIRST(), line('2027-01-15T06:59:00Z', { level: 30 })])],
];

for (const [label, make] of BODY_CASES) {
  test(`C71/C77 read-logs: a page with ${label} fails read-logs (body), never errors found`, async () => {
    const m = await load();
    const r = await expectReadLogsFailure(m, [make()], 'body');
    assert.equal(r.fetches().length, 1);
  });
}

test('C71/C74 read-logs: a failure on page 2 after error lines were counted on page 1 is watch could not run, never errors found', async () => {
  const m = await load();
  const last = [line('2027-01-15T07:40:00.5Z', { level: 50 })];
  const r = await expectReadLogsFailure(m, [page([...filler(999, at(7, 10)), ...last]), res(500)], 'HTTP 500');
  assert.equal(r.fetches().length, 2);
  assert.equal(r.code, 1);
});

const metricsWith = (edit) => {
  const body = structuredClone(METRICS);
  edit(body);
  return metrics(body);
};
const ONE_ERROR_PAGE = () => page([line('2027-01-15T07:10:00Z', { level: 50 })]);
const expectMetricsFailure = async (m, metricsAnswer, detail) => {
  const r = await expectCouldNotRun(m, { pages: [ONE_ERROR_PAGE(), END_PAGE()], metricsAnswer }, 'read-metrics', detail);
  assert.deepEqual(
    r.fetches().map((e) => e.url),
    [logsUrl(), logsUrl(at(7, 10)), metricsUrl()],
  );
  assert.deepEqual(r.outLines(), [WINDOW_LINE, L('read logs: HTTP 200, pages 2, lines 1'), L('lines outside window: 0')]);
  return r;
};

test('C72/C77 read-metrics: 500 gives read-metrics (HTTP 500) and a rejection read-metrics (network), after an error line was counted', async () => {
  const m = await load();
  await expectMetricsFailure(m, res(500), 'HTTP 500');
  await expectMetricsFailure(m, rej(new Error('zzmark-network-86')), 'network');
});

for (const [label, answer] of [
  ['data an array', () => metrics('{"data":[]}')],
  ['memory missing', () => metricsWith((b) => delete b.data.memory)],
  ['metricInfo missing', () => metricsWith((b) => delete b.data.memory.metricInfo)],
  ['metricUnit missing', () => metricsWith((b) => delete b.data.memory.metricInfo.metricUnit)],
  ['values not an array', () => metricsWith((b) => (b.data.memory.values = {}))],
  ['an element without a data array', () => metricsWith((b) => b.data.memory.values.push({ points: [] }))],
  ["a value of '37.4'", () => metricsWith((b) => (b.data.memory.values[0].data[1].value = '37.4'))],
  ['a value of -1', () => metricsWith((b) => (b.data.memory.values[0].data[1].value = -1))],
  ['a value of 1000.5', () => metricsWith((b) => (b.data.memory.values[0].data[1].value = 1000.5))],
  ['a value of null', () => metricsWith((b) => (b.data.memory.values[0].data[1].value = null))],
]) {
  test(`C72/C77 read-metrics: ${label} fails read-metrics (body)`, async () => {
    await expectMetricsFailure(await load(), answer(), 'body');
  });
}

test("C72/C77 read-metrics: a metricUnit of 'bytes' or a marker fails read-metrics (unit), and the unit is never printed", async () => {
  const m = await load();
  for (const unit of ['bytes', 'zzmark-unit-77']) {
    const r = await expectMetricsFailure(
      m,
      metricsWith((b) => (b.data.memory.metricInfo.metricUnit = unit)),
      'unit',
    );
    assert.ok(![...r.outLines(), ...r.errLines(), r.appends()[0].text].join('\n').includes('bytes'));
  }
});

test('C72/C77 read-metrics: no point at all (values empty, or every data empty) fails read-metrics (empty)', async () => {
  const m = await load();
  await expectMetricsFailure(
    m,
    metricsWith((b) => (b.data.memory.values = [])),
    'empty',
  );
  await expectMetricsFailure(
    m,
    metricsWith((b) => (b.data.memory.values = [{ data: [] }, { data: [] }])),
    'empty',
  );
});

test('C72: the peak is printed with one decimal (1000 is accepted as the largest value)', async () => {
  const m = await load();
  const r = await run(m, { metricsAnswer: metricsWith((b) => (b.data.memory.values = [{ data: [{ value: 0 }, { value: 1000 }] }])) });
  assert.deepEqual(r.result, PASSED);
  assert.ok(r.outLines().includes(L('read memory: HTTP 200, points 2')));
  assert.ok(r.outLines().includes(L('peak memory: 1000.0 %')));
});

// --- C73 / C77. isErrorLine (criterion 2) -----------------------------------------------------------------

test('C73/C77 isErrorLine: these lines are not error lines', async () => {
  const m = await load();
  for (const log of [
    '{"level":30}',
    '{"level":49.9}',
    'stdout F {"level":30}',
    '2027-01-15T07:00:00.1Z stdout F {"level":40}\n',
    '{"level":"info"}',
    '{"level":"warn"}',
    ' {"level":10} ',
  ]) {
    assert.equal(m.isErrorLine(log), false, JSON.stringify(log));
  }
});

test('C73/C77 isErrorLine: these lines are error lines', async () => {
  const m = await load();
  for (const log of [
    '{"level":50}',
    '{"level":60}',
    'stderr F {"level":"error"}',
    '{"level":"fatal"}',
    '{"level":"ERROR"}',
    '{"level":"30"}',
    '{}',
    '{"level":null}',
    '[{"level":30}]',
    '30',
    '',
    'plain text zzmark-line-78',
    'stdout P {"level":30,"msg":"cut',
    'stdout X {"level":30}',
  ]) {
    assert.equal(m.isErrorLine(log), true, JSON.stringify(log));
  }
});

// Edge-case Search (Harden): JSON reads 1e999 as Infinity, a level no pino line has. A level that cannot
// be read counts as an error line, so an infinite level, either sign, is one.
test('Harden isErrorLine: a numeric level that parses to Infinity or -Infinity is an error line', async () => {
  const m = await load();
  for (const log of ['{"level":1e999}', '{"level":-1e999}', 'stdout F {"level":1e999}']) {
    assert.equal(m.isErrorLine(log), true, JSON.stringify(log));
  }
});

// --- C69 / C77. Config --------------------------------------------------------------------------------------

for (const name of ['NORTHFLANK_API_TOKEN', 'NORTHFLANK_PROJECT_ID', 'NORTHFLANK_SERVICE_ID', 'LOGS_SINCE']) {
  test(`C69/C77 config: ${name} missing fails logs-config (${name}) with no sleep and no fetch`, async () => {
    await expectConfigFailure(await load(), envWith({ [name]: UNSET }), name);
  });
}

test('C69/C77 config: each refused LOGS_SINCE fails logs-config (LOGS_SINCE)', async () => {
  const m = await load();
  for (const since of [
    '',
    '2027-01-15',
    '2027-01-15 07:00:00Z',
    '2027-01-15T07:00:00',
    '2027-02-29T00:00:00Z',
    ' 2027-01-15T07:00:00Z',
    '2027-01-15T08:00:01Z',
    42,
  ]) {
    await expectConfigFailure(m, envWith({ LOGS_SINCE: since }), 'LOGS_SINCE');
  }
});

test('C69 config: a refused token, project ID, service ID or API URL fails logs-config (<NAME>)', async () => {
  const m = await load();
  for (const [name, value] of [
    ['NORTHFLANK_API_TOKEN', 'zzmark token'],
    ['NORTHFLANK_API_TOKEN', 42],
    ['NORTHFLANK_PROJECT_ID', 'Zzmark-Project'],
    ['NORTHFLANK_SERVICE_ID', 'zzmark-service-'],
    ['NORTHFLANK_API_URL', 'http://zzmark.example'],
    ['NORTHFLANK_API_URL', 'https://zzmark-origin-6.example/v1/'],
  ]) {
    await expectConfigFailure(m, envWith({ [name]: value }), name);
  }
});

test('C69/C77 config: the first failing name wins: a bad token with a bad since fails logs-config (NORTHFLANK_API_TOKEN)', async () => {
  await expectConfigFailure(await load(), envWith({ NORTHFLANK_API_TOKEN: 'zzmark token', LOGS_SINCE: 'zzmark' }), 'NORTHFLANK_API_TOKEN');
});

test('C69/C77 config: with NORTHFLANK_API_URL unset, or empty, every URL starts https://api.northflank.com/v1/projects/', async () => {
  const m = await load();
  for (const value of [UNSET, '']) {
    const r = await run(m, { env: envWith({ NORTHFLANK_API_URL: value }), base: DEFAULT_BASE });
    assert.deepEqual(r.result, PASSED);
    assert.deepEqual(
      r.fetches().map((e) => e.url),
      [logsUrl(SINCE_MS, DEFAULT_BASE), logsUrl(at(7, 12), DEFAULT_BASE), metricsUrl(SINCE_MS, DEFAULT_BASE)],
    );
    for (const e of r.fetches()) assert.ok(e.url.startsWith(DEFAULT_BASE + '/projects/'));
  }
});

test('C69/C77 readLogsConfig: the reference gives the config with sinceMs 1799996400000', async () => {
  const m = await load();
  assert.deepEqual(m.readLogsConfig({ ...ENV }, T0), {
    ok: true,
    config: { token: 'zzmark-token-1', projectId: 'zzmark-project-2', serviceId: 'zzmark-service-3', apiUrl: BASE, sinceMs: 1799996400000 },
  });
});

test('C69 readLogsConfig: sinceMs is computed from the rule\'s groups: offsets, fractions truncated to the millisecond', async () => {
  const m = await load();
  for (const [since, expected] of [
    ['2027-01-15T08:00:00+01:00', SINCE_MS],
    ['2027-01-15T05:30:00-01:30', SINCE_MS],
    ['2027-01-15T07:00:00.5Z', SINCE_MS + 500],
    ['2027-01-15T07:00:00.123456789Z', SINCE_MS + 123],
    ['2027-01-15T07:00:00.9999Z', SINCE_MS + 999],
    ['2027-01-15T08:00:00Z', T0],
  ]) {
    const result = m.readLogsConfig({ ...ENV, LOGS_SINCE: since }, T0);
    assert.equal(result.ok, true, since);
    assert.equal(result.config.sinceMs, expected, since);
  }
  assert.deepEqual(m.readLogsConfig({ ...ENV, LOGS_SINCE: '2027-01-15T08:00:00.001Z' }, T0), { ok: false, name: 'LOGS_SINCE' });
  assert.deepEqual(m.readLogsConfig({ ...ENV, NORTHFLANK_SERVICE_ID: '' }, T0), { ok: false, name: 'NORTHFLANK_SERVICE_ID' });
});

test('C69 readLogsConfig: a getter that throws gives { ok: false, name } for the name being read', async () => {
  const m = await load();
  const env = { ...ENV };
  Object.defineProperty(env, 'NORTHFLANK_PROJECT_ID', {
    get() {
      throw new Error('zzmark-thrown-87');
    },
    enumerable: true,
  });
  assert.deepEqual(m.readLogsConfig(env, T0), { ok: false, name: 'NORTHFLANK_PROJECT_ID' });
});

test('C76/C77 readSummaryPath: the reference path; null for unset, empty, a number, a control character, 4097 characters; 4096 accepted', async () => {
  const m = await load();
  assert.equal(m.readSummaryPath({ ...ENV }), SUMMARY_PATH);
  assert.equal(m.readSummaryPath({ GITHUB_STEP_SUMMARY: 'x'.repeat(4096) }), 'x'.repeat(4096));
  for (const value of [UNSET, '', 42, 'a\u0000b', 'a\u007fb', 'a\nb', 'x'.repeat(4097)]) {
    assert.equal(m.readSummaryPath(envWith({ GITHUB_STEP_SUMMARY: value })), null, JSON.stringify(String(value)).slice(0, 40));
  }
  const throwing = {};
  Object.defineProperty(throwing, 'GITHUB_STEP_SUMMARY', {
    get() {
      throw new Error('zzmark-thrown-88');
    },
  });
  assert.equal(m.readSummaryPath(throwing), null);
});

// --- C70 step 1 / C77. Deps (A1, A11) ---------------------------------------------------------------------

for (const member of ['fetch', 'now', 'sleep', 'appendFile', 'out', 'err']) {
  for (const [label, value] of [
    ['missing', UNSET],
    ['not a function', 'zzmark-not-a-function'],
  ]) {
    test(`C70/C77 deps: ${member} ${label} fails error before any env read and any call, with no append`, async () => {
      const m = await load();
      const h = makeDeps();
      const deps = { ...h.deps };
      if (value === UNSET) delete deps[member];
      else deps[member] = value;
      const e = recordingEnv(ENV);
      assert.deepEqual(await m.logs(e.env, deps), ERROR);
      assert.deepEqual(e.keys, [], 'an env key was read');
      assert.deepEqual(h.fetches(), []);
      assert.deepEqual(h.sleeps(), []);
      assert.deepEqual(h.appends(), []);
      assert.deepEqual(h.outLines(), []);
      assert.deepEqual(h.errLines(), member === 'err' ? [] : [L('failed: error')]);
      assert.equal(await m.main(['logs'], { ...ENV }, deps), 1);
    });
  }
}

// --- C67 (C3) / C77. main ------------------------------------------------------------------------------------

test("C67/C75/C77 main: main(['logs']) resolves to 0 when passed, 2 on errors found and 1 when the watch could not run", async () => {
  const m = await load();
  assert.equal(await m.main(['logs'], { ...ENV }, makeDeps().deps), 0);
  assert.equal(await m.main(['logs'], { ...ENV }, makeDeps({ pages: ERRORS_PAGES() }).deps), 2);
  assert.equal(await m.main(['logs'], { ...ENV }, makeDeps({ pages: [res(500)] }).deps), 1);
  assert.equal(await m.main(['logs'], envWith({ LOGS_SINCE: UNSET }), makeDeps().deps), 1);
});

test("C67/C77 main: logs is accepted, while main(['logs', 'x']) and main(['operate']) fail usage before any env read and any call", async () => {
  const m = await load();
  const accepted = makeDeps();
  await m.main(['logs'], { ...ENV }, accepted.deps);
  assert.ok(!accepted.errLines().some((text) => text.includes('usage')), "main(['logs']) fails usage");
  for (const argv of [['logs', 'x'], ['operate']]) {
    const e = recordingEnv(ENV);
    const h = makeDeps();
    assert.equal(await m.main(argv, e.env, h.deps), 1);
    assert.deepEqual(e.keys, [], `${JSON.stringify(argv)} read the env`);
    assert.deepEqual(h.fetches(), []);
    assert.deepEqual(h.appends(), []);
    assert.deepEqual(h.outLines(), []);
    assert.deepEqual(h.errLines(), [L('failed: usage; service not changed')]);
  }
});

// --- C77. The command line --------------------------------------------------------------------------------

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
    const started = Date.now();
    const child = spawn(process.execPath, [scriptPath, ...args], { env: { ...baseEnv(), ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => (stdout += chunk));
    child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
    const timer = setTimeout(() => child.kill('SIGKILL'), 30_000);
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, ms: Date.now() - started });
    });
  });

test('C77 command line 1: logs with only PATH set exits 1 with the summary notice and the NORTHFLANK_API_TOKEN config line', { timeout: 40_000 }, async () => {
  await load();
  const { code, stdout, stderr } = await runNode(['logs']);
  assert.equal(stderr, 'northflank-deploy: step summary not written: GITHUB_STEP_SUMMARY\nnorthflank-deploy: failed: logs-config (NORTHFLANK_API_TOKEN); watch could not run\n');
  assert.equal(stdout, '');
  assert.equal(code, 1);
});

test('C77 command line 2: a future LOGS_SINCE exits 1 at once and writes the config failure to the step summary file', { timeout: 40_000 }, async () => {
  await load();
  const dir = mkdtempSync(join(tmpdir(), 'logs-summary-'));
  try {
    const file = join(dir, 'summary.md');
    const { code, stdout, stderr, ms } = await runNode(['logs'], {
      NORTHFLANK_API_TOKEN: 'zzmark-token-1',
      NORTHFLANK_PROJECT_ID: 'zzmark-project-2',
      NORTHFLANK_SERVICE_ID: 'zzmark-service-3',
      NORTHFLANK_API_URL: BASE,
      LOGS_SINCE: '2999-01-01T00:00:00Z',
      GITHUB_STEP_SUMMARY: file,
    });
    assert.equal(stderr, 'northflank-deploy: failed: logs-config (LOGS_SINCE); watch could not run\n');
    assert.equal(stdout, '');
    assert.equal(code, 1);
    assert.ok(ms < 20_000, `the run took ${ms} ms`);
    assert.equal(readFileSync(file, 'utf8'), '## Log watch\n\n- Ending: watch could not run (logs-config: LOGS_SINCE)\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
