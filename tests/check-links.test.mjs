import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Task Contract of TASK-51.1: a committed link check over the Markdown files Git tracks.
// The module is imported in each test, so each test fails on its own while it is missing.
const moduleUrl = new URL('../scripts/check-links.mjs', import.meta.url).href;
const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const script = join(repoRoot, 'scripts', 'check-links.mjs');

const load = () => import(moduleUrl);

const lines = (...rows) => `${rows.join('\n')}\n`;

async function links(text) {
  const { findLinks } = await load();
  return findLinks(text).map(({ line, target }) => ({ line, target }));
}

async function slugs(text) {
  const { headingSlugs } = await load();
  return headingSlugs(text);
}

async function check(root) {
  const { checkLinks } = await load();
  const result = await checkLinks(root);
  return {
    files: result.files,
    links: result.links,
    broken: result.broken.map(({ file, line, target, reason }) => ({ file, line, target, reason })),
  };
}

function git(root, ...args) {
  const result = spawnSync('git', ['-C', root, '-c', 'user.name=Tester', '-c', 'user.email=tester@example.invalid', ...args], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

// A temporary Git repository: `tracked` files are written and added to the index, `untracked` ones only written.
async function scratchRepo(tracked, untracked = {}) {
  const root = await mkdtemp(join(tmpdir(), 'check-links-'));
  git(root, '-c', 'init.defaultBranch=main', 'init', '-q');
  const write = async (files) => {
    for (const [path, text] of Object.entries(files)) {
      await mkdir(dirname(join(root, path)), { recursive: true });
      await writeFile(join(root, path), text);
    }
  };
  await write(tracked);
  if (Object.keys(tracked).length > 0) git(root, 'add', '--', ...Object.keys(tracked));
  await write(untracked);
  return root;
}

function cli(args, options = {}) {
  return spawnSync(process.execPath, [options.script ?? script, ...args], {
    encoding: 'utf8',
    cwd: options.cwd ?? repoRoot,
    env: options.env ?? process.env,
  });
}

const stdoutLines = (result) => result.stdout.split(/\r?\n/).filter((row) => row !== '');

// C1, E1
test('finds inline links and images, with their lines and targets as written', async () => {
  const text = lines(
    'Intro [one](a.md) and ![logo](img/logo.png) on one line.',
    '',
    '[text with [nested] brackets](b.md)',
    '[titled](c.md "A title") and [spaced](<d e.md>)',
    '[parens](f(1).md) then [last](g.md#anchor)',
  );
  assert.deepEqual(await links(text), [
    { line: 1, target: 'a.md' },
    { line: 1, target: 'img/logo.png' },
    { line: 3, target: 'b.md' },
    { line: 4, target: 'c.md' },
    { line: 4, target: 'd e.md' },
    { line: 5, target: 'f(1).md' },
    { line: 5, target: 'g.md#anchor' },
  ]);
});

// C1
test('an escaped bracket, a reference-style link and an autolink are not links', async () => {
  const text = lines(
    '\\[escaped](no.md)',
    '[x][ref] and [ref]',
    '[ref]: also-no.md',
    '<https://example.com/no.md>',
    '<a href="no-html.md">html</a>',
  );
  assert.deepEqual(await links(text), []);
});

// C2: fences
test('nothing inside a fenced code block is a link, whatever the fence', async () => {
  const text = lines(
    '[before](a.md)',
    '```js',
    '[in-backticks](no1.md)',
    '~~~',
    '[still-in](no2.md)',
    '```',
    '- item',
    '  ~~~~',
    '  [in-list-fence](no3.md)',
    '  ~~~',
    '  [still-in-list-fence](no4.md)',
    '  ~~~~  ',
    '[after](b.md)',
    '````',
    '```',
    '[in-four](no5.md)',
    '````',
    '[end](c.md)',
    '```',
    '[unclosed](no6.md)',
  );
  assert.deepEqual(await links(text), [
    { line: 1, target: 'a.md' },
    { line: 13, target: 'b.md' },
    { line: 18, target: 'c.md' },
  ]);
});

// C2: code spans
test('an inline code span holds no link, and an unmatched backtick run is literal text', async () => {
  const text = lines(
    'Code `[in](no1.md)` then [out](a.md)',
    'Double ``x ` [in](no2.md)`` then [out](b.md)',
    'A lone ` tick then [out](c.md)',
    'An unmatched `` run then [out](d.md) and `[in](no3.md)`',
  );
  assert.deepEqual(await links(text), [
    { line: 1, target: 'a.md' },
    { line: 2, target: 'b.md' },
    { line: 3, target: 'c.md' },
    { line: 4, target: 'd.md' },
  ]);
});

// C2: front matter
test('a leading front-matter block is neither links nor headings, and a later --- is not front matter', async () => {
  const front = lines('---', 'title: "[x](no.md)"', '# not-a-heading', '---', '# Real', '[yes](a.md)');
  assert.deepEqual(await links(front), [{ line: 6, target: 'a.md' }]);
  assert.deepEqual(await slugs(front), ['real']);

  const later = lines('# Top', '', '---', '[yes](b.md)', '# Below', '---');
  assert.deepEqual(await links(later), [{ line: 4, target: 'b.md' }]);
  assert.deepEqual(await slugs(later), ['top', 'below']);
});

// C2, C8
test('a heading inside a fenced code block is not a heading', async () => {
  assert.deepEqual(await slugs(lines('# Out', '```', '# In', '```', '  ~~~', '## Also in', '  ~~~', '## Out again')), ['out', 'out-again']);
});

// C3, E1
test('skips targets with a scheme, empty targets and a bare #', async () => {
  const text = lines(
    '[a](https://example.com/x.md) [b](http://example.com) [c](mailto:someone@example.invalid)',
    '[d](ftp://example.com/f) [e](custom+x.y-z:thing) [f]() [g](#)',
    '[kept](real.md)',
  );
  assert.deepEqual(await links(text), [{ line: 3, target: 'real.md' }]);
});

// C3, C7
test('skipped targets are not counted in links', async () => {
  const root = await scratchRepo({
    'a.md': lines('[a](https://example.com/missing.md) [b](mailto:x@example.invalid) [c]() [d](#)', '[kept](b.md)'),
    'b.md': '# B\n',
  });
  try {
    assert.deepEqual(await check(root), { files: 2, links: 1, broken: [] });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// C4, E1
test('findLinks returns a percent-encoded target as written', async () => {
  assert.deepEqual(await links('[x](a%20b.md#caf%C3%A9)\n'), [{ line: 1, target: 'a%20b.md#caf%C3%A9' }]);
});

// C4
test('percent-decodes the path and the anchor, and leaves a malformed escape as written', async () => {
  const root = await scratchRepo({
    'index.md': lines(
      '[spaced](a%20b.md)',
      '[accent](a%20b.md#caf%C3%A9)',
      '[angle](<a b.md>)',
      '[malformed](50%zz.md)',
      '[malformed anchor](c.md#100%zz)',
    ),
    'a b.md': '# Café\n',
    '50%zz.md': '# Fifty\n',
    'c.md': '# 100%zz\n',
  });
  try {
    // A slug never holds %, so the malformed anchor, left as written, cannot match: it is reported, not thrown.
    assert.deepEqual(await check(root), {
      files: 4,
      links: 5,
      broken: [{ file: 'index.md', line: 5, target: 'c.md#100%zz', reason: 'missing anchor' }],
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// C5
test('resolves paths from the linking file or from root, accepts directories, and rejects paths that leave root', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'check-links-parent-'));
  const root = join(parent, 'repo');
  await mkdir(root);
  git(root, '-c', 'init.defaultBranch=main', 'init', '-q');
  await writeFile(join(parent, 'outside.md'), '# Outside\n');
  await mkdir(join(root, 'sub'), { recursive: true });
  await mkdir(join(root, 'empty-dir', 'inner'), { recursive: true });
  await writeFile(join(root, 'top.md'), '# Top\n');
  await writeFile(
    join(root, 'sub', 'a.md'),
    lines('[up](../top.md)', '[abs](/top.md)', '[dir](../empty-dir/)', '[abs dir](/empty-dir/inner)', '[out](../../outside.md)', '[none](nothere.md)'),
  );
  git(root, 'add', '--', 'top.md', 'sub/a.md');
  try {
    assert.deepEqual(await check(root), {
      files: 2,
      links: 6,
      broken: [
        { file: 'sub/a.md', line: 5, target: '../../outside.md', reason: 'missing file' },
        { file: 'sub/a.md', line: 6, target: 'nothere.md', reason: 'missing file' },
      ],
    });
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

// C6
test('checks anchors against the linking file or a linked .md file, exactly and case-sensitively', async () => {
  const root = await scratchRepo({
    'a.md': lines('# Intro', '[self](#intro)', '[self wrong case](#Intro)', '[other](b.md#second-part)', '[other missing](b.md#third)', '[self missing](#nope)'),
    'b.md': lines('# First', '## Second part'),
  });
  try {
    assert.deepEqual(await check(root), {
      files: 2,
      links: 5,
      broken: [
        { file: 'a.md', line: 3, target: '#Intro', reason: 'missing anchor' },
        { file: 'a.md', line: 5, target: 'b.md#third', reason: 'missing anchor' },
        { file: 'a.md', line: 6, target: '#nope', reason: 'missing anchor' },
      ],
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// C6
test('does not check an anchor on a directory, a non-Markdown file or an image', async () => {
  const root = await scratchRepo({
    'a.md': lines('[code](src/x.ts#L10)', '[dir](src/#anything)', '[image](img.png#frag)', '[text](notes.txt#z)'),
    'src/x.ts': 'export const x = 1;\n',
    'img.png': 'not really a png',
    'notes.txt': 'notes\n',
  });
  try {
    assert.deepEqual(await check(root), { files: 1, links: 4, broken: [] });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// C7, E4
test('judges each link once, counts every link found, and reports broken links in file then line order with / paths', async () => {
  const root = await scratchRepo({
    'a.md': lines('# A', '[ok](b.md#b)', '[nofile](missing.md)', '[noanchor](b.md#nope)', '[both](missing.md#nope)'),
    'b.md': '# B\n',
    'sub/c.md': lines('# C', '[bad](../a.md#missing)', '[fine](../b.md)'),
  });
  try {
    assert.deepEqual(await check(root), {
      files: 3,
      links: 6,
      broken: [
        { file: 'a.md', line: 3, target: 'missing.md', reason: 'missing file' },
        { file: 'a.md', line: 4, target: 'b.md#nope', reason: 'missing anchor' },
        { file: 'a.md', line: 5, target: 'missing.md#nope', reason: 'missing file' },
        { file: 'sub/c.md', line: 2, target: '../a.md#missing', reason: 'missing anchor' },
      ],
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// C8, E2
test('takes ATX headings only, with up to three spaces of indent and a closing run of # removed', async () => {
  const text = lines(
    '# One',
    '   ### Three spaces',
    '    # Four spaces is not a heading',
    '#No space is not a heading',
    '####### Seven is not a heading',
    '###### Six',
    '## Closed ##',
    'Setext is not a heading',
    '=======================',
    'Nor this',
    '--------',
    '<a id="custom"></a>',
    '#\tTabbed',
  );
  assert.deepEqual(await slugs(text), ['one', 'three-spaces', 'six', 'closed', 'tabbed']);
});

// C9, E2
test('makes GitHub slugs from the raw heading text', async () => {
  const text = lines(
    '# Hello, World! (v2.0)',
    '## A — B',
    '## The `code` and **bold** part',
    '## snake_case and kebab-case',
    '## Café Ünïcode 42',
    "## What's new?",
    '## Done ✅',
  );
  assert.deepEqual(await slugs(text), [
    'hello-world-v20',
    'a--b',
    'the-code-and-bold-part',
    'snake_case-and-kebab-case',
    'café-ünïcode-42',
    'whats-new',
    'done-',
  ]);
});

// C9, E2
test('suffixes duplicate slugs with -1, -2 in order', async () => {
  assert.deepEqual(await slugs(lines('# Setup', '## Other', '## Setup', '### setup', '# SETUP')), ['setup', 'other', 'setup-1', 'setup-2', 'setup-3']);
});

// C1, C5, C6, C8, C9, E4: criterion #1
test('reports nothing broken when every file and GitHub anchor resolves, duplicates included', async () => {
  const root = await scratchRepo({
    'README.md': lines(
      '# Project',
      'See [guide](docs/guide.md), [setup](docs/guide.md#setup) and [again](docs/guide.md#setup-1).',
      'Also [third](docs/guide.md#setup-2), [self](#project) and ![logo](img/logo.png).',
      '[dir](docs/) and [abs](/docs/guide.md#intro).',
    ),
    'docs/guide.md': lines('# Intro', '## Setup', '## Setup', '## Setup', 'Back [up](../README.md#project).'),
    'img/logo.png': 'png',
  });
  try {
    assert.deepEqual(await check(root), { files: 2, links: 9, broken: [] });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// C10, E3
test('lists the tracked Markdown files in git ls-files order, at any depth and with spaces in names', async () => {
  const root = await scratchRepo(
    {
      'a.md': '# A\n',
      'Z.md': '# Z\n',
      'dir with space/b c.md': '# B\n',
      'deep/er/n.md': '# N\n',
      'x.txt': 'text\n',
    },
    { 'untracked.md': '# U\n', 'deep/untracked.md': '# U\n' },
  );
  try {
    const { listMarkdownFiles } = await load();
    const expected = git(root, 'ls-files', '-z', '--', '*.md').split('\0').filter(Boolean);
    assert.deepEqual(expected.slice().sort(), ['Z.md', 'a.md', 'deep/er/n.md', 'dir with space/b c.md']);
    assert.deepEqual(await listMarkdownFiles(root), expected);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// C10, criterion #4
test('checks tracked Markdown only, skips a tracked file missing from disk, and lets links point at untracked files', async () => {
  const root = await scratchRepo(
    {
      'a.md': lines('[untracked target](notes/untracked.md)', '[spaced](dir%20with%20space/b%20c.md)'),
      'dir with space/b c.md': '[back](../a.md)\n',
      'gone.md': '[broken](nowhere.md)\n',
    },
    {
      'notes/untracked.md': '# Notes\n',
      'untracked.md': '[broken](nowhere.md)\n',
    },
  );
  try {
    await rm(join(root, 'gone.md'));
    assert.deepEqual(await check(root), { files: 2, links: 3, broken: [] });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// C13, E4
test('checkLinks throws an Error when root is not a Git repository', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'check-links-nogit-'));
  const root = join(parent, 'plain');
  await mkdir(root);
  await writeFile(join(root, 'a.md'), '# A\n');
  const saved = process.env.GIT_CEILING_DIRECTORIES;
  process.env.GIT_CEILING_DIRECTORIES = parent;
  try {
    const { checkLinks } = await load();
    await assert.rejects(checkLinks(root), Error);
  } finally {
    if (saved === undefined) delete process.env.GIT_CEILING_DIRECTORIES;
    else process.env.GIT_CEILING_DIRECTORIES = saved;
    await rm(parent, { recursive: true, force: true });
  }
});

// C11, E5
test('the CLI prints one summary line and exits 0 when every link resolves', async () => {
  const root = await scratchRepo({ 'a.md': lines('# A', '[b](b.md#b)', '[self](#a)'), 'b.md': '# B\n' });
  try {
    const result = cli([root]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(stdoutLines(result), ['check-links: 2 files, 2 links, all resolve']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// C12, E5: criterion #2
test('the CLI prints each broken link and a summary, and exits 1', async () => {
  const root = await scratchRepo({
    'a.md': lines('# A', '[nofile](missing%20one.md)', '[ok](sub/b.md)'),
    'sub/b.md': lines('# B', '[noanchor](../a.md#nope)'),
  });
  try {
    const result = cli([root]);
    assert.equal(result.status, 1, result.stderr);
    assert.deepEqual(stdoutLines(result), [
      'a.md:2: missing%20one.md (missing file)',
      'sub/b.md:2: ../a.md#nope (missing anchor)',
      'check-links: 2 broken links of 3 in 2 files',
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// E5
test('the CLI resolves a relative root from the current directory', async () => {
  const root = await scratchRepo({ 'a.md': '# A\n[self](#a)\n' });
  try {
    const result = cli([basename(root)], { cwd: dirname(root) });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(stdoutLines(result), ['check-links: 1 files, 1 links, all resolve']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// E5, C10: criterion #4, the default root is the script's parent folder
test('the CLI checks the repository above its scripts folder when given no root', async () => {
  const root = await scratchRepo({ 'a.md': '# A\n[self](#a)\n' }, { 'untracked.md': '[broken](nowhere.md)\n' });
  const elsewhere = await mkdtemp(join(tmpdir(), 'check-links-cwd-'));
  try {
    await mkdir(join(root, 'scripts'));
    await copyFile(script, join(root, 'scripts', 'check-links.mjs'));
    const result = cli([], { script: join(root, 'scripts', 'check-links.mjs'), cwd: elsewhere });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(stdoutLines(result), ['check-links: 1 files, 1 links, all resolve']);
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(elsewhere, { recursive: true, force: true });
  }
});

// C13
test('the CLI exits 2 with Git\'s first message line when root is not a Git repository', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'check-links-nogit-'));
  const root = join(parent, 'plain');
  await mkdir(root);
  await writeFile(join(root, 'a.md'), '[broken](nowhere.md)\n');
  const env = { ...process.env, GIT_CEILING_DIRECTORIES: parent };
  try {
    const direct = spawnSync('git', ['-C', root, 'ls-files', '-z', '--', '*.md'], { encoding: 'utf8', env });
    assert.notEqual(direct.status, 0);
    const gitFirstLine = direct.stderr.split(/\r?\n/)[0];
    const result = cli([root], { env });
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr.trimEnd(), `check-links: cannot list the Markdown files in ${root}: ${gitFirstLine}`);
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

// C13
test('the CLI exits 2 when git cannot be run', async () => {
  const root = await scratchRepo({ 'a.md': '# A\n' });
  const emptyPath = await mkdtemp(join(tmpdir(), 'check-links-nopath-'));
  try {
    const result = cli([root], { env: { ...process.env, PATH: emptyPath } });
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, '');
    assert.ok(result.stderr.startsWith(`check-links: cannot list the Markdown files in ${root}: `), result.stderr);
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(emptyPath, { recursive: true, force: true });
  }
});

// C13
test('the CLI exits 2 when a tracked Markdown file cannot be read', async () => {
  const root = await scratchRepo({ 'a.md': '# A\n', 'b.md': '# B\n' });
  try {
    // b.md stays in the index but is now a directory: it exists on disk and cannot be read as a file.
    await rm(join(root, 'b.md'));
    await mkdir(join(root, 'b.md'));
    const result = cli([root]);
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /^check-links: cannot read \S*b\.md: .+/m);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// C13
test('the CLI prints its usage and exits 2 for more than one argument or an option', async () => {
  for (const args of [['one', 'two'], ['--help'], ['-x']]) {
    const result = cli(args);
    assert.equal(result.status, 2, `${args.join(' ')}: ${result.stderr}`);
    assert.equal(result.stderr.trimEnd(), 'usage: node scripts/check-links.mjs [root]', args.join(' '));
  }
});

// C11, criterion #5
test('every relative link in this repository resolves', async () => {
  const result = await check(repoRoot);
  assert.ok(result.files > 0);
  assert.deepEqual(result.broken, []);
});
