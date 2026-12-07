import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, parseAllDocuments, parseDocument } from 'yaml';
import { checkWorkflows } from './support/check-workflows.mjs';

// Tests for TASK-23.4's Task Contract: .github/workflows/release.yml, a push to a
// Batch Branch builds a checked, attested, self-verified build-SHA image.
// One test (or more) per clause C1 to C14, so that a later Task that changes a
// clause changes only that clause's tests and the constants just below.
// TASK-23.5's Task Contract amends C7 and C14e (its clause W2) and adds clause W1:
// the push build's last step, prune, runs scripts/prune-build-images.mjs.
// TASK-23.6's Task Contract amends C2, C5, C12, C14a, C14b, C14e and W1's jobs check, and adds
// clauses D1 to D13: a dispatched run is validated first and again at the start of every job.

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const workflowPath = join(repoRoot, '.github', 'workflows', 'release.yml');

// E(x) of the contract: the string `${{ x }}`.
const E = (x) => `\${{ ${x} }}`;

const CHECKOUT = {
  uses: 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
  with: { 'persist-credentials': false },
};
const CI_CALL = './.github/workflows/ci.yml';
const ATTEST_USES = 'actions/attest-build-provenance@4d101475d8b20a2381f78447822ac1eab6504dd8';
const PUSH_IF = "github.event_name == 'push'";
const VERIFY_LINE =
  'gh attestation verify "oci://${IMAGE}@${DIGEST}" --repo "${GITHUB_REPOSITORY}" --signer-workflow "${GITHUB_REPOSITORY}/.github/workflows/release.yml" --source-ref "${SOURCE_REF}" --source-digest "${SOURCE_DIGEST}"';

// TASK-23.6: the dispatched jobs and their shared first steps.
const DI = "github.event_name == 'workflow_dispatch'";
const DEPLOY_IF = `${DI} && inputs.mode == 'deploy'`;
const ROLLBACK_IF = `${DI} && inputs.mode == 'rollback'`;
const OPERATE_IF = `${DI} && (inputs.mode == 'pause' || inputs.mode == 'restart' || inputs.mode == 'smoke' || inputs.mode == 'logs')`;
const JOBS = ['push-checks', 'push-build', 'validate', 'checks', 'build', 'deploy', 'rollback', 'operate'];
const PUSH_JOBS = ['push-checks', 'push-build'];
const DISPATCHED = ['validate', 'checks', 'build', 'deploy', 'rollback', 'operate'];
const STEPPED = DISPATCHED.filter((job) => job !== 'checks');
const VALIDATE_PATH = 'scripts/release-validate.mjs';
const D_CHECKOUT = {
  uses: 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
  with: { 'persist-credentials': false, 'fetch-depth': 0 },
};
const VALIDATE_STEP = {
  id: 'validate',
  env: {
    RELEASE_ACTORS: E('vars.RELEASE_ACTORS'),
    INPUT_MODE: E('inputs.mode'),
    INPUT_EXPECTED_COMMIT: E('inputs.expected_commit'),
    INPUT_CHECKS: E('inputs.checks'),
    INPUT_PERSIST_FROM: E('inputs.persist_from'),
    INPUT_ROLLED_BACK_FROM: E('inputs.rolled_back_from'),
    INPUT_SINCE: E('inputs.since'),
  },
  run: `node ${VALIDATE_PATH}`,
};
const NOT_BUILT = { id: 'not-built', run: 'echo "::error::The steps of this mode are not built yet."\nexit 1\n' };

// Reads the file inside each test, so a missing file fails every test on its own.
let cached;
const load = () => {
  if (cached) return cached;
  let text;
  try {
    text = readFileSync(workflowPath, 'utf8');
  } catch (error) {
    throw new Error(`release workflow not readable at ${workflowPath}: ${error.code ?? error.message}`);
  }
  cached = { text, W: parse(text) };
  return cached;
};

const buildJob = () => load().W.jobs['push-build'];
const stepById = (id) => {
  const step = buildJob().steps.find((s) => s.id === id);
  assert.ok(step, `no step with id ${id}`);
  return step;
};

// "Run lines" of a step, as the contract defines them.
const runLines = (step) => {
  assert.equal(typeof step.run, 'string', 'step has no run string');
  return step.run.split('\n').map((s) => s.trim());
};

// Asserts that `lines` holds each of `expected` exactly, at increasing indexes.
// Returns the index of each expected line as found.
const assertLinesInOrder = (lines, expected) => {
  const found = [];
  let from = 0;
  for (const line of expected) {
    const index = lines.indexOf(line, from);
    assert.notEqual(index, -1, `missing, or out of order, run line: ${line}`);
    found.push(index);
    from = index + 1;
  }
  return found;
};

// The keys of a mapping, without an optional `name` (which must be a string), sorted.
const keysWithoutName = (mapping) => {
  if (Object.hasOwn(mapping, 'name')) assert.equal(typeof mapping.name, 'string', 'name is not a string');
  return Object.keys(mapping)
    .filter((key) => key !== 'name')
    .sort();
};

const withoutName = (mapping) => {
  const { name, ...rest } = mapping;
  if (name !== undefined) assert.equal(typeof name, 'string', 'name is not a string');
  return rest;
};

// Calls visit(key, value, mapping) for every key of every mapping at every depth.
const walkMappings = (node, visit) => {
  if (Array.isArray(node)) {
    for (const item of node) walkMappings(item, visit);
  } else if (node !== null && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      visit(key, value, node);
      walkMappings(value, visit);
    }
  }
};

const valuesOfKey = (root, wanted) => {
  const values = [];
  walkMappings(root, (key, value) => {
    if (key === wanted) values.push(value);
  });
  return values;
};

const countOf = (haystack, needle) => haystack.split(needle).length - 1;

// Calls visit(path, value) for every value below the root at every depth, `path` being the
// keys and sequence indexes that lead to it, joined with dots (e.g. jobs.build.steps.1.env.X).
const walkPaths = (node, visit, path = []) => {
  const entries = Array.isArray(node)
    ? node.map((item, index) => [index, item])
    : node !== null && typeof node === 'object'
      ? Object.entries(node)
      : [];
  for (const [key, value] of entries) {
    const here = [...path, key];
    visit(here.join('.'), value);
    walkPaths(value, visit, here);
  }
};

// The dotted paths of every mapping key named `wanted`, at every depth.
const pathsOfKey = (root, wanted) => {
  const paths = [];
  walkPaths(root, (path) => {
    if (path.split('.').at(-1) === wanted) paths.push(path);
  });
  return paths;
};

const job = (name) => {
  const found = load().W.jobs?.[name];
  assert.ok(found, `no job ${name}`);
  return found;
};
const stepOf = (jobName, id) => {
  const step = (job(jobName).steps ?? []).find((s) => s.id === id);
  assert.ok(step, `no step with id ${id} in ${jobName}`);
  return step;
};
const needsOf = (mapping) => (mapping.needs === undefined ? [] : [].concat(mapping.needs));

// C1
test('C1: the file is one YAML document without errors, and a mapping', () => {
  const { text, W } = load();
  const docs = parseAllDocuments(text);
  assert.equal(docs.length, 1);
  assert.deepEqual(docs[0].errors, []);
  assert.equal(typeof W, 'object');
  assert.notEqual(W, null);
  assert.ok(!Array.isArray(W));
});

test('C1: the top-level keys are name, on, permissions, concurrency, jobs, in order, and the name is Release', () => {
  const { W } = load();
  assert.deepEqual(Object.keys(W), ['name', 'on', 'permissions', 'concurrency', 'jobs']);
  assert.equal(W.name, 'Release');
});

// C2, as TASK-23.6 amends it
const INPUTS = {
  mode: { type: 'choice', required: true, options: ['deploy', 'rollback', 'pause', 'restart', 'smoke', 'logs'] },
  expected_commit: { type: 'string', required: true },
  checks: { type: 'choice', required: false, default: 'full', options: ['basic', 'full'] },
  persist_from: { type: 'string', required: false, default: '' },
  rolled_back_from: { type: 'string', required: false, default: '' },
  since: { type: 'string', required: false, default: '' },
};

test('C2: the triggers are push to batch/** with no path filter, and workflow_dispatch with inputs only', () => {
  const { W } = load();
  assert.deepEqual(Object.keys(W.on), ['push', 'workflow_dispatch']);
  assert.deepEqual(W.on.push, { branches: ['batch/**'] });
  assert.deepEqual(Object.keys(W.on.workflow_dispatch), ['inputs']);
});

test('C2: the dispatch inputs are mode, expected_commit, checks, persist_from, rolled_back_from, since, in order (no version)', () => {
  assert.deepEqual(Object.keys(load().W.on.workflow_dispatch?.inputs ?? {}), Object.keys(INPUTS));
});

for (const [input, expected] of Object.entries(INPUTS)) {
  test(`C2: the ${input} input, without its description, is exactly as the contract states`, () => {
    const actual = load().W.on.workflow_dispatch?.inputs?.[input];
    assert.ok(actual, `no input ${input}`);
    const { description, ...rest } = actual;
    assert.deepEqual(rest, expected);
    if (Object.hasOwn(expected, 'default')) assert.equal(typeof rest.default, typeof expected.default);
  });
}

test('C2: each input has a description: a non-empty string with no newline and no expression', () => {
  const inputs = load().W.on.workflow_dispatch?.inputs;
  assert.ok(inputs, 'no workflow_dispatch inputs');
  for (const [input, value] of Object.entries(inputs)) {
    assert.equal(typeof value.description, 'string', `${input} description is not a string`);
    assert.notEqual(value.description, '', `${input} description is empty`);
    assert.ok(!value.description.includes('\n'), `${input} description holds a newline`);
    assert.ok(!value.description.includes('${{'), `${input} description holds an expression`);
  }
});

// C3
test('C3: the default permissions are contents: read only', () => {
  assert.deepEqual(load().W.permissions, { contents: 'read' });
});

// C4
test('C4: concurrency groups pushes by build-<ref> and never cancels in progress (a boolean false)', () => {
  const { W } = load();
  assert.deepEqual(W.concurrency, {
    group: "${{ github.event_name == 'workflow_dispatch' && 'release' || format('build-{0}', github.ref) }}",
    'cancel-in-progress': false,
  });
  assert.equal(typeof W.concurrency['cancel-in-progress'], 'boolean');
});

// C5, as TASK-23.6 amends it
test('C5: the jobs are exactly push-checks, push-build, validate, checks, build, deploy, rollback, operate, in order', () => {
  assert.deepEqual(Object.keys(load().W.jobs), JOBS);
});

test('C5: push-build still runs on push after push-checks', () => {
  assert.equal(job('push-build').if, PUSH_IF);
  assert.equal(job('push-build').needs, 'push-checks');
});

test('C5: no push job needs a dispatched job, and no dispatched job needs a push job', () => {
  for (const name of DISPATCHED) job(name);
  const { W } = load();
  for (const name of PUSH_JOBS) {
    for (const needed of needsOf(W.jobs[name])) assert.ok(!DISPATCHED.includes(needed), `${name} needs ${needed}`);
  }
  for (const name of DISPATCHED) {
    for (const needed of needsOf(W.jobs[name])) assert.ok(!PUSH_JOBS.includes(needed), `${name} needs ${needed}`);
  }
});

test('C5: push-checks only calls ci.yml on push, with no with, secrets, permissions or environment', () => {
  assert.deepEqual(load().W.jobs['push-checks'], { if: PUSH_IF, uses: CI_CALL });
});

// C6
test('C6: push-build has only if, needs, permissions, runs-on, steps and timeout-minutes (and an optional name)', () => {
  assert.deepEqual(keysWithoutName(buildJob()), ['if', 'needs', 'permissions', 'runs-on', 'steps', 'timeout-minutes']);
});

test('C6: push-build runs on push, after push-checks, on ubuntu-latest, for at most 30 minutes', () => {
  const B = buildJob();
  assert.equal(B.if, PUSH_IF);
  assert.equal(B.needs, 'push-checks');
  assert.equal(B['runs-on'], 'ubuntu-latest');
  assert.equal(B['timeout-minutes'], 30);
});

test('C6: push-build permissions are exactly contents read, packages, id-token and attestations write', () => {
  assert.deepEqual(buildJob().permissions, {
    contents: 'read',
    packages: 'write',
    'id-token': 'write',
    attestations: 'write',
  });
});

// C7, as TASK-23.5's W2 amends it
test('C7 (W2): the steps are checkout (no id), login, build, attest, verify, summary, prune, in order', () => {
  assert.deepEqual(
    buildJob().steps.map((s) => s.id),
    [undefined, 'login', 'build', 'attest', 'verify', 'summary', 'prune'],
  );
});

test('C7 (W2): each step has only its allowed keys (no if, continue-on-error, shell or working-directory)', () => {
  const expected = [
    ['uses', 'with'],
    ['env', 'id', 'run'],
    ['env', 'id', 'run'],
    ['id', 'uses', 'with'],
    ['env', 'id', 'run'],
    ['env', 'id', 'run'],
    ['env', 'id', 'run'],
  ];
  const steps = buildJob().steps;
  assert.equal(steps.length, expected.length);
  steps.forEach((step, index) => {
    assert.deepEqual(keysWithoutName(step), expected[index], `keys of step ${index}`);
  });
});

// C8
test("C8: the checkout step is ci.yml's pinned checkout without persisted credentials", () => {
  assert.deepEqual(withoutName(buildJob().steps[0]), CHECKOUT);
});

// C9
test("C9: login's env is the run's token and actor", () => {
  assert.deepEqual(stepById('login').env, { GH_TOKEN: E('github.token'), ACTOR: E('github.actor') });
});

test('C9: login signs in to ghcr.io with the token on stdin', () => {
  assertLinesInOrder(runLines(stepById('login')), [
    'set -euo pipefail',
    `printf '%s' "\${GH_TOKEN}" | docker login ghcr.io --username "\${ACTOR}" --password-stdin`,
  ]);
});

test('C9: no docker login line in the file passes a password on the command line', () => {
  const offending = load()
    .text.split('\n')
    .filter((line) => /docker login/.test(line) && /--password(?!-stdin)|\s-p\s/.test(line));
  assert.deepEqual(offending, []);
});

// C10
const BUILD_LINES = [
  'set -euo pipefail',
  `owner="$(printf '%s' "\${OWNER}" | tr '[:upper:]' '[:lower:]')"`,
  'image="ghcr.io/${owner}/media-mcp"',
  'tag="${image}:build-${COMMIT}"',
  'docker build --provenance=false --sbom=false --file shared/Dockerfile --label "org.opencontainers.image.revision=${COMMIT}" --label "org.opencontainers.image.source=${SOURCE_URL}" --tag "${tag}" shared',
  'docker push "${tag}"',
  `digest="$(docker image inspect --format '{{range .RepoDigests}}{{println .}}{{end}}' "\${tag}" | sed -n "s|^\${image}@||p" | head -n 1)"`,
  'if [[ ! "${digest}" =~ ^sha256:[0-9a-f]{64}$ ]]; then',
  'exit 1',
  'fi',
  'echo "image=${image}" >> "${GITHUB_OUTPUT}"',
  'echo "digest=${digest}" >> "${GITHUB_OUTPUT}"',
];

test("C10: build's env is the owner, the commit and the source URL", () => {
  assert.deepEqual(stepById('build').env, {
    OWNER: E('github.repository_owner'),
    COMMIT: E('github.sha'),
    SOURCE_URL: '${{ github.server_url }}/${{ github.repository }}',
  });
});

test('C10: build tags build-<SHA>, labels, pushes, reads the digest, guards it and outputs image and digest, in order', () => {
  assertLinesInOrder(runLines(stepById('build')), BUILD_LINES);
});

test('C10: between the guard\'s then and its exit 1, one line starts with echo "::error::', () => {
  const lines = runLines(stepById('build'));
  const found = assertLinesInOrder(lines, BUILD_LINES);
  const thenIndex = found[BUILD_LINES.indexOf('if [[ ! "${digest}" =~ ^sha256:[0-9a-f]{64}$ ]]; then')];
  const exitIndex = found[BUILD_LINES.indexOf('exit 1')];
  const between = lines.slice(thenIndex + 1, exitIndex);
  assert.equal(between.filter((line) => line.startsWith('echo "::error::')).length, 1, between.join('\n'));
});

test('C10: build has exactly one docker build and one docker push line', () => {
  const lines = runLines(stepById('build'));
  assert.equal(lines.filter((line) => line.startsWith('docker build ')).length, 1);
  assert.equal(lines.filter((line) => line.startsWith('docker push ')).length, 1);
});

test('C10: build does not tag, use buildx or caches, pull, or look the tag up (T1)', () => {
  const run = stepById('build').run;
  for (const banned of ['docker tag', 'buildx', '--cache', 'docker pull', 'crane', 'skopeo', 'manifest inspect']) {
    assert.ok(!run.includes(banned), `build run contains ${banned}`);
  }
});

// C11
test('C11: attest is the pinned attest-build-provenance on the built image and digest, not pushed to the registry', () => {
  assert.deepEqual(withoutName(stepById('attest')), {
    id: 'attest',
    uses: ATTEST_USES,
    with: {
      'subject-name': E('steps.build.outputs.image'),
      'subject-digest': E('steps.build.outputs.digest'),
      'push-to-registry': false,
    },
  });
});

// C12
test("C12: verify's env is the token, the built image and digest, and the source ref and commit", () => {
  assert.deepEqual(stepById('verify').env, {
    GH_TOKEN: E('github.token'),
    IMAGE: E('steps.build.outputs.image'),
    DIGEST: E('steps.build.outputs.digest'),
    SOURCE_REF: E('github.ref'),
    SOURCE_DIGEST: E('github.sha'),
  });
});

test('C12: verify tries gh attestation verify up to 3 times, 10 s apart, then exits 1', () => {
  const lines = runLines(stepById('verify'));
  assertLinesInOrder(lines, [
    'set +e',
    'for attempt in 1 2 3; do',
    VERIFY_LINE,
    'status=$?',
    'if [ "${status}" -eq 0 ]; then exit 0; fi',
    'if [ "${attempt}" -lt 3 ]; then sleep 10; fi',
    'done',
    'exit 1',
  ]);
  const nonEmpty = lines.filter((line) => line !== '');
  assert.equal(nonEmpty.at(-1), 'exit 1');
});

test("C12 (23.6): the gh attestation verify line appears exactly twice in the file, once in each build job's verify", () => {
  const matches = load()
    .text.split('\n')
    .filter((line) => line.trim() === VERIFY_LINE);
  assert.equal(matches.length, 2);
  for (const name of ['push-build', 'build']) {
    assert.equal(runLines(stepOf(name, 'verify')).filter((line) => line === VERIFY_LINE).length, 1, name);
  }
});

// C13
test("C13: summary's env is the built image and digest and the commit", () => {
  assert.deepEqual(stepById('summary').env, {
    IMAGE: E('steps.build.outputs.image'),
    DIGEST: E('steps.build.outputs.digest'),
    COMMIT: E('github.sha'),
  });
});

test('C13: summary writes image, tag and digest to the step summary, in order', () => {
  assertLinesInOrder(runLines(stepById('summary')), [
    'echo "Image: ${IMAGE}" >> "${GITHUB_STEP_SUMMARY}"',
    'echo "Tag: build-${COMMIT}" >> "${GITHUB_STEP_SUMMARY}"',
    'echo "Digest: ${DIGEST}" >> "${GITHUB_STEP_SUMMARY}"',
  ]);
});

test('C13: summary comes after verify and has no if, so it shows only a verified digest', () => {
  const ids = buildJob().steps.map((s) => s.id);
  assert.ok(ids.indexOf('summary') > ids.indexOf('verify'));
  assert.ok(!Object.hasOwn(stepById('summary'), 'if'));
});

// C14
test('C14a (23.6): the environment values are five times production, on validate, build, deploy, rollback, operate only', () => {
  const { text, W } = load();
  assert.deepEqual(valuesOfKey(W, 'environment'), Array(5).fill('production'));
  assert.deepEqual(
    Object.keys(W.jobs).filter((name) => Object.hasOwn(W.jobs[name], 'environment')),
    ['validate', 'build', 'deploy', 'rollback', 'operate'],
  );
  assert.deepEqual(pathsOfKey(W, 'environment'), [
    'jobs.validate.environment',
    'jobs.build.environment',
    'jobs.deploy.environment',
    'jobs.rollback.environment',
    'jobs.operate.environment',
  ]);
  assert.ok(!text.includes('always()'));
});

test('C14b: the uses values are exactly ci.yml, the checkout and the attest action', () => {
  const uses = new Set(valuesOfKey(load().W, 'uses'));
  assert.deepEqual(uses, new Set([CI_CALL, CHECKOUT.uses, ATTEST_USES]));
});

test('C14b (23.6): ci.yml is called twice, the checkout used 6 times and the attest action twice', () => {
  const counts = {};
  for (const value of valuesOfKey(load().W, 'uses')) counts[value] = (counts[value] ?? 0) + 1;
  assert.deepEqual(counts, { [CI_CALL]: 2, [CHECKOUT.uses]: 6, [ATTEST_USES]: 2 });
});

test('C14b: every non-local uses is pinned to a 40-hex commit', () => {
  for (const value of valuesOfKey(load().W, 'uses')) {
    if (value === CI_CALL) continue;
    assert.match(value, /^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/);
  }
});

test('C14c: no run value contains an expression', () => {
  const runs = valuesOfKey(load().W, 'run');
  assert.ok(runs.length > 0, 'no run values found');
  for (const run of runs) assert.ok(!String(run).includes('${{'), `run holds \${{: ${run}`);
});

test('C14d: no secrets, no OpenRouter and no imported caches anywhere in the text (T7)', () => {
  const { text } = load();
  assert.doesNotMatch(text, /secrets\./);
  assert.doesNotMatch(text, /openrouter/i);
  assert.doesNotMatch(text, /cache-(from|to)|actions\/cache|type=(gha|registry)/);
});

test('C14c (W2): the prune step exists and its run holds no expression', () => {
  const run = stepById('prune').run;
  assert.equal(typeof run, 'string');
  assert.ok(!run.includes('${{'), `prune run holds \${{: ${run}`);
});

test("C14e (23.6): github.token appears exactly five times, in the GH_TOKEN of both build jobs' login and verify, and of prune", () => {
  const { text } = load();
  assert.equal(countOf(text, 'github.token'), 5);
  for (const [name, id] of [
    ['push-build', 'login'],
    ['push-build', 'verify'],
    ['push-build', 'prune'],
    ['build', 'login'],
    ['build', 'verify'],
  ]) {
    assert.equal(stepOf(name, id).env?.GH_TOKEN, E('github.token'), `${name} ${id}`);
  }
});

test('C14e: no other token is used (no GITHUB_TOKEN, github-token input or runtime token)', () => {
  const { text, W } = load();
  assert.doesNotMatch(text, /GITHUB_TOKEN|github-token|ACTIONS_RUNTIME_TOKEN|ACTIONS_ID_TOKEN_REQUEST_TOKEN/);
  const tokenKeys = [];
  walkMappings(W, (key) => {
    if (/token/i.test(key) && key !== 'GH_TOKEN' && key !== 'id-token') tokenKeys.push(key);
  });
  assert.deepEqual(tokenKeys, []);
});

// W1 (TASK-23.5): push-build gains one last step, prune, after summary.
const PRUNE_PATH = 'scripts/prune-build-images.mjs';
const PRUNE_STEP = {
  id: 'prune',
  env: {
    GH_TOKEN: E('github.token'),
    OWNER: E('github.repository_owner'),
    OWNER_TYPE: E('github.event.repository.owner.type'),
  },
  run: `node ${PRUNE_PATH}`,
};

test('W1: the last step of push-build, without its optional name, is exactly the prune step', () => {
  const steps = buildJob().steps;
  assert.deepEqual(withoutName(steps.at(-1)), PRUNE_STEP);
  assert.equal(steps.at(-2).id, 'summary');
});

test('W1: the prune run is a single-line plain scalar (no trailing newline)', () => {
  const { text } = load();
  const doc = parseDocument(text);
  const steps = doc.getIn(['jobs', 'push-build', 'steps']);
  const node = steps.items.at(-1).get('run', true);
  assert.ok(node, 'the last step has no run');
  assert.equal(node.type, 'PLAIN');
  assert.equal(node.value, `node ${PRUNE_PATH}`);
});

test('W1: the prune step has no if, continue-on-error, shell, working-directory or uses', () => {
  const step = stepById('prune');
  for (const key of ['if', 'continue-on-error', 'shell', 'working-directory', 'uses', 'with']) {
    assert.ok(!Object.hasOwn(step, key), `prune step has ${key}`);
  }
});

test('W1: no setup-node step anywhere: the runner\'s Node runs the prune', () => {
  const { text, W } = load();
  stepById('prune');
  for (const value of valuesOfKey(W, 'uses')) assert.doesNotMatch(String(value), /setup-node/);
  assert.doesNotMatch(text, /setup-node/);
});

test('W1: the text names scripts/prune-build-images.mjs exactly once', () => {
  assert.equal(countOf(load().text, PRUNE_PATH), 1);
});

test('W1 (23.6): only push-build runs the prune, push-build runs on push only, and no dispatched job prunes', () => {
  const { W } = load();
  assert.deepEqual(Object.keys(W.jobs), JOBS);
  assert.equal(W.jobs['push-build'].if, PUSH_IF);
  const runs = valuesOfKey(W, 'run').filter((run) => String(run).includes(PRUNE_PATH));
  assert.deepEqual(runs, [`node ${PRUNE_PATH}`]);
  assert.equal(buildJob().steps.filter((s) => s.id === 'prune').length, 1);
  for (const name of DISPATCHED) {
    for (const step of W.jobs[name].steps ?? []) {
      assert.ok(!JSON.stringify(step).includes(PRUNE_PATH), `a step of ${name} names ${PRUNE_PATH}`);
      assert.notEqual(step.id, 'prune', `${name} has a prune step`);
    }
  }
});

test('W1: with the prune step, the file still parses through yaml as one document without errors', () => {
  const { text } = load();
  const docs = parseAllDocuments(text);
  assert.equal(docs.length, 1);
  assert.deepEqual(docs[0].errors, []);
  assert.ok(buildJob().steps.some((s) => s.id === 'prune'), 'no prune step');
});

// D1
const IFS = {
  'push-checks': PUSH_IF,
  'push-build': PUSH_IF,
  validate: DI,
  checks: DEPLOY_IF,
  build: DEPLOY_IF,
  deploy: DEPLOY_IF,
  rollback: ROLLBACK_IF,
  operate: OPERATE_IF,
};

for (const [name, expected] of Object.entries(IFS)) {
  test(`D1: ${name} runs only if ${expected}`, () => {
    const actual = job(name).if;
    assert.equal(actual, expected);
    if (DISPATCHED.includes(name)) assert.ok(actual.startsWith(DI));
  });
}

// D2
const NEEDS = {
  checks: 'validate',
  build: ['validate', 'checks'],
  deploy: ['validate', 'build'],
  rollback: 'validate',
  operate: 'validate',
};

test('D2: validate needs nothing', () => {
  assert.ok(!Object.hasOwn(job('validate'), 'needs'), 'validate has needs');
});

for (const [name, expected] of Object.entries(NEEDS)) {
  test(`D2: ${name} needs exactly ${JSON.stringify(expected)}, and so validate`, () => {
    const actual = job(name).needs;
    assert.deepEqual(actual, expected);
    assert.ok(needsOf(job(name)).includes('validate'));
  });
}

// D3
const SHAPES = {
  validate: { keys: ['environment', 'if', 'runs-on', 'steps', 'timeout-minutes'], timeout: 10 },
  build: {
    keys: ['environment', 'if', 'needs', 'outputs', 'permissions', 'runs-on', 'steps', 'timeout-minutes'],
    timeout: 30,
  },
  deploy: { keys: ['environment', 'if', 'needs', 'runs-on', 'steps', 'timeout-minutes'], timeout: 10 },
  rollback: { keys: ['environment', 'if', 'needs', 'permissions', 'runs-on', 'steps', 'timeout-minutes'], timeout: 10 },
  operate: { keys: ['environment', 'if', 'needs', 'runs-on', 'steps', 'timeout-minutes'], timeout: 10 },
};

for (const [name, { keys, timeout }] of Object.entries(SHAPES)) {
  test(`D3: ${name} has only its keys, runs on ubuntu-latest in production, for at most ${timeout} minutes (a number)`, () => {
    const J = job(name);
    assert.deepEqual(keysWithoutName(J), keys);
    assert.equal(J['runs-on'], 'ubuntu-latest');
    assert.equal(J.environment, 'production');
    assert.equal(typeof J['timeout-minutes'], 'number');
    assert.equal(J['timeout-minutes'], timeout);
  });
}

test('D3: checks only calls ci.yml after validate on deploy, with no name, with, secrets, permissions or environment', () => {
  assert.deepEqual(job('checks'), { needs: 'validate', if: DEPLOY_IF, uses: CI_CALL });
});

test("D3: build's permissions are push-build's: contents read, packages, id-token and attestations write", () => {
  assert.deepEqual(job('build').permissions, {
    contents: 'read',
    packages: 'write',
    'id-token': 'write',
    attestations: 'write',
  });
  assert.deepEqual(job('build').permissions, job('push-build').permissions);
});

test("D3: build's outputs are its build step's image and digest", () => {
  assert.deepEqual(job('build').outputs, {
    image: E('steps.build.outputs.image'),
    digest: E('steps.build.outputs.digest'),
  });
});

test("D3: rollback's permissions are exactly contents, packages and attestations read", () => {
  assert.deepEqual(job('rollback').permissions, { contents: 'read', packages: 'read', attestations: 'read' });
});

// D4
test('D4: permissions are set at the root, on push-build, build and rollback, and nowhere else', () => {
  const { W } = load();
  assert.deepEqual(pathsOfKey(W, 'permissions').sort(), [
    'jobs.build.permissions',
    'jobs.push-build.permissions',
    'jobs.rollback.permissions',
    'permissions',
  ]);
});

test('D4: write scopes are on the two build jobs only, and packages and attestations read on rollback only', () => {
  const { W } = load();
  const where = {};
  for (const path of pathsOfKey(W, 'permissions')) {
    const mapping = path.split('.').reduce((node, key) => node[key], W);
    for (const [scope, level] of Object.entries(mapping)) (where[`${scope}: ${level}`] ??= []).push(path);
  }
  const builds = ['jobs.build.permissions', 'jobs.push-build.permissions'];
  for (const grant of ['packages: write', 'id-token: write', 'attestations: write']) {
    assert.deepEqual((where[grant] ?? []).sort(), builds, grant);
  }
  for (const grant of ['packages: read', 'attestations: read']) {
    assert.deepEqual(where[grant] ?? [], ['jobs.rollback.permissions'], grant);
  }
});

// D5
const FORBIDDEN_STEP_KEYS = ['if', 'continue-on-error', 'shell', 'working-directory'];

for (const name of STEPPED) {
  test(`D5: ${name} first checks out with full history, then runs the validation, both unconditionally`, () => {
    const steps = job(name).steps;
    assert.ok(Array.isArray(steps) && steps.length >= 2, `${name} has fewer than two steps`);
    assert.deepEqual(withoutName(steps[0]), D_CHECKOUT);
    assert.deepEqual(withoutName(steps[1]), VALIDATE_STEP);
    for (const step of steps.slice(0, 2)) {
      for (const key of FORBIDDEN_STEP_KEYS) assert.ok(!Object.hasOwn(step, key), `${name} step has ${key}`);
    }
  });

  test(`D5: ${name}'s validation run is a single-line plain scalar`, () => {
    const { text } = load();
    const steps = parseDocument(text).getIn(['jobs', name, 'steps']);
    assert.ok(steps, `${name} has no steps`);
    const node = steps.items[1]?.get('run', true);
    assert.ok(node, `${name}'s second step has no run`);
    assert.equal(node.type, 'PLAIN');
    assert.equal(node.value, `node ${VALIDATE_PATH}`);
  });
}

test('D5: scripts/release-validate.mjs is named exactly 5 times, all as the validation runs', () => {
  const { text, W } = load();
  assert.equal(countOf(text, VALIDATE_PATH), 5);
  const runs = valuesOfKey(W, 'run').filter((run) => String(run).includes(VALIDATE_PATH));
  assert.deepEqual(runs, Array(5).fill(`node ${VALIDATE_PATH}`));
});

test('D5: no step of a dispatched job but the second has the id validate', () => {
  for (const name of STEPPED) {
    const ids = job(name).steps.map((s) => s.id);
    assert.equal(ids[1], 'validate', name);
    assert.equal(ids.filter((id) => id === 'validate').length, 1, name);
  }
});

// D6
test("D6: validate's steps are the checkout and the validation, nothing else", () => {
  assert.deepEqual(job('validate').steps.map(withoutName), [D_CHECKOUT, VALIDATE_STEP]);
});

// D7
const VERSION_BUILD_LINES = BUILD_LINES.map((line) =>
  line === 'tag="${image}:build-${COMMIT}"' ? 'tag="${image}:${VERSION}"' : line,
);

test("D7: build's steps are checkout, validate, login, build, attest, verify, summary, in order (no prune)", () => {
  assert.deepEqual(
    job('build').steps.map((s) => s.id),
    [undefined, 'validate', 'login', 'build', 'attest', 'verify', 'summary'],
  );
});

test("D7: each of build's steps has only its allowed keys", () => {
  const expected = [
    ['uses', 'with'],
    ['env', 'id', 'run'],
    ['env', 'id', 'run'],
    ['env', 'id', 'run'],
    ['id', 'uses', 'with'],
    ['env', 'id', 'run'],
    ['env', 'id', 'run'],
  ];
  const steps = job('build').steps;
  assert.equal(steps.length, expected.length);
  steps.forEach((step, index) => assert.deepEqual(keysWithoutName(step), expected[index], `keys of step ${index}`));
});

for (const id of ['login', 'attest', 'verify']) {
  test(`D7: build's ${id} step is push-build's ${id} step`, () => {
    assert.deepEqual(withoutName(stepOf('build', id)), withoutName(stepOf('push-build', id)));
  });
}

test("D7: build's build step's env is the owner, the commit, the version and the source URL", () => {
  assert.deepEqual(stepOf('build', 'build').env, {
    OWNER: E('github.repository_owner'),
    COMMIT: E('github.sha'),
    VERSION: E('github.ref_name'),
    SOURCE_URL: '${{ github.server_url }}/${{ github.repository }}',
  });
});

test("D7: build's build step tags the version, labels, pushes, reads the digest, guards it and outputs, in order", () => {
  assertLinesInOrder(runLines(stepOf('build', 'build')), VERSION_BUILD_LINES);
});

test('D7: between the guard\'s then and its exit 1 in build\'s build step, one line starts with echo "::error::', () => {
  const lines = runLines(stepOf('build', 'build'));
  const found = assertLinesInOrder(lines, VERSION_BUILD_LINES);
  const thenIndex = found[VERSION_BUILD_LINES.indexOf('if [[ ! "${digest}" =~ ^sha256:[0-9a-f]{64}$ ]]; then')];
  const exitIndex = found[VERSION_BUILD_LINES.indexOf('exit 1')];
  const between = lines.slice(thenIndex + 1, exitIndex);
  assert.equal(between.filter((line) => line.startsWith('echo "::error::')).length, 1, between.join('\n'));
});

test("D7: build's build step has one docker build and one docker push, no banned words, and no build- tag", () => {
  const step = stepOf('build', 'build');
  const lines = runLines(step);
  assert.equal(lines.filter((line) => line.startsWith('docker build ')).length, 1);
  assert.equal(lines.filter((line) => line.startsWith('docker push ')).length, 1);
  for (const banned of ['docker tag', 'buildx', '--cache', 'docker pull', 'crane', 'skopeo', 'manifest inspect']) {
    assert.ok(!step.run.includes(banned), `build run contains ${banned}`);
  }
  assert.deepEqual(
    lines.filter((line) => line.includes('build-')),
    [],
  );
});

test("D7: build's summary writes the image, the version tag and the digest", () => {
  assert.deepEqual(withoutName(stepOf('build', 'summary')), {
    id: 'summary',
    env: {
      IMAGE: E('steps.build.outputs.image'),
      DIGEST: E('steps.build.outputs.digest'),
      VERSION: E('github.ref_name'),
    },
    run: 'echo "Image: ${IMAGE}" >> "${GITHUB_STEP_SUMMARY}"\necho "Tag: ${VERSION}" >> "${GITHUB_STEP_SUMMARY}"\necho "Digest: ${DIGEST}" >> "${GITHUB_STEP_SUMMARY}"\n',
  });
});

// D8
for (const name of ['deploy', 'rollback', 'operate']) {
  test(`D8: ${name}'s steps are the checkout, the validation and the not-built placeholder, nothing else`, () => {
    assert.deepEqual(job(name).steps.map(withoutName), [D_CHECKOUT, VALIDATE_STEP, NOT_BUILT]);
  });
}

test('D8: the placeholder has no env, uses, if or continue-on-error, and its run is an error line and exit 1', () => {
  for (const name of ['deploy', 'rollback', 'operate']) {
    const step = stepOf(name, 'not-built');
    for (const key of ['env', 'uses', 'if', 'continue-on-error']) assert.ok(!Object.hasOwn(step, key), `${name}: ${key}`);
    assert.deepEqual(runLines(step), ['echo "::error::The steps of this mode are not built yet."', 'exit 1', '']);
  }
});

// D9
const EXPRESSION_AT = /^(concurrency\.group|jobs\.[^.]+\.outputs\.[^.]+|jobs\.[^.]+\.steps\.\d+\.(env|with)\.[^.]+)$/;
const INPUTS_AT = new RegExp(`^jobs\\.([^.]+\\.if|(${STEPPED.join('|')})\\.steps\\.1\\.env\\.INPUT_[^.]+)$`);

test('D9: every expression sits in concurrency.group, a job output, or a step env or with value', () => {
  const holding = [];
  walkPaths(load().W, (path, value) => {
    if (typeof value === 'string' && value.includes('${{')) holding.push(path);
  });
  assert.deepEqual(
    holding.filter((path) => !EXPRESSION_AT.test(path)),
    [],
  );
  // Not vacuous: the validation steps' expressions are among those found.
  for (const name of STEPPED) {
    for (const key of Object.keys(VALIDATE_STEP.env)) {
      assert.ok(holding.includes(`jobs.${name}.steps.1.env.${key}`), `no expression at jobs.${name}.steps.1.env.${key}`);
    }
  }
});

test("D9: inputs. is read only in a job's if and in the INPUT_ env of each validation step", () => {
  const holding = [];
  walkPaths(load().W, (path, value) => {
    if (typeof value === 'string' && value.includes('inputs.')) holding.push(path);
  });
  assert.deepEqual(
    holding.filter((path) => !INPUTS_AT.test(path)),
    [],
  );
  for (const name of STEPPED) {
    for (const key of Object.keys(VALIDATE_STEP.env).filter((k) => k.startsWith('INPUT_'))) {
      assert.ok(holding.includes(`jobs.${name}.steps.1.env.${key}`), `jobs.${name}.steps.1.env.${key} does not read inputs.`);
    }
  }
});

// D10
test('D10: vars. appears exactly 5 times, always as vars.RELEASE_ACTORS', () => {
  const { text } = load();
  assert.equal((text.match(/vars\./g) ?? []).length, 5);
  assert.deepEqual(text.match(/vars\.[A-Za-z0-9_]*/g), Array(5).fill('vars.RELEASE_ACTORS'));
  for (const name of STEPPED) assert.equal(stepOf(name, 'validate').env.RELEASE_ACTORS, E('vars.RELEASE_ACTORS'));
});

// D11
test('D11: no secrets. in the text and no secrets key at any depth, not even on the checks call', () => {
  const { text, W } = load();
  job('checks');
  assert.doesNotMatch(text, /secrets\./);
  assert.deepEqual(pathsOfKey(W, 'secrets'), []);
});

// D12
test('D12: no status function in the text and no continue-on-error at any depth', () => {
  const { text, W } = load();
  for (const name of DISPATCHED) job(name);
  assert.doesNotMatch(text, /\b(always|failure|cancelled|success)\s*\(/);
  assert.deepEqual(pathsOfKey(W, 'continue-on-error'), []);
});

// D13
test('D13: the file is one document without errors, and the workflows check passes with release.yml holding environments', async () => {
  const { text, W } = load();
  const docs = parseAllDocuments(text);
  assert.equal(docs.length, 1);
  assert.deepEqual(docs[0].errors, []);
  assert.ok(valuesOfKey(W, 'environment').length > 0, 'release.yml holds no environment key');
  assert.deepEqual(await checkWorkflows(join(repoRoot, '.github', 'workflows')), []);
});
