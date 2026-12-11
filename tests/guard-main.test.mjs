import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chmod, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Task Contract of TASK-51.3: a guard refuses a batch/ head into main whose head commit carries no version tag.
// The module is imported in each test, so each test fails on its own while it is missing.
const moduleUrl = new URL('../scripts/guard-main.mjs', import.meta.url).href;
const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const script = join(repoRoot, 'scripts', 'guard-main.mjs');

const load = () => import(moduleUrl);

const HEAD = 'a'.repeat(40);
const OTHER = 'b'.repeat(40);
// What GITHUB_SHA holds on pull_request_target: the base branch's last commit, not the head.
const BASE_TIP = 'c'.repeat(40);
const TAG_OBJECT = 'd'.repeat(40);
const HEAD_256 = 'e'.repeat(64);
const NAMES = ['GITHUB_BASE_REF', 'GITHUB_HEAD_REF', 'PR_HEAD_SHA'];
const SECOND_LINE_NONE = 'Tag the commit the owner approved, as Version Tagging in jz-software-factory/phases/release.md says, then re-run this check.';
const SECOND_LINE_READ = 'The check could not run; re-run it once the tags can be read.';

const pr = (changes = {}) => {
  const env = { GITHUB_BASE_REF: 'main', GITHUB_HEAD_REF: 'batch/x', PR_HEAD_SHA: HEAD };
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined) delete env[key];
    else env[key] = value;
  }
  return env;
};

const lsRemote = (...rows) => rows.map(([sha, ref]) => `${sha}\t${ref}`).join('\n') + '\n';

// A readTags spy: records each call, and resolves with `output` (or runs `impl`).
function spy(output = '', impl) {
  const calls = [];
  const readTags = (...args) => {
    calls.push(args);
    return impl ? impl(...args) : Promise.resolve(output);
  };
  return { readTags, calls };
}

async function run(env, { output, impl, remote } = {}) {
  const { guardMain } = await load();
  const s = spy(output, impl);
  const options = remote === undefined ? { readTags: s.readTags } : { remote, readTags: s.readTags };
  const result = await guardMain(env, options);
  return { ...result, calls: s.calls };
}

function git(cwd, ...args) {
  const result = spawnSync('git', ['-C', cwd, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

// A working repository with two commits on batch/x, and a bare repository it pushes to.
// `tag(work)` tags commits in the working repository; then `publish()` pushes the branch and the tags.
async function scratchRepos() {
  const root = await mkdtemp(join(tmpdir(), 'guard-main-'));
  const work = join(root, 'work');
  const bare = join(root, 'bare.git');
  git(root, 'init', '-q', '--bare', bare);
  git(root, '-c', 'init.defaultBranch=main', 'init', '-q', work);
  git(work, 'checkout', '-q', '-b', 'batch/x');
  git(work, 'commit', '-q', '--allow-empty', '-m', 'first');
  const first = git(work, 'rev-parse', 'HEAD');
  git(work, 'commit', '-q', '--allow-empty', '-m', 'second');
  const head = git(work, 'rev-parse', 'HEAD');
  git(work, 'remote', 'add', 'origin', bare);
  const publish = () => git(work, 'push', '-q', '--tags', 'origin', 'batch/x');
  return { root, work, bare, first, head, publish };
}

// Windows does not resolve the extensionless fake `git` below, so the tests that use it skip there.
const FAKE_GIT = { skip: process.platform === 'win32' && 'the fake git is a POSIX shell script' };

// A folder holding a fake `git` that records its arguments, GIT_TERMINAL_PROMPT and working directory, then runs `body`.
async function fakeGit(body) {
  const dir = await mkdtemp(join(tmpdir(), 'guard-main-fakegit-'));
  const text = [
    '#!/bin/sh',
    `printf '%s\\n' "$@" > '${dir}/args'`,
    `printf '%s' "$GIT_TERMINAL_PROMPT" > '${dir}/prompt'`,
    `pwd -P > '${dir}/cwd'`,
    body,
    '',
  ].join('\n');
  await writeFile(join(dir, 'git'), text);
  await chmod(join(dir, 'git'), 0o755);
  return dir;
}

async function withPath(path, fn) {
  const saved = process.env.PATH;
  process.env.PATH = path;
  try {
    return await fn();
  } finally {
    process.env.PATH = saved;
  }
}

function cli(args, inputs, options = {}) {
  const env = { PATH: options.path ?? process.env.PATH, HOME: process.env.HOME ?? tmpdir(), ...inputs };
  if (process.platform === 'win32') env.SystemRoot = process.env.SystemRoot;
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', cwd: options.cwd ?? repoRoot, env });
}

const allowedTagged = (head, tags) => `guard-main: ${head} carries version tag ${tags} on its head commit; allowed`;
const refusedNone = (head, sha) => `guard-main: refused: ${head}: the Release's version tag is missing on its head commit ${sha}.\n${SECOND_LINE_NONE}`;
const notApplied = (base, head) => `guard-main: does not apply (base ${base}, head ${head}); allowed`;
const missing = (names) => `guard-main: refused: missing ${names} in the pull request's environment`;
const MALFORMED = 'guard-main: refused: PR_HEAD_SHA is not a full commit SHA';

// E1
test('VERSION_TAG is the version pattern of scripts/release-validate.mjs', async () => {
  const { VERSION_TAG } = await load();
  assert.ok(VERSION_TAG instanceof RegExp);
  const source = await readFile(join(repoRoot, 'scripts', 'release-validate.mjs'), 'utf8');
  const match = source.match(/const VERSION = \/(.+)\/;/);
  assert.ok(match, 'release-validate.mjs declares VERSION');
  assert.equal(VERSION_TAG.source, match[1]);
  assert.equal(VERSION_TAG.source, '^v[0-9]+\\.[0-9]+\\.[0-9]+$');
});

// E2
test('HEAD_SHA_VAR is PR_HEAD_SHA', async () => {
  const { HEAD_SHA_VAR } = await load();
  assert.equal(HEAD_SHA_VAR, 'PR_HEAD_SHA');
});

// E3, C3
test('guardApplies only to base main and a head starting with batch/, case-sensitively', async () => {
  const { guardApplies } = await load();
  assert.equal(guardApplies('main', 'batch/x'), true);
  assert.equal(guardApplies('main', 'batch/'), true);
  assert.equal(guardApplies('main', 'batch/a/b'), true);
  for (const [base, head] of [
    ['main', 'Batch/x'],
    ['main', 'batch'],
    ['main', 'feature/x'],
    ['main', 'x/batch/y'],
    ['main ', 'batch/x'],
    ['refs/heads/main', 'batch/x'],
    ['Main', 'batch/x'],
    ['dev', 'batch/x'],
  ]) {
    assert.equal(guardApplies(base, head), false, `${base} <- ${head}`);
  }
});

// E4, C5: a lightweight tag and an annotated tag's peeled line count; the tag object's own line does not
test('versionTagsOn counts a lightweight tag and an annotated tag\'s peeled line on the commit', async () => {
  const { versionTagsOn } = await load();
  const output = lsRemote(
    [HEAD, 'refs/tags/v1.2.3'],
    [TAG_OBJECT, 'refs/tags/v2.0.0'],
    [HEAD, 'refs/tags/v2.0.0^{}'],
  );
  assert.deepEqual(versionTagsOn(output, HEAD), ['v1.2.3', 'v2.0.0']);
  assert.deepEqual(versionTagsOn(lsRemote([TAG_OBJECT, 'refs/tags/v2.0.0'], [OTHER, 'refs/tags/v2.0.0^{}']), OTHER), ['v2.0.0']);
});

// C5: names that are not version tags
test('versionTagsOn ignores names that do not match VERSION_TAG', async () => {
  const { versionTagsOn } = await load();
  const output = lsRemote(
    [HEAD, 'refs/tags/v1.2'],
    [HEAD, 'refs/tags/v1.2.3-rc1'],
    [HEAD, 'refs/tags/V1.2.3'],
    [HEAD, 'refs/tags/release-1'],
    [HEAD, 'refs/tags/v1.2.3.4'],
    [HEAD, 'refs/tags/xv1.2.3'],
  );
  assert.deepEqual(versionTagsOn(output, HEAD), []);
});

// C5: another commit, refs outside refs/tags/
test('versionTagsOn ignores a version tag on another commit and refs outside refs/tags/', async () => {
  const { versionTagsOn } = await load();
  const output = lsRemote(
    [OTHER, 'refs/tags/v9.9.9'],
    [HEAD, 'refs/heads/v1.2.3'],
    [HEAD, 'refs/heads/batch/x'],
    [HEAD, 'HEAD'],
    [HEAD, 'refs/pull/1/head'],
  );
  assert.deepEqual(versionTagsOn(output, HEAD), []);
  assert.deepEqual(versionTagsOn(output, OTHER), ['v9.9.9']);
});

// C5: the SHA must be equal exactly
test('versionTagsOn matches the SHA exactly, not by prefix or case', async () => {
  const { versionTagsOn } = await load();
  const output = lsRemote([HEAD, 'refs/tags/v1.2.3']);
  assert.deepEqual(versionTagsOn(output, HEAD.slice(0, 12)), []);
  assert.deepEqual(versionTagsOn(output, HEAD.toUpperCase()), []);
  assert.deepEqual(versionTagsOn(output, `${HEAD}0`), []);
});

// C5: CRLF, blank and malformed lines
test('versionTagsOn strips a trailing CR and skips blank or malformed lines', async () => {
  const { versionTagsOn } = await load();
  const output = [
    '',
    `${HEAD}\trefs/tags/v1.0.0\r`,
    '   ',
    'not a line at all',
    `${HEAD} refs/tags/v3.0.0`,
    `${HEAD}`,
    `\trefs/tags/v4.0.0`,
    `${HEAD}\trefs/tags/v2.0.0\r`,
    '',
  ].join('\n');
  assert.deepEqual(versionTagsOn(output, HEAD), ['v1.0.0', 'v2.0.0']);
  assert.deepEqual(versionTagsOn('', HEAD), []);
});

// C5: order of first appearance, no duplicates
test('versionTagsOn returns names in order of first appearance without duplicates', async () => {
  const { versionTagsOn } = await load();
  const output = lsRemote(
    [HEAD, 'refs/tags/v3.0.0'],
    [HEAD, 'refs/tags/v1.0.0'],
    [HEAD, 'refs/tags/v3.0.0^{}'],
    [HEAD, 'refs/tags/v1.0.0'],
    [HEAD, 'refs/tags/v2.0.0^{}'],
  );
  assert.deepEqual(versionTagsOn(output, HEAD), ['v3.0.0', 'v1.0.0', 'v2.0.0']);
});

// E5, C6: a real bare repository
test('readRemoteTags resolves with git ls-remote --tags output of a bare repository', async () => {
  const repos = await scratchRepos();
  try {
    git(repos.work, 'tag', 'v1.2.3');
    git(repos.work, 'tag', '-a', 'v2.0.0', '-m', 'annotated', repos.first);
    repos.publish();
    const { readRemoteTags } = await load();
    const output = await readRemoteTags(repos.bare, repos.work);
    const expected = spawnSync('git', ['ls-remote', '--tags', repos.bare], { encoding: 'utf8', cwd: repos.work }).stdout;
    assert.equal(output, expected);
    assert.match(output, new RegExp(`^${repos.head}\\trefs/tags/v1\\.2\\.3$`, 'm'));
    assert.match(output, new RegExp(`^${repos.first}\\trefs/tags/v2\\.0\\.0\\^\\{\\}$`, 'm'));
  } finally {
    await rm(repos.root, { recursive: true, force: true });
  }
});

// C6: no tags is not an error
test('readRemoteTags resolves with an empty string for a remote with no tags', async () => {
  const repos = await scratchRepos();
  try {
    repos.publish();
    const { readRemoteTags } = await load();
    assert.equal(await readRemoteTags(repos.bare, repos.work), '');
  } finally {
    await rm(repos.root, { recursive: true, force: true });
  }
});

// E5, C6: default remote origin, from a shallow checkout
test('readRemoteTags reads origin by default, and sees a tag beyond a shallow checkout\'s depth', async () => {
  const repos = await scratchRepos();
  const shallow = join(repos.root, 'shallow');
  try {
    git(repos.work, 'tag', 'v0.1.0', repos.first);
    repos.publish();
    git(repos.root, 'clone', '-q', '--depth', '1', '--no-tags', '--branch', 'batch/x', `file://${repos.bare}`, shallow);
    assert.equal(git(shallow, 'rev-parse', '--is-shallow-repository'), 'true');
    const { readRemoteTags } = await load();
    const output = await readRemoteTags(undefined, shallow);
    assert.match(output, new RegExp(`^${repos.first}\\trefs/tags/v0\\.1\\.0$`, 'm'));
  } finally {
    await rm(repos.root, { recursive: true, force: true });
  }
});

// C6: the exact command, its working directory and GIT_TERMINAL_PROMPT=0
test('readRemoteTags runs git ls-remote --tags <remote> in cwd with GIT_TERMINAL_PROMPT=0', FAKE_GIT, async () => {
  const bin = await fakeGit(`printf '${HEAD}\\trefs/tags/v1.0.0\\n'`);
  const cwd = await mkdtemp(join(tmpdir(), 'guard-main-cwd-'));
  try {
    const { readRemoteTags } = await load();
    const output = await withPath(`${bin}${delimiter}${process.env.PATH}`, () => readRemoteTags('some-remote; echo hi', cwd));
    assert.equal(output, `${HEAD}\trefs/tags/v1.0.0\n`);
    assert.deepEqual((await readFile(join(bin, 'args'), 'utf8')).split('\n').slice(0, -1), ['ls-remote', '--tags', 'some-remote; echo hi']);
    assert.equal(await readFile(join(bin, 'prompt'), 'utf8'), '0');
    assert.equal((await readFile(join(bin, 'cwd'), 'utf8')).trim(), await realpath(cwd));
  } finally {
    await rm(bin, { recursive: true, force: true });
    await rm(cwd, { recursive: true, force: true });
  }
});

// C6: an empty remote or one starting with - rejects without running Git
test('readRemoteTags rejects an empty remote or one starting with - without running Git', FAKE_GIT, async () => {
  const bin = await fakeGit('exit 0');
  try {
    const { readRemoteTags } = await load();
    await withPath(`${bin}${delimiter}${process.env.PATH}`, async () => {
      for (const remote of ['', '-h', '--upload-pack=touch x']) {
        await assert.rejects(readRemoteTags(remote, bin), Error, JSON.stringify(remote));
      }
    });
    assert.equal(existsSync(join(bin, 'args')), false, 'git was run');
  } finally {
    await rm(bin, { recursive: true, force: true });
  }
});

// C6: a non-zero exit gives the first line of Git's stderr
test('readRemoteTags rejects with the first line of Git\'s stderr on a non-zero exit', FAKE_GIT, async () => {
  const bin = await fakeGit("echo 'fatal: first line' >&2; echo 'second line' >&2; exit 3");
  try {
    const { readRemoteTags } = await load();
    await withPath(`${bin}${delimiter}${process.env.PATH}`, async () => {
      await assert.rejects(readRemoteTags('r', bin), (error) => {
        assert.ok(error instanceof Error);
        assert.equal(error.message, 'could not read the tags of r: fatal: first line');
        return true;
      });
    });
  } finally {
    await rm(bin, { recursive: true, force: true });
  }
});

// C6: a real Git failure, on a path that is not a repository
test('readRemoteTags rejects for a remote path that is not a repository, with Git\'s first stderr line', async () => {
  const root = await mkdtemp(join(tmpdir(), 'guard-main-nothing-'));
  const remote = join(root, 'does-not-exist');
  try {
    const direct = spawnSync('git', ['ls-remote', '--tags', remote], { encoding: 'utf8', cwd: root, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
    assert.notEqual(direct.status, 0);
    const firstLine = direct.stderr.split(/\r?\n/)[0];
    const { readRemoteTags } = await load();
    await assert.rejects(readRemoteTags(remote, root), (error) => {
      assert.ok(error instanceof Error);
      assert.equal(error.message, `could not read the tags of ${remote}: ${firstLine}`);
      return true;
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// C6: a signal
test('readRemoteTags rejects when Git is killed by a signal', FAKE_GIT, async () => {
  const bin = await fakeGit('kill -TERM $$');
  try {
    const { readRemoteTags } = await load();
    await withPath(`${bin}${delimiter}${process.env.PATH}`, async () => {
      await assert.rejects(readRemoteTags('r', bin), (error) => {
        assert.ok(error instanceof Error);
        assert.ok(error.message.startsWith('could not read the tags of r: '), error.message);
        assert.ok(error.message.length > 'could not read the tags of r: '.length, error.message);
        return true;
      });
    });
  } finally {
    await rm(bin, { recursive: true, force: true });
  }
});

// C6: Git missing
test('readRemoteTags rejects when Git cannot be found', async () => {
  const empty = await mkdtemp(join(tmpdir(), 'guard-main-nopath-'));
  try {
    const { readRemoteTags } = await load();
    await withPath(empty, async () => {
      await assert.rejects(readRemoteTags('r', empty), (error) => {
        assert.ok(error instanceof Error);
        assert.ok(error.message.startsWith('could not read the tags of r: '), error.message);
        assert.ok(error.message.length > 'could not read the tags of r: '.length, error.message);
        return true;
      });
    });
  } finally {
    await rm(empty, { recursive: true, force: true });
  }
});

// C1, C2: each input missing, absent or '' or not a string
test('guardMain refuses when one input is missing, naming it, without reading tags', async () => {
  for (const name of NAMES) {
    for (const value of [undefined, '', 42, null]) {
      const result = await run(pr({ [name]: value }));
      assert.equal(result.code, 1, `${name}=${String(value)}`);
      assert.equal(result.message, missing(name), `${name}=${String(value)}`);
      assert.equal(result.calls.length, 0);
    }
  }
});

// C2: several missing, in C1's order
test('guardMain names every missing input, comma-separated, in order', async () => {
  const all = await run({});
  assert.equal(all.code, 1);
  assert.match(all.message, /^guard-main: refused: missing GITHUB_BASE_REF, ?GITHUB_HEAD_REF, ?PR_HEAD_SHA in the pull request's environment$/);
  const two = await run(pr({ PR_HEAD_SHA: '', GITHUB_BASE_REF: undefined }));
  assert.equal(two.code, 1);
  assert.match(two.message, /^guard-main: refused: missing GITHUB_BASE_REF, ?PR_HEAD_SHA in the pull request's environment$/);
  assert.equal(all.calls.length + two.calls.length, 0);
});

// C2 before C3: a pull request the guard does not apply to is still refused
test('guardMain checks the inputs before deciding whether the guard applies', async () => {
  const missingSha = await run(pr({ GITHUB_BASE_REF: 'dev', GITHUB_HEAD_REF: 'feature/x', PR_HEAD_SHA: undefined }));
  assert.deepEqual([missingSha.code, missingSha.message], [1, missing('PR_HEAD_SHA')]);
  const badSha = await run(pr({ GITHUB_BASE_REF: 'dev', GITHUB_HEAD_REF: 'feature/x', PR_HEAD_SHA: 'abc' }));
  assert.deepEqual([badSha.code, badSha.message], [1, MALFORMED]);
  assert.equal(missingSha.calls.length + badSha.calls.length, 0);
});

// C1, C2: a malformed head SHA, read as given
test('guardMain refuses a head SHA that is not a lower-case full SHA-1 or SHA-256', async () => {
  for (const sha of [HEAD.toUpperCase(), HEAD.slice(0, 39), `${HEAD}0`, 'g'.repeat(40), ` ${HEAD}`, `${HEAD}\n`, 'a'.repeat(63), 'a'.repeat(65), 'a'.repeat(104)]) {
    const result = await run(pr({ PR_HEAD_SHA: sha }));
    assert.equal(result.code, 1, JSON.stringify(sha));
    assert.equal(result.message, MALFORMED, JSON.stringify(sha));
    assert.equal(result.calls.length, 0);
  }
});

// C1, C2: a SHA-256 head is accepted
test('guardMain accepts a full SHA-256 head commit', async () => {
  const result = await run(pr({ PR_HEAD_SHA: HEAD_256 }), { output: lsRemote([HEAD_256, 'refs/tags/v1.2.3']) });
  assert.equal(result.code, 0);
  assert.equal(result.message, allowedTagged('batch/x', 'v1.2.3'));
});

// C1: GITHUB_SHA is never read
test('guardMain never reads GITHUB_SHA', async () => {
  const absent = await run({ GITHUB_BASE_REF: 'main', GITHUB_HEAD_REF: 'batch/x', GITHUB_SHA: HEAD });
  assert.deepEqual([absent.code, absent.message], [1, missing('PR_HEAD_SHA')]);
  const tagsOnBaseTip = lsRemote([BASE_TIP, 'refs/tags/v1.2.3']);
  const result = await run(pr({ GITHUB_SHA: BASE_TIP }), { output: tagsOnBaseTip });
  assert.equal(result.code, 1);
  assert.equal(result.message, refusedNone('batch/x', HEAD));
});

// E6, C3, C4: not applied
test('guardMain allows any other pull request without reading tags', async () => {
  for (const [base, head] of [
    ['main', 'feature/x'],
    ['main', 'Batch/x'],
    ['dev', 'batch/x'],
    ['main ', 'batch/x'],
    ['refs/heads/main', 'batch/x'],
  ]) {
    const result = await run(pr({ GITHUB_BASE_REF: base, GITHUB_HEAD_REF: head }));
    assert.equal(result.code, 0, `${base} <- ${head}`);
    assert.equal(result.message, notApplied(base, head));
    assert.equal(result.calls.length, 0);
  }
});

// E6, C7: tagged
test('guardMain allows a batch/ head whose head commit carries a version tag, reading tags once from the remote', async () => {
  const output = lsRemote([OTHER, 'refs/tags/v0.9.0'], [HEAD, 'refs/tags/v1.2.3']);
  const result = await run(pr({ GITHUB_HEAD_REF: 'batch/' }), { output, remote: '/some/bare.git' });
  assert.equal(result.code, 0);
  assert.equal(result.message, allowedTagged('batch/', 'v1.2.3'));
  assert.deepEqual(result.calls, [['/some/bare.git']]);
});

// E6: the default remote is origin
test('guardMain reads the tags of origin by default', async () => {
  const result = await run(pr(), { output: lsRemote([HEAD, 'refs/tags/v1.2.3']) });
  assert.equal(result.code, 0);
  assert.equal(result.calls.length, 1);
  assert.equal(result.calls[0][0], 'origin');
});

// C7: several tags
test('guardMain names every version tag on the head commit, comma-separated, in order', async () => {
  const output = lsRemote([HEAD, 'refs/tags/v1.2.3'], [TAG_OBJECT, 'refs/tags/v2.0.0'], [HEAD, 'refs/tags/v2.0.0^{}']);
  const result = await run(pr(), { output });
  assert.equal(result.code, 0);
  assert.match(result.message, /^guard-main: batch\/x carries version tag v1\.2\.3, ?v2\.0\.0 on its head commit; allowed$/);
});

// C7: none
test('guardMain refuses a batch/ head with no version tag on its head commit, in two lines', async () => {
  const outputs = [
    '',
    lsRemote([OTHER, 'refs/tags/v1.2.3']),
    lsRemote([HEAD, 'refs/tags/release-1'], [HEAD, 'refs/tags/v1.2.3-rc1']),
  ];
  for (const output of outputs) {
    const result = await run(pr(), { output });
    assert.equal(result.code, 1, output);
    assert.equal(result.message, refusedNone('batch/x', HEAD));
    assert.equal(result.calls.length, 1);
  }
});

// C8: readTags rejects or throws
test('guardMain refuses, without rejecting, when the tags cannot be read', async () => {
  const rejecting = await run(pr(), { impl: () => Promise.reject(new Error('could not read the tags of origin: fatal: nope')) });
  assert.equal(rejecting.code, 1);
  assert.equal(rejecting.message, `guard-main: refused: could not read the tags of origin: fatal: nope\n${SECOND_LINE_READ}`);
  const throwing = await run(pr(), {
    impl: () => {
      throw new Error('sync failure');
    },
  });
  assert.equal(throwing.code, 1);
  assert.equal(throwing.message, `guard-main: refused: sync failure\n${SECOND_LINE_READ}`);
});

// C8: any other unexpected throw
test('guardMain refuses, without rejecting, when the env cannot be read', async () => {
  const { guardMain } = await load();
  const hostile = new Proxy(
    {},
    {
      get() {
        throw new Error('boom');
      },
      has() {
        throw new Error('boom');
      },
    },
  );
  const result = await guardMain(hostile, { readTags: () => Promise.resolve('') });
  assert.equal(result.code, 1);
  assert.ok(result.message.startsWith('guard-main: refused:'), result.message);
});

// E6: one or two lines, no trailing newline
test('guardMain messages have no trailing newline and at most two lines', async () => {
  const results = [
    await run({}),
    await run(pr({ PR_HEAD_SHA: 'x' })),
    await run(pr({ GITHUB_BASE_REF: 'dev' })),
    await run(pr(), { output: lsRemote([HEAD, 'refs/tags/v1.2.3']) }),
    await run(pr()),
    await run(pr(), { impl: () => Promise.reject(new Error('x')) }),
  ];
  for (const { message } of results) {
    assert.equal(typeof message, 'string');
    assert.ok(!message.endsWith('\n'), JSON.stringify(message));
    assert.ok(message.split('\n').length <= 2, JSON.stringify(message));
  }
});

// C10: nothing else from the env or from ls-remote is printed
test('guardMain prints no other env value and nothing from ls-remote but matched tag names', async () => {
  const secrets = { GITHUB_TOKEN: 'ghs_secret_token_value', OPENROUTER_API_KEY: 'sk-or-secret-value', GITHUB_SHA: BASE_TIP };
  const output = lsRemote(
    [OTHER, 'refs/tags/v9.9.9'],
    [HEAD, 'refs/tags/release-secret-name'],
    [TAG_OBJECT, 'refs/tags/v1.2.3'],
    [HEAD, 'refs/tags/v1.2.3^{}'],
    [HEAD, 'refs/heads/hidden-branch'],
  );
  const untagged = lsRemote([OTHER, 'refs/tags/v9.9.9'], [HEAD, 'refs/tags/release-secret-name'], [HEAD, 'refs/heads/hidden-branch']);
  const results = [
    await run({ ...pr(), ...secrets }, { output }),
    await run({ ...pr(), ...secrets }, { output: untagged }),
    await run({ ...pr({ GITHUB_BASE_REF: 'dev' }), ...secrets }, { output }),
    await run({ ...pr({ PR_HEAD_SHA: undefined }), ...secrets }, { output }),
  ];
  assert.equal(results[0].message, allowedTagged('batch/x', 'v1.2.3'));
  for (const { message } of results) {
    for (const leaked of [...Object.values(secrets), OTHER, TAG_OBJECT, 'v9.9.9', 'release-secret-name', 'hidden-branch']) {
      assert.ok(!message.includes(leaked), `${leaked} in ${message}`);
    }
  }
});

// E7, C7, criterion #1: lightweight tag through the CLI
test('the CLI exits 0 for a batch/ head whose head commit carries a lightweight version tag', async () => {
  const repos = await scratchRepos();
  try {
    git(repos.work, 'tag', 'v1.2.3');
    repos.publish();
    const result = cli([repos.bare], pr({ PR_HEAD_SHA: repos.head }));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, `${allowedTagged('batch/x', 'v1.2.3')}\n`);
    assert.equal(result.stderr, '');
  } finally {
    await rm(repos.root, { recursive: true, force: true });
  }
});

// E7, C5, criterion #1: annotated tag through the CLI
test('the CLI exits 0 for a batch/ head whose head commit carries an annotated version tag', async () => {
  const repos = await scratchRepos();
  try {
    git(repos.work, 'tag', '-a', 'v1.2.3', '-m', 'release');
    repos.publish();
    const result = cli([repos.bare], pr({ PR_HEAD_SHA: repos.head }));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, `${allowedTagged('batch/x', 'v1.2.3')}\n`);
  } finally {
    await rm(repos.root, { recursive: true, force: true });
  }
});

// E7, C7, criterion #2: no tag, a version tag on another commit, a non-version tag on the head
test('the CLI exits 1 on stderr when the head commit carries no version tag', async () => {
  const cases = [
    () => {},
    (repos) => git(repos.work, 'tag', '-a', 'v1.2.3', '-m', 'older', repos.first),
    (repos) => {
      git(repos.work, 'tag', 'release-1');
      git(repos.work, 'tag', 'v1.2');
    },
  ];
  for (const setup of cases) {
    const repos = await scratchRepos();
    try {
      setup(repos);
      repos.publish();
      const result = cli([repos.bare], pr({ PR_HEAD_SHA: repos.head }));
      assert.equal(result.status, 1, result.stderr);
      assert.equal(result.stdout, '');
      assert.equal(result.stderr, `${refusedNone('batch/x', repos.head)}\n`);
    } finally {
      await rm(repos.root, { recursive: true, force: true });
    }
  }
});

// E7, C4, criterion #3: not applied, no Git run (the remote does not exist)
test('the CLI exits 0 for any other head or base, without reading the remote', async () => {
  const root = await mkdtemp(join(tmpdir(), 'guard-main-none-'));
  const remote = join(root, 'missing.git');
  try {
    for (const [base, head] of [
      ['main', 'feature/x'],
      ['dev', 'batch/x'],
    ]) {
      const result = cli([remote], pr({ GITHUB_BASE_REF: base, GITHUB_HEAD_REF: head }));
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout, `${notApplied(base, head)}\n`);
      assert.equal(result.stderr, '');
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// E7, C1, C2, criterion #4: each input missing or '' through the CLI
test('the CLI exits 1 when an input is missing or empty', async () => {
  const root = await mkdtemp(join(tmpdir(), 'guard-main-none-'));
  try {
    for (const name of NAMES) {
      for (const value of [undefined, '']) {
        const result = cli([join(root, 'missing.git')], pr({ [name]: value }));
        assert.equal(result.status, 1, `${name}=${String(value)}`);
        assert.equal(result.stdout, '');
        assert.equal(result.stderr, `${missing(name)}\n`);
      }
    }
    const malformed = cli([join(root, 'missing.git')], pr({ PR_HEAD_SHA: 'HEAD' }));
    assert.equal(malformed.status, 1);
    assert.equal(malformed.stderr, `${MALFORMED}\n`);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// E7, C6, C8: a remote that cannot be read
test('the CLI exits 1 when the tags cannot be read', async () => {
  const root = await mkdtemp(join(tmpdir(), 'guard-main-none-'));
  const remote = join(root, 'missing.git');
  try {
    const direct = spawnSync('git', ['ls-remote', '--tags', remote], { encoding: 'utf8', cwd: repoRoot, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
    const firstLine = direct.stderr.split(/\r?\n/)[0];
    const result = cli([remote], pr());
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, `guard-main: refused: could not read the tags of ${remote}: ${firstLine}\n${SECOND_LINE_READ}\n`);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// E7: no argument reads origin in the working directory
test('the CLI reads origin of its working directory when given no remote', async () => {
  const repos = await scratchRepos();
  try {
    git(repos.work, 'tag', 'v1.2.3');
    repos.publish();
    const result = cli([], pr({ PR_HEAD_SHA: repos.head }), { cwd: repos.work });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, `${allowedTagged('batch/x', 'v1.2.3')}\n`);
  } finally {
    await rm(repos.root, { recursive: true, force: true });
  }
});

// C9: usage
test('the CLI prints its usage and exits 1 for more than one argument or an option, without running Git', FAKE_GIT, async () => {
  const bin = await fakeGit('exit 0');
  try {
    for (const args of [['one', 'two'], ['--help'], ['-x'], ['--upload-pack=touch x']]) {
      const result = cli(args, pr(), { path: `${bin}${delimiter}${process.env.PATH}` });
      assert.equal(result.status, 1, `${args.join(' ')}: ${result.stderr}`);
      assert.equal(result.stdout, '');
      assert.equal(result.stderr.trimEnd(), 'usage: node scripts/guard-main.mjs [remote]', args.join(' '));
    }
    assert.equal(existsSync(join(bin, 'args')), false, 'git was run');
  } finally {
    await rm(bin, { recursive: true, force: true });
  }
});

// C10 through the CLI
test('the CLI prints no other env value', async () => {
  const repos = await scratchRepos();
  try {
    git(repos.work, 'tag', 'v1.2.3', repos.first);
    git(repos.work, 'tag', 'internal-name');
    repos.publish();
    const secrets = { GITHUB_TOKEN: 'ghs_secret_token_value', OPENROUTER_API_KEY: 'sk-or-secret-value', GITHUB_SHA: BASE_TIP };
    const result = cli([repos.bare], { ...pr({ PR_HEAD_SHA: repos.head }), ...secrets });
    assert.equal(result.status, 1);
    assert.equal(result.stderr, `${refusedNone('batch/x', repos.head)}\n`);
    const printed = result.stdout + result.stderr;
    for (const leaked of [...Object.values(secrets), repos.first, 'v1.2.3', 'internal-name']) {
      assert.ok(!printed.includes(leaked), `${leaked} in ${printed}`);
    }
  } finally {
    await rm(repos.root, { recursive: true, force: true });
  }
});
