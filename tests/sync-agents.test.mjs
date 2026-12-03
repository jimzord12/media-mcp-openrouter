import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncAgents, renderCodexAgent, mapModel, HEADER } from '../scripts/sync-agents.mjs';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));

const profile = (fields, body = 'Say "hi" to C:\\temp.\n') =>
  `---\n${Object.entries(fields).map(([key, value]) => `${key}: ${value}`).join('\n')}\n---\n\n${body}`;

async function scratchRepo(profiles) {
  const root = await mkdtemp(join(tmpdir(), 'sync-agents-'));
  await mkdir(join(root, '.claude', 'agents'), { recursive: true });
  for (const [fileName, text] of Object.entries(profiles)) await writeFile(join(root, '.claude', 'agents', fileName), text);
  return root;
}

test('the committed Codex profiles match the Claude profiles', async () => {
  assert.deepEqual(await syncAgents(repoRoot, { write: false }), []);
});

test('maps each Claude model and effort the owner set, and refuses any other', () => {
  assert.deepEqual(mapModel('opus', 'medium'), { model: 'gpt-6.2-sol', effort: 'high' });
  assert.deepEqual(mapModel('opus'), { model: 'gpt-6.2-sol', effort: 'high' });
  assert.deepEqual(mapModel('opus', 'high'), { model: 'gpt-6.2-sol', effort: 'xhigh' });
  assert.deepEqual(mapModel('opus', 'xhigh'), { model: 'gpt-6.2-astra', effort: 'medium' });
  assert.deepEqual(mapModel('fable', 'medium'), { model: 'gpt-6.2-astra', effort: 'medium' });
  assert.throws(() => mapModel('sonnet', 'high'), /No Codex mapping/);
});

test('escapes quotes and backslashes and limits writing for profiles without Edit or Write', () => {
  const reviewer = renderCodexAgent(profile({ name: 'r', description: 'A "quoted" one', tools: 'Read, Grep', model: 'opus', effort: 'high' }), 'r.md');
  assert.match(reviewer, /^description = "A \\"quoted\\" one"$/m);
  assert.match(reviewer, /Say \\"hi\\" to C:\\\\temp\./);
  assert.match(reviewer, /model = "gpt-6.2-sol"\nmodel_reasoning_effort = "xhigh"/);
  assert.match(reviewer, /write only where these instructions allow/);
  const shellOnly = renderCodexAgent(profile({ name: 's', description: 'd', tools: 'Read, PowerShell', model: 'opus' }), 's.md');
  assert.match(shellOnly, /write only where these instructions allow/);
  for (const tools of ['Read, Edit, Write', 'Read, Edit', 'Read, Write']) {
    const writer = renderCodexAgent(profile({ name: 'w', description: 'd', tools, model: 'opus' }), 'w.md');
    assert.doesNotMatch(writer, /write only where/, tools);
  }
  const lead = renderCodexAgent(profile({ name: 'l', description: 'd', model: 'fable', effort: 'medium' }), 'l.md');
  assert.doesNotMatch(lead, /write only where/);
});

test('refuses frontmatter it cannot copy faithfully', () => {
  for (const line of ['description: "quoted"', 'description: >', 'tools:', '  - Read', 'description: |', 'description: Reviews code # draft', 'description: {a: 1}', 'description: *alias']) {
    assert.throws(() => renderCodexAgent(`---\nname: x\nmodel: opus\n${line}\n---\nbody\n`, 'x.md'), /not a one-line plain value/, line);
  }
  assert.throws(() => renderCodexAgent('---\nname: x\nname: y\ndescription: d\nmodel: opus\n---\nbody\n', 'x.md'), /repeats "name"/);
  assert.throws(() => renderCodexAgent('---\nname: x\nmodel: opus\n---\nbody\n', 'x.md'), /has no "description"/);
});

test('writes missing profiles, rewrites edited ones, removes stale generated ones and keeps hand-written ones', async () => {
  const root = await scratchRepo({ 'a.md': profile({ name: 'a', description: 'd', model: 'opus' }) });
  try {
    const target = join(root, '.codex', 'agents');
    assert.deepEqual(await syncAgents(root, { write: false }), ['a.toml']);
    assert.deepEqual(await syncAgents(root, { write: true }), ['a.toml']);
    assert.deepEqual(await syncAgents(root, { write: false }), []);

    await writeFile(join(target, 'a.toml'), 'name = "edited by hand"\n');
    await writeFile(join(target, 'gone.toml'), `${HEADER}.claude/agents/gone.md\n`);
    await writeFile(join(target, 'codex-only.toml'), 'name = "codex-only"\n');
    assert.deepEqual(await syncAgents(root, { write: true }), ['a.toml', 'gone.toml']);
    assert.deepEqual((await readdir(target)).sort(), ['a.toml', 'codex-only.toml']);
    assert.match(await readFile(join(target, 'a.toml'), 'utf8'), /^name = "a"$/m);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
