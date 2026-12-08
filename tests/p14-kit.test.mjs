import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, parseAllDocuments } from 'yaml';

// After-code tests of TASK-23.7's kit: the scratch workflow of P14's token-path experiment and
// its runbook, under docs/specs/v1-shared-service/p14/. The kit is thrown away after the
// experiment; these tests pin what must hold before the Team lead runs it.

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const kitDir = join(repoRoot, 'docs', 'specs', 'v1-shared-service', 'p14');
const scratchText = readFileSync(join(kitDir, 'scratch-release.yml'), 'utf8');
const readmeText = readFileSync(join(kitDir, 'README.md'), 'utf8');
const realText = readFileSync(join(repoRoot, '.github', 'workflows', 'release.yml'), 'utf8');
const scratch = parse(scratchText);

const STEP_JOBS = Object.keys(scratch.jobs).filter((name) => name !== 'select');
const PROTECTED_PROBES = ['v0.0.0-probe', 'batch/probe-p14'];

// Every step's run script, with its job's name, and the shared helpers the scripts eval.
function scripts() {
  const found = [];
  for (const [job, body] of Object.entries(scratch.jobs)) {
    for (const step of body.steps ?? []) {
      if (typeof step.run === 'string') found.push({ job, name: step.name ?? '(unnamed)', text: step.run });
    }
  }
  return found;
}
const LIB = scratch.env.P14_LIB;
const allShell = () => [...scripts(), { job: '(env)', name: 'P14_LIB', text: LIB }];

// Every value under a key with this name, at any depth, with its path.
function findKeys(node, key, path = []) {
  if (Array.isArray(node)) return node.flatMap((item, i) => findKeys(item, key, [...path, i]));
  if (node === null || typeof node !== 'object') return [];
  return Object.entries(node).flatMap(([k, v]) => [
    ...(k === key ? [{ path: [...path, k].join('.'), value: v }] : []),
    ...findKeys(v, key, [...path, k]),
  ]);
}

// The step words the runbook's steps table names: its first column, in backticks.
function readmeSteps() {
  const section = readmeText.split('## The steps of the scratch workflow')[1].split('\n## ')[0];
  return [...section.matchAll(/^\| `([a-z0-9-]+)` \|/gm)].map((m) => m[1]);
}

const verifyLine = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('gh attestation verify'));

test('the scratch workflow parses as one YAML document with no errors or warnings', () => {
  const docs = parseAllDocuments(scratchText);
  assert.equal(docs.length, 1);
  assert.deepEqual(docs[0].errors, []);
  assert.deepEqual(docs[0].warnings, []);
});

test('the scratch workflow declares every permission, and no job narrows it', () => {
  assert.equal(scratch.permissions, 'write-all');
  for (const [job, body] of Object.entries(scratch.jobs)) {
    assert.equal(body.permissions, undefined, `${job} declares its own permissions`);
  }
});

test('every action is pinned by a 40-character commit SHA', () => {
  const uses = findKeys(scratch, 'uses');
  assert.ok(uses.length > 0);
  for (const { path, value } of uses) {
    assert.match(value, /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_./-]+@[0-9a-f]{40}$/, `${path}: ${value}`);
  }
});

test('no run script, nor the helpers they eval, holds an expression', () => {
  for (const { job, name, text } of allShell()) {
    assert.ok(!text.includes('${{'), `${job} / ${name} holds \${{`);
  }
});

test('every step word the runbook names has its job, and the dispatch input and the step file accept exactly those', () => {
  const named = readmeSteps();
  assert.ok(named.length >= 10, `the runbook's steps table names ${named.length} steps`);
  assert.deepEqual([...named].sort(), [...STEP_JOBS].sort());
  assert.deepEqual([...scratch.on.workflow_dispatch.inputs.step.options].sort(), [...STEP_JOBS].sort());
  const select = scratch.jobs.select.steps.find((step) => step.id === 'select').run;
  const accepted = select.match(/^\s*(noop\|[a-z0-9|-]+)\) ;;$/m)[1].split('|');
  assert.deepEqual(accepted.sort(), [...STEP_JOBS].sort());
});

test('each step job runs only after select, and only for its own step word', () => {
  for (const job of STEP_JOBS) {
    const body = scratch.jobs[job];
    assert.equal(body.needs, 'select', `${job} needs select`);
    assert.equal(body.if, `needs.select.outputs.step == '${job}'`, `${job}'s condition`);
  }
});

test('no job but environment declares an Environment', () => {
  const found = findKeys(scratch.jobs, 'environment').map((entry) => entry.path);
  assert.deepEqual(found, ['environment', 'environment.environment']);
  assert.equal(scratch.jobs.environment.environment, 'production');
});

test('the workflow is triggered only on its own probe refs, never on main or a Batch Branch', () => {
  assert.deepEqual(scratch.on.push.branches, ['probe-p14-scratch', 'v9.9.9']);
  assert.deepEqual(scratch.on.push.tags, ['probe-p14-t10']);
});

test('no script names main: nothing pushes to it', () => {
  for (const { job, name, text } of allShell()) {
    assert.ok(!/\bmain\b/.test(text), `${job} / ${name} names main`);
  }
});

test('the protected probe refs are targeted for deletion only by the attempts of tags and branches, which expect a refusal', () => {
  const deleting = { 'v0.0.0-probe': [], 'batch/probe-p14': [] };
  for (const { job, name, text } of allShell()) {
    for (const line of text.split('\n')) {
      const deletes = /\bDELETE\b/.test(line) || /\s:refs\//.test(line) || /"\s*:refs\//.test(line);
      if (!deletes) continue;
      for (const ref of PROTECTED_PROBES) {
        if (new RegExp(`/${ref.replace(/[./]/g, '\\$&')}"`).test(line)) deleting[ref].push(`${job} / ${name}: ${line.trim()}`);
      }
    }
  }
  assert.deepEqual(deleting['v0.0.0-probe'], [
    'tags / Tags: p14_git push origin ":refs/tags/v0.0.0-probe"',
    'tags / Tags: p14_api DELETE "${P14_API}/git/refs/tags/v0.0.0-probe"',
  ]);
  assert.deepEqual(deleting['batch/probe-p14'], [
    'branches / Branches: p14_git push origin ":refs/heads/batch/probe-p14"',
    'branches / Branches: p14_api DELETE "${P14_API}/git/refs/heads/batch/probe-p14"',
  ]);
  // Each of those lines is followed at once by the refusal it expects.
  const attempts = {
    tags: ['T3 delete v0.0.0-probe by git push', 'T3 delete v0.0.0-probe through the refs API'],
    branches: ['T4 delete batch/probe-p14 by git push', 'T4 delete batch/probe-p14 through the refs API'],
  };
  for (const [job, names] of Object.entries(attempts)) {
    const lines = scripts().find((s) => s.job === job && s.name !== 'Verdict' && s.text.includes(names[0])).text.split('\n').map((line) => line.trim());
    for (const attempt of names) {
      const at = lines.findIndex((line) => line.includes(`'${attempt}'`));
      assert.ok(at > 0, `the ${job} job tries: ${attempt}`);
      assert.match(lines[at], /^p14_(git_)?expect_refusal /, `${attempt} expects a refusal`);
      assert.match(lines[at - 1], /^p14_(git push origin ":refs|api DELETE)/, `${attempt} follows its delete`);
    }
  }
  // The branches job's last read is of batch/probe-p14's head, after both deletes, and records
  // STATE-CHANGED when the branch is gone.
  const branches = scripts().find((s) => s.job === 'branches' && s.name === 'Branches').text;
  const lastRead = branches.lastIndexOf('head_after="$(p14_ref_sha heads/batch/probe-p14)"');
  assert.ok(lastRead > branches.indexOf("'T4 delete batch/probe-p14 through the refs API'"));
  assert.ok(lastRead > branches.indexOf("'T4 delete batch/probe-p14 by git push'"));
  assert.match(branches.slice(lastRead), /elif \[ -z "\$\{head_after\}" \]; then\n\s*p14_record "\$\{step\}" 'batch\/probe-p14 after' STATE-CHANGED "the branch is gone/);
  // The removals delete refs only from cleanup's list and cleanup-scratch's one ref. (Cleanup
  // names v0.0.0-probe elsewhere only to pick the deployment records of its runs.)
  for (const name of PROTECTED_PROBES) {
    assert.ok(!cleanupRefs().some((ref) => ref.endsWith(name)), `cleanup deletes ${name}`);
  }
  const scratchRemoval = scripts().find((s) => s.job === 'cleanup-scratch' && s.name === 'Remove').text;
  for (const name of PROTECTED_PROBES) assert.ok(!scratchRemoval.includes(name), `cleanup-scratch names ${name}`);
});

// The refs cleanup deletes: the words of its `for ref in ...; do` list.
function cleanupRefs() {
  const text = scripts().find((s) => s.job === 'cleanup' && s.name === 'Remove').text;
  return text.match(/for ref in ([^;]+); do/)[1].trim().split(/\s+/);
}

test('cleanup removes every unprotected probe ref the kit names, and never the scratch branch', () => {
  const refs = cleanupRefs();
  for (const ref of [
    'heads/probe-p14-control',
    'heads/probe-p14-control-api',
    'heads/probe-p14-t9',
    'heads/v9.9.9',
    'heads/probe-p14-capability',
    'tags/probe-p14-control-tag',
    'tags/probe-p14-control-tag-api',
    'tags/probe-p14-t10',
  ]) {
    assert.ok(refs.includes(ref), `cleanup deletes ${ref}`);
  }
  assert.ok(!refs.includes('heads/probe-p14-scratch'), 'cleanup leaves the branch it may run from');
  assert.ok(refs.every((ref) => /^(heads|tags)\/(probe-p14-|v9\.9\.9$|batch\/probe-token$)/.test(ref)), refs.join(' '));
});

// Runs cleanup's Remove script against a fake GitHub: a stand-in `curl` first on PATH that answers
// from a list of media-mcp versions (each {id, tags}), deletes those it is asked to (but the ids
// in `refuse`), and answers every other call with nothing there. Returns the exit status, the
// recorded lines, the log and the calls the script made.
const hasShellTools = () =>
  ['bash', 'jq'].every((tool) => {
    const probe = spawnSync(tool, ['--version'], { encoding: 'utf8' });
    return !probe.error && probe.status === 0;
  });
function runCleanup({ buildShas, versions = [], refuse = [] }) {
  const dir = mkdtempSync(join(tmpdir(), 'p14-cleanup-'));
  try {
    mkdirSync(join(dir, 'bin'));
    const state = join(dir, 'state.json');
    const calls = join(dir, 'calls.txt');
    writeFileSync(state, JSON.stringify(versions));
    writeFileSync(calls, '');
    const fakeCurl = `#!${process.execPath}
const fs = require('node:fs');
const args = process.argv.slice(2);
const opt = (name) => args[args.indexOf(name) + 1];
const method = args.includes('--request') ? opt('--request') : 'GET';
const url = args[args.length - 1];
fs.appendFileSync(${JSON.stringify(calls)}, method + ' ' + url + '\\n');
let versions = JSON.parse(fs.readFileSync(${JSON.stringify(state)}, 'utf8'));
let status = 404;
let body = { message: 'Not Found' };
const listing = url.match(/\\/packages\\/container\\/media-mcp\\/versions\\?.*page=(\\d+)/);
const one = url.match(/\\/packages\\/container\\/media-mcp\\/versions\\/(\\d+)$/);
if (method === 'GET' && listing) {
  status = 200;
  body = listing[1] === '1' ? versions.map((v) => ({ id: v.id, metadata: { container: { tags: v.tags } } })) : [];
} else if (method === 'DELETE' && one) {
  if (${JSON.stringify(refuse)}.includes(Number(one[1]))) {
    status = 403;
    body = { message: 'refused by the fake' };
  } else {
    versions = versions.filter((v) => v.id !== Number(one[1]));
    fs.writeFileSync(${JSON.stringify(state)}, JSON.stringify(versions));
    status = 204;
    body = {};
  }
} else if (method === 'GET') {
  status = 200;
  body = [];
}
fs.writeFileSync(opt('--output'), JSON.stringify(body));
process.stdout.write(String(status));
`;
    writeFileSync(join(dir, 'bin', 'curl'), fakeCurl);
    chmodSync(join(dir, 'bin', 'curl'), 0o755);
    const script = scripts().find((s) => s.job === 'cleanup' && s.name === 'Remove').text;
    const result = spawnSync('bash', ['-c', script], {
      encoding: 'utf8',
      env: {
        PATH: `${join(dir, 'bin')}:${process.env.PATH}`,
        RUNNER_TEMP: dir,
        GITHUB_STEP_SUMMARY: join(dir, 'summary.md'),
        GITHUB_API_URL: 'https://api.github.invalid',
        GITHUB_REPOSITORY: 'owner/repo',
        GH_TOKEN: 'fake',
        OWNER: 'owner',
        OWNER_TYPE: 'User',
        BUILD_SHAS: buildShas,
        P14_LIB: LIB,
      },
    });
    const read = (name) => (existsSync(join(dir, name)) ? readFileSync(join(dir, name), 'utf8') : '');
    return {
      status: result.status,
      log: result.stdout + result.stderr,
      lines: read('p14-results.txt').split('\n').filter(Boolean),
      calls: read('calls.txt').split('\n').filter(Boolean),
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);
const SHA_OTHER = 'c'.repeat(40);
const leftLine = (lines) => lines.filter((line) => line.startsWith('cleanup | left: media-mcp probe versions |'));

test('cleanup refuses to start, and removes nothing, without the probe build SHAs', (t) => {
  if (!hasShellTools()) {
    t.skip('bash or jq is not available here');
    return;
  }
  for (const buildShas of ['', '   ']) {
    const run = runCleanup({ buildShas, versions: [{ id: 1, tags: [`build-${SHA_A}`] }] });
    assert.notEqual(run.status, 0, 'the step fails');
    assert.match(run.log, /::error::Step cleanup needs the probe Batch Branch's commit SHAs/);
    assert.deepEqual(run.calls, [], 'no call was made');
    assert.equal(run.lines.length, 1);
    assert.match(run.lines[0], /^cleanup \| the probe build SHAs \| OTHER-ERROR \| none given/);
  }
});

test("cleanup lists the media-mcp versions left with any probe tag: LEFT none, or STATE-CHANGED", (t) => {
  if (!hasShellTools()) {
    t.skip('bash or jq is not available here');
    return;
  }
  const probeOnly = [
    { id: 1, tags: [`build-${SHA_A}`] },
    { id: 2, tags: ['v0.0.1-probe'] },
    { id: 3, tags: [`build-${SHA_B}`, `build-${SHA_A}`] },
  ];
  const notProbe = [
    { id: 4, tags: ['v1.2.3'] },
    { id: 5, tags: [`build-${SHA_OTHER}`] },
    { id: 6, tags: [] },
  ];

  // Every probe version removed: nothing is left, and the versions that are not the probe's stay.
  const clean = runCleanup({ buildShas: `${SHA_A} ${SHA_B}`, versions: [...probeOnly, ...notProbe] });
  // Each removal names its own version's tags (they are read before any delete).
  for (const { id, tags } of probeOnly) {
    const line = `cleanup | media-mcp version ${id} (${tags.join(',')}) | REMOVED | HTTP 204`;
    assert.ok(clean.lines.includes(line), `${line}\n${clean.lines.join('\n')}`);
  }
  assert.ok(!clean.calls.some((call) => /media-mcp\/versions\/[456]$/.test(call)), 'no other version is deleted');
  assert.deepEqual(leftLine(clean.lines), ['cleanup | left: media-mcp probe versions | LEFT | none']);

  // A version that also holds another tag is not deleted, so it is left: STATE-CHANGED.
  const mixed = runCleanup({ buildShas: `${SHA_A} ${SHA_B}`, versions: [...probeOnly, { id: 7, tags: [`build-${SHA_B}`, 'latest'] }, ...notProbe] });
  assert.equal(leftLine(mixed.lines).length, 1);
  assert.match(leftLine(mixed.lines)[0], new RegExp(`\\| STATE-CHANGED \\| still there: 7 \\(build-${SHA_B},latest\\)`));
  assert.ok(!mixed.calls.some((call) => call.endsWith('/media-mcp/versions/7')), 'the mixed version is not deleted');

  // A refused removal leaves its version, and the listing names it.
  const refused = runCleanup({ buildShas: `${SHA_A}\n${SHA_B}`, versions: [...probeOnly, ...notProbe], refuse: [2] });
  assert.ok(refused.lines.some((line) => line.includes('media-mcp version 2 (v0.0.1-probe) | REMOVAL-REFUSED |')));
  assert.match(leftLine(refused.lines)[0], /\| STATE-CHANGED \| still there: 2 \(v0\.0\.1-probe\)/);

  // The run fails when anything is left, and passes the Verdict when nothing is.
  assert.ok(mixed.lines.some((line) => / \| STATE-CHANGED \| /.test(line)));
  assert.ok(!clean.lines.some((line) => / \| (STATE-CHANGED|REMOVAL-REFUSED|OTHER-ERROR) \| /.test(line)), clean.lines.join('\n'));
});

// P14: each write path's positive control runs in the same run, with the same token, before the
// attempts it controls. An attempt line is any call that writes, dispatches or classifies a refusal.
const ATTEMPT = /p14_git push|p14_dispatch |p14_api (POST|PATCH|PUT|DELETE)|expect_refusal|expect_validate/;
const firstLine = (lines, re) => lines.findIndex((line) => re.test(line));

test('tags, branches, dispatch-release and rerun each record their control before their first attempt', () => {
  const controls = {
    tags: ['p14_control_refs "${step}" tags probe-p14-control-tag'],
    branches: ['p14_control_refs "${step}" heads probe-p14-control'],
    'dispatch-release': ['p14_control_dispatch "${step}"'],
    rerun: ['p14_control_dispatch "${step}"'],
  };
  for (const [job, expected] of Object.entries(controls)) {
    const [main] = scripts().filter((s) => s.job === job && ATTEMPT.test(s.text));
    const lines = main.text.split('\n').map((line) => line.trim());
    const control = firstLine(lines, /^p14_control_/);
    const attempt = firstLine(lines, ATTEMPT);
    assert.ok(control >= 0, `${job} has a control`);
    assert.ok(control < attempt, `${job}: the control (line ${control}) comes before the first attempt (line ${attempt}: ${lines[attempt]})`);
    for (const call of expected) assert.ok(lines.includes(call), `${job} calls ${call}`);
  }
  const branches = scripts().find((s) => s.job === 'branches' && s.name === 'Branches').text;
  assert.ok(
    branches.indexOf("control: write a file to probe-p14-control through the contents API") <
      branches.indexOf('T4 write a file to batch/probe-p14 through the contents API'),
    'the contents-API control comes before the contents-API attempt',
  );
  const rerun = scripts().find((s) => s.job === 'rerun').text;
  assert.ok(rerun.indexOf('control: re-run the noop run') < rerun.indexOf("'T6 re-run of the whole run'"));
});

test('the control helpers record CONTROL-SUCCEEDED or CONTROL-FAILED, and clear an earlier copy first', () => {
  const body = (name) => LIB.slice(LIB.indexOf(`${name}() {`), LIB.indexOf('\n    }\n', LIB.indexOf(`${name}() {`)));
  const refs = body('p14_control_refs');
  assert.ok(refs.indexOf('p14_fresh_ref "$1" "$2/$3"') < refs.indexOf('p14_git push'));
  assert.ok(refs.indexOf('p14_fresh_ref "$1" "$2/$3-api"') < refs.indexOf('p14_api POST'));
  assert.match(refs, /p14_git_expect_success/);
  assert.match(refs, /p14_expect_success/);
  const dispatch = body('p14_control_dispatch');
  for (const result of ['CONTROL-SUCCEEDED', 'CONTROL-FAILED', 'DISPATCH-NOT-AVAILABLE']) assert.match(dispatch, new RegExp(result));
  assert.match(dispatch, /inputs: \{step: "noop"\}/);
  // The refs the controls make are all in cleanup's list.
  for (const ref of ['heads/probe-p14-control', 'heads/probe-p14-control-api', 'tags/probe-p14-control-tag', 'tags/probe-p14-control-tag-api']) {
    assert.ok(cleanupRefs().includes(ref), `cleanup deletes ${ref}`);
  }
});

test('settings says it has no write control before its first write', () => {
  const lines = scripts()
    .find((s) => s.job === 'settings' && s.name === 'Settings')
    .text.split('\n')
    .map((line) => line.trim());
  assert.ok(firstLine(lines, /'control' INFO/) < firstLine(lines, ATTEMPT));
});

test("the verification is byte for byte the real release.yml's command", () => {
  const real = [...new Set(verifyLine(realText))];
  assert.equal(real.length, 1, 'the real release.yml has one verification command');
  const inScratch = allShell().flatMap(({ text }) => verifyLine(text));
  assert.ok(inScratch.length >= 1, 'the scratch workflow runs the verification');
  for (const line of inScratch) assert.equal(line, real[0]);
});

test('every verification step sets the four values the command reads', () => {
  const steps = Object.values(scratch.jobs).flatMap((job) => job.steps ?? []);
  const verifying = steps.filter((step) => typeof step.run === 'string' && step.run.includes('p14_verify'));
  assert.equal(verifying.length, 4);
  for (const step of verifying) {
    for (const key of ['GH_TOKEN', 'IMAGE', 'DIGEST', 'SOURCE_REF', 'SOURCE_DIGEST']) {
      assert.ok(Object.hasOwn(step.env, key), `${step.name} sets ${key}`);
    }
  }
});

test('every run script, and the helpers, pass bash -n', (t) => {
  const probe = spawnSync('bash', ['-c', 'true'], { encoding: 'utf8' });
  if (probe.error || probe.status !== 0) {
    t.skip('bash is not available here');
    return;
  }
  for (const { job, name, text } of allShell()) {
    const result = spawnSync('bash', ['-n'], { input: text, encoding: 'utf8' });
    assert.equal(result.status, 0, `${job} / ${name}: ${result.stderr}`);
  }
});
