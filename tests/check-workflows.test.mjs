import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, stat, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAllDocuments } from 'yaml';

// Task Contract of TASK-23.3: only release.yml may hold an `environment:` key.
// The module is imported in each test, so each test fails on its own while it is missing.
const moduleUrl = new URL('./support/check-workflows.mjs', import.meta.url).href;
const repoRoot = fileURLToPath(new URL('..', import.meta.url));

const load = () => import(moduleUrl);

async function check(dir) {
  const { checkWorkflows } = await load();
  return checkWorkflows(dir);
}

// C11: fixture workflow directories live in a temporary directory and are removed afterwards.
async function withFixture(files, fn) {
  const dir = await mkdtemp(join(tmpdir(), 'check-workflows-'));
  try {
    for (const [name, content] of Object.entries(files)) await writeFile(join(dir, name), content);
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const checkFiles = (files) => withFixture(files, (dir) => check(dir));

// Guards the fixtures themselves: a fixture meant to parse must parse, one meant to be broken must not.
const parsesCleanly = (text) => parseAllDocuments(text).every((doc) => doc.errors.length === 0);
function assertParses(text) {
  assert.ok(parsesCleanly(text), `fixture must be valid YAML:\n${text}`);
}
function assertBroken(text) {
  assert.ok(!parsesCleanly(text), `fixture must be invalid YAML:\n${text}`);
}

function assertOffence(offence, file, reason) {
  assert.deepEqual({ file: offence.file, reason: offence.reason }, { file, reason });
  assert.equal(typeof offence.message, 'string');
  assert.ok(offence.message.includes(file), `message names ${file}: ${offence.message}`);
  assert.ok(!/[\r\n]/.test(offence.message), `message is one line: ${JSON.stringify(offence.message)}`);
  if (reason === 'environment-key') assert.match(offence.message, /environment key/i);
  if (reason === 'unparseable') assert.match(offence.message, /parse/i);
}

function assertOnlyOffence(result, file, reason) {
  assert.ok(Array.isArray(result), 'resolves to an array');
  assert.equal(result.length, 1, `exactly one offence: ${JSON.stringify(result)}`);
  assertOffence(result[0], file, reason);
}

// C4 forms, each a whole workflow file.
const offending = {
  'a. plain value at job level': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - run: echo deploy
`,
  'b. expression value': `on:
  workflow_dispatch:
    inputs:
      x:
        type: string
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: \${{ inputs.x }}
    steps:
      - run: echo deploy
`,
  'c. mapping form with name and url': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: production
      url: https://example.com
    steps:
      - run: echo deploy
`,
  'c. mapping form with name only': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: production
    steps:
      - run: echo deploy
`,
  'd. null value': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
    steps:
      - run: echo deploy
`,
  'e. top-level key': `on: push
environment: production
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - run: echo deploy
`,
  'f. double-quoted key': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    "environment": production
    steps:
      - run: echo deploy
`,
  'f. single-quoted key': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    'environment': production
    steps:
      - run: echo deploy
`,
  'g. escaped key': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    "environ\\x6dent": production
    steps:
      - run: echo deploy
`,
  'h. flow mapping inside a flow sequence': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps: [ { environment: x } ]
`,
  'h. flow mapping as a with value': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: some/action@v1
        with: { environment: x }
`,
  'i. deep key in a step with mapping': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: some/action@v1
        with:
          environment: x
`,
  'j. second document': `on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: echo build
---
environment: production
`,
};

// C4: "whatever the key's value", and keys at any depth, beyond the listed examples.
const offendingValues = {
  'sequence value': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: [production, staging]
`,
  'number value': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: 3
`,
  'explicit key': `on: push
jobs:
  deploy:
    runs-on: ubuntu-latest
    ? environment
    : production
`,
  'mapping inside nested sequences': `on: push
matrix:
  - - - environment: production
`,
};

// C5 forms: the word appears, but never as a key whose value is exactly `environment`.
const clean = {
  'a. a comment': `on: push
# environment: production
jobs:
  build:
    runs-on: ubuntu-latest # environment: production
    steps:
      - run: echo build
`,
  'b. a quoted string value in run': `on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: 'echo "environment: production"'
      - run: "echo environment: production"
`,
  'b. a plain string value': `on: push
jobs:
  build:
    name: environment
    runs-on: ubuntu-latest
    steps:
      - run: echo build
`,
  'b. a block scalar line': `on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: |
          environment: production
          echo done
`,
  'b. a sequence item': `on: push
jobs:
  build:
    runs-on: ubuntu-latest
    needs: [environment]
    steps:
      - environment
`,
  'c. the env key': `on: push
env:
  ENVIRONMENT: production
  TARGET: environment
jobs:
  build:
    runs-on: ubuntu-latest
    env:
      ENVIRONMENT_NAME: environment
    steps:
      - run: echo build
`,
  'd. environments, environment_name and my-environment keys': `on: push
jobs:
  build:
    runs-on: ubuntu-latest
    environments: production
    environment_name: production
    my-environment: production
    steps:
      - run: echo build
`,
  'e. Environment and ENVIRONMENT keys': `on: push
jobs:
  build:
    runs-on: ubuntu-latest
    Environment: production
    ENVIRONMENT: production
    steps:
      - run: echo build
`,
};

// C1

test('C1: exports exactly one named function, checkWorkflows, and no default export', async () => {
  const mod = await load();
  assert.deepEqual(Object.keys(mod), ['checkWorkflows']);
  assert.ok(!('default' in mod), 'no default export');
  assert.equal(typeof mod.checkWorkflows, 'function');
});

test('C1: checkWorkflows returns a Promise', async () => {
  const { checkWorkflows } = await load();
  await withFixture({}, async (dir) => {
    const pending = checkWorkflows(dir);
    assert.ok(pending instanceof Promise, 'returns a Promise');
    assert.deepEqual(await pending, []);
  });
});

test('C1: dir may be absolute or relative to the process cwd', async () => {
  await withFixture({ 'deploy.yml': offending['a. plain value at job level'] }, async (dir) => {
    const absolute = await check(dir);
    assertOnlyOffence(absolute, 'deploy.yml', 'environment-key');
    const rel = relative(process.cwd(), dir);
    assert.deepEqual(await check(rel), absolute);
  });
});

// C2

test('C2: an offence is a plain object with exactly file, reason and message', async () => {
  const result = await checkFiles({ 'deploy.yml': offending['a. plain value at job level'], 'broken.yml': 'on: { push\n' });
  assert.equal(result.length, 2);
  for (const offence of result) {
    assert.equal(Object.getPrototypeOf(offence), Object.prototype, 'a plain object');
    assert.deepEqual(Object.keys(offence).sort(), ['file', 'message', 'reason']);
  }
  assertOffence(result[0], 'broken.yml', 'unparseable');
  assertOffence(result[1], 'deploy.yml', 'environment-key');
});

test('C2: offences are sorted by file in ascending code-unit order, and clean files do not appear', async () => {
  const bad = offending['e. top-level key'];
  // Code-unit order puts upper case and "_" before lower case, unlike localeCompare.
  const result = await checkFiles({
    'beta.yaml': bad,
    'alpha.yml': bad,
    'clean.yml': clean['c. the env key'],
    '_mid.yml': bad,
    'Zeta.yml': bad,
  });
  assert.deepEqual(result.map((o) => o.file), ['Zeta.yml', '_mid.yml', 'alpha.yml', 'beta.yaml']);
  for (const offence of result) assertOffence(offence, offence.file, 'environment-key');
});

test('C2: file is the base name with no directory part', async () => {
  await withFixture({ 'deploy.yml': offending['e. top-level key'] }, async (dir) => {
    const [offence] = await check(dir);
    assert.equal(offence.file, 'deploy.yml');
    assert.ok(!offence.file.includes('/') && !offence.file.includes('\\'));
  });
});

test('C2: a file with several environment keys is reported once', async () => {
  const text = `on: push
environment: production
jobs:
  a:
    runs-on: ubuntu-latest
    environment: production
  b:
    runs-on: ubuntu-latest
    environment:
      name: staging
---
environment: other
`;
  assertParses(text);
  assertOnlyOffence(await checkFiles({ 'deploy.yml': text }), 'deploy.yml', 'environment-key');
});

test('C2: an unparseable file holding an environment key is reported once, as unparseable', async () => {
  const text = `on: push
environment: production
jobs:
\tdeploy:
    environment: production
`;
  assertBroken(text);
  assertOnlyOffence(await checkFiles({ 'deploy.yml': text }), 'deploy.yml', 'unparseable');
});

// C3

test('C3: scans .yml and .yaml names case-insensitively', async () => {
  const bad = offending['e. top-level key'];
  for (const name of ['CI.YML', 'deploy.yaml', 'Deploy.Yaml', 'x.Yml']) {
    assertOnlyOffence(await checkFiles({ [name]: bad }), name, 'environment-key');
  }
});

test('C3: ignores entries with any other name', async () => {
  const bad = offending['e. top-level key'];
  assert.deepEqual(
    await checkFiles({ 'notes.md': bad, 'ci.yml.bak': bad, README: bad, 'deploy.yml.txt': bad, 'deployyml': bad }),
    [],
  );
});

test('C3: does not recurse into subdirectories, and skips a directory named like a workflow', async () => {
  await withFixture({ 'ci.yml': clean['c. the env key'] }, async (dir) => {
    await mkdir(join(dir, 'sub'));
    await writeFile(join(dir, 'sub', 'deep.yml'), offending['e. top-level key']);
    await mkdir(join(dir, 'folder.yml'));
    await writeFile(join(dir, 'folder.yml', 'inner.yml'), offending['e. top-level key']);
    await mkdir(join(dir, 'other.yaml'));
    assert.deepEqual(await check(dir), []);
  });
});

test('C3: a .yml entry that cannot be read (a broken symbolic link) offends as unparseable', async (t) => {
  await withFixture({}, async (dir) => {
    try {
      await symlink(join(dir, 'missing-target.yml'), join(dir, 'broken.yml'));
    } catch (error) {
      if (process.platform === 'win32' && error.code === 'EPERM') return t.skip('symbolic links need privileges here');
      throw error;
    }
    assertOnlyOffence(await check(dir), 'broken.yml', 'unparseable');
  });
});

// C4

for (const [form, text] of Object.entries(offending)) {
  test(`C4${form.slice(0, 1)}: offends with ${form.slice(3)}`, async () => {
    assertParses(text);
    assertOnlyOffence(await checkFiles({ 'deploy.yml': text }), 'deploy.yml', 'environment-key');
  });
}

for (const [form, text] of Object.entries(offendingValues)) {
  test(`C4: offends with any value or depth: ${form}`, async () => {
    assertParses(text);
    assertOnlyOffence(await checkFiles({ 'deploy.yml': text }), 'deploy.yml', 'environment-key');
  });
}

// C5

for (const [form, text] of Object.entries(clean)) {
  test(`C5${form.slice(0, 1)}: does not offend with ${form.slice(3)}`, async () => {
    assertParses(text);
    assert.deepEqual(await checkFiles({ 'ci.yml': text }), []);
  });
}

// C6

test('C6: release.yml holding the key does not offend, in every C4 form', async () => {
  for (const [form, text] of Object.entries({ ...offending, ...offendingValues })) {
    assert.deepEqual(await checkFiles({ 'release.yml': text }), [], form);
  }
});

test('C6: release.yml is exempt while another file in the same directory is not', async () => {
  const result = await checkFiles({
    'release.yml': offending['c. mapping form with name and url'],
    'deploy.yml': offending['c. mapping form with name and url'],
  });
  assertOnlyOffence(result, 'deploy.yml', 'environment-key');
});

test('C6: names near release.yml get no exemption', async () => {
  // One directory per name, so names that differ only in case work on case-insensitive file systems too.
  for (const name of ['release.yaml', 'Release.yml', 'RELEASE.YML', 'release.yml.yml', 'my-release.yml']) {
    assertOnlyOffence(await checkFiles({ [name]: offending['a. plain value at job level'] }), name, 'environment-key');
  }
});

test('C6: an unparseable release.yml still offends as unparseable', async () => {
  const text = 'on: { push\nenvironment: production\n';
  assertBroken(text);
  assertOnlyOffence(await checkFiles({ 'release.yml': text }), 'release.yml', 'unparseable');
});

// C7

const broken = {
  'an unclosed flow mapping': 'on: { push\njobs: {}\n',
  'a tab used for indentation': 'on: push\njobs:\n\tbuild:\n\t\truns-on: ubuntu-latest\n',
  'a duplicate key in one mapping': 'on: push\non: pull_request\njobs: {}\n',
  'an error in the second document only': 'on: push\njobs: {}\n---\nname: { open\n',
};

for (const [form, text] of Object.entries(broken)) {
  test(`C7: offends as unparseable with ${form}`, async () => {
    assertBroken(text);
    assertOnlyOffence(await checkFiles({ 'broken.yml': text }), 'broken.yml', 'unparseable');
  });
}

test('C7: offends as unparseable when the file is not valid UTF-8', async () => {
  const bytes = Buffer.concat([Buffer.from('on: push\nname: caf'), Buffer.from([0xc3, 0x28, 0xff]), Buffer.from('\njobs: {}\n')]);
  assertOnlyOffence(await checkFiles({ 'broken.yml': bytes }), 'broken.yml', 'unparseable');
});

test('C7: parser warnings alone do not offend', async () => {
  const text = 'on: push\nname: !custom-tag build\njobs: {}\n';
  const docs = parseAllDocuments(text);
  assert.ok(docs.every((doc) => doc.errors.length === 0) && docs.some((doc) => doc.warnings.length > 0), 'fixture warns without erroring');
  assert.deepEqual(await checkFiles({ 'ci.yml': text }), []);
});

test('C7: an empty file and a comment-only file parse and do not offend', async () => {
  assert.deepEqual(await checkFiles({ 'empty.yml': '', 'comments.yml': '# environment: production\n# nothing else\n' }), []);
});

// C8

test('C8: rejects with an Error naming the path when dir does not exist', async () => {
  const { checkWorkflows } = await load();
  await withFixture({}, async (dir) => {
    const missing = join(dir, 'no-such-workflows');
    await assert.rejects(checkWorkflows(missing), (error) => error instanceof Error && error.message.includes(missing));
    const relMissing = relative(process.cwd(), missing);
    await assert.rejects(checkWorkflows(relMissing), (error) => error instanceof Error && error.message.includes(relMissing));
  });
});

test('C8: rejects with an Error naming the path when dir is a file', async () => {
  const { checkWorkflows } = await load();
  await withFixture({ 'ci.yml': clean['c. the env key'] }, async (dir) => {
    const file = join(dir, 'ci.yml');
    await assert.rejects(checkWorkflows(file), (error) => error instanceof Error && error.message.includes(file));
  });
});

test('C8: an existing directory with no entries, or no workflow files, resolves to []', async () => {
  assert.deepEqual(await checkFiles({}), []);
  assert.deepEqual(await checkFiles({ 'notes.md': 'environment: production\n', 'ci.txt': 'environment: production\n' }), []);
});

// C9

async function snapshot(dir) {
  const entries = {};
  const walk = async (path) => {
    for (const name of (await readdir(path)).sort()) {
      const full = join(path, name);
      const info = await stat(full);
      entries[relative(dir, full)] = info.isDirectory()
        ? { dir: true, mtimeMs: info.mtimeMs }
        : { mtimeMs: info.mtimeMs, text: await readFile(full, 'utf8') };
    }
  };
  await walk(dir);
  return { mtimeMs: (await stat(dir)).mtimeMs, entries };
}

test('C9: writes nothing, prints nothing and makes no network call', async () => {
  const files = {
    'deploy.yml': offending['c. mapping form with name and url'],
    'broken.yml': 'on: { push\n',
    'ci.yml': clean['c. the env key'],
    'release.yml': offending['a. plain value at job level'],
  };
  await withFixture(files, async (dir) => {
    const before = await snapshot(dir);
    // A child process with read-only file access and no network, so any write or connection fails,
    // and whose output is only the marked result the script writes after the call.
    const script = `
      const { checkWorkflows } = await import(${JSON.stringify(moduleUrl)});
      const result = await checkWorkflows(${JSON.stringify(dir)});
      process.stdout.write('\\u0000RESULT' + JSON.stringify(result));
    `;
    const child = spawnSync(process.execPath, ['--permission', '--allow-fs-read=*', '--input-type=module', '-e', script], {
      encoding: 'utf8',
    });
    assert.equal(child.status, 0, `child failed: ${child.stderr}`);
    assert.equal(child.stderr, '', 'prints nothing to stderr');
    assert.ok(child.stdout.startsWith('\u0000RESULT'), `prints nothing to stdout: ${JSON.stringify(child.stdout)}`);
    const result = JSON.parse(child.stdout.slice('\u0000RESULT'.length));
    assert.deepEqual(result.map((o) => [o.file, o.reason]), [
      ['broken.yml', 'unparseable'],
      ['deploy.yml', 'environment-key'],
    ]);
    assert.deepEqual(await snapshot(dir), before, 'no file changed');
  });
});

// C10

test('C10: the repository workflows hold no offence', async () => {
  const result = await check(join(repoRoot, '.github', 'workflows'));
  assert.deepEqual(result, []);
});

// Edge cases (Harden, Edge-case Search)

test('Edge case (C4, T15, T18): a key written as an alias of an anchored "environment" offends, also when the anchor is not a key', async () => {
  const aliasKey = [
    'name: x',
    'x-word: &k environment',
    'on: push',
    'jobs:',
    '  deploy:',
    '    runs-on: ubuntu-latest',
    '    *k : production',
    '    steps:',
    '      - run: echo hi',
    '',
  ].join('\n');
  const flowAliasKey = "name: x\nx-word: &k 'environment'\non: push\njobs: { deploy: { runs-on: ubuntu-latest, *k : production } }\n";
  for (const text of [aliasKey, flowAliasKey]) {
    assertParses(text);
    assertOnlyOffence(await checkFiles({ 'deploy.yml': text }), 'deploy.yml', 'environment-key');
  }
});
