import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Edge cases of scripts/guard-main.mjs (TASK-51.3) found in Harden, beside the Task's own tests in
// tests/guard-main.test.mjs. Each one pins a way an untagged batch/ head could get into main.
const load = () => import(new URL('../scripts/guard-main.mjs', import.meta.url).href);

const HEAD = 'a'.repeat(40);
const lsRemote = (...rows) => rows.map(([sha, ref]) => `${sha}\t${ref}`).join('\n') + '\n';

// C5: only refs under refs/tags/ count. A ref with another ten-character prefix ends in a version
// name once the prefix is cut, so a check that skipped the prefix test would count it.
test('versionTagsOn ignores a version name under a ref prefix as long as refs/tags/', async () => {
  const { versionTagsOn } = await load();
  const output = lsRemote([HEAD, 'refs/pull/v1.2.3'], [HEAD, 'refs/note/v1.2.3^{}'], [HEAD, 'refs/tags-v1.2.3']);
  assert.deepEqual(versionTagsOn(output, HEAD), []);
});

// C5: a line is `<sha>\t<ref>`; a line with more fields is malformed and ignored.
test('versionTagsOn ignores a line with more than two tab-separated fields', async () => {
  const { versionTagsOn } = await load();
  assert.deepEqual(versionTagsOn(`${HEAD}\trefs/tags/v1.2.3\textra\n`, HEAD), []);
});

// C5 with E4 called on its own: an empty SHA matches nothing, not even a line whose SHA is empty.
test('versionTagsOn finds nothing for an empty SHA, even on a line with an empty SHA', async () => {
  const { versionTagsOn } = await load();
  assert.deepEqual(versionTagsOn('\trefs/tags/v1.2.3\n', ''), []);
});

// C6: the script itself turns credential prompts off; it does not rely on the caller's environment.
// Windows does not resolve the extensionless fake `git`, a POSIX shell script, so this test skips there.
test('readRemoteTags sets GIT_TERMINAL_PROMPT=0 even when the caller allows prompts', { skip: process.platform === 'win32' && 'the fake git is a POSIX shell script' }, async () => {
  const bin = await mkdtemp(join(tmpdir(), 'guard-main-edge-git-'));
  const savedPath = process.env.PATH;
  const savedPrompt = process.env.GIT_TERMINAL_PROMPT;
  try {
    await writeFile(join(bin, 'git'), `#!/bin/sh\nprintf '%s' "$GIT_TERMINAL_PROMPT" > '${bin}/prompt'\n`);
    await chmod(join(bin, 'git'), 0o755);
    process.env.PATH = `${bin}${delimiter}${savedPath}`;
    process.env.GIT_TERMINAL_PROMPT = '1';
    const { readRemoteTags } = await load();
    assert.equal(await readRemoteTags('origin', bin), '');
    assert.equal(await readFile(join(bin, 'prompt'), 'utf8'), '0');
  } finally {
    process.env.PATH = savedPath;
    if (savedPrompt === undefined) delete process.env.GIT_TERMINAL_PROMPT;
    else process.env.GIT_TERMINAL_PROMPT = savedPrompt;
    await rm(bin, { recursive: true, force: true });
  }
});

// C3, C7 through real Git: a branch named like a version tag on the head commit is not a tag.
test('the CLI refuses a batch/ head when only a branch named like a version tag points at its head commit', async () => {
  const root = await mkdtemp(join(tmpdir(), 'guard-main-edge-'));
  const git = (cwd, ...args) => {
    const result = spawnSync('git', ['-C', cwd, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  try {
    const work = join(root, 'work');
    const bare = join(root, 'bare.git');
    git(root, 'init', '-q', '--bare', bare);
    git(root, '-c', 'init.defaultBranch=main', 'init', '-q', work);
    git(work, 'checkout', '-q', '-b', 'batch/x');
    git(work, 'commit', '-q', '--allow-empty', '-m', 'head');
    const head = git(work, 'rev-parse', 'HEAD');
    git(work, 'branch', 'v1.2.3');
    git(work, 'tag', 'release-1');
    git(work, 'push', '-q', '--tags', bare, 'batch/x', 'v1.2.3');
    const env = { PATH: process.env.PATH, HOME: process.env.HOME ?? tmpdir(), GITHUB_BASE_REF: 'main', GITHUB_HEAD_REF: 'batch/x', PR_HEAD_SHA: head };
    if (process.platform === 'win32') env.SystemRoot = process.env.SystemRoot;
    const script = fileURLToPath(new URL('../scripts/guard-main.mjs', import.meta.url));
    const result = spawnSync(process.execPath, [script, bare], { encoding: 'utf8', cwd: work, env });
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, /refused: batch\/x: the Release's version tag is missing/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
