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
// TASK-24.4's Task Contract amends C5, C14a, C14b, C14d, C14e, D1, D2, D3, D5, D8, D9, D10 and D11, and
// adds clauses S1 to S11: the deploy job runs the deploy script, the smoke step and the summary, and a
// new smoke job runs the smoke step and the summary.
// TASK-24.5's Task Contract amends C14e, D3, D8, D9 (S8), S2, S6, S7, S9, S10 and S11, and adds clauses
// R1 to R8: the rollback job runs the precheck, the GHCR sign-in, the rollback script, the smoke step
// and the summary.
// TASK-24.6's Task Contract amends C5, C14a, C14b, C14e, D1, D2, D3, D5, D10, S7 and S11, and, through their
// constants only, W1, D9, D11 and S1, and adds clauses U1 to U5: a pause job of its own runs the pause script;
// operate keeps only restart and logs.
// TASK-24.7's Task Contract amends C5, C14a, C14b, C14e, D1, D2, D3, D5, D10, S7 and S11, and, through their
// constants only, W1, D9, D11 and S1, and adds clauses V1 to V5: a restart job of its own runs the restart script;
// operate keeps only logs.
// TASK-24.8's Task Contract amends C5, C14a, C14e, D1, D2, D3, D8, D9, S2, S7 and S11, removes V5, and, through
// their constants only, W1, D5, D10, D11, D12 and S1, and adds clauses L1 to L4: a logs job of its own runs the
// log watch; operate and its placeholder are removed.
// TASK-67.5's Task Contract amends S4, S5, S6 and R4: the smoke step gets a seventh name, SMOKE_RUN_ATTEMPT.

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
const BUILD_PERMISSIONS = {
  contents: 'read',
  packages: 'write',
  'id-token': 'write',
  attestations: 'write',
};
// Words a build step's run must not hold: no retagging, buildx or cache, pull, or registry lookup (T1).
const BUILD_BANNED = ['docker tag', 'buildx', '--cache', 'docker pull', 'crane', 'skopeo', 'manifest inspect'];
const VERIFY_LINE =
  'gh attestation verify "oci://${IMAGE}@${DIGEST}" --repo "${GITHUB_REPOSITORY}" --signer-workflow "${GITHUB_REPOSITORY}/.github/workflows/release.yml" --source-ref "${SOURCE_REF}" --source-digest "${SOURCE_DIGEST}"';

// TASK-23.6: the dispatched jobs and their shared first steps.
const DI = "github.event_name == 'workflow_dispatch'";
const DEPLOY_IF = `${DI} && inputs.mode == 'deploy'`;
const ROLLBACK_IF = `${DI} && inputs.mode == 'rollback'`;
// TASK-24.4: a smoke job of its own; operate loses smoke.
const SMOKE_IF = `${DI} && inputs.mode == 'smoke'`;
// TASK-24.6 (U1): a pause job of its own; operate keeps only restart and logs.
const PAUSE_IF = `${DI} && inputs.mode == 'pause'`;
// TASK-24.7 (V1, V5): a restart job of its own; operate keeps only logs.
const RESTART_IF = `${DI} && inputs.mode == 'restart'`;
// TASK-24.8 (L1): a logs job of its own; operate is removed.
const LOGS_IF = `${DI} && inputs.mode == 'logs'`;
const JOBS = ['push-checks', 'push-build', 'validate', 'checks', 'build', 'deploy', 'smoke', 'rollback', 'pause', 'restart', 'logs'];
const PUSH_JOBS = ['push-checks', 'push-build'];
const DISPATCHED = ['validate', 'checks', 'build', 'deploy', 'smoke', 'rollback', 'pause', 'restart', 'logs'];
const STEPPED = DISPATCHED.filter((job) => job !== 'checks');
const VALIDATE_PATH = 'scripts/release-validate.mjs';
const D_CHECKOUT = {
  uses: CHECKOUT.uses,
  with: { ...CHECKOUT.with, 'fetch-depth': 0 },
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

// TASK-24.4 (S4, S5): the steps after the validation in the deploy and smoke jobs, without their names.
const DEPLOY_SCRIPT = 'scripts/northflank-deploy.mjs';
const SMOKE_SCRIPT = 'shared/scripts/smoke-live.mjs';
const STARTED_STEP = {
  id: 'started',
  run: 'set -euo pipefail\nat="$(date -u +%Y-%m-%dT%H:%M:%SZ)"\necho "Started at ${at}"\necho "at=${at}" >> "${GITHUB_OUTPUT}"\n',
};
const PRECHECK_STEP = {
  id: 'precheck',
  env: { SMOKE_CHECKS: E('inputs.checks'), SMOKE_TOKEN_SET: E("secrets.SMOKE_MCP_TOKEN != ''") },
  run: `node ${DEPLOY_SCRIPT} smoke-precheck`,
};
const DEPLOY_STEP = {
  id: 'deploy',
  env: {
    NORTHFLANK_API_TOKEN: E('secrets.NORTHFLANK_API_TOKEN'),
    NORTHFLANK_PROJECT_ID: E('secrets.NORTHFLANK_PROJECT_ID'),
    NORTHFLANK_SERVICE_ID: E('secrets.NORTHFLANK_SERVICE_ID'),
    NORTHFLANK_JOB_ID: E('secrets.NORTHFLANK_JOB_ID'),
    DEPLOY_IMAGE: E('needs.build.outputs.image'),
    DEPLOY_DIGEST: E('needs.build.outputs.digest'),
  },
  run: `set -euo pipefail\nnode ${DEPLOY_SCRIPT} deploy | tee "\${RUNNER_TEMP}/deploy-output.txt"\n`,
};
const SMOKE_ENV_NAMES = ['SMOKE_ORIGIN', 'SMOKE_MCP_TOKEN', 'SMOKE_CHECKS', 'SMOKE_PERSIST_FROM', 'SMOKE_VERSION', 'SMOKE_RUN_ID', 'SMOKE_RUN_ATTEMPT'];
const SMOKE_NODE_LINE = `node ${SMOKE_SCRIPT} | tee "\${RUNNER_TEMP}/smoke-output.txt"`;
const SMOKE_STEP = {
  id: 'smoke',
  env: {
    SMOKE_ORIGIN: E('secrets.SERVICE_PUBLIC_ORIGIN'),
    SMOKE_MCP_TOKEN: E('secrets.SMOKE_MCP_TOKEN'),
    SMOKE_CHECKS: E('inputs.checks'),
    SMOKE_PERSIST_FROM: E('inputs.persist_from'),
    SMOKE_VERSION: E('github.ref_name'),
    SMOKE_RUN_ID: E('github.run_id'),
    SMOKE_RUN_ATTEMPT: E('github.run_attempt'),
  },
  run: `set +e\n${SMOKE_NODE_LINE}\nstatus="\${PIPESTATUS[0]}"\necho "exit=\${status}" >> "\${GITHUB_OUTPUT}"\nexit 0\n`,
};
const DEPLOY_SUMMARY_STEP = {
  id: 'summary',
  env: {
    SUMMARY_MODE: 'deploy',
    SUMMARY_VERSION: E('github.ref_name'),
    SUMMARY_STARTED_AT: E('steps.started.outputs.at'),
    SUMMARY_DEPLOY_OUTPUT: '${{ runner.temp }}/deploy-output.txt',
    SUMMARY_CHECKS: E('inputs.checks'),
    SUMMARY_SMOKE_EXIT: E('steps.smoke.outputs.exit'),
    SUMMARY_SMOKE_OUTPUT: '${{ runner.temp }}/smoke-output.txt',
  },
  run: `node ${DEPLOY_SCRIPT} summary`,
};
const SMOKE_SUMMARY_STEP = {
  id: 'summary',
  env: {
    SUMMARY_MODE: 'smoke',
    SUMMARY_VERSION: E('github.ref_name'),
    SUMMARY_STARTED_AT: E('steps.started.outputs.at'),
    SUMMARY_CHECKS: E('inputs.checks'),
    SUMMARY_SMOKE_EXIT: E('steps.smoke.outputs.exit'),
    SUMMARY_SMOKE_OUTPUT: '${{ runner.temp }}/smoke-output.txt',
  },
  run: `node ${DEPLOY_SCRIPT} summary`,
};

// TASK-24.5 (R4): the rollback job's steps after the validation, without their names. Its started step
// is STARTED_STEP and its login step is the build jobs' login step.
const ROLLBACK_PRECHECK_STEP = {
  id: 'precheck',
  env: { SMOKE_CHECKS: 'full', SMOKE_TOKEN_SET: E("secrets.SMOKE_MCP_TOKEN != ''") },
  run: `node ${DEPLOY_SCRIPT} smoke-precheck`,
};
const ROLLBACK_STEP = {
  id: 'rollback',
  env: {
    NORTHFLANK_API_TOKEN: E('secrets.NORTHFLANK_API_TOKEN'),
    NORTHFLANK_PROJECT_ID: E('secrets.NORTHFLANK_PROJECT_ID'),
    NORTHFLANK_SERVICE_ID: E('secrets.NORTHFLANK_SERVICE_ID'),
    NORTHFLANK_JOB_ID: E('secrets.NORTHFLANK_JOB_ID'),
    ROLLBACK_REPOSITORY: E('github.repository'),
    ROLLBACK_VERSION: E('github.ref_name'),
    ROLLBACK_COMMIT: E('github.sha'),
    GH_TOKEN: E('github.token'),
  },
  run: `set -euo pipefail\nnode ${DEPLOY_SCRIPT} rollback | tee "\${RUNNER_TEMP}/rollback-output.txt"\n`,
};
const ROLLBACK_SMOKE_STEP = {
  id: 'smoke',
  env: {
    SMOKE_ORIGIN: E('secrets.SERVICE_PUBLIC_ORIGIN'),
    SMOKE_MCP_TOKEN: E('secrets.SMOKE_MCP_TOKEN'),
    SMOKE_CHECKS: 'full',
    SMOKE_PERSIST_FROM: E('github.ref_name'),
    SMOKE_VERSION: E('github.ref_name'),
    SMOKE_RUN_ID: E('github.run_id'),
    SMOKE_RUN_ATTEMPT: E('github.run_attempt'),
  },
  run: SMOKE_STEP.run,
};
const ROLLBACK_SUMMARY_STEP = {
  id: 'summary',
  env: {
    SUMMARY_MODE: 'rollback',
    SUMMARY_VERSION: E('github.ref_name'),
    SUMMARY_ROLLED_BACK_FROM: E('inputs.rolled_back_from'),
    SUMMARY_STARTED_AT: E('steps.started.outputs.at'),
    SUMMARY_DEPLOY_OUTPUT: '${{ runner.temp }}/rollback-output.txt',
    SUMMARY_CHECKS: 'full',
    SUMMARY_SMOKE_EXIT: E('steps.smoke.outputs.exit'),
    SUMMARY_SMOKE_OUTPUT: '${{ runner.temp }}/smoke-output.txt',
  },
  run: `node ${DEPLOY_SCRIPT} summary`,
};

// TASK-24.6 (U2): the pause job's pause step, without its name, and the pause job's step ids.
const PAUSE_STEP = {
  id: 'pause',
  env: {
    NORTHFLANK_API_TOKEN: E('secrets.NORTHFLANK_API_TOKEN'),
    NORTHFLANK_PROJECT_ID: E('secrets.NORTHFLANK_PROJECT_ID'),
    NORTHFLANK_SERVICE_ID: E('secrets.NORTHFLANK_SERVICE_ID'),
    SERVICE_PUBLIC_ORIGIN: E('secrets.SERVICE_PUBLIC_ORIGIN'),
  },
  run: `node ${DEPLOY_SCRIPT} pause`,
};
const PAUSE_IDS = [undefined, 'validate', 'pause'];

// TASK-24.7 (V2): the restart job's restart step, without its name, and the restart job's step ids.
const RESTART_STEP = {
  id: 'restart',
  env: {
    NORTHFLANK_API_TOKEN: E('secrets.NORTHFLANK_API_TOKEN'),
    NORTHFLANK_PROJECT_ID: E('secrets.NORTHFLANK_PROJECT_ID'),
    NORTHFLANK_SERVICE_ID: E('secrets.NORTHFLANK_SERVICE_ID'),
    SERVICE_PUBLIC_ORIGIN: E('secrets.SERVICE_PUBLIC_ORIGIN'),
  },
  run: `node ${DEPLOY_SCRIPT} restart`,
};
const RESTART_IDS = [undefined, 'validate', 'restart'];

// TASK-24.8 (L2): the logs job's logs step, without its name, and the logs job's step ids.
const LOGS_STEP = {
  id: 'logs',
  env: {
    NORTHFLANK_API_TOKEN: E('secrets.NORTHFLANK_API_TOKEN'),
    NORTHFLANK_PROJECT_ID: E('secrets.NORTHFLANK_PROJECT_ID'),
    NORTHFLANK_SERVICE_ID: E('secrets.NORTHFLANK_SERVICE_ID'),
    LOGS_SINCE: E('inputs.since'),
  },
  run: `node ${DEPLOY_SCRIPT} logs`,
};
const LOGS_IDS = [undefined, 'validate', 'logs'];

// S7, as TASK-24.5's R7 and TASK-24.6's U4 amend it: every value in the file that holds secrets., by its path.
const SECRET_AT = {
  'jobs.deploy.steps.3.env.SMOKE_TOKEN_SET': E("secrets.SMOKE_MCP_TOKEN != ''"),
  'jobs.deploy.steps.4.env.NORTHFLANK_API_TOKEN': E('secrets.NORTHFLANK_API_TOKEN'),
  'jobs.deploy.steps.4.env.NORTHFLANK_PROJECT_ID': E('secrets.NORTHFLANK_PROJECT_ID'),
  'jobs.deploy.steps.4.env.NORTHFLANK_SERVICE_ID': E('secrets.NORTHFLANK_SERVICE_ID'),
  'jobs.deploy.steps.4.env.NORTHFLANK_JOB_ID': E('secrets.NORTHFLANK_JOB_ID'),
  'jobs.deploy.steps.5.env.SMOKE_ORIGIN': E('secrets.SERVICE_PUBLIC_ORIGIN'),
  'jobs.deploy.steps.5.env.SMOKE_MCP_TOKEN': E('secrets.SMOKE_MCP_TOKEN'),
  'jobs.smoke.steps.3.env.SMOKE_TOKEN_SET': E("secrets.SMOKE_MCP_TOKEN != ''"),
  'jobs.smoke.steps.4.env.SMOKE_ORIGIN': E('secrets.SERVICE_PUBLIC_ORIGIN'),
  'jobs.smoke.steps.4.env.SMOKE_MCP_TOKEN': E('secrets.SMOKE_MCP_TOKEN'),
  'jobs.rollback.steps.3.env.SMOKE_TOKEN_SET': E("secrets.SMOKE_MCP_TOKEN != ''"),
  'jobs.rollback.steps.5.env.NORTHFLANK_API_TOKEN': E('secrets.NORTHFLANK_API_TOKEN'),
  'jobs.rollback.steps.5.env.NORTHFLANK_PROJECT_ID': E('secrets.NORTHFLANK_PROJECT_ID'),
  'jobs.rollback.steps.5.env.NORTHFLANK_SERVICE_ID': E('secrets.NORTHFLANK_SERVICE_ID'),
  'jobs.rollback.steps.5.env.NORTHFLANK_JOB_ID': E('secrets.NORTHFLANK_JOB_ID'),
  'jobs.rollback.steps.6.env.SMOKE_ORIGIN': E('secrets.SERVICE_PUBLIC_ORIGIN'),
  'jobs.rollback.steps.6.env.SMOKE_MCP_TOKEN': E('secrets.SMOKE_MCP_TOKEN'),
  // TASK-24.6 (U4): the pause step's four.
  'jobs.pause.steps.2.env.NORTHFLANK_API_TOKEN': E('secrets.NORTHFLANK_API_TOKEN'),
  'jobs.pause.steps.2.env.NORTHFLANK_PROJECT_ID': E('secrets.NORTHFLANK_PROJECT_ID'),
  'jobs.pause.steps.2.env.NORTHFLANK_SERVICE_ID': E('secrets.NORTHFLANK_SERVICE_ID'),
  'jobs.pause.steps.2.env.SERVICE_PUBLIC_ORIGIN': E('secrets.SERVICE_PUBLIC_ORIGIN'),
  // TASK-24.7 (V4): the restart step's four.
  'jobs.restart.steps.2.env.NORTHFLANK_API_TOKEN': E('secrets.NORTHFLANK_API_TOKEN'),
  'jobs.restart.steps.2.env.NORTHFLANK_PROJECT_ID': E('secrets.NORTHFLANK_PROJECT_ID'),
  'jobs.restart.steps.2.env.NORTHFLANK_SERVICE_ID': E('secrets.NORTHFLANK_SERVICE_ID'),
  'jobs.restart.steps.2.env.SERVICE_PUBLIC_ORIGIN': E('secrets.SERVICE_PUBLIC_ORIGIN'),
  // TASK-24.8 (L4): the logs step's three.
  'jobs.logs.steps.2.env.NORTHFLANK_API_TOKEN': E('secrets.NORTHFLANK_API_TOKEN'),
  'jobs.logs.steps.2.env.NORTHFLANK_PROJECT_ID': E('secrets.NORTHFLANK_PROJECT_ID'),
  'jobs.logs.steps.2.env.NORTHFLANK_SERVICE_ID': E('secrets.NORTHFLANK_SERVICE_ID'),
};

// S8, as TASK-24.5's R7 amends it: the env values, besides the validation steps' INPUT_ env, that read inputs., by their path.
const INPUT_AT = {
  'jobs.deploy.steps.3.env.SMOKE_CHECKS': E('inputs.checks'),
  'jobs.deploy.steps.5.env.SMOKE_CHECKS': E('inputs.checks'),
  'jobs.deploy.steps.5.env.SMOKE_PERSIST_FROM': E('inputs.persist_from'),
  'jobs.deploy.steps.6.env.SUMMARY_CHECKS': E('inputs.checks'),
  'jobs.smoke.steps.3.env.SMOKE_CHECKS': E('inputs.checks'),
  'jobs.smoke.steps.4.env.SMOKE_CHECKS': E('inputs.checks'),
  'jobs.smoke.steps.4.env.SMOKE_PERSIST_FROM': E('inputs.persist_from'),
  'jobs.smoke.steps.5.env.SUMMARY_CHECKS': E('inputs.checks'),
  'jobs.rollback.steps.7.env.SUMMARY_ROLLED_BACK_FROM': E('inputs.rolled_back_from'),
  // TASK-24.8 (L4): the logs step's since.
  'jobs.logs.steps.2.env.LOGS_SINCE': E('inputs.since'),
};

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

// The push build job, the subject of clauses C6 to C13 and W1.
const buildJob = () => job('push-build');
const stepById = (id) => stepOf('push-build', id);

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

// Asserts that, of the build lines `expected` found in order in `lines`, exactly one line between
// the digest guard's then and its exit 1 starts with echo "::error::.
const assertOneErrorLineInGuard = (lines, expected) => {
  const found = assertLinesInOrder(lines, expected);
  const thenIndex = found[expected.indexOf('if [[ ! "${digest}" =~ ^sha256:[0-9a-f]{64}$ ]]; then')];
  const exitIndex = found[expected.indexOf('exit 1')];
  const between = lines.slice(thenIndex + 1, exitIndex);
  assert.equal(between.filter((line) => line.startsWith('echo "::error::')).length, 1, between.join('\n'));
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

// Calls visit(path, value, key) for every value below the root at every depth, `key` being the
// mapping key (a string) or sequence index (a number) that holds it, and `path` the keys and
// indexes that lead to it, joined with dots (e.g. jobs.build.steps.1.env.X).
const walkPaths = (node, visit, path = []) => {
  const entries = Array.isArray(node)
    ? node.map((item, index) => [index, item])
    : node !== null && typeof node === 'object'
      ? Object.entries(node)
      : [];
  for (const [key, value] of entries) {
    const here = [...path, key];
    visit(here.join('.'), value, key);
    walkPaths(value, visit, here);
  }
};

// The values of every mapping key named `wanted`, at every depth.
const valuesOfKey = (root, wanted) => {
  const values = [];
  walkPaths(root, (path, value, key) => {
    if (key === wanted) values.push(value);
  });
  return values;
};

// The dotted paths of every mapping key named `wanted`, at every depth.
const pathsOfKey = (root, wanted) => {
  const paths = [];
  walkPaths(root, (path, value, key) => {
    if (key === wanted) paths.push(path);
  });
  return paths;
};

const countOf = (haystack, needle) => haystack.split(needle).length - 1;

// The paths and values of every string value that holds `needle`, at every depth.
const stringsHolding = (root, needle) => {
  const found = {};
  walkPaths(root, (path, value) => {
    if (typeof value === 'string' && value.includes(needle)) found[path] = value;
  });
  return found;
};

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

// C5, as TASK-23.6, TASK-24.4, TASK-24.6 and TASK-24.7 (V1) amend it
// TASK-24.8 (L1): logs takes operate's place.
test('C5: the jobs are exactly push-checks, push-build, validate, checks, build, deploy, smoke, rollback, pause, restart, logs, in order', () => {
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
  assert.deepEqual(buildJob().permissions, BUILD_PERMISSIONS);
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
  assertOneErrorLineInGuard(runLines(stepById('build')), BUILD_LINES);
});

test('C10: build has exactly one docker build and one docker push line', () => {
  const lines = runLines(stepById('build'));
  assert.equal(lines.filter((line) => line.startsWith('docker build ')).length, 1);
  assert.equal(lines.filter((line) => line.startsWith('docker push ')).length, 1);
});

test('C10: build does not tag, use buildx or caches, pull, or look the tag up (T1)', () => {
  const run = stepById('build').run;
  for (const banned of BUILD_BANNED) {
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
// Amended by TASK-24.7 (V4): the restart job adds one.
// Amended by TASK-24.8 (L1, L4): logs takes operate's place.
test('C14a (24.8): the environment values are eight times production, on validate, build, deploy, smoke, rollback, pause, restart, logs only', () => {
  const { text, W } = load();
  assert.deepEqual(valuesOfKey(W, 'environment'), Array(8).fill('production'));
  assert.deepEqual(
    Object.keys(W.jobs).filter((name) => Object.hasOwn(W.jobs[name], 'environment')),
    ['validate', 'build', 'deploy', 'smoke', 'rollback', 'pause', 'restart', 'logs'],
  );
  assert.deepEqual(pathsOfKey(W, 'environment'), [
    'jobs.validate.environment',
    'jobs.build.environment',
    'jobs.deploy.environment',
    'jobs.smoke.environment',
    'jobs.rollback.environment',
    'jobs.pause.environment',
    'jobs.restart.environment',
    'jobs.logs.environment',
  ]);
  assert.ok(!text.includes('always()'));
});

test('C14b: the uses values are exactly ci.yml, the checkout and the attest action', () => {
  const uses = new Set(valuesOfKey(load().W, 'uses'));
  assert.deepEqual(uses, new Set([CI_CALL, CHECKOUT.uses, ATTEST_USES]));
});

// Amended by TASK-24.7 (V4): the restart job's checkout adds one.
test('C14b (24.7): ci.yml is called twice, the checkout used 9 times and the attest action twice', () => {
  const counts = {};
  for (const value of valuesOfKey(load().W, 'uses')) counts[value] = (counts[value] ?? 0) + 1;
  assert.deepEqual(counts, { [CI_CALL]: 2, [CHECKOUT.uses]: 9, [ATTEST_USES]: 2 });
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

// Amended by TASK-24.4: secrets. is no longer absent; S7's tests say where it may be.
test('C14d (24.4): no OpenRouter and no imported caches anywhere in the text (T7); secrets only as S7 says', () => {
  const { text } = load();
  assert.doesNotMatch(text, /openrouter/i);
  assert.doesNotMatch(text, /cache-(from|to)|actions\/cache|type=(gha|registry)/);
});

test('C14c (W2): the prune step exists and its run holds no expression', () => {
  const run = stepById('prune').run;
  assert.equal(typeof run, 'string');
  assert.ok(!run.includes('${{'), `prune run holds \${{: ${run}`);
});

// Amended by TASK-24.5 (R7): rollback's sign-in and rollback step take the run's token too.
test("C14e (24.5): github.token appears exactly seven times, in the GH_TOKEN of the login of both build jobs and of rollback, of both build jobs' verify, of prune, and of rollback's rollback step", () => {
  const { text } = load();
  assert.equal(countOf(text, 'github.token'), 7);
  for (const [name, id] of [
    ['push-build', 'login'],
    ['push-build', 'verify'],
    ['push-build', 'prune'],
    ['build', 'login'],
    ['build', 'verify'],
    ['rollback', 'login'],
    ['rollback', 'rollback'],
  ]) {
    assert.equal(stepOf(name, id).env?.GH_TOKEN, E('github.token'), `${name} ${id}`);
  }
});

// Amended by TASK-24.4: besides GH_TOKEN and id-token, the Northflank token, the smoke token and the
// precheck's boolean are allowed, each only at its own paths.
const TOKEN_KEYS_AT = [
  'jobs.deploy.steps.3.env.SMOKE_TOKEN_SET',
  'jobs.deploy.steps.4.env.NORTHFLANK_API_TOKEN',
  'jobs.deploy.steps.5.env.SMOKE_MCP_TOKEN',
  'jobs.smoke.steps.3.env.SMOKE_TOKEN_SET',
  'jobs.smoke.steps.4.env.SMOKE_MCP_TOKEN',
  // TASK-24.5 (R7): the rollback job's three.
  'jobs.rollback.steps.3.env.SMOKE_TOKEN_SET',
  'jobs.rollback.steps.5.env.NORTHFLANK_API_TOKEN',
  'jobs.rollback.steps.6.env.SMOKE_MCP_TOKEN',
  // TASK-24.6 (U4): the pause step's Northflank token.
  'jobs.pause.steps.2.env.NORTHFLANK_API_TOKEN',
  // TASK-24.7 (V4): the restart step's Northflank token.
  'jobs.restart.steps.2.env.NORTHFLANK_API_TOKEN',
  // TASK-24.8 (L4): the logs step's Northflank token.
  'jobs.logs.steps.2.env.NORTHFLANK_API_TOKEN',
];

test('C14e (24.8): no other token is used (no GITHUB_TOKEN, github-token input or runtime token); the Northflank and smoke tokens only where S4, S5, R4, U2, V2 and L2 put them', () => {
  const { text, W } = load();
  assert.doesNotMatch(text, /GITHUB_TOKEN|github-token|ACTIONS_RUNTIME_TOKEN|ACTIONS_ID_TOKEN_REQUEST_TOKEN/);
  const tokenPaths = [];
  walkPaths(W, (path, value, key) => {
    if (typeof key === 'string' && /token/i.test(key) && key !== 'GH_TOKEN' && key !== 'id-token') tokenPaths.push(path);
  });
  assert.deepEqual(tokenPaths.sort(), [...TOKEN_KEYS_AT].sort());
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
  smoke: SMOKE_IF,
  rollback: ROLLBACK_IF,
  pause: PAUSE_IF,
  // TASK-24.7 (V1): restart's own if; operate's is now logs only.
  restart: RESTART_IF,
  // TASK-24.8 (L1): logs's own if; operate is removed.
  logs: LOGS_IF,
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
  smoke: 'validate',
  rollback: 'validate',
  pause: 'validate',
  // TASK-24.7 (V1).
  restart: 'validate',
  // TASK-24.8 (L1).
  logs: 'validate',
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
  deploy: { keys: ['environment', 'if', 'needs', 'runs-on', 'steps', 'timeout-minutes'], timeout: 40 },
  smoke: { keys: ['environment', 'if', 'needs', 'runs-on', 'steps', 'timeout-minutes'], timeout: 15 },
  // TASK-24.5 (R1, R3): rollback's limit is 35 minutes; its keys are unchanged.
  rollback: { keys: ['environment', 'if', 'needs', 'permissions', 'runs-on', 'steps', 'timeout-minutes'], timeout: 35 },
  // TASK-24.6 (U1, U3): pause has operate's shape.
  pause: { keys: ['environment', 'if', 'needs', 'runs-on', 'steps', 'timeout-minutes'], timeout: 10 },
  // TASK-24.7 (V1, V3): restart has pause's keys and a 15-minute limit.
  restart: { keys: ['environment', 'if', 'needs', 'runs-on', 'steps', 'timeout-minutes'], timeout: 15 },
  // TASK-24.8 (L1, L3): logs has restart's keys and a 30-minute limit; operate is removed.
  logs: { keys: ['environment', 'if', 'needs', 'runs-on', 'steps', 'timeout-minutes'], timeout: 30 },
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
  assert.deepEqual(job('build').permissions, BUILD_PERMISSIONS);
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

// Amended by TASK-24.7 (V4): the restart job's validation adds one.
test('D5 (24.7): scripts/release-validate.mjs is named exactly 8 times, all as the validation runs', () => {
  const { text, W } = load();
  assert.equal(countOf(text, VALIDATE_PATH), 8);
  const runs = valuesOfKey(W, 'run').filter((run) => String(run).includes(VALIDATE_PATH));
  assert.deepEqual(runs, Array(8).fill(`node ${VALIDATE_PATH}`));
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
  assertOneErrorLineInGuard(runLines(stepOf('build', 'build')), VERSION_BUILD_LINES);
});

test("D7: build's build step has one docker build and one docker push, no banned words, and no build- tag", () => {
  const step = stepOf('build', 'build');
  const lines = runLines(step);
  assert.equal(lines.filter((line) => line.startsWith('docker build ')).length, 1);
  assert.equal(lines.filter((line) => line.startsWith('docker push ')).length, 1);
  for (const banned of BUILD_BANNED) {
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

// D8, as TASK-24.4 amends it: the deploy job's steps are S4's, and smoke never had a placeholder.
// As TASK-24.5 amends it: the rollback job's steps are R4's, so only operate keeps the placeholder.
// As TASK-24.8 amends it (L1): operate and its placeholder are removed, so no job keeps one.
test('D8 (24.8): no job keeps the not-built placeholder, and no job is named operate', () => {
  // Not vacuous before TASK-24.8: the logs job must exist.
  job('logs');
  const { text, W } = load();
  assert.ok(!Object.hasOwn(W.jobs, 'operate'), 'a job is named operate');
  for (const [name, J] of Object.entries(W.jobs)) {
    for (const step of J.steps ?? []) assert.notEqual(step.id, 'not-built', `${name} keeps the not-built placeholder`);
  }
  assert.ok(!text.includes('not built yet'), 'the text holds "not built yet"');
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

// Amended by TASK-24.4 (S8): the eight env values of INPUT_AT read inputs. too, each exactly.
// Amended by TASK-24.5 (R7): and the rollback summary's SUMMARY_ROLLED_BACK_FROM, the ninth.
// Amended by TASK-24.8 (L4): and the logs step's LOGS_SINCE, the tenth.
test("D9 (24.8): inputs. is read only in a job's if, in the INPUT_ env of each validation step, and in the ten env values of S8, R7 and L4", () => {
  const holding = stringsHolding(load().W, 'inputs.');
  assert.deepEqual(
    Object.keys(holding).filter((path) => !INPUTS_AT.test(path) && !Object.hasOwn(INPUT_AT, path)),
    [],
  );
  for (const name of STEPPED) {
    for (const key of Object.keys(VALIDATE_STEP.env).filter((k) => k.startsWith('INPUT_'))) {
      assert.ok(Object.hasOwn(holding, `jobs.${name}.steps.1.env.${key}`), `jobs.${name}.steps.1.env.${key} does not read inputs.`);
    }
  }
  for (const [path, value] of Object.entries(INPUT_AT)) {
    assert.ok(Object.hasOwn(holding, path), `no inputs. at ${path}`);
    assert.equal(holding[path], value, path);
  }
});

// D10, as TASK-24.4 amends it: the smoke job's validation adds one. As TASK-24.6 amends it: the pause job's too.
// As TASK-24.7 (V4) amends it: the restart job's too.
test('D10 (24.7): vars. appears exactly 8 times, always as vars.RELEASE_ACTORS', () => {
  const { text } = load();
  assert.equal((text.match(/vars\./g) ?? []).length, 8);
  assert.deepEqual(text.match(/vars\.[A-Za-z0-9_]*/g), Array(8).fill('vars.RELEASE_ACTORS'));
  for (const name of STEPPED) assert.equal(stepOf(name, 'validate').env.RELEASE_ACTORS, E('vars.RELEASE_ACTORS'));
});

// D11, as TASK-24.4 amends it: the text's secrets. are S7's.
test('D11 (24.4): no secrets key at any depth, not even on the checks call; secrets. only where S7 says', () => {
  const { W } = load();
  job('checks');
  assert.deepEqual(pathsOfKey(W, 'secrets'), []);
  assert.deepEqual(stringsHolding(W, 'secrets.'), SECRET_AT);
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

// =================================================================================================
// TASK-24.4: the deploy and smoke jobs (S1 to S11)
// =================================================================================================

const SMOKE_JOBS = ['deploy', 'smoke'];
// TASK-24.5: the jobs that run the smoke step. SMOKE_JOBS stays for S1 and S4/S5.
const SMOKED_JOBS = ['deploy', 'smoke', 'rollback'];
const NEW_STEP_FORBIDDEN = ['if', 'continue-on-error', 'shell', 'working-directory', 'timeout-minutes', 'uses', 'with'];
const DEPLOY_IDS = [undefined, 'validate', 'started', 'precheck', 'deploy', 'smoke', 'summary'];
const SMOKE_IDS = [undefined, 'validate', 'started', 'precheck', 'smoke', 'summary'];
const ROLLBACK_IDS = [undefined, 'validate', 'started', 'precheck', 'login', 'rollback', 'smoke', 'summary'];
const STEP_KEYS = {
  undefined: ['uses', 'with'],
  validate: ['env', 'id', 'run'],
  started: ['id', 'run'],
  precheck: ['env', 'id', 'run'],
  deploy: ['env', 'id', 'run'],
  smoke: ['env', 'id', 'run'],
  summary: ['env', 'id', 'run'],
  login: ['env', 'id', 'run'],
  rollback: ['env', 'id', 'run'],
};

// The step of `jobName` at `index`'s run node, as the yaml package parses it.
const runNodeOf = (jobName, index) => {
  const steps = parseDocument(load().text).getIn(['jobs', jobName, 'steps']);
  assert.ok(steps, `${jobName} has no steps`);
  const node = steps.items[index]?.get('run', true);
  assert.ok(node, `${jobName}'s step ${index} has no run`);
  return node;
};
const indexOfStep = (jobName, id) => job(jobName).steps.findIndex((s) => s.id === id);

// S1
test('S1: deploy and smoke first check out with full history and validate, set no permissions, and the job order is C5\'s', () => {
  const { W } = load();
  assert.deepEqual(Object.keys(W.jobs), JOBS);
  for (const name of SMOKE_JOBS) {
    const J = job(name);
    assert.ok(!Object.hasOwn(J, 'permissions'), `${name} sets permissions`);
    assert.deepEqual(withoutName(J.steps[0]), D_CHECKOUT, `${name} step 0`);
    assert.deepEqual(withoutName(J.steps[1]), VALIDATE_STEP, `${name} step 1`);
  }
});

// S2
// Amended by TASK-24.5: rollback runs them too.
// Amended by TASK-24.8 (L1): operate is removed, so its first assertion reads logs's if.
test("S2 (24.8): logs does not run for smoke, and only deploy, smoke and rollback have started, precheck or smoke steps", () => {
  const { W } = load();
  job('smoke');
  assert.ok(!job('logs').if.includes('smoke'), `logs's if holds smoke: ${job('logs').if}`);
  for (const [name, J] of Object.entries(W.jobs)) {
    if (SMOKED_JOBS.includes(name)) continue;
    for (const step of J.steps ?? []) {
      assert.ok(!['started', 'precheck', 'smoke'].includes(step.id), `${name} has a ${step.id} step`);
    }
  }
});

// S4 and S5
for (const [name, ids, expected] of [
  ['deploy', DEPLOY_IDS, [STARTED_STEP, PRECHECK_STEP, DEPLOY_STEP, SMOKE_STEP, DEPLOY_SUMMARY_STEP]],
  ['smoke', SMOKE_IDS, [STARTED_STEP, PRECHECK_STEP, SMOKE_STEP, SMOKE_SUMMARY_STEP]],
]) {
  const clause = name === 'deploy' ? 'S4' : 'S5';

  test(`${clause}: ${name}'s steps are ${ids.map(String).join(', ')}, in order`, () => {
    assert.deepEqual(
      job(name).steps.map((s) => s.id),
      ids,
    );
  });

  test(`${clause}: each of ${name}'s steps has only its allowed keys`, () => {
    const steps = job(name).steps;
    assert.equal(steps.length, ids.length);
    steps.forEach((step, index) => assert.deepEqual(keysWithoutName(step), STEP_KEYS[String(ids[index])], `keys of step ${index}`));
  });

  test(`${clause}: each of ${name}'s steps after the validation, without its name, is exactly the contract's`, () => {
    const steps = job(name).steps;
    assert.equal(steps.length, ids.length);
    assert.deepEqual(steps.slice(2).map(withoutName), expected);
  });

  test(`${clause}: ${name}'s precheck and summary runs are single-line plain scalars`, () => {
    for (const [id, run] of [
      ['precheck', `node ${DEPLOY_SCRIPT} smoke-precheck`],
      ['summary', `node ${DEPLOY_SCRIPT} summary`],
    ]) {
      const node = runNodeOf(name, ids.indexOf(id));
      assert.equal(node.type, 'PLAIN', `${id} run`);
      assert.equal(node.value, run);
    }
  });

  test(`${clause}: no step of ${name} after the validation has if, continue-on-error, shell, working-directory, timeout-minutes, uses or with`, () => {
    const steps = job(name).steps;
    assert.equal(steps.length, ids.length);
    for (const step of steps.slice(2)) {
      for (const key of NEW_STEP_FORBIDDEN) assert.ok(!Object.hasOwn(step, key), `${name} step ${step.id} has ${key}`);
    }
  });
}

test("S4: SUMMARY_MODE is the plain string deploy in deploy and smoke in smoke, not an expression", () => {
  assert.equal(stepOf('deploy', 'summary').env?.SUMMARY_MODE, 'deploy');
  assert.equal(stepOf('smoke', 'summary').env?.SUMMARY_MODE, 'smoke');
});

test("S5: smoke's started, precheck and smoke steps equal the deploy job's, and its summary reads no deploy output", () => {
  for (const id of ['started', 'precheck', 'smoke']) {
    assert.deepEqual(withoutName(stepOf('smoke', id)), withoutName(stepOf('deploy', id)), id);
  }
  assert.ok(!Object.hasOwn(stepOf('smoke', 'summary').env ?? {}, 'SUMMARY_DEPLOY_OUTPUT'));
  assert.ok(!JSON.stringify(job('smoke')).includes('NORTHFLANK'), 'the smoke job names a Northflank secret');
  assert.ok(!JSON.stringify(job('smoke')).includes('deploy-output'), 'the smoke job reads the deploy output');
});

// S6, as TASK-24.5 amends it: the three per-job tests cover rollback too.
for (const name of SMOKED_JOBS) {
  test(`S6: ${name}'s smoke step gives the smoke script exactly the seven names, in order`, () => {
    assert.deepEqual(Object.keys(stepOf(name, 'smoke').env ?? {}), SMOKE_ENV_NAMES);
  });

  test(`S6: ${name}'s smoke step runs node shared/scripts/smoke-live.mjs once, with no argument, stdout to smoke-output.txt`, () => {
    const lines = runLines(stepOf(name, 'smoke'));
    const nodeLines = lines.filter((line) => line.startsWith('node '));
    assert.deepEqual(nodeLines, [SMOKE_NODE_LINE]);
  });

  test(`S6: ${name}'s summary reads the smoke output file and the smoke step's exit output`, () => {
    const env = stepOf(name, 'summary').env ?? {};
    assert.equal(env.SUMMARY_SMOKE_OUTPUT, '${{ runner.temp }}/smoke-output.txt');
    assert.equal(env.SUMMARY_SMOKE_EXIT, E('steps.smoke.outputs.exit'));
  });
}

test("S6: deploy's summary reads deploy-output.txt, the file its deploy step's tee writes", () => {
  assert.equal(stepOf('deploy', 'summary').env?.SUMMARY_DEPLOY_OUTPUT, '${{ runner.temp }}/deploy-output.txt');
  const teeLines = runLines(stepOf('deploy', 'deploy')).filter((line) => line.includes('tee '));
  assert.deepEqual(teeLines, [`node ${DEPLOY_SCRIPT} deploy | tee "\${RUNNER_TEMP}/deploy-output.txt"`]);
});

test("S6: rollback's summary reads rollback-output.txt, the file its rollback step's tee writes", () => {
  assert.equal(stepOf('rollback', 'summary').env?.SUMMARY_DEPLOY_OUTPUT, '${{ runner.temp }}/rollback-output.txt');
  const teeLines = runLines(stepOf('rollback', 'rollback')).filter((line) => line.includes('tee '));
  assert.deepEqual(teeLines, [`node ${DEPLOY_SCRIPT} rollback | tee "\${RUNNER_TEMP}/rollback-output.txt"`]);
});

test("S6: release.yml never sets the smoke tests' own names, SMOKE_ALLOW_LOOPBACK_HTTP and SMOKE_TEST_CLOCK_SKIP_MS", () => {
  const { text } = load();
  stepOf('smoke', 'smoke');
  for (const name of ['SMOKE_ALLOW_LOOPBACK_HTTP', 'SMOKE_TEST_CLOCK_SKIP_MS']) assert.ok(!text.includes(name), name);
});

// S7
// Amended by TASK-24.5 (R7): the rollback job's seven join S7's ten.
// Amended by TASK-24.6 (U4): the pause step's four join them.
// Amended by TASK-24.7 (V4): the restart step's four join them.
// Amended by TASK-24.8 (L4): the logs step's three join them.
test('S7: the values that hold secrets. are exactly the 28 of S7, R7, U4, V4 and L4, each at its path', () => {
  assert.equal(Object.keys(SECRET_AT).length, 28);
  assert.deepEqual(stringsHolding(load().W, 'secrets.'), SECRET_AT);
});

test('S7: secrets. appears exactly 28 times in the text, naming the six secrets as S7, R7, U4, V4 and L4 count them', () => {
  const { text } = load();
  assert.equal((text.match(/secrets\./g) ?? []).length, 28);
  const counts = {};
  for (const match of text.matchAll(/secrets\.([A-Za-z0-9_]+)/g)) counts[match[1]] = (counts[match[1]] ?? 0) + 1;
  assert.deepEqual(counts, {
    SMOKE_MCP_TOKEN: 6,
    SERVICE_PUBLIC_ORIGIN: 5,
    NORTHFLANK_API_TOKEN: 5,
    NORTHFLANK_PROJECT_ID: 5,
    NORTHFLANK_SERVICE_ID: 5,
    NORTHFLANK_JOB_ID: 2,
  });
});

test('S7: every env key is a step\'s, and there is no secrets key at any depth', () => {
  const { W } = load();
  const envPaths = pathsOfKey(W, 'env');
  assert.ok(envPaths.includes('jobs.deploy.steps.4.env'), 'no env on the deploy step');
  for (const path of envPaths) assert.match(path, /^jobs\.[^.]+\.steps\.\d+\.env$/);
  assert.deepEqual(pathsOfKey(W, 'secrets'), []);
});

// S9
test('S9: the precheck has no if and comes before every step that calls Northflank or runs the smoke script', () => {
  const deployAt = indexOfStep('deploy', 'precheck');
  assert.notEqual(deployAt, -1, 'no precheck in deploy');
  assert.ok(deployAt < indexOfStep('deploy', 'deploy'), 'deploy: precheck after the deploy step');
  assert.ok(deployAt < indexOfStep('deploy', 'smoke'), 'deploy: precheck after the smoke step');
  const smokeAt = indexOfStep('smoke', 'precheck');
  assert.notEqual(smokeAt, -1, 'no precheck in smoke');
  assert.ok(smokeAt < indexOfStep('smoke', 'smoke'), 'smoke: precheck after the smoke step');
  // TASK-24.5: in rollback, the precheck (3) comes before the sign-in (4), the rollback step (5) and the smoke step (6).
  const rollbackAt = indexOfStep('rollback', 'precheck');
  assert.equal(rollbackAt, 3, 'rollback: the precheck is not step 3');
  for (const [id, at] of [
    ['login', 4],
    ['rollback', 5],
    ['smoke', 6],
  ]) {
    assert.equal(indexOfStep('rollback', id), at, `rollback: ${id} is not step ${at}`);
    assert.ok(rollbackAt < indexOfStep('rollback', id), `rollback: precheck after the ${id} step`);
  }
  for (const name of SMOKED_JOBS) {
    assert.ok(!Object.hasOwn(stepOf(name, 'precheck'), 'if'), `${name}'s precheck has an if`);
  }
});

test('S9: no step before the precheck references secrets.', () => {
  for (const name of SMOKED_JOBS) {
    const at = indexOfStep(name, 'precheck');
    assert.notEqual(at, -1, `no precheck in ${name}`);
    for (const step of job(name).steps.slice(0, at)) {
      assert.ok(!JSON.stringify(step).includes('secrets.'), `${name}: a step before the precheck references secrets.`);
    }
  }
});

// Amended by TASK-24.5: the rollback job's three are the literal full.
test('S9: every SMOKE_CHECKS and SUMMARY_CHECKS is the checks input in deploy and smoke and full in rollback, and basic appears only as its first option', () => {
  const { W } = load();
  assert.deepEqual(valuesOfKey(W, 'SMOKE_CHECKS'), [...Array(4).fill(E('inputs.checks')), 'full', 'full']);
  assert.deepEqual(valuesOfKey(W, 'SUMMARY_CHECKS'), [E('inputs.checks'), E('inputs.checks'), 'full']);
  assert.deepEqual(Object.keys(stringsHolding(W, 'basic')), ['on.workflow_dispatch.inputs.checks.options.0']);
});

// S10, as TASK-24.5 amends it: rollback too.
for (const name of SMOKED_JOBS) {
  test(`S10: ${name}'s smoke step records the script's status and exits 0, so the summary runs after a failed smoke`, () => {
    const lines = runLines(stepOf(name, 'smoke'));
    assert.equal(lines[0], 'set +e');
    const at = lines.indexOf(SMOKE_NODE_LINE);
    assert.notEqual(at, -1, 'no smoke script line');
    assert.equal(lines[at + 1], 'status="${PIPESTATUS[0]}"');
    assert.ok(lines.indexOf('echo "exit=${status}" >> "${GITHUB_OUTPUT}"', at + 2) > at + 1, 'the exit output is not written after the status');
    assert.equal(lines.filter((line) => line !== '').at(-1), 'exit 0');
  });

  test(`S10: ${name}'s summary is its last step and has no if`, () => {
    const last = job(name).steps.at(-1);
    assert.equal(last.id, 'summary');
    assert.ok(!Object.hasOwn(last, 'if'), `${name}'s summary has an if`);
  });
}

// S11
// Amended by TASK-24.5 (R7): the rollback job adds a precheck, a rollback and a summary run, and a smoke step.
// Amended by TASK-24.6 (U4): the pause job adds the pause run.
// Amended by TASK-24.7 (V4): the restart job adds the restart run.
// Amended by TASK-24.8 (L4): the logs job adds the logs run.
test('S11: scripts/northflank-deploy.mjs is named 11 times, all in the precheck, deploy, rollback, pause, restart, logs and summary runs', () => {
  const { text, W } = load();
  assert.equal(countOf(text, DEPLOY_SCRIPT), 11);
  const runs = valuesOfKey(W, 'run').filter((run) => String(run).includes(DEPLOY_SCRIPT));
  assert.equal(runs.length, 11);
  for (const run of runs) {
    assert.ok(
      [PRECHECK_STEP.run, DEPLOY_STEP.run, ROLLBACK_STEP.run, PAUSE_STEP.run, RESTART_STEP.run, LOGS_STEP.run, DEPLOY_SUMMARY_STEP.run].includes(run),
      `unexpected run: ${run}`,
    );
  }
  assert.equal(runs.filter((run) => run === PRECHECK_STEP.run).length, 3);
  assert.equal(runs.filter((run) => run === DEPLOY_SUMMARY_STEP.run).length, 3);
  assert.equal(runs.filter((run) => run === DEPLOY_STEP.run).length, 1);
  assert.equal(runs.filter((run) => run === ROLLBACK_STEP.run).length, 1);
  assert.equal(runs.filter((run) => run === PAUSE_STEP.run).length, 1);
  assert.equal(runs.filter((run) => run === RESTART_STEP.run).length, 1);
  assert.equal(runs.filter((run) => run === LOGS_STEP.run).length, 1);
});

test('S11: shared/scripts/smoke-live.mjs is named exactly 3 times, once in each smoke step', () => {
  const { text } = load();
  assert.equal(countOf(text, SMOKE_SCRIPT), 3);
  for (const name of SMOKED_JOBS) assert.ok(stepOf(name, 'smoke').run.includes(SMOKE_SCRIPT), name);
});

// =================================================================================================
// TASK-24.5: the rollback job (R1 to R8)
// =================================================================================================

const ROLLBACK_LOGIN_AT = 4;

// R1 (the keys and permissions are D3's tests; steps 0 and 1 are D5's)
test("R1: rollback runs only for a dispatched rollback, after validate", () => {
  assert.equal(job('rollback').if, ROLLBACK_IF);
  assert.equal(job('rollback').needs, 'validate');
});

// R2
test('R2: rollback\'s step 0 is the checkout with the whole history (fetch-depth the number 0), nothing added', () => {
  const step0 = job('rollback').steps[0];
  assert.deepEqual(withoutName(step0), D_CHECKOUT);
  assert.equal(step0.with['fetch-depth'], 0);
  assert.equal(typeof step0.with['fetch-depth'], 'number');
});

// R4
test("R4: rollback's steps are checkout, validate, started, precheck, login, rollback, smoke, summary, in order", () => {
  assert.deepEqual(
    job('rollback').steps.map((s) => s.id),
    ROLLBACK_IDS,
  );
});

test("R4: each of rollback's steps has only its allowed keys", () => {
  const steps = job('rollback').steps;
  assert.equal(steps.length, ROLLBACK_IDS.length);
  steps.forEach((step, index) => assert.deepEqual(keysWithoutName(step), STEP_KEYS[String(ROLLBACK_IDS[index])], `keys of step ${index}`));
});

test("R4: each of rollback's steps after the validation, without its name, is exactly the contract's", () => {
  const steps = job('rollback').steps;
  assert.equal(steps.length, ROLLBACK_IDS.length);
  assert.deepEqual(steps.slice(2).map(withoutName), [
    STARTED_STEP,
    ROLLBACK_PRECHECK_STEP,
    withoutName(stepOf('build', 'login')),
    ROLLBACK_STEP,
    ROLLBACK_SMOKE_STEP,
    ROLLBACK_SUMMARY_STEP,
  ]);
});

test('R4: the rollback step has no NORTHFLANK_API_URL, DEPLOY_IMAGE or DEPLOY_DIGEST', () => {
  const env = stepOf('rollback', 'rollback').env ?? {};
  for (const name of ['NORTHFLANK_API_URL', 'DEPLOY_IMAGE', 'DEPLOY_DIGEST']) assert.ok(!Object.hasOwn(env, name), `the rollback step sets ${name}`);
});

test("R4: rollback's precheck and summary runs and its fixed checks and mode are plain scalars", () => {
  const precheckAt = ROLLBACK_IDS.indexOf('precheck');
  const smokeAt = ROLLBACK_IDS.indexOf('smoke');
  const summaryAt = ROLLBACK_IDS.indexOf('summary');
  for (const [at, run] of [
    [precheckAt, `node ${DEPLOY_SCRIPT} smoke-precheck`],
    [summaryAt, `node ${DEPLOY_SCRIPT} summary`],
  ]) {
    const node = runNodeOf('rollback', at);
    assert.equal(node.type, 'PLAIN', `step ${at} run`);
    assert.equal(node.value, run);
  }
  const steps = parseDocument(load().text).getIn(['jobs', 'rollback', 'steps']);
  for (const [at, key, value] of [
    [precheckAt, 'SMOKE_CHECKS', 'full'],
    [smokeAt, 'SMOKE_CHECKS', 'full'],
    [summaryAt, 'SUMMARY_CHECKS', 'full'],
    [summaryAt, 'SUMMARY_MODE', 'rollback'],
  ]) {
    const node = steps.items[at]?.get('env', true)?.get(key, true);
    assert.ok(node, `no ${key} in step ${at}`);
    assert.equal(node.type, 'PLAIN', `step ${at} ${key}`);
    assert.equal(node.value, value, `step ${at} ${key}`);
  }
});

test('R4: no step of rollback after the validation has if, continue-on-error, shell, working-directory, timeout-minutes, uses or with', () => {
  const steps = job('rollback').steps;
  assert.equal(steps.length, ROLLBACK_IDS.length);
  for (const step of steps.slice(2)) {
    for (const key of NEW_STEP_FORBIDDEN) assert.ok(!Object.hasOwn(step, key), `rollback step ${step.id} has ${key}`);
  }
});

// R5
test("R5: rollback's login step, without its name, is the build jobs' login step", () => {
  const login = withoutName(stepOf('rollback', 'login'));
  assert.deepEqual(login, withoutName(stepOf('build', 'login')));
  assert.deepEqual(login, withoutName(stepOf('push-build', 'login')));
  assert.deepEqual(login, {
    id: 'login',
    env: { GH_TOKEN: E('github.token'), ACTOR: E('github.actor') },
    run: 'set -euo pipefail\nprintf \'%s\' "${GH_TOKEN}" | docker login ghcr.io --username "${ACTOR}" --password-stdin\n',
  });
});

test("R5: rollback signs in after the precheck and before the rollback step", () => {
  const at = indexOfStep('rollback', 'login');
  assert.equal(at, ROLLBACK_LOGIN_AT);
  assert.ok(at > indexOfStep('rollback', 'precheck'), 'the sign-in comes before the precheck');
  assert.ok(at < indexOfStep('rollback', 'rollback'), 'the sign-in comes after the rollback step');
  assert.notEqual(indexOfStep('rollback', 'precheck'), -1, 'no precheck');
});

test('R5: docker login appears 3 times, once in the login step of push-build, build and rollback', () => {
  const { text, W } = load();
  assert.equal(countOf(text, 'docker login'), 3);
  const holding = Object.keys(stringsHolding(W, 'docker login')).sort();
  const expected = ['push-build', 'build', 'rollback'].map((name) => `jobs.${name}.steps.${indexOfStep(name, 'login')}.run`).sort();
  assert.deepEqual(holding, expected);
});

test("R5: the rollback step's env holds no ACTOR and no Docker config name", () => {
  const env = stepOf('rollback', 'rollback').env ?? {};
  assert.ok(!Object.hasOwn(env, 'ACTOR'), 'the rollback step has ACTOR');
  for (const key of Object.keys(env)) assert.doesNotMatch(key, /DOCKER/i, `the rollback step sets ${key}`);
});

// R6
test('R6: no run of rollback holds gh, crane, skopeo or manifest, and only the login step holds docker', () => {
  const steps = job('rollback').steps;
  const runs = steps.filter((step) => typeof step.run === 'string');
  assert.ok(runs.length >= 6, 'rollback has fewer runs than R4 gives');
  for (const step of runs) {
    for (const word of ['gh ', 'crane', 'skopeo', 'manifest']) assert.ok(!step.run.includes(word), `rollback ${step.id} run holds ${word}`);
    if (step.id !== 'login') assert.ok(!step.run.includes('docker'), `rollback ${step.id} run holds docker`);
  }
  assert.ok(stepOf('rollback', 'login').run.includes('docker login'), 'the login step does not sign in');
});

test('R6: rollback never reads needs.build, and reads the checks and persist_from inputs only in its validation', () => {
  const J = job('rollback');
  assert.ok(!JSON.stringify(J).includes('needs.build'), 'rollback reads needs.build');
  // Not vacuous: the job holds R4's steps, among them the smoke and summary steps that could read them.
  assert.deepEqual(
    J.steps.map((s) => s.id),
    ROLLBACK_IDS,
  );
  const rest = { ...J, steps: J.steps.filter((_, index) => index !== 1) };
  const found = [];
  walkPaths(rest, (path, value) => {
    if (typeof value === 'string' && (value.includes('inputs.checks') || value.includes('inputs.persist_from'))) found.push(path);
  });
  assert.deepEqual(found, []);
});

test('R6: the rollback summary takes rolled_back_from from the input, through env only', () => {
  assert.equal(stepOf('rollback', 'summary').env?.SUMMARY_ROLLED_BACK_FROM, E('inputs.rolled_back_from'));
});

// =================================================================================================
// TASK-24.6: the pause job (U1 to U5)
// =================================================================================================

// U1 (the keys and limit are D3's tests; steps 0 and 1 are D5's; no permissions is D4's)
test('U1: pause runs only for a dispatched pause, after validate', () => {
  assert.equal(job('pause').if, PAUSE_IF);
  assert.equal(job('pause').needs, 'validate');
});

test("U1: no job but pause has an if holding 'pause', so mode pause reaches exactly one job", () => {
  const { W } = load();
  job('pause');
  const holding = Object.entries(W.jobs)
    .filter(([, J]) => typeof J.if === 'string' && J.if.includes("'pause'"))
    .map(([name]) => name);
  assert.deepEqual(holding, ['pause']);
});

// U2
test("U2: pause's steps are checkout, validate, pause, in order, each with only its allowed keys", () => {
  const steps = job('pause').steps;
  assert.deepEqual(
    steps.map((s) => s.id),
    PAUSE_IDS,
  );
  const expected = [
    ['uses', 'with'],
    ['env', 'id', 'run'],
    ['env', 'id', 'run'],
  ];
  assert.equal(steps.length, expected.length);
  steps.forEach((step, index) => assert.deepEqual(keysWithoutName(step), expected[index], `keys of step ${index}`));
});

test("U2: pause's step after the validation, without its name, is exactly the contract's pause step", () => {
  const steps = job('pause').steps;
  assert.equal(steps.length, 3);
  assert.deepEqual(steps.slice(2).map(withoutName), [PAUSE_STEP]);
});

test('U2: the pause run is a single-line plain scalar, node scripts/northflank-deploy.mjs pause', () => {
  const node = runNodeOf('pause', 2);
  assert.equal(node.type, 'PLAIN');
  assert.equal(node.value, `node ${DEPLOY_SCRIPT} pause`);
});

test('U2: the pause step has no if, continue-on-error, shell, working-directory, timeout-minutes, uses or with', () => {
  const step = stepOf('pause', 'pause');
  for (const key of NEW_STEP_FORBIDDEN) assert.ok(!Object.hasOwn(step, key), `the pause step has ${key}`);
});

// U3
test('U3: pause has no started, precheck, smoke, summary or login step, and no smoke, summary, deploy or rollback env', () => {
  const steps = job('pause').steps;
  assert.ok(steps.some((s) => s.id === 'pause'), 'no pause step');
  for (const step of steps) {
    assert.ok(!['started', 'precheck', 'smoke', 'summary', 'login'].includes(step.id), `pause has a ${step.id} step`);
    for (const key of Object.keys(step.env ?? {})) {
      assert.doesNotMatch(key, /^(SMOKE_|SUMMARY_|DEPLOY_|ROLLBACK_)/, `pause step ${step.id} sets ${key}`);
    }
  }
});

test('U3: the pause job names no smoke script, step summary, run token, job ID, API URL or tee', () => {
  const json = JSON.stringify(job('pause'));
  assert.ok(json.includes('northflank-deploy.mjs pause'), 'the pause job does not run the pause');
  for (const word of [SMOKE_SCRIPT, 'GITHUB_STEP_SUMMARY', 'github.token', 'NORTHFLANK_JOB_ID', 'NORTHFLANK_API_URL', 'tee ']) {
    assert.ok(!json.includes(word), `the pause job holds ${word}`);
  }
});

// U4 (the values and counts are S7's and D11's tests; the token key is C14e's)
test('U4: under jobs.pause, secrets. is held exactly by the pause step\'s four env values', () => {
  const holding = Object.keys(stringsHolding(load().W, 'secrets.')).filter((path) => path.startsWith('jobs.pause.'));
  assert.deepEqual(
    holding.sort(),
    Object.keys(PAUSE_STEP.env)
      .map((key) => `jobs.pause.steps.2.env.${key}`)
      .sort(),
  );
});

// U5
test('U5: release.yml never sets SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP', () => {
  const { text } = load();
  stepOf('pause', 'pause');
  assert.ok(!text.includes('SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP'));
});

// =================================================================================================
// TASK-24.7: the restart job (V1 to V5)
// =================================================================================================

// V1 (the keys and limit are D3's tests; steps 0 and 1 are D5's; no permissions is D4's)
test('V1: restart runs only for a dispatched restart, after validate', () => {
  assert.equal(job('restart').if, RESTART_IF);
  assert.equal(job('restart').needs, 'validate');
});

test("V1: no job but restart has an if holding 'restart', so mode restart reaches exactly one job", () => {
  const { W } = load();
  job('restart');
  const holding = Object.entries(W.jobs)
    .filter(([, J]) => typeof J.if === 'string' && J.if.includes("'restart'"))
    .map(([name]) => name);
  assert.deepEqual(holding, ['restart']);
});

// V2
test("V2: restart's steps are checkout, validate, restart, in order, each with only its allowed keys", () => {
  const steps = job('restart').steps;
  assert.deepEqual(
    steps.map((s) => s.id),
    RESTART_IDS,
  );
  const expected = [
    ['uses', 'with'],
    ['env', 'id', 'run'],
    ['env', 'id', 'run'],
  ];
  assert.equal(steps.length, expected.length);
  steps.forEach((step, index) => assert.deepEqual(keysWithoutName(step), expected[index], `keys of step ${index}`));
});

test("V2: restart's step after the validation, without its name, is exactly the contract's restart step", () => {
  const steps = job('restart').steps;
  assert.equal(steps.length, 3);
  assert.deepEqual(steps.slice(2).map(withoutName), [RESTART_STEP]);
});

test('V2: the restart run is a single-line plain scalar, node scripts/northflank-deploy.mjs restart', () => {
  const node = runNodeOf('restart', 2);
  assert.equal(node.type, 'PLAIN');
  assert.equal(node.value, `node ${DEPLOY_SCRIPT} restart`);
});

test('V2: the restart step has no if, continue-on-error, shell, working-directory, timeout-minutes, uses or with', () => {
  const step = stepOf('restart', 'restart');
  for (const key of NEW_STEP_FORBIDDEN) assert.ok(!Object.hasOwn(step, key), `the restart step has ${key}`);
});

// V3 (and V2's what the steps do: no smoke, no summary)
test('V3: restart has no started, precheck, smoke, summary or login step, and no smoke, summary, deploy or rollback env', () => {
  const steps = job('restart').steps;
  assert.ok(steps.some((s) => s.id === 'restart'), 'no restart step');
  for (const step of steps) {
    assert.ok(!['started', 'precheck', 'smoke', 'summary', 'login'].includes(step.id), `restart has a ${step.id} step`);
    for (const key of Object.keys(step.env ?? {})) {
      assert.doesNotMatch(key, /^(SMOKE_|SUMMARY_|DEPLOY_|ROLLBACK_)/, `restart step ${step.id} sets ${key}`);
    }
  }
});

test('V3: the restart job names no smoke script, step summary, run token, job ID, API URL or tee', () => {
  const json = JSON.stringify(job('restart'));
  assert.ok(json.includes('northflank-deploy.mjs restart'), 'the restart job does not run the restart');
  for (const word of [SMOKE_SCRIPT, 'GITHUB_STEP_SUMMARY', 'github.token', 'NORTHFLANK_JOB_ID', 'NORTHFLANK_API_URL', 'tee ']) {
    assert.ok(!json.includes(word), `the restart job holds ${word}`);
  }
});

// V4 (the values and counts are S7's and D11's tests; the token key is C14e's)
test("V4: under jobs.restart, secrets. is held exactly by the restart step's four env values", () => {
  job('restart');
  const holding = Object.keys(stringsHolding(load().W, 'secrets.')).filter((path) => path.startsWith('jobs.restart.'));
  assert.deepEqual(
    holding.sort(),
    Object.keys(RESTART_STEP.env)
      .map((key) => `jobs.restart.steps.2.env.${key}`)
      .sort(),
  );
});

// V5 is removed by TASK-24.8: operate is gone, and L1 holds its check for logs.

// =================================================================================================
// TASK-24.8: the logs job (L1 to L4)
// =================================================================================================

// L1 (the keys and limit are D3's tests; steps 0 and 1 are D5's; no permissions is D4's)
test('L1: logs runs only for a dispatched logs, after validate', () => {
  assert.equal(job('logs').if, LOGS_IF);
  assert.equal(job('logs').needs, 'validate');
});

test("L1: no job but logs has an if holding 'logs', so mode logs reaches exactly one job", () => {
  const { W } = load();
  job('logs');
  const holding = Object.entries(W.jobs)
    .filter(([, J]) => typeof J.if === 'string' && J.if.includes("'logs'"))
    .map(([name]) => name);
  assert.deepEqual(holding, ['logs']);
});

// L2
test("L2: logs's steps are checkout, validate, logs, in order, each with only its allowed keys", () => {
  const steps = job('logs').steps;
  assert.deepEqual(
    steps.map((s) => s.id),
    LOGS_IDS,
  );
  const expected = [
    ['uses', 'with'],
    ['env', 'id', 'run'],
    ['env', 'id', 'run'],
  ];
  assert.equal(steps.length, expected.length);
  steps.forEach((step, index) => assert.deepEqual(keysWithoutName(step), expected[index], `keys of step ${index}`));
});

test("L2: logs's step after the validation, without its name, is exactly the contract's logs step", () => {
  const steps = job('logs').steps;
  assert.equal(steps.length, 3);
  assert.deepEqual(steps.slice(2).map(withoutName), [LOGS_STEP]);
});

test('L2: the logs run is a single-line plain scalar, node scripts/northflank-deploy.mjs logs', () => {
  const node = runNodeOf('logs', 2);
  assert.equal(node.type, 'PLAIN');
  assert.equal(node.value, `node ${DEPLOY_SCRIPT} logs`);
});

test('L2: the logs step has no if, continue-on-error, shell, working-directory, timeout-minutes, uses or with', () => {
  const step = stepOf('logs', 'logs');
  for (const key of NEW_STEP_FORBIDDEN) assert.ok(!Object.hasOwn(step, key), `the logs step has ${key}`);
});

// L3 (and L2's what the steps do: no start-time step, no smoke, no separate summary step)
test('L3: logs has no started, precheck, smoke, summary or login step, and no smoke, summary, deploy or rollback env', () => {
  const steps = job('logs').steps;
  assert.ok(steps.some((s) => s.id === 'logs'), 'no logs step');
  for (const step of steps) {
    assert.ok(!['started', 'precheck', 'smoke', 'summary', 'login'].includes(step.id), `logs has a ${step.id} step`);
    for (const key of Object.keys(step.env ?? {})) {
      assert.doesNotMatch(key, /^(SMOKE_|SUMMARY_|DEPLOY_|ROLLBACK_)/, `logs step ${step.id} sets ${key}`);
    }
  }
});

test('L3: the logs job names no smoke script, step summary, run token, job ID, API URL, public origin or tee', () => {
  const json = JSON.stringify(job('logs'));
  assert.ok(json.includes('northflank-deploy.mjs logs'), 'the logs job does not run the log watch');
  for (const word of [SMOKE_SCRIPT, 'GITHUB_STEP_SUMMARY', 'github.token', 'NORTHFLANK_JOB_ID', 'NORTHFLANK_API_URL', 'SERVICE_PUBLIC_ORIGIN', 'tee ']) {
    assert.ok(!json.includes(word), `the logs job holds ${word}`);
  }
});

// L4 (the values and counts are S7's and D11's tests; INPUT_AT is D9's; the token key is C14e's)
test("L4: under jobs.logs, secrets. is held exactly by the logs step's three Northflank values", () => {
  job('logs');
  const holding = Object.keys(stringsHolding(load().W, 'secrets.')).filter((path) => path.startsWith('jobs.logs.'));
  assert.deepEqual(holding.sort(), [
    'jobs.logs.steps.2.env.NORTHFLANK_API_TOKEN',
    'jobs.logs.steps.2.env.NORTHFLANK_PROJECT_ID',
    'jobs.logs.steps.2.env.NORTHFLANK_SERVICE_ID',
  ]);
});

test("L4: under jobs.logs, inputs. is read only by its if, its validation's INPUT_ env and LOGS_SINCE; inputs.since appears 9 times in the text", () => {
  const { text } = load();
  const inputs = { if: LOGS_IF };
  for (const [key, value] of Object.entries(VALIDATE_STEP.env)) {
    if (key.startsWith('INPUT_')) inputs[`steps.1.env.${key}`] = value;
  }
  inputs['steps.2.env.LOGS_SINCE'] = E('inputs.since');
  assert.deepEqual(stringsHolding(job('logs'), 'inputs.'), inputs);
  assert.equal(countOf(text, 'inputs.since'), 9);
});
