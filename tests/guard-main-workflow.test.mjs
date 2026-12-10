import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAllDocuments } from 'yaml';

// Tests for TASK-51.4: .github/workflows/guard-main.yml runs scripts/guard-main.mjs on every pull
// request into main, on pull_request_target (Manager decision 65), as one job whose name the owner's
// ruleset requires. Clauses I1, I2, W1-W7 of the Task Contract. The file is read in each test, so
// each test fails on its own while it is missing.

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const workflowsDir = join(repoRoot, '.github', 'workflows');
const workflowPath = join(workflowsDir, 'guard-main.yml');

// I1: the ruleset requires the check by this name, so it is pinned exactly.
const JOB_NAME = 'Batch Branch carries a version tag';
const CHECKOUT = 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1';
const SETUP_NODE = 'actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce';
const GUARD = 'node scripts/guard-main.mjs';

const text = () => readFileSync(workflowPath, 'utf8');

function load() {
  const docs = parseAllDocuments(text());
  assert.equal(docs.length, 1, 'guard-main.yml is one YAML document');
  assert.deepEqual(docs[0].errors, [], 'guard-main.yml parses without errors');
  const workflow = docs[0].toJS();
  assert.ok(
    workflow !== null && typeof workflow === 'object' && !Array.isArray(workflow),
    'guard-main.yml is a mapping',
  );
  return workflow;
}

function theJob(workflow) {
  assert.ok(workflow.jobs && typeof workflow.jobs === 'object', 'the workflow has jobs');
  assert.deepEqual(Object.keys(workflow.jobs), ['guard'], 'jobs has exactly one job, with id guard');
  return workflow.jobs.guard;
}

const stepsOf = (job) => {
  assert.ok(Array.isArray(job.steps), 'the job has a steps list');
  return job.steps;
};

// The `#` comment lines at the top of the file, before the first non-comment line.
function headerComment() {
  const lines = text().split(/\r?\n/);
  const header = [];
  for (const line of lines) {
    if (/^\s*#/.test(line)) header.push(line.replace(/^\s*#\s?/, ''));
    else break;
  }
  return header;
}

// W1
test('W1: guard-main.yml is one YAML document, a mapping, named Guard main', () => {
  assert.equal(load().name, 'Guard main');
});

// W2
test('W2: on has pull_request_target as its only trigger', () => {
  const W = load();
  assert.ok(W.on && typeof W.on === 'object' && !Array.isArray(W.on), 'on is a mapping');
  assert.deepEqual(Object.keys(W.on), ['pull_request_target']);
});

test('W2: pull_request_target targets main only', () => {
  const trigger = load().on?.pull_request_target;
  assert.ok(trigger && typeof trigger === 'object', 'pull_request_target has settings');
  assert.deepEqual(trigger.branches, ['main']);
});

test('W2: pull_request_target types are exactly opened, synchronize, reopened, edited', () => {
  const types = load().on?.pull_request_target?.types;
  assert.ok(Array.isArray(types), 'pull_request_target has a types list');
  assert.equal(types.length, 4, 'four types, none repeated');
  assert.deepEqual([...types].sort(), ['edited', 'opened', 'reopened', 'synchronize']);
});

test('W2: pull_request_target types are written in the order opened, synchronize, reopened, edited', () => {
  assert.deepEqual(load().on?.pull_request_target?.types, ['opened', 'synchronize', 'reopened', 'edited']);
});

test('W2: pull_request_target has no paths, paths-ignore or branches-ignore filter', () => {
  const trigger = load().on?.pull_request_target;
  assert.ok(trigger && typeof trigger === 'object', 'pull_request_target has settings');
  for (const key of ['paths', 'paths-ignore', 'branches-ignore']) {
    assert.ok(!Object.hasOwn(trigger, key), `pull_request_target has no ${key}`);
  }
});

test('W2: no pull_request, push, workflow_dispatch or workflow_call trigger', () => {
  const on = load().on;
  assert.ok(on && typeof on === 'object', 'on is a mapping');
  for (const key of ['pull_request', 'push', 'workflow_dispatch', 'workflow_call']) {
    assert.ok(!Object.hasOwn(on, key), `on has no ${key}`);
  }
});

// W3
test('W3: top-level permissions are contents: read, and the job sets none', () => {
  const W = load();
  assert.deepEqual(W.permissions, { contents: 'read' });
  assert.ok(!Object.hasOwn(theJob(W), 'permissions'), 'the job has no permissions key');
});

// W4 and I1
test('I1/W4: the one job, guard, is named exactly "Batch Branch carries a version tag"', () => {
  assert.equal(theJob(load()).name, JOB_NAME);
});

test('W4: the job runs on ubuntu-latest', () => {
  assert.equal(theJob(load())['runs-on'], 'ubuntu-latest');
});

test('W4: the job has a positive timeout-minutes of at most 10', () => {
  const timeout = theJob(load())['timeout-minutes'];
  assert.equal(typeof timeout, 'number', 'timeout-minutes is a number');
  assert.ok(timeout > 0 && timeout <= 10, `timeout-minutes ${timeout} is in (0, 10]`);
});

test('W4: the job has no if, needs, continue-on-error, strategy, environment or services', () => {
  const job = theJob(load());
  for (const key of ['if', 'needs', 'continue-on-error', 'strategy', 'environment', 'services']) {
    assert.ok(!Object.hasOwn(job, key), `the job has no ${key}`);
  }
});

// W5
test('W5: the job has exactly three steps: checkout, setup-node, the guard', () => {
  const steps = stepsOf(theJob(load()));
  assert.equal(steps.length, 3, 'three steps');
  assert.equal(steps[0].uses, CHECKOUT);
  assert.equal(steps[1].uses, SETUP_NODE);
  assert.equal(typeof steps[2].run, 'string', 'the third step runs a command');
  assert.equal(steps[2].run.trim(), GUARD);
});

test('W5.1/A2: checkout sets only persist-credentials: false (no ref, fetch-depth or fetch-tags)', () => {
  const step = stepsOf(theJob(load()))[0];
  assert.equal(step?.uses, CHECKOUT);
  assert.ok(step.with && !Object.hasOwn(step.with, 'ref'), 'checkout has no ref, so the base branch is checked out');
  assert.deepEqual(step.with, { 'persist-credentials': false });
});

test('W5.2: setup-node sets only node-version 26', () => {
  const step = stepsOf(theJob(load()))[1];
  assert.equal(step?.uses, SETUP_NODE);
  assert.deepEqual(step.with, { 'node-version': 26 });
});

test('W5.3/I2: the guard step sets the head SHA variable the script reads, and nothing else', async () => {
  const step = stepsOf(theJob(load()))[2];
  assert.equal(step?.run?.trim(), GUARD);
  const { HEAD_SHA_VAR } = await import(new URL('../scripts/guard-main.mjs', import.meta.url).href);
  assert.equal(HEAD_SHA_VAR, 'PR_HEAD_SHA');
  assert.deepEqual(step.env, { [HEAD_SHA_VAR]: '${{ github.event.pull_request.head.sha }}' });
});

test('W5.3/I2: the file never uses GITHUB_SHA or github.sha, and sets no GITHUB_* variable', () => {
  const t = text();
  assert.ok(!t.includes('GITHUB_SHA'), 'no GITHUB_SHA');
  assert.ok(!/\bgithub\.sha\b/.test(t), 'no github.sha expression');
  const W = load();
  const envs = [W.env, theJob(W).env, ...stepsOf(theJob(W)).map((step) => step.env)];
  for (const env of envs) {
    for (const key of Object.keys(env ?? {})) {
      assert.ok(!/^GITHUB_/.test(key), `the workflow sets no ${key}`);
    }
  }
});

test('W5.3: no env at workflow or job level', () => {
  const W = load();
  assert.ok(!Object.hasOwn(W, 'env'), 'the workflow has no env');
  assert.ok(!Object.hasOwn(theJob(W), 'env'), 'the job has no env');
});

// W6
test('W6: every uses: line is pinned by a 40-hex SHA with a # v<version> comment', () => {
  const lines = text()
    .split(/\r?\n/)
    .filter((line) => /^\s*(-\s*)?uses:/.test(line));
  assert.ok(lines.length >= 2, 'the file uses at least checkout and setup-node');
  for (const line of lines) {
    assert.match(line, /^\s*(-\s*)?uses:\s*[^@\s]+@[0-9a-f]{40}\s+#\s*v\d+(\.\d+)*\s*$/, line);
  }
});

test('W5/W6: checkout is commented # v7.0.1 and setup-node # v7.2.0', () => {
  const lines = text().split(/\r?\n/);
  const lineOf = (uses) => lines.find((line) => line.includes(`uses: ${uses}`));
  assert.match(lineOf(CHECKOUT) ?? '', /#\s*v7\.0\.1\s*$/);
  assert.match(lineOf(SETUP_NODE) ?? '', /#\s*v7\.2\.0\s*$/);
});

test('W6: the file holds no ${{ secrets.', () => {
  assert.ok(!text().includes('${{ secrets.'), 'no secrets expression');
});

test('W6: no concurrency at workflow or job level', () => {
  const W = load();
  assert.ok(!Object.hasOwn(W, 'concurrency'), 'the workflow has no concurrency');
  assert.ok(!Object.hasOwn(theJob(W), 'concurrency'), 'the job has no concurrency');
});

test('W6: the workflow rules of check-workflows hold with guard-main.yml in place', async () => {
  load();
  const { checkWorkflows } = await import(new URL('./support/check-workflows.mjs', import.meta.url).href);
  assert.deepEqual(await checkWorkflows(workflowsDir), []);
});

test('W6: guard-main.yml names no OpenRouter in any key or value', () => {
  const found = [];
  const walk = (node) => {
    if (typeof node === 'string') {
      if (/openrouter/i.test(node)) found.push(node);
    } else if (Array.isArray(node)) {
      node.forEach(walk);
    } else if (node !== null && typeof node === 'object') {
      for (const [key, value] of Object.entries(node)) {
        if (/openrouter/i.test(key)) found.push(key);
        walk(value);
      }
    }
  };
  walk(load());
  assert.deepEqual(found, []);
});

// W7
test('W7: the file starts with a # comment block before name:', () => {
  const lines = text().split(/\r?\n/);
  assert.match(lines[0], /^#/, 'the first line is a comment');
  const nameAt = lines.findIndex((line) => /^name:/.test(line));
  assert.ok(nameAt > 0, 'name: comes after the header');
  assert.ok(headerComment().length > 0, 'the header has comment lines');
});

const W7_PARTS = [
  ['what it refuses', ['batch/', 'version tag']],
  ['why', ['Batch Branch', 'Release']],
  ['that the ruleset requires the job by its name', ['ruleset', JOB_NAME]],
  ['that a batch pull request is re-run after Version Tagging', ['Version Tagging', 're-run']],
  [
    "that it runs on pull_request_target, so the base branch's copy of the guard judges the pull request",
    ['pull_request_target', 'base branch'],
  ],
];

for (const [what, substrings] of W7_PARTS) {
  test(`W7: the header says ${what}`, () => {
    const header = headerComment().join(' ').replace(/\s+/g, ' ').toLowerCase();
    for (const s of substrings) assert.ok(header.includes(s.toLowerCase()), `the header mentions "${s}"`);
  });
}
