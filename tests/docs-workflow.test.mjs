import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAllDocuments } from 'yaml';

// Tests for TASK-51.2: .github/workflows/docs.yml runs the Markdown link check.
// #1 triggers, paths and the job's commands on Node 26; #2 the repository's workflow rules.
// The rules every workflow shares that other tests already check on every file in
// .github/workflows (no environment key outside release.yml, no OpenRouter) are not repeated here.
// The file is read in each test, so each test fails on its own while it is missing.

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const workflowPath = join(repoRoot, '.github', 'workflows', 'docs.yml');

const CHECKOUT = 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1';
const SETUP_NODE = 'actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce';
const CHECK_LINKS = 'node scripts/check-links.mjs';
const CHECK_LINKS_TEST = 'node --test tests/check-links.test.mjs';
const PATHS = ['**/*.md', 'scripts/check-links.mjs', 'tests/check-links.test.mjs', '.github/workflows/docs.yml'];

function load() {
  const docs = parseAllDocuments(readFileSync(workflowPath, 'utf8'));
  assert.equal(docs.length, 1, 'docs.yml is one YAML document');
  assert.deepEqual(docs[0].errors, [], 'docs.yml parses without errors');
  const workflow = docs[0].toJS();
  assert.ok(workflow !== null && typeof workflow === 'object' && !Array.isArray(workflow), 'docs.yml is a mapping');
  return workflow;
}

const jobsOf = (workflow) => {
  assert.ok(workflow.jobs && typeof workflow.jobs === 'object', 'the workflow has jobs');
  const jobs = Object.entries(workflow.jobs);
  assert.ok(jobs.length > 0, 'the workflow has at least one job');
  return jobs;
};

const stepsOf = (job) => (Array.isArray(job.steps) ? job.steps : []);
const runOf = (step) => (typeof step.run === 'string' ? step.run.trim() : undefined);
const actionOf = (step) => (typeof step.uses === 'string' ? step.uses.split('@')[0] : undefined);

// The one job that runs the link check.
function linkCheckJob(workflow) {
  const found = jobsOf(workflow).filter(([, job]) => stepsOf(job).some((step) => runOf(step) === CHECK_LINKS));
  assert.equal(found.length, 1, `exactly one job runs "${CHECK_LINKS}"`);
  return found[0][1];
}

test('#1: docs.yml exists and parses as one YAML mapping', () => {
  load();
});

test('#1: it runs on pull_request and on push to main', () => {
  const W = load();
  assert.ok(W.on && typeof W.on === 'object' && !Array.isArray(W.on), 'on is a mapping');
  assert.ok(Object.hasOwn(W.on, 'pull_request'), 'on has pull_request');
  assert.ok(Object.hasOwn(W.on, 'push'), 'on has push');
  assert.deepEqual(W.on.push.branches, ['main']);
});

for (const trigger of ['pull_request', 'push']) {
  test(`#1: ${trigger} paths cover Markdown, the link check, its test and the workflow itself`, () => {
    const W = load();
    const on = W.on?.[trigger];
    assert.ok(on && typeof on === 'object', `${trigger} has settings`);
    assert.ok(Array.isArray(on.paths), `${trigger} has a paths list`);
    for (const path of PATHS) assert.ok(on.paths.includes(path), `${trigger} paths include ${path}`);
    assert.ok(!Object.hasOwn(on, 'paths-ignore'), `${trigger} has no paths-ignore`);
  });
}

test('#1: one job runs the link check and its tests', () => {
  const runs = stepsOf(linkCheckJob(load())).map(runOf);
  assert.ok(runs.includes(CHECK_LINKS), `the job runs "${CHECK_LINKS}"`);
  assert.ok(runs.includes(CHECK_LINKS_TEST), `the job runs "${CHECK_LINKS_TEST}"`);
});

test('#1: the job checks out and sets up Node 26 before it runs the checks', () => {
  const steps = stepsOf(linkCheckJob(load()));
  const checkout = steps.findIndex((step) => actionOf(step) === 'actions/checkout');
  const setup = steps.findIndex((step) => actionOf(step) === 'actions/setup-node');
  assert.ok(checkout >= 0, 'the job checks out the repository');
  assert.ok(setup >= 0, 'the job sets up Node');
  assert.equal(String(steps[setup].with?.['node-version']), '26');
  const firstCheck = Math.min(
    ...[CHECK_LINKS, CHECK_LINKS_TEST].map((cmd) => steps.findIndex((step) => runOf(step) === cmd)),
  );
  assert.ok(checkout < firstCheck, 'checkout comes before the checks');
  assert.ok(setup < firstCheck, 'Node is set up before the checks');
});

test('#2: every action is pinned by a full commit SHA, with the pins the other workflows use', () => {
  const W = load();
  let count = 0;
  for (const [name, job] of jobsOf(W)) {
    for (const step of stepsOf(job)) {
      if (step.uses === undefined) continue;
      count += 1;
      assert.match(step.uses, /^[^@\s]+@[0-9a-f]{40}$/, `job ${name}: ${step.uses} is pinned by commit SHA`);
      if (actionOf(step) === 'actions/checkout') assert.equal(step.uses, CHECKOUT);
      if (actionOf(step) === 'actions/setup-node') assert.equal(step.uses, SETUP_NODE);
    }
    if (typeof job.uses === 'string') {
      assert.match(job.uses, /@[0-9a-f]{40}$/, `job ${name}: ${job.uses} is pinned by commit SHA`);
    }
  }
  assert.ok(count >= 2, 'the workflow uses at least checkout and setup-node');
});

test('#2: the workflow reads contents only, and no job widens its permissions', () => {
  const W = load();
  assert.deepEqual(W.permissions, { contents: 'read' });
  for (const [name, job] of jobsOf(W)) {
    if (Object.hasOwn(job, 'permissions')) assert.deepEqual(job.permissions, { contents: 'read' }, `job ${name}`);
  }
});

test('#2: every checkout sets persist-credentials: false', () => {
  const W = load();
  let count = 0;
  for (const [name, job] of jobsOf(W)) {
    for (const step of stepsOf(job)) {
      if (actionOf(step) !== 'actions/checkout') continue;
      count += 1;
      assert.equal(step.with?.['persist-credentials'], false, `job ${name}: checkout persist-credentials is false`);
    }
  }
  assert.ok(count >= 1, 'the workflow checks out the repository');
});

test('#2: every job has a positive timeout-minutes', () => {
  for (const [name, job] of jobsOf(load())) {
    const timeout = job['timeout-minutes'];
    assert.equal(typeof timeout, 'number', `job ${name} has a numeric timeout-minutes`);
    assert.ok(timeout > 0, `job ${name} timeout-minutes is positive`);
  }
});
