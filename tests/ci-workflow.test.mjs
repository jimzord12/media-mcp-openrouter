import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const workflowPath = join(repoRoot, '.github', 'workflows', 'ci.yml');
const text = readFileSync(workflowPath, 'utf8');
const W = parse(text);

const checkout = {
  uses: 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
  with: { 'persist-credentials': false },
};
const setupNode = {
  uses: 'actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce',
  with: { 'node-version': 26 },
};

// Keeps only the uses, with and run values of each step, as C8 names them.
const stepValues = (steps) =>
  steps.map((step) => {
    const kept = {};
    for (const key of ['uses', 'with', 'run']) if (key in step) kept[key] = step[key];
    return kept;
  });

test('C9: the workflow file parses as a YAML mapping', () => {
  assert.doesNotThrow(() => parse(text));
  assert.equal(typeof W, 'object');
  assert.notEqual(W, null);
  assert.ok(!Array.isArray(W));
});

test('C1: the triggers are exactly pull_request, push and workflow_call, in that order', () => {
  assert.deepEqual(Object.keys(W.on), ['pull_request', 'push', 'workflow_call']);
});

test('C2: pull_request ignores only Markdown paths', () => {
  assert.deepEqual(W.on.pull_request, { 'paths-ignore': ['**/*.md'] });
});

test('C3: push runs on main only and ignores Markdown paths', () => {
  assert.deepEqual(W.on.push, { branches: ['main'], 'paths-ignore': ['**/*.md'] });
});

test('C4: workflow_call is null, so it declares no inputs, secrets or outputs', () => {
  assert.ok(Object.hasOwn(W.on, 'workflow_call'));
  assert.equal(W.on.workflow_call, null);
});

test('C4: workflow_call is written as a bare "workflow_call:" key', () => {
  assert.ok(/^[ \t]+workflow_call:[ \t]*(#.*)?$/m.test(text), 'no line holds a bare "workflow_call:" key');
});

test('C5: concurrency groups by workflow and ref, and cancels only for pull requests', () => {
  assert.deepEqual(W.concurrency, {
    group: 'ci-${{ github.workflow }}-${{ github.ref }}',
    'cancel-in-progress': "${{ github.event_name == 'pull_request' }}",
  });
});

test('C5: both concurrency values are strings, cancel-in-progress is not a boolean', () => {
  assert.equal(typeof W.concurrency.group, 'string');
  assert.equal(typeof W.concurrency['cancel-in-progress'], 'string');
});

test('C6: the workflow is named CI and reads contents only', () => {
  assert.equal(W.name, 'CI');
  assert.deepEqual(W.permissions, { contents: 'read' });
});

test('C6: the top-level keys are only name, on, permissions, concurrency and jobs', () => {
  const allowed = ['name', 'on', 'permissions', 'concurrency', 'jobs'];
  const extra = Object.keys(W).filter((key) => !allowed.includes(key));
  assert.deepEqual(extra, []);
});

test('C7: the jobs are exactly worker and shared, with their names and no job permissions', () => {
  assert.deepEqual(Object.keys(W.jobs), ['worker', 'shared']);
  assert.equal(W.jobs.worker.name, 'Sites Worker');
  assert.equal(W.jobs.shared.name, 'Shared service');
  assert.ok(!Object.hasOwn(W.jobs.worker, 'permissions'));
  assert.ok(!Object.hasOwn(W.jobs.shared, 'permissions'));
});

test('C8: the worker job checks out, sets up Node 26, then runs npm ci and npm test', () => {
  assert.deepEqual(stepValues(W.jobs.worker.steps), [checkout, setupNode, { run: 'npm ci' }, { run: 'npm test' }]);
});

test('C8: the shared job checks out, sets up Node 26, installs pnpm and runs its checks in order', () => {
  assert.deepEqual(stepValues(W.jobs.shared.steps), [
    checkout,
    setupNode,
    { run: 'npm install --global pnpm@12.25.1' },
    { run: 'pnpm install --frozen-lockfile' },
    { run: 'pnpm run lint' },
    { run: 'pnpm run typecheck' },
    { run: 'pnpm test' },
    { run: 'pnpm run test:integration' },
    { run: 'pnpm run build' },
  ]);
});

test('C8: runners and timeouts are unchanged', () => {
  assert.equal(W.jobs.worker['runs-on'], 'ubuntu-latest');
  assert.equal(W.jobs.shared['runs-on'], 'ubuntu-latest');
  assert.equal(W.jobs.worker['timeout-minutes'], 10);
  assert.equal(W.jobs.shared['timeout-minutes'], 15);
});

test('C8: the shared job keeps its working directory, Postgres 18 service and database URL', () => {
  assert.equal(W.jobs.shared.defaults.run['working-directory'], 'shared');
  assert.equal(W.jobs.shared.services.postgres.image, 'postgres:18');
  assert.equal(W.jobs.shared.env.TEST_DATABASE_URL, 'postgres://media:media-ci-only@127.0.0.1:5432/media');
});
