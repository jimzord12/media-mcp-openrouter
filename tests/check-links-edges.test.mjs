import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Edge cases of scripts/check-links.mjs (TASK-51.1) found in Harden, beside the Task's own tests in
// tests/check-links.test.mjs.
const load = () => import(new URL('../scripts/check-links.mjs', import.meta.url).href);

// C2: a code span closes on a run of exactly as many backticks as opened it, not on a longer run.
test('a code span is not closed by a longer backtick run inside it', async () => {
  const { findLinks } = await load();
  assert.deepEqual(findLinks('` a `` [x](nope.md) `\n'), []);
});

// C1: `\[` is not a link opener, but `\\[` is an escaped backslash followed by one.
test('a bracket after an escaped backslash opens a link', async () => {
  const { findLinks } = await load();
  assert.deepEqual(findLinks('\\\\[x](a.md) and \\[y](b.md)\n'), [{ line: 1, target: 'a.md' }]);
});

// C1: a link needs the `)` that closes it.
test('a link with no closing parenthesis is not a link', async () => {
  const { findLinks } = await load();
  assert.deepEqual(findLinks('[x](nope.md "a title\n[y](nope.md\n'), []);
});

// C9: combining marks stay in the slug.
test('a heading slug keeps combining marks', async () => {
  const { headingSlugs } = await load();
  assert.deepEqual(headingSlugs('# Cafe\u0301 notes\n'), ['cafe\u0301-notes']);
});

// C9: a repeated heading takes the next suffix no heading holds yet, as GitHub's slugger does.
test('a repeated heading slug skips a numbered suffix already taken', async () => {
  const { headingSlugs } = await load();
  assert.deepEqual(headingSlugs('# A\n# A 1\n# A\n'), ['a', 'a-1', 'a-2']);
  assert.deepEqual(headingSlugs('# A 1\n# A\n# A\n'), ['a-1', 'a', 'a-2']);
  assert.deepEqual(headingSlugs('# A\n# A\n# A 1\n'), ['a', 'a-1', 'a-1-1']);
});

// Files checked out with CRLF line ends, as on Windows: headings and anchors still resolve.
test('headings and anchors resolve in a file with CRLF line ends', async () => {
  const { headingSlugs, checkLinks } = await load();
  assert.deepEqual(headingSlugs('# Top\r\n\r\n## Closed ##\r\n'), ['top', 'closed']);
  const root = await mkdtemp(join(tmpdir(), 'check-links-edge-'));
  try {
    const git = (...args) => assert.equal(spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' }).status, 0);
    git('-c', 'init.defaultBranch=main', 'init', '-q');
    await writeFile(join(root, 'a.md'), '# Top\r\n\r\n```\r\n[x](nope.md)\r\n```\r\n\r\n[up](#top) [b](b.md#closed)\r\n');
    await writeFile(join(root, 'b.md'), '## Closed ##\r\n');
    git('add', '--', 'a.md', 'b.md');
    const result = await checkLinks(root);
    assert.deepEqual({ files: result.files, links: result.links, broken: result.broken }, { files: 2, links: 2, broken: [] });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
