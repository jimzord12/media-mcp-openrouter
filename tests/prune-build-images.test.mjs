import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Tests for TASK-23.5's Task Contract (scripts/prune-build-images.mjs), clauses P1 to P11:
// the push build prunes build-<SHA> images beyond the newest five, and never a version-tagged one.
// No test reaches the network: the module is given a fake fetch, and the command line talks to
// a node:http server on 127.0.0.1 (or to a fetch stub loaded with --import).
// Extended by TASK-65.1's Task Contract: a build version is picked only when it is beyond the newest
// five and older than 30 days (Q1 to Q4, Q9, and P3, P4, P5, P8e, P9, P10 in their new form).

// The contract's two fixed run times, in ms.
// T = 2026-12-11T00:00:00.000Z: T - 31 days = 2026-11-10, T - 30 days = 2026-11-11, T - 29 days = 2026-11-12.
const T = Date.UTC(2026, 11, 11);
// T0 = 2027-06-01T00:00:00.000Z: more than 30 days after every created_at of TASK-23.5's cases below.
const T0 = Date.UTC(2027, 5, 1);

const scriptPath = fileURLToPath(new URL('../scripts/prune-build-images.mjs', import.meta.url));
const scriptUrl = pathToFileURL(scriptPath).href;
// Imported inside each test, so a missing script fails every test on its own.
const load = () => import(scriptUrl);

// b(c) of the contract.
const b = (c) => 'build-' + c.repeat(40);
const NO_METADATA = Symbol('no metadata');

// P4's worked fixture, in its listing order: [id, metadata.container.tags, created_at, isBuildOnly].
const ROWS = [
  [3001, [b('a'), 'v1.2.3'], '2026-10-01T08:00:00Z', false],
  [2005, [b('5')], '2026-11-05T08:00:00Z', true],
  [2001, [b('1')], '2026-11-01T08:00:00Z', true],
  [3002, ['v0.0.1-probe'], '2026-10-02T08:00:00Z', false],
  [2009, [b('9')], '2026-11-04T08:00:00Z', true],
  [3003, ['latest'], '2026-10-03T08:00:00Z', false],
  [2002, [b('2')], '2026-11-02T08:00:00Z', true],
  [3004, [], '2026-10-04T08:00:00Z', false],
  [2008, [b('8')], '2026-11-08T08:00:00.500Z', true],
  [3005, NO_METADATA, '2026-10-05T08:00:00Z', false],
  [2004, [b('4')], '2026-11-04T08:00:00Z', true],
  [3006, null, '2026-10-06T08:00:00Z', false],
  [2006, [b('6')], '2026-11-06T08:00:00Z', true],
  [3007, ['build-' + 'A'.repeat(40)], '2026-10-07T08:00:00Z', false],
  [3008, ['build-' + 'a'.repeat(39)], '2026-10-08T08:00:00Z', false],
  [3009, [b('b') + ' '], '2026-10-09T08:00:00Z', false],
  [3010, [b('c'), 42], '2026-10-10T08:00:00Z', false],
  [2007, [b('7')], '2026-11-07T08:00:00Z', true],
];
const ID_STRINGS = ROWS.map(([id]) => String(id));
const PICKED_IDS = [2001, 2002, 2004];

// A 64-hex digest unique to the row.
const digest = (index) => (index + 1).toString(16).padStart(2, '0').repeat(32);

const fixture = () =>
  ROWS.map(([id, tags, created_at], index) => {
    const version = { id, name: 'sha256:' + digest(index), created_at, updated_at: created_at };
    if (tags !== NO_METADATA) version.metadata = { package_type: 'container', container: { tags } };
    return version;
  });

// The fixture with the version `id` changed by `change`, on a copy.
const fixtureChanging = (id, change) =>
  fixture().map((v) => {
    if (v.id !== id) return v;
    const copy = structuredClone(v);
    change(copy);
    return copy;
  });
// The fixture with build version 2005 given the id 2001, so two build versions share an id.
const duplicateIdFixture = () => fixtureChanging(2005, (v) => (v.id = 2001));

const buildVersion = (id, created_at, tags = ['build-' + id.toString(16).padStart(40, '0')]) => ({
  id,
  name: 'sha256:' + id.toString(16).padStart(64, '0'),
  created_at,
  updated_at: created_at,
  metadata: { package_type: 'container', container: { tags } },
});
const otherVersion = (id, tags = ['v' + id + '.0.0']) => ({
  ...buildVersion(id, '2026-01-01T00:00:00Z'),
  metadata: { package_type: 'container', container: { tags } },
});

// n build versions with ids 1..n, each a minute newer than the one before.
const minute = (i) => new Date(Date.UTC(2026, 0, 1) + i * 60_000).toISOString();
const buildSeries = (n) => Array.from({ length: n }, (_, i) => buildVersion(i + 1, minute(i + 1)));

// --- the fake fetch -------------------------------------------------------------------------

const CONFIG = Object.freeze({
  token: 'tok-Example_1',
  owner: 'Some-Owner',
  ownerType: 'User',
  apiUrl: 'https://api.example.test',
});
const baseOf = ({ apiUrl, ownerType, owner } = CONFIG) =>
  `${apiUrl}/${ownerType === 'User' ? 'users' : 'orgs'}/${owner}/packages/container/media-mcp/versions`;
const listUrl = (n, config = CONFIG) => `${baseOf(config)}?per_page=100&page=${n}&state=active`;
const deleteUrl = (id, config = CONFIG) => `${baseOf(config)}/${id}`;
const headersFor = (token) => ({
  Authorization: 'Bearer ' + token,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
});

const reply = (status, body = '') => ({ status, text: async () => body });
const json = (status, value) => reply(status, JSON.stringify(value));

// A fake fetch that records (url, init), answers one at a time through `respond`,
// and tracks how many requests were in flight at once.
const fakeFetch = (respond) => {
  const state = { calls: [], inFlight: 0, maxInFlight: 0 };
  state.fetch = async (url, init) => {
    state.calls.push({ url, init });
    state.inFlight += 1;
    state.maxInFlight = Math.max(state.maxInFlight, state.inFlight);
    try {
      await new Promise((resolve) => setImmediate(resolve));
      return await respond(String(url), init, state.calls.length);
    } finally {
      state.inFlight -= 1;
    }
  };
  return state;
};

// A fake API: GET answers pages[n-1] (or []), DELETE answers deleteStatus(id) (204 by default).
const api =
  ({ pages = [], listStatus = () => 200, deleteStatus = () => 204, listBody } = {}) =>
  (url, init) => {
    const method = init?.method;
    if (method === 'GET') {
      const n = Number(new URL(url).searchParams.get('page'));
      const status = listStatus(n);
      if (status !== 200) return reply(status, 'denied');
      if (listBody) return reply(200, listBody(n));
      return json(200, pages[n - 1] ?? []);
    }
    if (method === 'DELETE') return reply(deleteStatus(Number(url.split('/').at(-1))), '');
    return reply(418, '');
  };

// Asserts the recorded calls deep-equal [method, url] pairs, each with the contract's init.
const assertCalls = (calls, expected, token = CONFIG.token) => {
  assert.deepEqual(
    calls.map(({ url, init }) => [init?.method, String(url)]),
    expected,
  );
  for (const { init } of calls) {
    assert.deepEqual(init.headers, headersFor(token));
    assert.equal(init.redirect, 'error');
  }
};

const RESULT_KEYS = ['deleted', 'detail', 'failed', 'found', 'kept', 'ok', 'picked', 'young'];
const zeroFailure = (failed, detail) => ({ ok: false, failed, detail, found: 0, kept: 0, young: 0, picked: 0, deleted: 0 });
const NOTHING_TO_DO = Object.freeze({ ok: true, failed: null, detail: null, found: 0, kept: 0, young: 0, picked: 0, deleted: 0 });

// Calls pruneBuildImages with `config` and the run's time: `time` is spread into the options, so
// { now: T0 } by default, { now: x } for another time, and {} to leave `now` out.
const run = async (respondOrState, config = CONFIG, time = { now: T0 }) => {
  const { pruneBuildImages } = await load();
  const state = typeof respondOrState === 'function' ? fakeFetch(respondOrState) : respondOrState;
  const promise = pruneBuildImages({ fetch: state.fetch, ...config, ...time });
  assert.equal(typeof promise?.then, 'function', 'pruneBuildImages does not return a promise');
  const result = await promise;
  assert.deepEqual(Object.keys(result).sort(), RESULT_KEYS);
  return { result, state };
};

// --- P1: the module ---------------------------------------------------------------------------

test('P1: every static and dynamic import in the script is a node: built-in', () => {
  const text = readFileSync(scriptPath, 'utf8');
  const specifiers = [
    ...text.matchAll(/\bimport\s*(?:[\w$*{}\s,]+?\s*from\s*)?['"]([^'"]+)['"]/g),
    ...text.matchAll(/\bimport\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g),
    ...text.matchAll(/\bexport\s*[\w$*{}\s,]*?\s*from\s*['"]([^'"]+)['"]/g),
  ].map((m) => m[1]);
  for (const specifier of specifiers) assert.match(specifier, /^node:/, `import of ${specifier}`);
  assert.doesNotMatch(text, /\brequire\s*\(/, 'the script uses require');
});

test('P1: it exports exactly PACKAGE, KEEP, PER_PAGE, MAX_PAGES, BUILD_TAG, isBuildOnly, selectForDeletion and pruneBuildImages', async () => {
  const mod = await load();
  assert.deepEqual(Object.keys(mod).sort(), [
    'BUILD_TAG',
    'KEEP',
    'MAX_PAGES',
    'PACKAGE',
    'PER_PAGE',
    'isBuildOnly',
    'pruneBuildImages',
    'selectForDeletion',
  ]);
  assert.equal(mod.PACKAGE, 'media-mcp');
  assert.equal(mod.KEEP, 5);
  assert.equal(mod.PER_PAGE, 100);
  assert.equal(mod.MAX_PAGES, 50);
  assert.ok(mod.BUILD_TAG instanceof RegExp);
  assert.equal(mod.BUILD_TAG.source, '^build-[0-9a-f]{40}$');
  assert.equal(mod.BUILD_TAG.flags, '');
  assert.equal(typeof mod.isBuildOnly, 'function');
  assert.equal(typeof mod.selectForDeletion, 'function');
  assert.equal(typeof mod.pruneBuildImages, 'function');
});

// Calls fn with a new temporary directory, removed afterwards.
const withTempDir = async (fn) => {
  const dir = mkdtempSync(join(tmpdir(), 'prune-test-'));
  try {
    return await fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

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

test('P1: importing the script makes no request, writes nothing and leaves process.exitCode unchanged', async () => {
  await withTempDir(async (dir) => {
    const child = join(dir, 'import-only.mjs');
    writeFileSync(
      child,
      `const calls = [];
globalThis.fetch = async (url) => { calls.push(String(url)); return { status: 200, text: async () => '[]' }; };
const before = process.exitCode;
await import(${JSON.stringify(scriptUrl)});
await new Promise((resolve) => setTimeout(resolve, 300));
process.stdout.write('RESULT ' + JSON.stringify({ calls, before: before ?? null, after: process.exitCode ?? null }) + '\\n');
`,
    );
    // A valid env, so that a script that ran on import would make a request.
    const { code, stdout, stderr } = await runNode([child], {
      GH_TOKEN: 'tok-Example_1',
      OWNER: 'Some-Owner',
      OWNER_TYPE: 'User',
      GITHUB_API_URL: 'http://127.0.0.1:9',
    });
    assert.equal(stderr, '');
    assert.equal(stdout, 'RESULT ' + JSON.stringify({ calls: [], before: null, after: null }) + '\n');
    assert.equal(code, 0);
  });
});

// --- P2: isBuildOnly ----------------------------------------------------------------------------

test('P2: isBuildOnly is true for each 2xxx row of the fixture and false for each 3xxx row', async () => {
  const { isBuildOnly } = await load();
  const versions = fixture();
  ROWS.forEach(([id, , , expected], index) => {
    assert.equal(isBuildOnly(versions[index]), expected, `row ${id}`);
  });
});

test('P2: isBuildOnly is false, and does not throw, for null, 42, {}, { metadata: null } and other malformed values', async () => {
  const { isBuildOnly } = await load();
  const cases = [
    null,
    42,
    {},
    { metadata: null },
    undefined,
    'build-' + '1'.repeat(40),
    { metadata: 'x' },
    { metadata: {} },
    { metadata: { container: null } },
    { metadata: { container: 'x' } },
    { metadata: { container: {} } },
    { metadata: { container: { tags: null } } },
    { metadata: { container: { tags: b('1') } } },
    { metadata: { container: { tags: { 0: b('1'), length: 1 } } } },
    { metadata: { container: { tags: [] } } },
    { metadata: { container: { tags: [null] } } },
    { metadata: { container: { tags: [b('1'), 'latest'] } } },
    { metadata: { container: { tags: [b('1') + '\n'] } } },
    { metadata: { container: { tags: ['x' + b('1')] } } },
  ];
  cases.forEach((value, index) => {
    let result;
    assert.doesNotThrow(() => {
      result = isBuildOnly(value);
    }, `case ${index}`);
    assert.equal(result, false, `case ${index}: ${JSON.stringify(value)}`);
  });
});

test('P2: isBuildOnly is true for a minimal build version and for one with two build tags', async () => {
  const { isBuildOnly } = await load();
  assert.equal(isBuildOnly({ metadata: { container: { tags: [b('0')] } } }), true);
  assert.equal(isBuildOnly({ metadata: { container: { tags: [b('d'), b('e')] } } }), true);
});

// --- P3: selectForDeletion -----------------------------------------------------------------------

test('P3: selectForDeletion throws for a non-array argument', async () => {
  const { selectForDeletion } = await load();
  for (const value of [undefined, null, 42, 'x', {}, { 0: buildVersion(1, minute(1)), length: 1 }]) {
    assert.throws(() => selectForDeletion(value, T0), `value ${JSON.stringify(value)}`);
  }
});

test('P3: selectForDeletion is synchronous, returns the same objects oldest first, and does not mutate its input', async () => {
  const { selectForDeletion } = await load();
  const versions = fixture();
  const before = structuredClone(versions);
  const order = [...versions];
  const result = selectForDeletion(versions, T0);
  assert.ok(Array.isArray(result), 'result is not an array');
  assert.deepEqual(versions, before);
  order.forEach((version, index) => assert.equal(versions[index], version, `input order changed at ${index}`));
  assert.deepEqual(
    result.map((v) => v.id),
    PICKED_IDS,
  );
  for (const picked of result) {
    assert.equal(picked, versions.find((v) => v.id === picked.id), `not the same object: ${picked.id}`);
  }
});

const assertThrowsNamingNone = (selectForDeletion, versions, label) => {
  let caught;
  try {
    selectForDeletion(versions, T0);
  } catch (error) {
    caught = error;
  }
  assert.ok(caught instanceof Error, `${label}: did not throw an Error`);
  for (const id of ID_STRINGS) assert.ok(!String(caught.message).includes(id), `${label}: message names ${id}`);
};

test('P3: a build version with an unreadable created_at throws, and the message names no version', async () => {
  const { selectForDeletion } = await load();
  const bad = [
    42,
    '',
    'yesterday',
    '2026-13-01T00:00:00Z',
    '2026-02-30T00:00:00Z',
    '2026-11-01 08:00:00Z',
    null,
  ];
  assertThrowsNamingNone(selectForDeletion, fixtureChanging(2005, (v) => delete v.created_at), 'created_at missing');
  for (const value of bad) {
    assertThrowsNamingNone(
      selectForDeletion,
      fixtureChanging(2005, (v) => (v.created_at = value)),
      `created_at ${JSON.stringify(value)}`,
    );
  }
});

test('P3: created_at must be a real date and time in the contract\'s format', async () => {
  const { selectForDeletion } = await load();
  const bad = [
    '2026-00-01T00:00:00Z',
    '2026-11-00T00:00:00Z',
    '2026-02-29T00:00:00Z',
    '2026-04-31T00:00:00Z',
    '2026-11-01T24:00:00Z',
    '2026-11-01T08:60:00Z',
    '2026-11-01T08:00:60Z',
    '2026-11-01T08:00:00+24:00',
    '2026-11-01T08:00:00+05:60',
    '2026-11-01T08:00:00',
    '2026-11-01T08:00Z',
    '2026-11-01T08:00:00.Z',
    '2026-11-01T08:00:00.1234567890Z',
    '2026-11-01t08:00:00Z',
    '2026-11-01T08:00:00z',
    '2026-11-01T08:00:00+0500',
    ' 2026-11-01T08:00:00Z',
    '2026-11-01T08:00:00Z ',
    '+002026-11-01T08:00:00Z',
  ];
  for (const value of bad) {
    assertThrowsNamingNone(selectForDeletion, fixtureChanging(2005, (v) => (v.created_at = value)), `created_at ${value}`);
  }
  const good = [
    '2024-02-29T00:00:00Z',
    '2026-11-05T08:00:00.123456789Z',
    '2026-11-05T13:30:00+05:30',
    '2026-11-05T08:00:00-00:00',
    '2026-11-05T08:00:00.5+00:00',
    '2026-12-31T23:59:59Z',
  ];
  for (const value of good) {
    assert.doesNotThrow(() => selectForDeletion(fixtureChanging(2005, (v) => (v.created_at = value)), T0), `created_at ${value}`);
  }
});

test('P3: a build version whose id is not a positive safe integer throws, and the message names no version', async () => {
  const { selectForDeletion } = await load();
  for (const value of [0, -1, 1.5, '2001', null, Number.MAX_SAFE_INTEGER + 1, Number.NaN, Infinity]) {
    assertThrowsNamingNone(selectForDeletion, fixtureChanging(2005, (v) => (v.id = value)), `id ${String(value)}`);
  }
  assertThrowsNamingNone(selectForDeletion, fixtureChanging(2005, (v) => delete v.id), 'id missing');
});

test('P3: two build versions with the id 2001 throw, and the message names no version', async () => {
  const { selectForDeletion } = await load();
  assertThrowsNamingNone(selectForDeletion, duplicateIdFixture(), 'duplicate id 2001');
});

test('P3: the same defects on a version that is not a build version do not throw, and it is never returned', async () => {
  const { selectForDeletion, isBuildOnly } = await load();
  const defects = [
    (v) => delete v.created_at,
    (v) => (v.created_at = 42),
    (v) => (v.created_at = ''),
    (v) => (v.created_at = 'yesterday'),
    (v) => (v.created_at = '2026-13-01T00:00:00Z'),
    (v) => (v.created_at = '2026-02-30T00:00:00Z'),
    (v) => (v.created_at = '2026-11-01 08:00:00Z'),
    (v) => (v.id = 0),
    (v) => (v.id = -1),
    (v) => (v.id = 1.5),
    (v) => (v.id = '2001'),
    (v) => (v.id = 2001),
    (v) => delete v.id,
  ];
  for (const nonBuildId of [3001, 3002, 3005, 3006]) {
    defects.forEach((defect, index) => {
      const versions = fixtureChanging(nonBuildId, defect);
      const buildOnes = versions.filter((v) => isBuildOnly(v));
      assert.equal(buildOnes.length, 8);
      let result;
      assert.doesNotThrow(() => {
        result = selectForDeletion(versions, T0);
      }, `row ${nonBuildId}, defect ${index}`);
      assert.deepEqual(
        result.map((v) => v.id),
        PICKED_IDS,
        `row ${nonBuildId}, defect ${index}`,
      );
      // The 2001 returned is the build version, not the defective non-build one.
      for (const picked of result) assert.ok(buildOnes.includes(picked), `row ${nonBuildId}, defect ${index}`);
    });
  }
});

test('P3: build versions are ordered by the instant of created_at, not by its text', async () => {
  const { selectForDeletion } = await load();
  // By text, 6's created_at sorts newest; by instant (05:00Z) it is the oldest.
  const versions = [
    buildVersion(1, '2026-11-01T06:00:00Z'),
    buildVersion(2, '2026-11-01T07:00:00Z'),
    buildVersion(3, '2026-11-01T08:00:00Z'),
    buildVersion(4, '2026-11-01T09:00:00Z'),
    buildVersion(5, '2026-11-01T09:30:00Z'),
    buildVersion(6, '2026-11-01T10:00:00+05:00'),
  ];
  assert.deepEqual(
    selectForDeletion(versions, T0).map((v) => v.id),
    [6],
  );
  // And a later instant written with a negative offset is newer.
  const others = [
    buildVersion(11, '2026-11-01T06:00:00Z'),
    buildVersion(12, '2026-11-01T07:00:00Z'),
    buildVersion(13, '2026-11-01T08:00:00Z'),
    buildVersion(14, '2026-11-01T09:00:00Z'),
    buildVersion(15, '2026-11-01T09:30:00Z'),
    buildVersion(16, '2026-11-01T05:00:00-08:00'),
  ];
  assert.deepEqual(
    selectForDeletion(others, T0).map((v) => v.id),
    [11],
  );
});

test('P3: an equal instant written two ways is a tie, broken by the higher id being newer', async () => {
  const { selectForDeletion } = await load();
  const versions = [
    buildVersion(30, '2026-11-01T08:00:00Z'),
    buildVersion(31, '2026-11-01T09:00:00+01:00'),
    buildVersion(32, '2026-11-02T08:00:00Z'),
    buildVersion(33, '2026-11-03T08:00:00Z'),
    buildVersion(34, '2026-11-04T08:00:00Z'),
    buildVersion(35, '2026-11-05T08:00:00Z'),
    buildVersion(36, '2026-11-06T08:00:00Z'),
  ];
  // 30 and 31 are the same instant; 31 (higher id) is newer, so 30 goes first.
  assert.deepEqual(
    selectForDeletion(versions, T0).map((v) => v.id),
    [30, 31],
  );
  assert.deepEqual(
    selectForDeletion([...versions].reverse(), T0).map((v) => v.id),
    [30, 31],
  );
});

test('P3: instants that differ below a millisecond are ordered by the instant, not by id', async () => {
  const { selectForDeletion } = await load();
  const versions = [
    buildVersion(42, '2026-11-01T08:00:00.0000001Z'),
    buildVersion(41, '2026-11-01T08:00:00Z'),
    buildVersion(43, '2026-11-02T08:00:00Z'),
    buildVersion(44, '2026-11-03T08:00:00Z'),
    buildVersion(45, '2026-11-04T08:00:00Z'),
    buildVersion(46, '2026-11-05T08:00:00Z'),
  ];
  // 41 is 100 ns older than 42, so 41 is the one beyond the newest five.
  assert.deepEqual(
    selectForDeletion(versions, T0).map((v) => v.id),
    [41],
  );
});

test('Edge case (P3, P6): within one second the fraction decides before the id, so the newer build with the lower id is kept', async () => {
  const { selectForDeletion } = await load();
  const versions = [
    buildVersion(51, '2026-11-01T08:00:00.900Z'),
    buildVersion(52, '2026-11-01T08:00:00.100Z'),
    buildVersion(53, '2026-11-02T08:00:00Z'),
    buildVersion(54, '2026-11-03T08:00:00Z'),
    buildVersion(55, '2026-11-04T08:00:00Z'),
    buildVersion(56, '2026-11-05T08:00:00Z'),
  ];
  // 51 is 800 ms newer than 52 although its id is lower, so 52 is the one beyond the newest five.
  assert.deepEqual(selectForDeletion(versions, T0).map((v) => v.id), [52]);
  assert.deepEqual(selectForDeletion([...versions].reverse(), T0).map((v) => v.id), [52]);
});

// --- P4: the worked fixture ---------------------------------------------------------------------

test('P4: the fixture picks 2001, 2002, 2004, oldest first, out of 8 build versions', async () => {
  const { selectForDeletion, isBuildOnly } = await load();
  const versions = fixture();
  assert.equal(versions.filter(isBuildOnly).length, 8);
  assert.deepEqual(
    selectForDeletion(versions, T0).map((v) => v.id),
    PICKED_IDS,
  );
});

test('P4: the fixture listed in reverse gives the same result', async () => {
  const { selectForDeletion } = await load();
  assert.deepEqual(
    selectForDeletion(fixture().reverse(), T0).map((v) => v.id),
    PICKED_IDS,
  );
});

test('P4: the fixture without the 3xxx rows gives the same result', async () => {
  const { selectForDeletion } = await load();
  const versions = fixture().filter((v) => v.id < 3000);
  assert.deepEqual(
    selectForDeletion(versions, T0).map((v) => v.id),
    PICKED_IDS,
  );
  assert.deepEqual(
    selectForDeletion(versions.reverse(), T0).map((v) => v.id),
    PICKED_IDS,
  );
});

test('P4: 5 or fewer build versions, [] and only 3xxx rows give []', async () => {
  const { selectForDeletion } = await load();
  assert.deepEqual(selectForDeletion([], T0), []);
  assert.deepEqual(selectForDeletion(fixture().filter((v) => v.id > 3000), T0), []);
  for (let n = 1; n <= 5; n += 1) assert.deepEqual(selectForDeletion(buildSeries(n), T0), [], `${n} build versions`);
  // Five build versions among all the 3xxx rows.
  const five = fixture().filter((v) => v.id > 3000 || [2005, 2006, 2007, 2008, 2009].includes(v.id));
  assert.deepEqual(selectForDeletion(five, T0), []);
});

test('P4: 6 build versions give exactly the oldest one', async () => {
  const { selectForDeletion } = await load();
  const six = buildSeries(6);
  const result = selectForDeletion([...six].reverse(), T0);
  assert.equal(result.length, 1);
  assert.equal(result[0], six[0]);
});

test('P4: a version with two build tags is a build version, counted and picked', async () => {
  const { selectForDeletion, isBuildOnly } = await load();
  const double = buildVersion(100, '2026-10-30T08:00:00Z', [b('d'), b('e')]);
  assert.equal(isBuildOnly(double), true);
  // Oldest of six build versions: it is picked.
  const versions = [double, ...fixture().filter((v) => [2005, 2006, 2007, 2008, 2009].includes(v.id))];
  assert.deepEqual(
    selectForDeletion(versions, T0).map((v) => v.id),
    [100],
  );
  // With the whole fixture, it is the oldest of 9 build versions.
  assert.deepEqual(
    selectForDeletion([...fixture(), double], T0).map((v) => v.id),
    [100, ...PICKED_IDS],
  );
});

// --- P5 to P9: pruneBuildImages ------------------------------------------------------------------

test('P5: on success the result is exactly { ok: true, failed: null, detail: null, found, kept, young, picked, deleted }', async () => {
  const { result } = await run(api({ pages: [fixture()] }));
  assert.deepEqual(result, { ok: true, failed: null, detail: null, found: 8, kept: 5, young: 0, picked: 3, deleted: 3 });
});

test('P5: the promise resolves, never rejects, when fetch throws synchronously or rejects', async () => {
  const { pruneBuildImages } = await load();
  const throwing = () => {
    throw new Error('boom');
  };
  const rejecting = async () => {
    throw new TypeError('fetch failed');
  };
  for (const fetch of [throwing, rejecting]) {
    const result = await pruneBuildImages({ fetch, ...CONFIG, now: T0 });
    assert.deepEqual(result, zeroFailure('list', 'network'));
  }
});

test('P5: pruneBuildImages writes nothing to stdout or stderr, in success and in every kind of failure', async () => {
  await withTempDir(async (dir) => {
    const child = join(dir, 'quiet.mjs');
    writeFileSync(
      child,
      `const { pruneBuildImages } = await import(${JSON.stringify(scriptUrl)});
const fixture = ${JSON.stringify(fixture())};
const config = ${JSON.stringify({ ...CONFIG, now: T0 })};
const reply = (status, body = '') => ({ status, text: async () => body });
const make = (listStatus, deleteStatus, body) => async (url, init) => {
  if (init.method === 'GET') return listStatus === 200 ? reply(200, body ?? JSON.stringify(new URL(url).searchParams.get('page') === '1' ? fixture : [])) : reply(listStatus, 'denied');
  return reply(deleteStatus(Number(url.split('/').at(-1))), 'denied');
};
const dup = fixture.map((v) => (v.id === 2005 ? { ...v, id: 2001 } : v));
const results = [];
results.push(await pruneBuildImages({ ...config, fetch: make(200, () => 204) }));
results.push(await pruneBuildImages({ ...config, fetch: make(403, () => 204) }));
results.push(await pruneBuildImages({ ...config, fetch: make(200, () => 204, 'not json') }));
results.push(await pruneBuildImages({ ...config, fetch: make(200, () => 204, JSON.stringify(dup)) }));
results.push(await pruneBuildImages({ ...config, fetch: make(200, (id) => (id === 2002 ? 403 : 204)) }));
results.push(await pruneBuildImages({ ...config, fetch: async () => { throw new Error('boom'); } }));
results.push(await pruneBuildImages({ ...config, ownerType: 'user', fetch: make(200, () => 204) }));
await new Promise((resolve) => setTimeout(resolve, 100));
process.stdout.write('RESULT ' + JSON.stringify(results.map((r) => r.failed)) + '\\n');
`,
    );
    const { code, stdout, stderr } = await runNode([child]);
    assert.equal(stderr, '');
    assert.equal(stdout, 'RESULT ' + JSON.stringify([null, 'list', 'list', 'select', 'delete', 'list', 'config']) + '\n');
    assert.equal(code, 0);
  });
});

test('P6: an invalid configuration fails with config before any request', async () => {
  const bad = [
    { ownerType: 'user' },
    { ownerType: 'Bot' },
    { ownerType: '' },
    { ownerType: undefined },
    { ownerType: 'organization' },
    { ownerType: 'Users' },
    { owner: '' },
    { owner: 'a/b' },
    { owner: 'a b' },
    { owner: undefined },
    { owner: '-abc' },
    { owner: 'a'.repeat(40) },
    { owner: 'a_b' },
    { owner: 'a..b' },
    { token: '' },
    { token: 'x y' },
    { token: undefined },
    { token: 42 },
    { token: 'abc\n' },
    { token: 'abcé' },
    { apiUrl: 'http://api.github.com' },
    { apiUrl: 'https://api.github.com/' },
    { apiUrl: undefined },
    { apiUrl: '' },
    { apiUrl: 'http://localhost:8080' },
    { apiUrl: 'http://127.0.0.1:8080/' },
    { apiUrl: 'http://127.0.0.1' },
    { apiUrl: 'https://api.github.com/api/v3/' },
    { apiUrl: 'https://user@api.github.com' },
    { apiUrl: 'https://api.github.com?x=1' },
    { apiUrl: 'https://api.github.com#x' },
  ];
  for (const change of bad) {
    const state = fakeFetch(api({ pages: [fixture()] }));
    const { result } = await run(state, { ...CONFIG, ...change });
    assert.deepEqual(result, zeroFailure('config', null), JSON.stringify(change));
    assert.equal(state.calls.length, 0, `fetch called for ${JSON.stringify(change)}`);
  }
});

test('P6: Organization uses the orgs segment, the owner is used as given, and apiUrl may have a port and a path', async () => {
  const configs = [
    { ...CONFIG, ownerType: 'Organization', owner: 'My-Org' },
    { ...CONFIG, owner: 'A' + 'b'.repeat(38) },
    { ...CONFIG, apiUrl: 'https://ghe.example.test:8443/api/v3' },
    { ...CONFIG, apiUrl: 'http://127.0.0.1:8080' },
    { ...CONFIG, token: '!~ghp_Example' },
  ];
  for (const config of configs) {
    const state = fakeFetch(api({ pages: [[]] }));
    const { result } = await run(state, config);
    assert.deepEqual(result, NOTHING_TO_DO, JSON.stringify(config));
    assertCalls(state.calls, [['GET', listUrl(1, config)]], config.token);
  }
  assert.equal(
    listUrl(1, { ...CONFIG, ownerType: 'Organization', owner: 'My-Org' }),
    'https://api.example.test/orgs/My-Org/packages/container/media-mcp/versions?per_page=100&page=1&state=active',
  );
});

test('P7: the fixture is listed once, then the picked versions are deleted oldest first, each with the contract\'s headers and redirect: error', async () => {
  const { result, state } = await run(api({ pages: [fixture()] }));
  assertCalls(state.calls, [
    ['GET', listUrl(1)],
    ['DELETE', deleteUrl(2001)],
    ['DELETE', deleteUrl(2002)],
    ['DELETE', deleteUrl(2004)],
  ]);
  assert.equal(
    state.calls[0].url.toString(),
    'https://api.example.test/users/Some-Owner/packages/container/media-mcp/versions?per_page=100&page=1&state=active',
  );
  assert.equal(result.deleted, 3);
});

test('P7: requests go one at a time', async () => {
  const pages = [buildSeries(100), buildSeries(110).slice(100)];
  const state = fakeFetch(api({ pages }));
  const { result } = await run(state);
  assert.equal(state.maxInFlight, 1);
  assert.equal(result.deleted, 105);
});

test('P7: no URL is taken from a response (url fields and a Link header are ignored)', async () => {
  const elsewhere = 'https://elsewhere.example.test';
  const withUrls = (versions) =>
    versions.map((v) => ({ ...v, url: `${elsewhere}/v/${v.id}`, html_url: `${elsewhere}/h/${v.id}`, package_html_url: elsewhere }));
  const pages = [withUrls(buildSeries(100)), withUrls(buildSeries(107).slice(100))];
  const respond = (url, init) => {
    const answer = api({ pages })(url, init);
    if (init?.method !== 'GET') return answer;
    return answer.text().then(
      (body) => new Response(body, { status: 200, headers: { Link: `<${elsewhere}/next?page=9>; rel="next"`, Location: elsewhere } }),
    );
  };
  const { result, state } = await run(respond);
  assert.ok(state.calls.every(({ url }) => String(url).startsWith(baseOf())), 'a request left the API base');
  assertCalls(state.calls, [
    ['GET', listUrl(1)],
    ['GET', listUrl(2)],
    ...buildSeries(102).map((v) => ['DELETE', deleteUrl(v.id)]),
  ]);
  assert.deepEqual(result, { ok: true, failed: null, detail: null, found: 107, kept: 5, young: 0, picked: 102, deleted: 102 });
});

test('P7: 230 versions over pages of 100, 100 and 30 take three GETs, then the deletions oldest first', async () => {
  const all = buildSeries(230);
  // Listed newest first, as GitHub does, so that the pages are not in age order.
  const listed = [...all].reverse();
  const pages = [listed.slice(0, 100), listed.slice(100, 200), listed.slice(200)];
  const { result, state } = await run(api({ pages }));
  const expected = [
    ['GET', listUrl(1)],
    ['GET', listUrl(2)],
    ['GET', listUrl(3)],
    ...all.slice(0, 225).map((v) => ['DELETE', deleteUrl(v.id)]),
  ];
  assertCalls(state.calls, expected);
  assert.deepEqual(result, { ok: true, failed: null, detail: null, found: 230, kept: 5, young: 0, picked: 225, deleted: 225 });
});

test('P7: exactly 100 versions take a second GET, answered [], then the deletions', async () => {
  const all = buildSeries(100);
  const { result, state } = await run(api({ pages: [all, []] }));
  assertCalls(state.calls, [
    ['GET', listUrl(1)],
    ['GET', listUrl(2)],
    ...all.slice(0, 95).map((v) => ['DELETE', deleteUrl(v.id)]),
  ]);
  assert.deepEqual(result, { ok: true, failed: null, detail: null, found: 100, kept: 5, young: 0, picked: 95, deleted: 95 });
});

test('P7: a page of 99 entries ends the listing', async () => {
  const pages = [Array.from({ length: 99 }, (_, i) => otherVersion(i + 1))];
  const { result, state } = await run(api({ pages }));
  assertCalls(state.calls, [['GET', listUrl(1)]]);
  assert.deepEqual(result, NOTHING_TO_DO);
});

test('P8a: a listing answering other than 200 fails with list and HTTP <status>, and nothing is deleted', async () => {
  for (const status of [403, 404, 500, 201, 204, 301]) {
    const state = fakeFetch(api({ pages: [fixture()], listStatus: () => status }));
    const { result } = await run(state);
    assert.deepEqual(result, zeroFailure('list', `HTTP ${status}`), `status ${status}`);
    assertCalls(state.calls, [['GET', listUrl(1)]]);
  }
});

test('P8a: a second page answering 403 after a full first page fails with list, counts 0, and nothing is deleted', async () => {
  const state = fakeFetch(api({ pages: [buildSeries(100), buildSeries(110).slice(100)], listStatus: (n) => (n === 2 ? 403 : 200) }));
  const { result } = await run(state);
  assert.deepEqual(result, zeroFailure('list', 'HTTP 403'));
  assertCalls(state.calls, [
    ['GET', listUrl(1)],
    ['GET', listUrl(2)],
  ]);
});

test('P8b: a 200 whose body is not JSON, or not an array, fails with list and body', async () => {
  for (const body of ['not json', '', '<html></html>', '{}', 'null', '"x"', '42', '{"0":1}', '[1,']) {
    const state = fakeFetch(api({ listBody: () => body }));
    const { result } = await run(state);
    assert.deepEqual(result, zeroFailure('list', 'body'), `body ${JSON.stringify(body)}`);
    assertCalls(state.calls, [['GET', listUrl(1)]]);
  }
});

test('P8b: a bad body on page 2 fails with list and body, and nothing is deleted', async () => {
  const state = fakeFetch(api({ listBody: (n) => (n === 1 ? JSON.stringify(buildSeries(100)) : '{"message":"x"}') }));
  const { result } = await run(state);
  assert.deepEqual(result, zeroFailure('list', 'body'));
  assertCalls(state.calls, [
    ['GET', listUrl(1)],
    ['GET', listUrl(2)],
  ]);
});

test('P8c: fetch throwing or rejecting on a listing fails with list and network', async () => {
  const throwing = { calls: [] };
  throwing.fetch = (url, init) => {
    throwing.calls.push({ url, init });
    throw new Error('boom');
  };
  const { result: thrown } = await run(throwing);
  assert.deepEqual(thrown, zeroFailure('list', 'network'));
  assertCalls(throwing.calls, [['GET', listUrl(1)]]);

  const rejecting = fakeFetch(() => Promise.reject(new TypeError('fetch failed')));
  const { result: rejected } = await run(rejecting);
  assert.deepEqual(rejected, zeroFailure('list', 'network'));
  assertCalls(rejecting.calls, [['GET', listUrl(1)]]);

  // On page 2, after a full page 1.
  const later = fakeFetch((url, init, n) => (n === 1 ? json(200, buildSeries(100)) : Promise.reject(new Error('reset'))));
  const { result: laterResult } = await run(later);
  assert.deepEqual(laterResult, zeroFailure('list', 'network'));
  assertCalls(later.calls, [
    ['GET', listUrl(1)],
    ['GET', listUrl(2)],
  ]);
});

test('P8c: a listing status that is not an integer 100-599 fails with list and network', async () => {
  for (const status of [99, 600, 0, 200.5, '200', undefined, null, Number.NaN]) {
    const state = fakeFetch(() => ({ status, text: async () => JSON.stringify(fixture()) }));
    const { result } = await run(state);
    assert.deepEqual(result, zeroFailure('list', 'network'), `status ${String(status)}`);
    assertCalls(state.calls, [['GET', listUrl(1)]]);
  }
});

test('P8d: page 50 holding 100 entries fails with list and pages, after exactly 50 GETs', async () => {
  const page = (n) => Array.from({ length: 100 }, (_, i) => otherVersion(n * 1000 + i));
  const state = fakeFetch(api({ listBody: (n) => JSON.stringify(page(n)) }));
  const { result } = await run(state);
  assert.deepEqual(result, zeroFailure('list', 'pages'));
  assertCalls(
    state.calls,
    Array.from({ length: 50 }, (_, i) => ['GET', listUrl(i + 1)]),
  );
});

test('P8d: page 50 holding 99 entries ends the listing normally', async () => {
  const page = (n) => Array.from({ length: n === 50 ? 99 : 100 }, (_, i) => otherVersion(n * 1000 + i));
  const state = fakeFetch(api({ listBody: (n) => JSON.stringify(page(n)) }));
  const { result } = await run(state);
  assert.deepEqual(result, NOTHING_TO_DO);
  assert.equal(state.calls.length, 50);
});

test('P8e: selectForDeletion throwing fails with select, found = build versions, kept = found, and nothing is deleted', async () => {
  const state = fakeFetch(api({ pages: [duplicateIdFixture()] }));
  const { result } = await run(state);
  assert.deepEqual(result, { ok: false, failed: 'select', detail: null, found: 8, kept: 8, young: 0, picked: 0, deleted: 0 });
  assertCalls(state.calls, [['GET', listUrl(1)]]);

  const badDate = fixtureChanging(2009, (v) => (v.created_at = 'yesterday'));
  const other = fakeFetch(api({ pages: [badDate] }));
  const { result: otherResult } = await run(other);
  assert.deepEqual(otherResult, { ok: false, failed: 'select', detail: null, found: 8, kept: 8, young: 0, picked: 0, deleted: 0 });
  assertCalls(other.calls, [['GET', listUrl(1)]]);
});

test('P8f: the 2nd of 3 deletions answering 403 stops there: 2 DELETEs, deleted 1', async () => {
  const state = fakeFetch(api({ pages: [fixture()], deleteStatus: (id) => (id === 2002 ? 403 : 204) }));
  const { result } = await run(state);
  assert.deepEqual(result, { ok: false, failed: 'delete', detail: 'HTTP 403', found: 8, kept: 5, young: 0, picked: 3, deleted: 1 });
  assertCalls(state.calls, [
    ['GET', listUrl(1)],
    ['DELETE', deleteUrl(2001)],
    ['DELETE', deleteUrl(2002)],
  ]);
});

test('P8f: a deletion answering anything but 204 stops there with HTTP <status>', async () => {
  for (const status of [200, 202, 404, 500]) {
    const state = fakeFetch(api({ pages: [fixture()], deleteStatus: () => status }));
    const { result } = await run(state);
    assert.deepEqual(result, { ok: false, failed: 'delete', detail: `HTTP ${status}`, found: 8, kept: 5, young: 0, picked: 3, deleted: 0 }, `status ${status}`);
    assertCalls(state.calls, [
      ['GET', listUrl(1)],
      ['DELETE', deleteUrl(2001)],
    ]);
  }
});

test('P8f: a deletion whose fetch throws, rejects, or answers a status that is not an integer 100-599 stops there with network', async () => {
  const cases = [
    () => {
      throw new Error('boom');
    },
    () => Promise.reject(new TypeError('fetch failed')),
    () => ({ status: 600, text: async () => '' }),
    () => ({ status: '204', text: async () => '' }),
    () => ({ status: undefined, text: async () => '' }),
  ];
  for (const [index, onThird] of cases.entries()) {
    const state = { calls: [] };
    state.fetch = (url, init) => {
      state.calls.push({ url, init });
      if (init.method === 'GET') return Promise.resolve(json(200, fixture()));
      if (String(url).endsWith('/2004')) return onThird();
      return Promise.resolve(reply(204));
    };
    const { result } = await run(state);
    assert.deepEqual(result, { ok: false, failed: 'delete', detail: 'network', found: 8, kept: 5, young: 0, picked: 3, deleted: 2 }, `case ${index}`);
    assertCalls(state.calls, [
      ['GET', listUrl(1)],
      ['DELETE', deleteUrl(2001)],
      ['DELETE', deleteUrl(2002)],
      ['DELETE', deleteUrl(2004)],
    ]);
  }
});

test('P9: a first page [] is nothing to do', async () => {
  const state = fakeFetch(api({ pages: [[]] }));
  const { result } = await run(state);
  assert.deepEqual(result, NOTHING_TO_DO);
  assertCalls(state.calls, [['GET', listUrl(1)]]);
});

test('P9: 5 or fewer build versions, or only 3xxx rows, are nothing to do', async () => {
  for (const n of [1, 5]) {
    const state = fakeFetch(api({ pages: [[...buildSeries(n), ...fixture().filter((v) => v.id > 3000)]] }));
    const { result } = await run(state);
    assert.deepEqual(result, { ok: true, failed: null, detail: null, found: n, kept: n, young: 0, picked: 0, deleted: 0 });
    assertCalls(state.calls, [['GET', listUrl(1)]]);
  }
  const state = fakeFetch(api({ pages: [fixture().filter((v) => v.id > 3000)] }));
  const { result } = await run(state);
  assert.deepEqual(result, NOTHING_TO_DO);
  assertCalls(state.calls, [['GET', listUrl(1)]]);
});

// --- P10, P11: the command line ------------------------------------------------------------------

const MARKER_OWNER = 'Marker-Owner-7';
const MARKER_TOKEN = 'markertoken-5c1e9';
const MARKER_BODY = 'MARKERBODY-77';

// A node:http server on 127.0.0.1 that answers through `handle(method, url)` and records requests.
const withServer = async (handle, fn) => {
  const requests = [];
  const server = createServer((req, res) => {
    req.resume();
    req.on('end', () => {
      requests.push({
        method: req.method,
        url: req.url,
        authorization: req.headers.authorization,
        accept: req.headers.accept,
        apiVersion: req.headers['x-github-api-version'],
      });
      const { status, body = '' } = handle(req.method, req.url);
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(status === 204 ? undefined : body);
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

const serverApi =
  ({ pages = [], listStatus = 200, deleteStatus = () => 204, body = MARKER_BODY } = {}) =>
  (method, url) => {
    if (method === 'GET') {
      if (listStatus !== 200) return { status: listStatus, body };
      const n = Number(new URL(url, 'http://x').searchParams.get('page'));
      return { status: 200, body: JSON.stringify(pages[n - 1] ?? []) };
    }
    if (method === 'DELETE') {
      const status = deleteStatus(Number(url.split('/').at(-1)));
      return { status, body: status === 204 ? '' : body };
    }
    return { status: 405, body };
  };

const cliEnv = (apiUrl, extra = {}) => ({
  GH_TOKEN: MARKER_TOKEN,
  OWNER: MARKER_OWNER,
  OWNER_TYPE: 'User',
  GITHUB_API_URL: apiUrl,
  ...extra,
});
const runCli = (env, args = [], nodeArgs = []) => runNode([...nodeArgs, scriptPath, ...args], env);
const serverPath = (segment = 'users', owner = MARKER_OWNER) => `/${segment}/${owner}/packages/container/media-mcp/versions`;

const assertOk = (out, line) => {
  assert.equal(out.stderr, '');
  assert.equal(out.stdout, line + '\n');
  assert.equal(out.code, 0);
};
const assertFailed = (out, line) => {
  assert.equal(out.stdout, '');
  assert.equal(out.stderr, line + '\n');
  assert.equal(out.code, 1);
};
const CONFIG_LINE = 'prune-build-images: failed: config; build versions found 0, kept 0, young 0, deleted 0 of 0';

test('P10: a successful prune writes one line to stdout and exits 0', async () => {
  await withServer(serverApi({ pages: [fixture()] }), async (apiUrl, requests) => {
    const out = await runCli(cliEnv(apiUrl));
    assertOk(out, 'prune-build-images: build versions found 8, kept 5, young 0, deleted 3');
    assert.deepEqual(
      requests.map((r) => [r.method, r.url]),
      [
        ['GET', serverPath() + '?per_page=100&page=1&state=active'],
        ['DELETE', serverPath() + '/2001'],
        ['DELETE', serverPath() + '/2002'],
        ['DELETE', serverPath() + '/2004'],
      ],
    );
    for (const r of requests) {
      assert.equal(r.authorization, 'Bearer ' + MARKER_TOKEN);
      assert.equal(r.accept, 'application/vnd.github+json');
      assert.equal(r.apiVersion, '2022-11-28');
    }
  });
});

test('P10: nothing to do writes the success line with zeros and exits 0', async () => {
  await withServer(serverApi({ pages: [[]] }), async (apiUrl, requests) => {
    assertOk(await runCli(cliEnv(apiUrl)), 'prune-build-images: build versions found 0, kept 0, young 0, deleted 0');
    assert.equal(requests.length, 1);
  });
});

test('P10: OWNER_TYPE Organization lists through orgs', async () => {
  await withServer(serverApi({ pages: [[]] }), async (apiUrl, requests) => {
    assertOk(await runCli(cliEnv(apiUrl, { OWNER_TYPE: 'Organization' })), 'prune-build-images: build versions found 0, kept 0, young 0, deleted 0');
    assert.deepEqual(
      requests.map((r) => r.url),
      [serverPath('orgs') + '?per_page=100&page=1&state=active'],
    );
  });
});

test('P10: a listing answering 403 writes the failure line with (HTTP 403) to stderr and exits 1', async () => {
  await withServer(serverApi({ listStatus: 403 }), async (apiUrl, requests) => {
    assertFailed(await runCli(cliEnv(apiUrl)), 'prune-build-images: failed: list (HTTP 403); build versions found 0, kept 0, young 0, deleted 0 of 0');
    assert.equal(requests.length, 1);
  });
});

test('P10: the 2nd deletion answering 403 writes the contract\'s example line and exits 1', async () => {
  await withServer(serverApi({ pages: [fixture()], deleteStatus: (id) => (id === 2002 ? 403 : 204) }), async (apiUrl, requests) => {
    assertFailed(
      await runCli(cliEnv(apiUrl)),
      'prune-build-images: failed: delete (HTTP 403); build versions found 8, kept 5, young 0, deleted 1 of 3',
    );
    assert.deepEqual(
      requests.map((r) => r.method),
      ['GET', 'DELETE', 'DELETE'],
    );
  });
});

test('P10: a selection failure writes the failure line without a parenthesis and exits 1', async () => {
  await withServer(serverApi({ pages: [duplicateIdFixture()] }), async (apiUrl, requests) => {
    assertFailed(await runCli(cliEnv(apiUrl)), 'prune-build-images: failed: select; build versions found 8, kept 8, young 0, deleted 0 of 0');
    assert.deepEqual(
      requests.map((r) => r.method),
      ['GET'],
    );
  });
});

test('P10: a body that is not JSON writes failed: list (body)', async () => {
  await withServer(() => ({ status: 200, body: 'not json' }), async (apiUrl) => {
    assertFailed(await runCli(cliEnv(apiUrl)), 'prune-build-images: failed: list (body); build versions found 0, kept 0, young 0, deleted 0 of 0');
  });
});

test('P10: a server that cannot be reached writes failed: list (network)', async () => {
  // A port that was just free: the connection is refused.
  const port = await withServer(() => ({ status: 500 }), async (apiUrl) => apiUrl);
  assertFailed(await runCli(cliEnv(port)), 'prune-build-images: failed: list (network); build versions found 0, kept 0, young 0, deleted 0 of 0');
});

test('P10: any argument gives failed: config without a request', async () => {
  await withServer(serverApi({ pages: [fixture()] }), async (apiUrl, requests) => {
    for (const args of [['extra'], ['--dry-run'], [''], ['a', 'b']]) {
      assertFailed(await runCli(cliEnv(apiUrl), args), CONFIG_LINE);
    }
    assert.equal(requests.length, 0);
  });
});

test('P10: a missing or invalid variable gives failed: config without a request', async () => {
  await withServer(serverApi({ pages: [fixture()] }), async (apiUrl, requests) => {
    const env = cliEnv(apiUrl);
    const cases = [
      { ...env, GH_TOKEN: undefined },
      { ...env, GH_TOKEN: '' },
      { ...env, OWNER: undefined },
      { ...env, OWNER: 'a/b' },
      { ...env, OWNER_TYPE: undefined },
      { ...env, OWNER_TYPE: 'user' },
      { ...env, OWNER_TYPE: 'Bot' },
      { ...env, GITHUB_API_URL: apiUrl + '/' },
      { ...env, GITHUB_API_URL: apiUrl.replace('127.0.0.1', 'localhost') },
      // It reads only GH_TOKEN, OWNER, OWNER_TYPE and GITHUB_API_URL.
      { ...env, GH_TOKEN: undefined, GITHUB_TOKEN: MARKER_TOKEN, TOKEN: MARKER_TOKEN, INPUT_TOKEN: MARKER_TOKEN },
      { ...env, OWNER: undefined, GITHUB_REPOSITORY_OWNER: MARKER_OWNER },
      { ...env, OWNER_TYPE: undefined, GITHUB_OWNER_TYPE: 'User' },
    ];
    for (const caseEnv of cases) {
      const clean = Object.fromEntries(Object.entries(caseEnv).filter(([, value]) => value !== undefined));
      assertFailed(await runCli(clean), CONFIG_LINE);
    }
    assert.equal(requests.length, 0);
  });
});

// A fetch stub loaded with --import: it records each URL to a file and answers [] or throws on access.
const withFetchStub = async (stubBody, fn) =>
  withTempDir(async (dir) => {
    const log = join(dir, 'fetch.log');
    const stub = join(dir, 'stub.mjs');
    writeFileSync(stub, `import { appendFileSync } from 'node:fs';\nconst log = ${JSON.stringify(log)};\n${stubBody}\n`);
    writeFileSync(log, '');
    return fn(pathToFileURL(stub).href, () => readFileSync(log, 'utf8').split('\n').filter(Boolean));
  });

test('P10: GITHUB_API_URL unset or empty gives https://api.github.com, through the global fetch', async () => {
  await withFetchStub(
    `globalThis.fetch = async (url, init) => { appendFileSync(log, init.method + ' ' + String(url) + '\\n'); return { status: 200, text: async () => '[]' }; };`,
    async (stubUrl, logged) => {
      for (const apiUrl of [undefined, '']) {
        const env = cliEnv(apiUrl);
        if (apiUrl === undefined) delete env.GITHUB_API_URL;
        const out = await runCli(env, [], ['--import', stubUrl]);
        assertOk(out, 'prune-build-images: build versions found 0, kept 0, young 0, deleted 0');
      }
      assert.deepEqual(logged(), [
        `GET https://api.github.com${serverPath()}?per_page=100&page=1&state=active`,
        `GET https://api.github.com${serverPath()}?per_page=100&page=1&state=active`,
      ]);
    },
  );
});

test('P10: anything unexpected writes prune-build-images: failed: error to stderr and exits 1', async () => {
  // Reading the global fetch throws: the command line cannot call pruneBuildImages as it should.
  await withFetchStub(
    `Object.defineProperty(globalThis, 'fetch', { configurable: true, get() { appendFileSync(log, 'read\\n'); throw new Error('unexpected'); } });`,
    async (stubUrl) => {
      const out = await runCli(cliEnv('https://api.example.test'), [], ['--import', stubUrl]);
      assertFailed(out, 'prune-build-images: failed: error');
    },
  );
});

test('P11: the output holds counts and fixed words only: no owner, token, body, digest, tag or id', async () => {
  const forbidden = [MARKER_OWNER, MARKER_TOKEN, 'MARKERBODY', 'sha256:', 'build-', 'v1.2.3', 'latest', ...ID_STRINGS];
  const outputs = [];
  await withServer(serverApi({ pages: [fixture()] }), async (apiUrl) => {
    outputs.push(await runCli(cliEnv(apiUrl)));
  });
  await withServer(serverApi({ pages: [fixture()], listStatus: 403 }), async (apiUrl) => {
    outputs.push(await runCli(cliEnv(apiUrl)));
  });
  await withServer(serverApi({ pages: [fixture()], deleteStatus: (id) => (id === 2002 ? 403 : 204) }), async (apiUrl) => {
    outputs.push(await runCli(cliEnv(apiUrl)));
  });
  assert.deepEqual(
    outputs.map((o) => o.code),
    [0, 1, 1],
  );
  assert.equal(outputs[1].stderr, 'prune-build-images: failed: list (HTTP 403); build versions found 0, kept 0, young 0, deleted 0 of 0\n');
  assert.equal(outputs[2].stderr, 'prune-build-images: failed: delete (HTTP 403); build versions found 8, kept 5, young 0, deleted 1 of 3\n');
  // P10's fixed prefix "prune-build-images: " itself holds "build-", so each line is checked
  // without it (reported to the Team lead as a clause read two ways).
  const PREFIX = 'prune-build-images: ';
  for (const [index, { stdout, stderr }] of outputs.entries()) {
    const lines = (stdout + stderr).split('\n').filter(Boolean);
    for (const line of lines) assert.ok(line.startsWith(PREFIX), `run ${index}: ${line}`);
    const text = lines.map((line) => line.slice(PREFIX.length)).join('\n');
    for (const word of forbidden) assert.ok(!text.includes(word), `run ${index} output holds ${word}: ${text}`);
  }
});

// --- TASK-65.1: a build version is picked only when beyond the newest five and older than 30 days ---

// Q4's R1: eight build versions. With now = T: 101 is 31 days old (picked), 102 exactly 30 days (young),
// 103 29 days (young), 104 to 108 the newest five.
const R1_DATES = [
  [101, '2026-11-10T00:00:00Z'],
  [102, '2026-11-11T00:00:00Z'],
  [103, '2026-11-12T00:00:00Z'],
  [104, '2026-12-01T00:00:00Z'],
  [105, '2026-12-02T00:00:00Z'],
  [106, '2026-12-03T00:00:00Z'],
  [107, '2026-12-04T00:00:00Z'],
  [108, '2026-12-05T00:00:00Z'],
];
// R1, with the created_at of the ids in `dates` replaced.
const r1 = (dates = {}) => R1_DATES.map(([id, createdAt]) => buildVersion(id, dates[id] ?? createdAt));
const R1_IDS = R1_DATES.map(([id]) => String(id));
// Seven build versions, ids first..first+6, one a day from `day` (first is the oldest).
const sevenDaily = (first, year, month, day) =>
  Array.from({ length: 7 }, (_, i) => buildVersion(first + i, new Date(Date.UTC(year, month - 1, day + i)).toISOString().replace('.000Z', 'Z')));
const idsOf = (versions) => versions.map((v) => v.id);

// Asserts selectForDeletion(versions, now) gives the ids `expected`, also with the listing reversed.
const assertPicks = (selectForDeletion, versions, now, expected, label = '') => {
  assert.deepEqual(idsOf(selectForDeletion(versions, now)), expected, label);
  assert.deepEqual(idsOf(selectForDeletion([...versions].reverse(), now)), expected, `${label} (reversed)`);
};

test('Q4 C1 (R1, P3): R1 at T picks only 101, the one older than 30 days, as the same object, without mutating its input', async () => {
  const { selectForDeletion } = await load();
  const versions = r1();
  const before = structuredClone(versions);
  const result = selectForDeletion(versions, T);
  assert.deepEqual(idsOf(result), [101]);
  assert.equal(result[0], versions[0], 'not the same object');
  assert.deepEqual(versions, before);
  assertPicks(selectForDeletion, r1(), T, [101]);
});

test('Q4 C3 (R1, Q1 boundary): one nanosecond older than 30 days is old, picked oldest first', async () => {
  const { selectForDeletion } = await load();
  assertPicks(selectForDeletion, r1({ 102: '2026-11-10T23:59:59.999999999Z' }), T, [101, 102]);
});

test('Q4 C4 (R1, Q1 fraction): a fraction of a millisecond in now is dropped; one whole millisecond more makes 102 old', async () => {
  const { selectForDeletion } = await load();
  assertPicks(selectForDeletion, r1(), T + 0.999, [101], 'T + 0.999');
  assertPicks(selectForDeletion, r1(), T + 1, [101, 102], 'T + 1');
});

test('Q4 C5 (R2): being old never makes one of the newest five pickable', async () => {
  const { selectForDeletion } = await load();
  const seven = sevenDaily(701, 2025, 12, 1);
  assert.equal(seven[0].created_at, '2025-12-01T00:00:00Z');
  assert.equal(seven[6].created_at, '2025-12-07T00:00:00Z');
  assertPicks(selectForDeletion, seven, T, [701, 702]);

  const { result, state } = await run(api({ pages: [seven] }), CONFIG, { now: T });
  assert.deepEqual(result, { ok: true, failed: null, detail: null, found: 7, kept: 5, young: 0, picked: 2, deleted: 2 });
  assertCalls(state.calls, [
    ['GET', listUrl(1)],
    ['DELETE', deleteUrl(701)],
    ['DELETE', deleteUrl(702)],
  ]);
});

test('Q4 C2 (R1, R3, P5, Q2): pruneBuildImages over R1 at T deletes only 101: found 8, kept 7, young 2', async () => {
  const { result, state } = await run(api({ pages: [r1()] }), CONFIG, { now: T });
  assert.deepEqual(result, { ok: true, failed: null, detail: null, found: 8, kept: 7, young: 2, picked: 1, deleted: 1 });
  assertCalls(state.calls, [
    ['GET', listUrl(1)],
    ['DELETE', deleteUrl(101)],
  ]);
});

test('Q4 C6 (R3, P9, Q2): build versions dated after the run\'s time are young: nothing to do, young 2', async () => {
  const { selectForDeletion } = await load();
  const seven = sevenDaily(801, 2026, 12, 12);
  assert.equal(seven[0].created_at, '2026-12-12T00:00:00Z');
  assert.equal(seven[6].created_at, '2026-12-18T00:00:00Z');
  assertPicks(selectForDeletion, seven, T, []);

  const { result, state } = await run(api({ pages: [seven] }), CONFIG, { now: T });
  assert.deepEqual(result, { ok: true, failed: null, detail: null, found: 7, kept: 7, young: 2, picked: 0, deleted: 0 });
  assertCalls(state.calls, [['GET', listUrl(1)]]);
});

test('Q4 C7 (R3, Q2): old version-tagged versions are never returned, deleted or counted, also not as young', async () => {
  const { selectForDeletion } = await load();
  const versions = [
    ...r1(),
    buildVersion(901, '2025-01-01T00:00:00Z', [b('a'), 'v1.2.3']),
    buildVersion(902, '2025-01-01T00:00:00Z', ['v1.0.0']),
  ];
  assertPicks(selectForDeletion, versions, T, [101]);

  const { result, state } = await run(api({ pages: [versions] }), CONFIG, { now: T });
  assert.deepEqual(result, { ok: true, failed: null, detail: null, found: 8, kept: 7, young: 2, picked: 1, deleted: 1 });
  assertCalls(state.calls, [
    ['GET', listUrl(1)],
    ['DELETE', deleteUrl(101)],
  ]);
});

test('Q4 C8 (R3, Q1, P3): a now that is not a finite number throws an Error naming no version', async () => {
  const { selectForDeletion } = await load();
  // Asserts call() throws an Error whose message names none of R1's ids.
  const throwsNamingNone = (call, label) => {
    let caught;
    try {
      call();
    } catch (error) {
      caught = error;
    }
    assert.ok(caught instanceof Error, `${label}: did not throw an Error`);
    for (const id of R1_IDS) assert.ok(!String(caught.message).includes(id), `${label}: message names ${id}`);
  };
  const notFinite = [Number.NaN, Infinity, -Infinity, undefined, '1796947200000', new Date(T), null, BigInt(T), {}, { valueOf: () => T }];
  for (const now of notFinite) throwsNamingNone(() => selectForDeletion(r1(), now), `now ${String(now)}`);
  throwsNamingNone(() => selectForDeletion(r1()), 'now left out');
  // Also with no build version at all.
  assert.throws(() => selectForDeletion([], Number.NaN), Error, 'selectForDeletion([], NaN)');
});

test('Q1: zero, negative, fractional and Date-range-edge times are valid; a finite time beyond that range does not throw', async () => {
  const { selectForDeletion } = await load();
  // Every R1 version is dated after these run times, so each is young.
  for (const now of [0, -1, -0.5, 1.5, -8.64e15]) assertPicks(selectForDeletion, r1(), now, [], `now ${now}`);
  // Every R1 version is old at the end of the Date range: the three beyond the newest five are picked.
  assertPicks(selectForDeletion, r1(), 8.64e15, [101, 102, 103], 'now 8.64e15');
  for (const now of [1e300, Number.MAX_VALUE, -Number.MAX_VALUE, 8.64e15 + 1]) {
    assert.doesNotThrow(() => selectForDeletion(r1(), now), `now ${now}`);
  }
});

test('Q4 C9 (R3, P5, P8e): pruneBuildImages with now NaN, or with now left out, lists then fails with select and deletes nothing', async () => {
  for (const time of [{ now: Number.NaN }, {}]) {
    const { result, state } = await run(api({ pages: [r1()] }), CONFIG, time);
    assert.deepEqual(
      result,
      { ok: false, failed: 'select', detail: null, found: 8, kept: 8, young: 0, picked: 0, deleted: 0 },
      JSON.stringify(time),
    );
    assertCalls(state.calls, [['GET', listUrl(1)]]);
  }
});

test('P8e (new form): with a bad now the listing is still read in full first, and an empty listing still fails with select', async () => {
  const pages = [buildSeries(100), []];
  const { result, state } = await run(api({ pages }), CONFIG, { now: Number.NaN });
  assert.deepEqual(result, { ok: false, failed: 'select', detail: null, found: 100, kept: 100, young: 0, picked: 0, deleted: 0 });
  assertCalls(state.calls, [
    ['GET', listUrl(1)],
    ['GET', listUrl(2)],
  ]);

  const empty = await run(api({ pages: [[]] }), CONFIG, { now: Number.NaN });
  assert.deepEqual(empty.result, { ok: false, failed: 'select', detail: null, found: 0, kept: 0, young: 0, picked: 0, deleted: 0 });
  assertCalls(empty.state.calls, [['GET', listUrl(1)]]);
});

test('P8e (new form): a listing failure comes before a bad now', async () => {
  const { result, state } = await run(api({ pages: [r1()], listStatus: () => 403 }), CONFIG, { now: Number.NaN });
  assert.deepEqual(result, zeroFailure('list', 'HTTP 403'));
  assertCalls(state.calls, [['GET', listUrl(1)]]);
});

// Calls fn with the file URL of a preload that sets Date.now to return `expression`, in a temporary directory.
const withClock = async (expression, fn) =>
  withTempDir(async (dir) => {
    const preload = join(dir, 'clock.mjs');
    writeFileSync(preload, `Date.now = () => ${expression};\n`);
    return fn(pathToFileURL(preload).href);
  });

test('Q4 C10 (R3, P10, Q3): node S with the clock at T writes the success line with young 2 and deletes only 101', async () => {
  await withServer(serverApi({ pages: [r1()] }), async (apiUrl, requests) => {
    await withClock(String(T), async (preload) => {
      const out = await runCli(cliEnv(apiUrl), [], ['--import', preload]);
      assertOk(out, 'prune-build-images: build versions found 8, kept 7, young 2, deleted 1');
    });
    assert.deepEqual(
      requests.map((r) => [r.method, r.url]),
      [
        ['GET', serverPath() + '?per_page=100&page=1&state=active'],
        ['DELETE', serverPath() + '/101'],
      ],
    );
  });
});

test('Q4 C11 (R3, P10, Q3): node S with a clock that gives NaN fails with select after one GET', async () => {
  await withServer(serverApi({ pages: [r1()] }), async (apiUrl, requests) => {
    await withClock('NaN', async (preload) => {
      const out = await runCli(cliEnv(apiUrl), [], ['--import', preload]);
      assertFailed(out, 'prune-build-images: failed: select; build versions found 8, kept 8, young 0, deleted 0 of 0');
    });
    assert.deepEqual(
      requests.map((r) => r.method),
      ['GET'],
    );
  });
});

test('Q3: node S passes the clock\'s value unchanged, not rounded: T + 0.999 keeps 102', async () => {
  await withServer(serverApi({ pages: [r1()] }), async (apiUrl, requests) => {
    await withClock(String(T + 0.999), async (preload) => {
      const out = await runCli(cliEnv(apiUrl), [], ['--import', preload]);
      assertOk(out, 'prune-build-images: build versions found 8, kept 7, young 2, deleted 1');
    });
    assert.deepEqual(
      requests.map((r) => [r.method, r.url]),
      [
        ['GET', serverPath() + '?per_page=100&page=1&state=active'],
        ['DELETE', serverPath() + '/101'],
      ],
    );
  });
});

// --- Edge-case Search (TASK-65) ---

test('Edge case (R3, P3): a lone build version with an unreadable created_at is refused, not passed over: the run fails with select', async () => {
  const { selectForDeletion } = await load();
  // With one build version no ordering compares it, so only the check of created_at itself can refuse it.
  assert.throws(() => selectForDeletion([buildVersion(101, 'yesterday')], T), Error);
  const { result, state } = await run(api({ pages: [[buildVersion(101, 'yesterday')]] }), CONFIG, { now: T });
  assert.deepEqual(result, { ok: false, failed: 'select', detail: null, found: 1, kept: 1, young: 0, picked: 0, deleted: 0 });
  assertCalls(state.calls, [['GET', listUrl(1)]]);
});
