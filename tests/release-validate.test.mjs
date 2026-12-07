import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Tests for TASK-23.2 (scripts/release-validate.mjs), written from its Task Contract, clauses C1 to C10.

const modulePath = fileURLToPath(new URL('../scripts/release-validate.mjs', import.meta.url));
const load = () => import(pathToFileURL(modulePath).href);

const SHA = '0123456789abcdef0123456789abcdef01234567';
const OTHER_SHA = '89abcdef0123456789abcdef0123456789abcdef';
const NAMES = ['GITHUB_REF_TYPE', 'GITHUB_REF_NAME', 'GITHUB_SHA', 'GITHUB_ACTOR', 'GITHUB_TRIGGERING_ACTOR', 'RELEASE_ACTORS', 'INPUT_MODE', 'INPUT_EXPECTED_COMMIT', 'INPUT_CHECKS', 'INPUT_PERSIST_FROM', 'INPUT_ROLLED_BACK_FROM', 'INPUT_SINCE'];
const CHECK_NAMES = ['actor', 'triggering-actor', 'ref-type', 'ref-name', 'input-expected-commit', 'commit', 'on-main', 'input-mode', 'input-checks', 'input-persist-from', 'input-rolled-back-from', 'input-since'];
const MODES = ['deploy', 'rollback', 'pause', 'restart', 'smoke', 'logs'];
const UNSET = Symbol('unset');

// C8: the reference valid env.
const reference = () => ({
  GITHUB_REF_TYPE: 'tag',
  GITHUB_REF_NAME: 'v1.2.3',
  GITHUB_SHA: SHA,
  INPUT_EXPECTED_COMMIT: SHA,
  GITHUB_ACTOR: 'owner-user',
  GITHUB_TRIGGERING_ACTOR: 'owner-user',
  RELEASE_ACTORS: 'owner-user',
  INPUT_MODE: 'deploy',
  INPUT_CHECKS: 'full',
  INPUT_PERSIST_FROM: '',
  INPUT_ROLLED_BACK_FROM: '',
  INPUT_SINCE: '',
});

const envWith = (changes = {}) => {
  const env = reference();
  for (const [key, value] of Object.entries(changes)) {
    if (value === UNSET) delete env[key];
    else env[key] = value;
  }
  return env;
};

// Runs validateRelease on a C8-derived env with a stub isOnMain that records its calls.
// onMain: the value the stub returns (true when not given; an explicit undefined is kept), or an Error it throws.
function run(validateRelease, changes = {}, ...rest) {
  const onMain = rest.length > 0 ? rest[0] : true;
  const calls = [];
  const isOnMain = (...args) => {
    calls.push(args);
    if (onMain instanceof Error) throw onMain;
    return onMain;
  };
  const result = validateRelease(envWith(changes), isOnMain);
  return { result, calls };
}

const PASS = { ok: true };
const refused = (check) => ({ ok: false, check });

function expectResult(validateRelease, changes, expected, onMain = true) {
  const { result } = run(validateRelease, changes, onMain);
  assert.deepEqual(result, expected, `changes: ${JSON.stringify(changes)}`);
}

// One change that breaks only the named check (on-main is broken by the stub instead).
const BREAKERS = {
  actor: { GITHUB_ACTOR: 'stranger' },
  'triggering-actor': { GITHUB_TRIGGERING_ACTOR: 'stranger' },
  'ref-type': { GITHUB_REF_TYPE: 'branch' },
  'ref-name': { GITHUB_REF_NAME: 'v1.0' },
  'input-expected-commit': { INPUT_EXPECTED_COMMIT: SHA.toUpperCase() },
  commit: { GITHUB_SHA: OTHER_SHA },
  'on-main': {},
  'input-mode': { INPUT_MODE: 'Deploy' },
  'input-checks': { INPUT_CHECKS: 'basic ' },
  'input-persist-from': { INPUT_PERSIST_FROM: '1.2.2' },
  'input-rolled-back-from': { INPUT_ROLLED_BACK_FROM: 'v1.2' },
  'input-since': { INPUT_SINCE: '2026-12-07' },
};

// The environment of a child process, built from scratch (C10).
function baseEnv() {
  const env = { PATH: process.env.PATH ?? process.env.Path ?? '' };
  if (process.platform === 'win32') env.SystemRoot = process.env.SystemRoot;
  else if (process.env.HOME) env.HOME = process.env.HOME;
  return env;
}

function git(cwd, ...args) {
  const result = spawnSync('git', ['-c', 'user.name=Release Test', '-c', 'user.email=release-test@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'init.defaultBranch=main', ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...baseEnv(), GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: devNull },
  });
  assert.equal(result.status, 0, `git ${args.join(' ')} failed: ${result.stderr}`);
  return result.stdout.trim();
}

const scratch = {};

before(() => {
  scratch.root = mkdtempSync(join(tmpdir(), 'release-validate-'));
  scratch.repo = mkdtempSync(join(scratch.root, 'repo-'));
  git(scratch.repo, 'init', '-q');
  git(scratch.repo, 'commit', '-q', '--allow-empty', '-m', 'A');
  scratch.A = git(scratch.repo, 'rev-parse', 'HEAD');
  git(scratch.repo, 'commit', '-q', '--allow-empty', '-m', 'B');
  scratch.B = git(scratch.repo, 'rev-parse', 'HEAD');
  git(scratch.repo, 'update-ref', 'refs/remotes/origin/main', scratch.A);

  scratch.noOrigin = mkdtempSync(join(scratch.root, 'no-origin-'));
  git(scratch.noOrigin, 'init', '-q');
  git(scratch.noOrigin, 'commit', '-q', '--allow-empty', '-m', 'C');
  scratch.C = git(scratch.noOrigin, 'rev-parse', 'HEAD');

  scratch.notRepo = mkdtempSync(join(scratch.root, 'not-a-repo-'));
});

after(() => {
  if (scratch.root) rmSync(scratch.root, { recursive: true, force: true });
});

// C10: env vars for the command-line run: C8 with the given SHA, then changes.
const cliVars = (sha, changes = {}) => envWith({ GITHUB_SHA: sha, INPUT_EXPECTED_COMMIT: sha, ...changes });

function cli(cwd, vars, args = []) {
  const result = spawnSync(process.execPath, [modulePath, ...args], { cwd, env: { ...baseEnv(), ...vars }, encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function runChild(cwd, code, extraEnv = {}) {
  const file = join(scratch.root, `child-${Math.random().toString(36).slice(2)}.mjs`);
  writeFileSync(file, code);
  const result = spawnSync(process.execPath, [file], { cwd, env: { ...baseEnv(), ...extraEnv }, encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function assertNoMarkers(output, markers) {
  for (const marker of markers) {
    assert.ok(!output.stdout.includes(marker), `stdout leaks ${JSON.stringify(marker)}`);
    assert.ok(!output.stderr.includes(marker), `stderr leaks ${JSON.stringify(marker)}`);
  }
}

// ---------------------------------------------------------------- C1

test('C1: the module imports only node: built-ins', async () => {
  await load();
  const source = readFileSync(modulePath, 'utf8');
  const specifiers = [
    ...source.matchAll(/(?:^|[\s;])(?:import|export)\s+(?:[\w$*{}\s,]+?\s+from\s+)?['"]([^'"]+)['"]/g),
    ...source.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]/g),
    ...source.matchAll(/\brequire\s*\(\s*['"]([^'"]+)['"]/g),
  ].map((match) => match[1]);
  assert.ok(specifiers.length > 0, 'found no import at all');
  for (const specifier of specifiers) assert.ok(specifier.startsWith('node:'), `imports ${specifier}`);
});

test('C1: importing the module reads no environment, runs no git, prints nothing and sets no exit code', async () => {
  await load();
  const trace = join(scratch.root, 'git-trace-import.log');
  const vars = { ...cliVars(scratch.A), GIT_TRACE: trace };
  const code = `
const NAMES = ${JSON.stringify(NAMES)};
const seen = [];
const real = process.env;
process.env = new Proxy(real, {
  get(target, key) { if (typeof key === 'string' && NAMES.includes(key)) seen.push(key); return Reflect.get(target, key); },
  has(target, key) { if (typeof key === 'string' && NAMES.includes(key)) seen.push(key); return Reflect.has(target, key); },
});
const module = await import(${JSON.stringify(pathToFileURL(modulePath).href)});
process.env = real;
const result = { exitCode: process.exitCode ?? null, seen, exports: ['CHECKS', 'validateRelease', 'gitIsOnMain'].filter((name) => name in module) };
process.stdout.write(JSON.stringify(result));
`;
  // Run in the scratch repository so that a stray git or command-line run would succeed and show.
  const output = runChild(scratch.repo, code, vars);
  assert.equal(output.stderr, '');
  assert.equal(output.status, 0);
  assert.deepEqual(JSON.parse(output.stdout), { exitCode: null, seen: [], exports: ['CHECKS', 'validateRelease', 'gitIsOnMain'] });
  assert.equal(existsSync(trace), false, 'git ran during the import');
});

test('C1: the command-line run ignores any arguments it is given', async () => {
  await load();
  for (const args of [['--check'], ['refuse', '--mode=rollback', 'v9.9.9']]) {
    const output = cli(scratch.repo, cliVars(scratch.A), args);
    assert.deepEqual(output, { status: 0, stdout: 'release-validate: passed\n', stderr: '' }, args.join(' '));
  }
  const refusal = cli(scratch.repo, cliVars(scratch.A, BREAKERS.actor), ['--force']);
  assert.deepEqual(refusal, { status: 1, stdout: '', stderr: 'release-validate: refused: actor\n' });
});

// ---------------------------------------------------------------- C2

test('C2: CHECKS is a frozen array of exactly the twelve names, in order', async () => {
  const { CHECKS } = await load();
  assert.ok(Array.isArray(CHECKS));
  assert.ok(Object.isFrozen(CHECKS));
  assert.deepEqual([...CHECKS], CHECK_NAMES);
});

test('C2: validateRelease returns { ok: true } or { ok: false, check } with no other property', async () => {
  const { validateRelease, CHECKS } = await load();
  const ok = run(validateRelease).result;
  assert.deepEqual(ok, PASS);
  assert.deepEqual(Object.keys(ok), ['ok']);
  for (const check of CHECK_NAMES) {
    const { result } = run(validateRelease, BREAKERS[check], check === 'on-main' ? false : true);
    assert.deepEqual(result, refused(check));
    assert.deepEqual(Object.keys(result).sort(), ['check', 'ok']);
    assert.ok(CHECKS.includes(result.check));
  }
});

test('C2: a missing key or undefined counts as an empty string', async () => {
  const { validateRelease } = await load();
  for (const name of NAMES) {
    const empty = run(validateRelease, { [name]: '' }).result;
    assert.deepEqual(run(validateRelease, { [name]: UNSET }).result, empty, `${name} missing`);
    assert.deepEqual(run(validateRelease, { [name]: undefined }).result, empty, `${name} undefined`);
  }
  expectResult(validateRelease, { INPUT_PERSIST_FROM: UNSET, INPUT_ROLLED_BACK_FROM: UNSET, INPUT_SINCE: UNSET }, PASS);
  expectResult(validateRelease, { INPUT_PERSIST_FROM: undefined, INPUT_ROLLED_BACK_FROM: undefined, INPUT_SINCE: undefined }, PASS);
  expectResult(validateRelease, { RELEASE_ACTORS: UNSET }, refused('actor'));
  expectResult(validateRelease, { INPUT_MODE: 'logs', INPUT_SINCE: UNSET }, refused('input-since'));
  expectResult(validateRelease, { INPUT_MODE: 'rollback', INPUT_ROLLED_BACK_FROM: undefined }, refused('input-rolled-back-from'));
});

test('C2: validateRelease reads only env, never process.env', async () => {
  const { validateRelease } = await load();
  const saved = Object.fromEntries(NAMES.map((name) => [name, process.env[name]]));
  try {
    Object.assign(process.env, reference());
    assert.deepEqual(validateRelease({}, () => true), refused('actor'));
    process.env.GITHUB_ACTOR = 'stranger';
    process.env.RELEASE_ACTORS = '';
    process.env.INPUT_MODE = 'nonsense';
    assert.deepEqual(validateRelease(reference(), () => true), PASS);
  } finally {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test('C2: validateRelease does not change env and prints nothing', async () => {
  const { validateRelease } = await load();
  const cases = [[{}, true], [BREAKERS.actor, true], [{}, false], [BREAKERS['input-since'], true], [{ INPUT_MODE: 'rollback' }, new Error('boom')]];
  for (const [changes, onMain] of cases) {
    const env = envWith(changes);
    const copy = { ...env };
    Object.freeze(env);
    const writes = [];
    const stdoutWrite = process.stdout.write;
    const stderrWrite = process.stderr.write;
    process.stdout.write = (chunk) => { writes.push(String(chunk)); return true; };
    process.stderr.write = (chunk) => { writes.push(String(chunk)); return true; };
    try {
      validateRelease(env, () => { if (onMain instanceof Error) throw onMain; return onMain; });
    } finally {
      process.stdout.write = stdoutWrite;
      process.stderr.write = stderrWrite;
    }
    assert.deepEqual(writes, [], `printed for ${JSON.stringify(changes)}`);
    assert.deepEqual(env, copy);
  }
});

test('C2: validateRelease never throws for any env object', async () => {
  const { validateRelease, CHECKS } = await load();
  const odd = ['', ' ', '\n', '\u0000', ',', '[bot]', '__proto__', 'constructor', 'toString', 'hasOwnProperty', '\u{1F642}', 'x'.repeat(100000), undefined];
  const isResult = (result) => (result.ok === true && Object.keys(result).length === 1) || (result.ok === false && CHECKS.includes(result.check) && Object.keys(result).length === 2);
  for (const name of NAMES) {
    for (const value of odd) {
      for (const onMain of [true, false, new Error('boom')]) {
        let result;
        assert.doesNotThrow(() => { result = run(validateRelease, { [name]: value }, onMain).result; }, `${name}=${JSON.stringify(value)}`);
        assert.ok(isResult(result), `${name}=${JSON.stringify(value)} gave ${JSON.stringify(result)}`);
      }
    }
  }
  assert.doesNotThrow(() => validateRelease({}, () => true));
  assert.doesNotThrow(() => validateRelease(Object.fromEntries(NAMES.map((name) => [name, undefined])), () => true));
});

test('C2: gitIsOnMain returns true for an ancestor of origin/main and false for a commit that is not', async () => {
  const { gitIsOnMain } = await load();
  assert.equal(gitIsOnMain(scratch.A, scratch.repo), true);
  assert.equal(gitIsOnMain(scratch.B, scratch.repo), false);
});

test('C2: gitIsOnMain runs in process.cwd() by default', async () => {
  const { gitIsOnMain } = await load();
  const saved = process.cwd();
  try {
    process.chdir(scratch.repo);
    assert.equal(gitIsOnMain(scratch.A), true);
    assert.equal(gitIsOnMain(scratch.B), false);
  } finally {
    process.chdir(saved);
  }
});

test('C2: gitIsOnMain throws, without the sha in its message, outside a repository or with no origin/main', async () => {
  const { gitIsOnMain } = await load();
  const noSha = (sha) => (error) => error instanceof Error && !error.message.includes(sha) && !error.message.includes(sha.slice(0, 7));
  assert.throws(() => gitIsOnMain(scratch.A, scratch.notRepo), noSha(scratch.A));
  assert.throws(() => gitIsOnMain(scratch.C, scratch.noOrigin), noSha(scratch.C));
});

test('C2: gitIsOnMain throws, without the sha, when git fails to start', async () => {
  const { gitIsOnMain } = await load();
  const emptyDir = mkdtempSync(join(scratch.root, 'empty-path-'));
  const saved = process.env.PATH;
  try {
    process.env.PATH = emptyDir;
    assert.throws(() => gitIsOnMain(scratch.A, scratch.repo), (error) => error instanceof Error && !error.message.includes(scratch.A));
  } finally {
    process.env.PATH = saved;
  }
});

test('C2: gitIsOnMain uses no shell', async () => {
  const { gitIsOnMain } = await load();
  const marker = join(scratch.repo, 'zz-shell-ran');
  const sha = `${scratch.A}; touch zz-shell-ran & echo x > zz-shell-ran`;
  let returned;
  try {
    returned = gitIsOnMain(sha, scratch.repo);
  } catch (error) {
    assert.ok(error instanceof Error);
    assert.ok(!error.message.includes(scratch.A), 'the error message holds the sha');
  }
  assert.notEqual(returned, true, 'the shell-joined argument passed as an ancestor');
  assert.equal(existsSync(marker), false, 'a shell ran the argument');
});

test('C2: gitIsOnMain discards git output', async () => {
  await load();
  const code = `
import { gitIsOnMain } from ${JSON.stringify(pathToFileURL(modulePath).href)};
const results = [gitIsOnMain(${JSON.stringify(scratch.A)}, ${JSON.stringify(scratch.repo)}), gitIsOnMain(${JSON.stringify(scratch.B)}, ${JSON.stringify(scratch.repo)})];
for (const [sha, dir] of [[${JSON.stringify(scratch.A)}, ${JSON.stringify(scratch.notRepo)}], [${JSON.stringify(scratch.C)}, ${JSON.stringify(scratch.noOrigin)}]]) {
  try { results.push(gitIsOnMain(sha, dir)); } catch { results.push('threw'); }
}
process.stdout.write(results.join(' '));
`;
  const output = runChild(scratch.root, code);
  assert.deepEqual(output, { status: 0, stdout: 'true false threw threw', stderr: '' });
});

// ---------------------------------------------------------------- C3

test('C3: when two checks fail, the earlier one in CHECKS is reported', async () => {
  const { validateRelease } = await load();
  for (let i = 0; i < CHECK_NAMES.length; i += 1) {
    for (let j = i + 1; j < CHECK_NAMES.length; j += 1) {
      const [first, second] = [CHECK_NAMES[i], CHECK_NAMES[j]];
      const onMain = first === 'on-main' || second === 'on-main' ? false : true;
      const { result } = run(validateRelease, { ...BREAKERS[first], ...BREAKERS[second] }, onMain);
      assert.deepEqual(result, refused(first), `${first} with ${second}`);
    }
  }
});

test('C3: when every check fails, actor is reported first', async () => {
  const { validateRelease } = await load();
  const all = Object.assign({}, ...Object.values(BREAKERS));
  const { result, calls } = run(validateRelease, all, false);
  assert.deepEqual(result, refused('actor'));
  assert.deepEqual(calls, []);
});

test('C3: the actor checks come before the ref and commit checks', async () => {
  const { validateRelease } = await load();
  const bad = { GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: 'main', GITHUB_SHA: OTHER_SHA, INPUT_EXPECTED_COMMIT: 'nope', INPUT_MODE: '' };
  expectResult(validateRelease, { ...bad, GITHUB_ACTOR: 'github-actions[bot]' }, refused('actor'), false);
  expectResult(validateRelease, { ...bad, GITHUB_TRIGGERING_ACTOR: 'stranger' }, refused('triggering-actor'), false);
  expectResult(validateRelease, { ...bad, RELEASE_ACTORS: '' }, refused('actor'), false);
});

// ---------------------------------------------------------------- C4

test('C4: values are used as given, with no trimming or case folding', async () => {
  const { validateRelease } = await load();
  const cases = [
    [{ GITHUB_REF_TYPE: 'Tag' }, 'ref-type'],
    [{ GITHUB_REF_TYPE: 'tag ' }, 'ref-type'],
    [{ GITHUB_REF_NAME: ' v1.2.3' }, 'ref-name'],
    [{ INPUT_EXPECTED_COMMIT: `${SHA} `, GITHUB_SHA: `${SHA} ` }, 'input-expected-commit'],
    [{ GITHUB_SHA: `${SHA} ` }, 'commit'],
    [{ GITHUB_SHA: SHA.toUpperCase() }, 'commit'],
    [{ INPUT_MODE: ' deploy' }, 'input-mode'],
    [{ INPUT_MODE: 'DEPLOY' }, 'input-mode'],
    [{ INPUT_CHECKS: 'Full' }, 'input-checks'],
    [{ INPUT_CHECKS: ' full' }, 'input-checks'],
    [{ INPUT_PERSIST_FROM: 'v1.2.2 ' }, 'input-persist-from'],
    [{ INPUT_ROLLED_BACK_FROM: ' v1.2.2' }, 'input-rolled-back-from'],
    [{ INPUT_SINCE: ' 2026-12-07T10:00:00Z' }, 'input-since'],
    [{ GITHUB_ACTOR: 'owner-user ' }, 'actor'],
    [{ GITHUB_TRIGGERING_ACTOR: ' owner-user' }, 'triggering-actor'],
  ];
  for (const [changes, check] of cases) expectResult(validateRelease, changes, refused(check));
});

test('C4: the variables are read by their exact names', async () => {
  const { validateRelease } = await load();
  const lowered = Object.fromEntries(Object.entries(reference()).map(([key, value]) => [key.toLowerCase(), value]));
  assert.deepEqual(validateRelease(lowered, () => true), refused('actor'));
  assert.deepEqual(validateRelease(reference(), () => true), PASS);
});

// ---------------------------------------------------------------- C5

test('C5: actor refuses when RELEASE_ACTORS is unset, empty or only separators', async () => {
  const { validateRelease } = await load();
  for (const list of [UNSET, undefined, '', ' , ,', ',', '   ', ' ,\t, ']) {
    for (const actor of ['owner-user', '', 'stranger']) {
      expectResult(validateRelease, { RELEASE_ACTORS: list, GITHUB_ACTOR: actor }, refused('actor'));
    }
  }
});

test('C5: actor refuses an actor not on the list, an empty actor, and any [bot]', async () => {
  const { validateRelease } = await load();
  expectResult(validateRelease, { GITHUB_ACTOR: 'stranger' }, refused('actor'));
  expectResult(validateRelease, { GITHUB_ACTOR: 'owner-user2' }, refused('actor'));
  expectResult(validateRelease, { GITHUB_ACTOR: 'owner' }, refused('actor'));
  expectResult(validateRelease, { GITHUB_ACTOR: '' }, refused('actor'));
  expectResult(validateRelease, { GITHUB_ACTOR: UNSET }, refused('actor'));
  expectResult(validateRelease, { GITHUB_ACTOR: 'github-actions[bot]' }, refused('actor'));
  expectResult(validateRelease, { GITHUB_ACTOR: 'github-actions[bot]', RELEASE_ACTORS: 'owner-user,github-actions[bot]' }, refused('actor'));
  expectResult(validateRelease, { GITHUB_ACTOR: 'Helper[BOT]', RELEASE_ACTORS: 'owner-user,helper[bot]' }, refused('actor'));
  expectResult(validateRelease, { GITHUB_ACTOR: 'helper[Bot]', RELEASE_ACTORS: 'helper[Bot],owner-user' }, refused('actor'));
});

test('C5: actor matches a trimmed list entry, ignoring case', async () => {
  const { validateRelease } = await load();
  expectResult(validateRelease, { RELEASE_ACTORS: ' Owner-User , ' }, PASS);
  expectResult(validateRelease, { RELEASE_ACTORS: ' Owner-User , ', GITHUB_ACTOR: ' owner-user' }, refused('actor'));
  expectResult(validateRelease, { RELEASE_ACTORS: 'owner-user', GITHUB_ACTOR: 'OWNER-USER', GITHUB_TRIGGERING_ACTOR: 'Owner-User' }, PASS);
  expectResult(validateRelease, { RELEASE_ACTORS: 'alice,,  bob ,owner-user' }, PASS);
  expectResult(validateRelease, { RELEASE_ACTORS: 'alice,owner-user-x' }, refused('actor'));
  expectResult(validateRelease, { RELEASE_ACTORS: 'owner-user;alice' }, refused('actor'));
});

test('C5: triggering-actor applies the same rule, with a listed actor', async () => {
  const { validateRelease } = await load();
  expectResult(validateRelease, { GITHUB_TRIGGERING_ACTOR: 'stranger' }, refused('triggering-actor'));
  expectResult(validateRelease, { GITHUB_TRIGGERING_ACTOR: '' }, refused('triggering-actor'));
  expectResult(validateRelease, { GITHUB_TRIGGERING_ACTOR: UNSET }, refused('triggering-actor'));
  expectResult(validateRelease, { GITHUB_TRIGGERING_ACTOR: 'github-actions[bot]' }, refused('triggering-actor'));
  expectResult(validateRelease, { GITHUB_TRIGGERING_ACTOR: 'github-actions[bot]', RELEASE_ACTORS: 'owner-user,github-actions[bot]' }, refused('triggering-actor'));
  expectResult(validateRelease, { GITHUB_TRIGGERING_ACTOR: 'Helper[BOT]', RELEASE_ACTORS: 'owner-user,helper[bot]' }, refused('triggering-actor'));
  expectResult(validateRelease, { GITHUB_TRIGGERING_ACTOR: ' owner-user', RELEASE_ACTORS: ' Owner-User , ' }, refused('triggering-actor'));
  expectResult(validateRelease, { GITHUB_TRIGGERING_ACTOR: 'Second-User', RELEASE_ACTORS: 'owner-user, second-user' }, PASS);
});

// ---------------------------------------------------------------- C6

test('C6: ref-type refuses a branch ref, including a branch named like a version', async () => {
  const { validateRelease } = await load();
  expectResult(validateRelease, { GITHUB_REF_TYPE: 'branch' }, refused('ref-type'));
  expectResult(validateRelease, { GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: 'v1.0.0' }, refused('ref-type'));
  expectResult(validateRelease, { GITHUB_REF_TYPE: '' }, refused('ref-type'));
  expectResult(validateRelease, { GITHUB_REF_TYPE: UNSET }, refused('ref-type'));
});

test('C6: ref-name refuses anything but vMAJOR.MINOR.PATCH', async () => {
  const { validateRelease } = await load();
  for (const name of ['v0.0.0-probe', '1.0.0', 'v1.0', 'v1.0.0.1', 'V1.0.0', 'v1.0.0\n', '', 'v1.0.0 ', 'va.b.c', 'v1..0', 'refs/tags/v1.0.0']) {
    expectResult(validateRelease, { GITHUB_REF_NAME: name }, refused('ref-name'));
  }
  assert.deepEqual(run(validateRelease, { GITHUB_REF_TYPE: 'tag', GITHUB_REF_NAME: 'v0.0.0-probe' }).result, { ok: false, check: 'ref-name' });
  for (const name of ['v0.0.0', 'v10.20.30', 'v1.2.3']) expectResult(validateRelease, { GITHUB_REF_NAME: name }, PASS);
});

test('C6: input-expected-commit refuses anything but 40 lower-case hex characters', async () => {
  const { validateRelease } = await load();
  const cases = [SHA.slice(0, 39), `${SHA}0`, SHA.toUpperCase(), `${SHA.slice(0, 39)}A`, `${SHA.slice(0, 39)}g`, '', `${SHA}\n`];
  for (const value of cases) expectResult(validateRelease, { INPUT_EXPECTED_COMMIT: value, GITHUB_SHA: value }, refused('input-expected-commit'));
  expectResult(validateRelease, { INPUT_EXPECTED_COMMIT: UNSET }, refused('input-expected-commit'));
});

test('C6: commit refuses a GITHUB_SHA other than the expected commit', async () => {
  const { validateRelease } = await load();
  expectResult(validateRelease, { GITHUB_SHA: OTHER_SHA }, refused('commit'));
  expectResult(validateRelease, { GITHUB_SHA: '' }, refused('commit'));
  expectResult(validateRelease, { GITHUB_SHA: SHA.slice(0, 7) }, refused('commit'));
  expectResult(validateRelease, { GITHUB_SHA: OTHER_SHA, INPUT_EXPECTED_COMMIT: OTHER_SHA }, PASS);
});

test('C6: on-main passes only when isOnMain(GITHUB_SHA) returns exactly true, called once', async () => {
  const { validateRelease } = await load();
  const ok = run(validateRelease);
  assert.deepEqual(ok.result, PASS);
  assert.deepEqual(ok.calls, [[SHA]]);
  for (const value of [false, 1, 'true', {}, [], null, undefined, Promise.resolve(true), new Boolean(true)]) {
    const { result, calls } = run(validateRelease, {}, value);
    assert.deepEqual(result, refused('on-main'), `isOnMain returned ${String(value)}`);
    assert.equal(calls.length, 1);
  }
});

test('C6: on-main refuses when isOnMain throws, and the throw does not escape', async () => {
  const { validateRelease } = await load();
  const { result, calls } = run(validateRelease, {}, new Error('git exploded'));
  assert.deepEqual(result, refused('on-main'));
  assert.deepEqual(calls, [[SHA]]);
});

test('C6: isOnMain is not called when an earlier check refuses', async () => {
  const { validateRelease } = await load();
  for (const check of CHECK_NAMES.slice(0, CHECK_NAMES.indexOf('on-main'))) {
    const { result, calls } = run(validateRelease, BREAKERS[check]);
    assert.deepEqual(result, refused(check));
    assert.deepEqual(calls, [], `isOnMain called when ${check} refused`);
  }
});

test('C6: isOnMain is called once when only a later input check refuses', async () => {
  const { validateRelease } = await load();
  for (const check of CHECK_NAMES.slice(CHECK_NAMES.indexOf('on-main') + 1)) {
    const { result, calls } = run(validateRelease, BREAKERS[check]);
    assert.deepEqual(result, refused(check));
    assert.deepEqual(calls, [[SHA]], check);
  }
});

// ---------------------------------------------------------------- C7

test('C7: input-mode accepts exactly the six modes', async () => {
  const { validateRelease } = await load();
  for (const mode of MODES) {
    const extra = mode === 'rollback' ? { INPUT_ROLLED_BACK_FROM: 'v1.2.2' } : mode === 'logs' ? { INPUT_SINCE: '2026-12-07T10:00:00Z' } : {};
    expectResult(validateRelease, { INPUT_MODE: mode, ...extra }, PASS);
  }
  for (const mode of ['', 'Deploy', 'deploy ', 'DEPLOY', 'deploy,smoke', 'release', 'roll-back']) {
    expectResult(validateRelease, { INPUT_MODE: mode }, refused('input-mode'));
  }
  expectResult(validateRelease, { INPUT_MODE: UNSET }, refused('input-mode'));
});

test('C7: input-checks accepts exactly basic or full', async () => {
  const { validateRelease } = await load();
  expectResult(validateRelease, { INPUT_CHECKS: 'basic' }, PASS);
  expectResult(validateRelease, { INPUT_CHECKS: 'full' }, PASS);
  for (const value of ['', 'Full', 'BASIC', 'basic ', 'none', 'all']) expectResult(validateRelease, { INPUT_CHECKS: value }, refused('input-checks'));
  expectResult(validateRelease, { INPUT_CHECKS: UNSET }, refused('input-checks'));
});

const BAD_VERSIONS = ['v0.0.0-probe', '1.0.0', 'v1.0', 'v1.0.0.1', 'V1.0.0', 'v1.0.0\n', ' v1.2.2', 'latest'];

test('C7: input-persist-from accepts empty or a version', async () => {
  const { validateRelease } = await load();
  expectResult(validateRelease, { INPUT_PERSIST_FROM: '' }, PASS);
  expectResult(validateRelease, { INPUT_PERSIST_FROM: 'v1.2.2' }, PASS);
  for (const value of BAD_VERSIONS) expectResult(validateRelease, { INPUT_PERSIST_FROM: value }, refused('input-persist-from'));
});

test('C7: input-rolled-back-from accepts empty or a version, and needs a version for rollback', async () => {
  const { validateRelease } = await load();
  expectResult(validateRelease, { INPUT_ROLLED_BACK_FROM: '' }, PASS);
  expectResult(validateRelease, { INPUT_ROLLED_BACK_FROM: 'v1.2.2' }, PASS);
  for (const value of BAD_VERSIONS) {
    expectResult(validateRelease, { INPUT_ROLLED_BACK_FROM: value }, refused('input-rolled-back-from'));
    expectResult(validateRelease, { INPUT_MODE: 'rollback', INPUT_ROLLED_BACK_FROM: value }, refused('input-rolled-back-from'));
  }
  expectResult(validateRelease, { INPUT_MODE: 'rollback', INPUT_ROLLED_BACK_FROM: '' }, refused('input-rolled-back-from'));
  expectResult(validateRelease, { INPUT_MODE: 'rollback', INPUT_ROLLED_BACK_FROM: UNSET }, refused('input-rolled-back-from'));
  for (const mode of MODES) {
    const extra = mode === 'logs' ? { INPUT_SINCE: '2026-12-07T10:00:00Z' } : {};
    expectResult(validateRelease, { INPUT_MODE: mode, INPUT_ROLLED_BACK_FROM: 'v1.2.2', ...extra }, PASS);
  }
});

const GOOD_TIMES = ['2026-12-07T10:00:00Z', '2026-12-07T10:00:00.123+01:00', '2024-02-29T00:00:00Z', '2000-02-29T12:00:00Z', '2026-04-30T23:59:59Z', '2026-12-31T23:59:59.123456789-23:59', '2026-01-01T00:00:00+00:00', '2026-06-15T08:30:00.1-05:30'];
const BAD_TIMES = [
  '2026-12-07', '2026-12-07T10:00:00', '2026-13-01T00:00:00Z', '2026-04-31T00:00:00Z', '2026-12-07T24:00:00Z', '2026-12-07 10:00:00Z', '2026-12-07t10:00:00z',
  '2026-12-07t10:00:00Z', '2026-12-07T10:00:00z', '2023-02-29T00:00:00Z', '1900-02-29T00:00:00Z', '2026-00-10T00:00:00Z', '2026-12-00T00:00:00Z', '2026-12-32T00:00:00Z',
  '2026-12-07T10:60:00Z', '2026-12-07T10:00:60Z', '2026-12-07T10:00:00+24:00', '2026-12-07T10:00:00+05:60', '2026-12-07T10:00:00+0100', '2026-12-07T10:00Z',
  '2026-12-07T10:00:00.Z', '2026-12-07T10:00:00.1234567890Z', '2026-12-07T10:00:00Z ', ' 2026-12-07T10:00:00Z', '26-12-07T10:00:00Z', 'yesterday', '2026-12-07T10:00:00+01:00\n',
];

test('C7: input-since accepts empty or a valid ISO 8601 time', async () => {
  const { validateRelease } = await load();
  expectResult(validateRelease, { INPUT_SINCE: '' }, PASS);
  for (const time of GOOD_TIMES) expectResult(validateRelease, { INPUT_SINCE: time }, PASS);
});

test('C7: input-since refuses a time that does not match the pattern or does not exist', async () => {
  const { validateRelease } = await load();
  for (const time of BAD_TIMES) expectResult(validateRelease, { INPUT_SINCE: time }, refused('input-since'));
});

test('C7: input-since needs a time for logs, and a time is allowed with any mode', async () => {
  const { validateRelease } = await load();
  expectResult(validateRelease, { INPUT_MODE: 'logs', INPUT_SINCE: '' }, refused('input-since'));
  expectResult(validateRelease, { INPUT_MODE: 'logs', INPUT_SINCE: UNSET }, refused('input-since'));
  for (const mode of MODES) {
    const extra = mode === 'rollback' ? { INPUT_ROLLED_BACK_FROM: 'v1.2.2' } : {};
    expectResult(validateRelease, { INPUT_MODE: mode, INPUT_SINCE: '2026-12-07T10:00:00Z', ...extra }, PASS);
    if (mode !== 'logs') expectResult(validateRelease, { INPUT_MODE: mode, INPUT_SINCE: '', ...extra }, PASS);
  }
});

// ---------------------------------------------------------------- C8

test('C8: the reference env passes, and so do its listed variants', async () => {
  const { validateRelease } = await load();
  expectResult(validateRelease, {}, PASS);
  expectResult(validateRelease, { INPUT_MODE: 'rollback', INPUT_ROLLED_BACK_FROM: 'v1.2.2' }, PASS);
  expectResult(validateRelease, { INPUT_MODE: 'logs', INPUT_SINCE: '2026-12-07T10:00:00Z' }, PASS);
  expectResult(validateRelease, { INPUT_PERSIST_FROM: 'v1.2.2' }, PASS);
});

// ---------------------------------------------------------------- C9 and C10: the command-line run

test('C9: a pass prints exactly the pass line on stdout and exits 0', async () => {
  await load();
  assert.deepEqual(cli(scratch.repo, cliVars(scratch.A)), { status: 0, stdout: 'release-validate: passed\n', stderr: '' });
});

test('C9: a commit not on origin/main refuses on on-main and exits 1', async () => {
  await load();
  assert.deepEqual(cli(scratch.repo, cliVars(scratch.B)), { status: 1, stdout: '', stderr: 'release-validate: refused: on-main\n' });
});

test('C9: outside a git repository it refuses on on-main with no other output', async () => {
  await load();
  assert.deepEqual(cli(scratch.notRepo, cliVars(scratch.A)), { status: 1, stdout: '', stderr: 'release-validate: refused: on-main\n' });
});

test('C9: with no origin/main it refuses on on-main with no other output', async () => {
  await load();
  assert.deepEqual(cli(scratch.noOrigin, cliVars(scratch.C)), { status: 1, stdout: '', stderr: 'release-validate: refused: on-main\n' });
});

test('C9: an actor refusal prints exactly the refusal line on stderr and exits 1', async () => {
  await load();
  assert.deepEqual(cli(scratch.repo, cliVars(scratch.A, { GITHUB_ACTOR: 'github-actions[bot]' })), { status: 1, stdout: '', stderr: 'release-validate: refused: actor\n' });
  assert.deepEqual(cli(scratch.repo, cliVars(scratch.A, { RELEASE_ACTORS: UNSET })), { status: 1, stdout: '', stderr: 'release-validate: refused: actor\n' });
  assert.deepEqual(cli(scratch.repo, cliVars(scratch.A, { GITHUB_TRIGGERING_ACTOR: 'stranger' })), { status: 1, stdout: '', stderr: 'release-validate: refused: triggering-actor\n' });
});

test('C9: an input refusal prints exactly the refusal line on stderr and exits 1', async () => {
  await load();
  assert.deepEqual(cli(scratch.repo, cliVars(scratch.A, { INPUT_CHECKS: '' })), { status: 1, stdout: '', stderr: 'release-validate: refused: input-checks\n' });
  assert.deepEqual(cli(scratch.repo, cliVars(scratch.A, { INPUT_MODE: 'logs' })), { status: 1, stdout: '', stderr: 'release-validate: refused: input-since\n' });
});

test('C9: the command-line run reads process.env (ref and commit refusals)', async () => {
  await load();
  assert.deepEqual(cli(scratch.repo, cliVars(scratch.A, { GITHUB_REF_TYPE: 'branch', GITHUB_REF_NAME: 'v1.0.0' })), { status: 1, stdout: '', stderr: 'release-validate: refused: ref-type\n' });
  assert.deepEqual(cli(scratch.repo, cliVars(scratch.A, { GITHUB_SHA: scratch.B })), { status: 1, stdout: '', stderr: 'release-validate: refused: commit\n' });
});

test('C9 and C10: no value from the environment is printed, on a pass or a refusal', async () => {
  await load();
  const passVars = cliVars(scratch.A, {
    GITHUB_ACTOR: 'zz-marker-actor-91',
    GITHUB_TRIGGERING_ACTOR: 'ZZ-Marker-Actor-91',
    RELEASE_ACTORS: ' zz-marker-list-95 , zz-marker-actor-91 ',
    GITHUB_REF_NAME: 'v91.92.93',
    INPUT_PERSIST_FROM: 'v71.72.73',
    INPUT_ROLLED_BACK_FROM: 'v81.82.83',
    INPUT_SINCE: '2031-07-19T13:57:41.918273645+07:41',
  });
  const markers = ['zz-marker-actor-91', 'ZZ-Marker-Actor-91', 'zz-marker-list-95', 'v91.92.93', 'v71.72.73', 'v81.82.83', '2031-07-19', '918273645', scratch.A, scratch.A.slice(0, 7), scratch.B, scratch.B.slice(0, 7)];

  const pass = cli(scratch.repo, passVars);
  assert.deepEqual(pass, { status: 0, stdout: 'release-validate: passed\n', stderr: '' });
  assertNoMarkers(pass, markers);

  const refusals = [
    [{ GITHUB_ACTOR: 'zz-marker-stranger-96' }, 'actor', ['zz-marker-stranger-96']],
    [{ GITHUB_TRIGGERING_ACTOR: 'zz-marker-trigger-93' }, 'triggering-actor', ['zz-marker-trigger-93']],
    [{ GITHUB_REF_TYPE: 'zz-marker-reftype-97' }, 'ref-type', ['zz-marker-reftype-97']],
    [{ GITHUB_REF_NAME: 'zz-marker-ref-92' }, 'ref-name', ['zz-marker-ref-92']],
    [{ INPUT_EXPECTED_COMMIT: 'zz-marker-expected-98' }, 'input-expected-commit', ['zz-marker-expected-98']],
    [{ INPUT_EXPECTED_COMMIT: 'feedfacefeedfacefeedfacefeedfacefeedface' }, 'commit', ['feedfacefeedface', 'feedfac']],
    [{ GITHUB_SHA: scratch.B, INPUT_EXPECTED_COMMIT: scratch.B }, 'on-main', []],
    [{ INPUT_MODE: 'zz-marker-mode-99' }, 'input-mode', ['zz-marker-mode-99']],
    [{ INPUT_CHECKS: 'zz-marker-checks-90' }, 'input-checks', ['zz-marker-checks-90']],
    [{ INPUT_PERSIST_FROM: 'zz-marker-persist-89' }, 'input-persist-from', ['zz-marker-persist-89']],
    [{ INPUT_ROLLED_BACK_FROM: 'zz-marker-rolled-88' }, 'input-rolled-back-from', ['zz-marker-rolled-88']],
    [{ INPUT_SINCE: 'zz-marker-since-87' }, 'input-since', ['zz-marker-since-87']],
  ];
  for (const [changes, check, own] of refusals) {
    const output = cli(scratch.repo, { ...passVars, ...changes });
    assert.deepEqual(output, { status: 1, stdout: '', stderr: `release-validate: refused: ${check}\n` }, check);
    assertNoMarkers(output, [...markers, ...own]);
  }

  const outside = cli(scratch.notRepo, passVars);
  assert.deepEqual(outside, { status: 1, stdout: '', stderr: 'release-validate: refused: on-main\n' });
  assertNoMarkers(outside, markers);
});

// ---------------------------------------------------------------- Edge cases (Harden, Edge-case Search)

test('Edge case (C5, P1): an allow-list entry is split on commas only, so an entry with inner spaces lets neither of its words through', async () => {
  const { validateRelease } = await load();
  expectResult(validateRelease, { RELEASE_ACTORS: 'owner-user other' }, refused('actor'));
  expectResult(validateRelease, { RELEASE_ACTORS: 'other\towner-user' }, refused('actor'));
  expectResult(validateRelease, { RELEASE_ACTORS: 'owner-user\nother' }, refused('actor'));
  expectResult(validateRelease, { RELEASE_ACTORS: 'other, owner-user second-user' }, refused('actor'));
});

test('Edge case (C7, P1): input-mode and input-checks refuse names an object lookup would find, and any word beside the lists', async () => {
  const { validateRelease } = await load();
  for (const value of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf', 'all', 'deploy\n', 'logs\u0000']) {
    expectResult(validateRelease, { INPUT_MODE: value }, refused('input-mode'));
    expectResult(validateRelease, { INPUT_CHECKS: value }, refused('input-checks'));
  }
});

test('Edge case (C2, P10): a value of the wrong kind is never taken as empty, so an optional input that is not a string refuses', async () => {
  const { validateRelease } = await load();
  for (const value of [42, null, true, {}, ['v1.2.2']]) {
    expectResult(validateRelease, { INPUT_PERSIST_FROM: value }, refused('input-persist-from'));
    expectResult(validateRelease, { INPUT_ROLLED_BACK_FROM: value }, refused('input-rolled-back-from'));
    expectResult(validateRelease, { INPUT_SINCE: value }, refused('input-since'));
  }
});

test('Edge case (C2, P1): gitIsOnMain refuses an abbreviated or option-like name before git runs, without naming it', async () => {
  const { gitIsOnMain } = await load();
  for (const name of [scratch.A.slice(0, 7), scratch.A.slice(0, 39), `${scratch.A}0`, scratch.A.toUpperCase(), '--help', 'HEAD', 'main', '']) {
    assert.throws(
      () => gitIsOnMain(name, scratch.repo),
      (error) => error instanceof Error && (name === '' || !error.message.includes(name)),
      JSON.stringify(name),
    );
  }
});
