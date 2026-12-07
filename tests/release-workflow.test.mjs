import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, parseAllDocuments, parseDocument } from 'yaml';

// Tests for TASK-23.4's Task Contract: .github/workflows/release.yml, a push to a
// Batch Branch builds a checked, attested, self-verified build-SHA image.
// One test (or more) per clause C1 to C14, so that a later Task that changes a
// clause changes only that clause's tests and the constants just below.
// TASK-23.5's Task Contract amends C7 and C14e (its clause W2) and adds clause W1:
// the push build's last step, prune, runs scripts/prune-build-images.mjs.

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

// C2
test('C2: the only trigger is push to batch/** with no path filter', () => {
  assert.deepEqual(load().W.on, { push: { branches: ['batch/**'] } });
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

// C5
test('C5: the jobs are exactly push-checks then push-build', () => {
  assert.deepEqual(Object.keys(load().W.jobs), ['push-checks', 'push-build']);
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

test('C12: the gh attestation verify line appears exactly once in the file', () => {
  const matches = load()
    .text.split('\n')
    .filter((line) => line.trim() === VERIFY_LINE);
  assert.equal(matches.length, 1);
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
test('C14a: no environment key at any depth, and no always()', () => {
  const { text, W } = load();
  assert.deepEqual(valuesOfKey(W, 'environment'), []);
  assert.ok(!text.includes('always()'));
});

test('C14b: the uses values are exactly ci.yml, the checkout and the attest action', () => {
  const uses = new Set(valuesOfKey(load().W, 'uses'));
  assert.deepEqual(uses, new Set([CI_CALL, CHECKOUT.uses, ATTEST_USES]));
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

test('C14e (W2): github.token appears exactly three times, in the GH_TOKEN of login, verify and prune', () => {
  const { text } = load();
  assert.equal(countOf(text, 'github.token'), 3);
  assert.equal(stepById('login').env.GH_TOKEN, E('github.token'));
  assert.equal(stepById('verify').env.GH_TOKEN, E('github.token'));
  assert.equal(stepById('prune').env.GH_TOKEN, E('github.token'));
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

test('W1: only push-build runs the prune, and push-build runs on push only', () => {
  const { W } = load();
  assert.deepEqual(Object.keys(W.jobs), ['push-checks', 'push-build']);
  assert.equal(W.jobs['push-build'].if, PUSH_IF);
  const runs = valuesOfKey(W, 'run').filter((run) => String(run).includes(PRUNE_PATH));
  assert.deepEqual(runs, [`node ${PRUNE_PATH}`]);
  assert.equal(buildJob().steps.filter((s) => s.id === 'prune').length, 1);
});

test('W1: with the prune step, the file still parses through yaml as one document without errors', () => {
  const { text } = load();
  const docs = parseAllDocuments(text);
  assert.equal(docs.length, 1);
  assert.deepEqual(docs[0].errors, []);
  assert.ok(buildJob().steps.some((s) => s.id === 'prune'), 'no prune step');
});
