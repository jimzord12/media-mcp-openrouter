// The Proof Walk of Milestone 1 (TASK-23, "Release workflow"). It uses the real feature once for
// each acceptance criterion that Delivery can show without GitHub, and prints what it did and what
// it saw, one section per criterion. Run it from the repository root:
//
//   node docs/specs/v1-shared-service/proof-walk-milestone-1/walk.mjs > docs/specs/v1-shared-service/proof-walk-milestone-1/output.txt
//
// It exits 0 only when every proof is green. It uses Node built-ins and `yaml` from the root
// node_modules. Its data is synthetic: a scratch git repository in the system's temporary
// directory, a local HTTP server on 127.0.0.1 standing in for the packages API, and a made-up
// token that is never printed. It prints no local path. It never calls GitHub, a registry or
// OpenRouter; the one optional network use is Docker's build: the pull of the Dockerfile's base
// image and the downloads of the Dockerfile's own steps.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { devNull, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const WORKFLOWS = join(ROOT, '.github', 'workflows');
const RELEASE_TEXT = readFileSync(join(WORKFLOWS, 'release.yml'), 'utf8');
const CI_TEXT = readFileSync(join(WORKFLOWS, 'ci.yml'), 'utf8');
const RELEASE = parse(RELEASE_TEXT);
const CI = parse(CI_TEXT);
const JOBS = RELEASE.jobs ?? {};

const DISPATCH = "github.event_name == 'workflow_dispatch'";
const PUSH = "github.event_name == 'push'";
const VALIDATE_RUN = 'node scripts/release-validate.mjs';
const CHECKOUT = /^actions\/checkout@[0-9a-f]{40}$/;
const CI_CALL = './.github/workflows/ci.yml';

const sections = [];
let current = null;

function section(id, title) {
  current = { id, title, failures: [] };
  sections.push(current);
  console.log(`\n== ${id}: ${title}`);
}
const did = (text) => console.log(`  did:  ${text}`);
const saw = (text) => console.log(`  saw:  ${text}`);
const note = (text) => console.log(`  note: ${text}`);
function expect(ok, text) {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${text}`);
  if (!ok) current.failures.push(text);
}
function close() {
  const green = current.failures.length === 0;
  console.log(`  ${current.id}: ${green ? 'GREEN' : `RED (${current.failures.length} failing)`}`);
}

const asList = (value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]);
const isDispatched = (job) => typeof job.if === 'string' && job.if.startsWith(DISPATCH);
const isPush = (job) => job.if === PUSH;
const runLines = (step) => String(step.run ?? '').split('\n').map((line) => line.trim()).filter((line) => line !== '');
const allSteps = () => Object.entries(JOBS).flatMap(([name, job]) => asList(job.steps).map((step) => ({ name, step })));
const findStep = (job, id) => asList(job?.steps).find((step) => step.id === id);

// ------------------------------------------------------------------ a small GitHub expression evaluator
// Enough of the expression language for the concurrency settings: string literals, context paths,
// ==, !=, &&, ||, parentheses and format(). Strings compare ignoring case, as GitHub's do.
function evaluate(expression, context) {
  const tokens = [];
  const pattern = /\s*(?:('(?:[^']|'')*')|(==|!=|&&|\|\||[(),])|([A-Za-z_][A-Za-z0-9_.-]*))/y;
  let rest = expression.trim();
  pattern.lastIndex = 0;
  while (pattern.lastIndex < rest.length) {
    const match = pattern.exec(rest);
    if (!match) throw new Error(`cannot read the expression: ${expression}`);
    if (match[1]) tokens.push({ kind: 'string', value: match[1].slice(1, -1).replaceAll("''", "'") });
    else if (match[2]) tokens.push({ kind: 'op', value: match[2] });
    else tokens.push({ kind: 'name', value: match[3] });
    if (/^\s*$/.test(rest.slice(pattern.lastIndex))) break;
  }
  let at = 0;
  const peek = () => tokens[at];
  const take = (value) => {
    const token = tokens[at];
    if (value !== undefined && token?.value !== value) throw new Error(`expected ${value} in: ${expression}`);
    at += 1;
    return token;
  };
  const truthy = (value) => value !== false && value !== null && value !== undefined && value !== '' && value !== 0;
  const equal = (a, b) => (typeof a === 'string' && typeof b === 'string' ? a.toLowerCase() === b.toLowerCase() : a === b);
  function primary() {
    const token = take();
    if (!token) throw new Error(`unexpected end of: ${expression}`);
    if (token.kind === 'string') return token.value;
    if (token.value === '(') {
      const value = or();
      take(')');
      return value;
    }
    if (token.kind === 'name') {
      if (token.value === 'true') return true;
      if (token.value === 'false') return false;
      if (token.value === 'format' && peek()?.value === '(') {
        take('(');
        const args = [or()];
        while (peek()?.value === ',') {
          take(',');
          args.push(or());
        }
        take(')');
        return String(args[0]).replace(/\{(\d+)\}/g, (_, n) => String(args[Number(n) + 1]));
      }
      return token.value.split('.').reduce((value, key) => (value == null ? undefined : value[key]), context);
    }
    throw new Error(`unexpected ${token.value} in: ${expression}`);
  }
  function comparison() {
    let left = primary();
    while (peek()?.value === '==' || peek()?.value === '!=') {
      const op = take().value;
      const right = primary();
      left = op === '==' ? equal(left, right) : !equal(left, right);
    }
    return left;
  }
  function and() {
    let left = comparison();
    while (peek()?.value === '&&') {
      take();
      const right = comparison();
      left = truthy(left) ? right : left;
    }
    return left;
  }
  function or() {
    let left = and();
    while (peek()?.value === '||') {
      take();
      const right = and();
      left = truthy(left) ? left : right;
    }
    return left;
  }
  const value = or();
  if (at !== tokens.length) throw new Error(`unread tokens in: ${expression}`);
  return value;
}

// A workflow value: a plain value, one whole ${{ }} (its own type), or a template of several.
function resolve(value, context) {
  if (typeof value !== 'string') return value;
  const whole = /^\$\{\{(.*)\}\}$/s.exec(value);
  if (whole && !whole[1].includes('}}')) return evaluate(whole[1], context);
  return value.replace(/\$\{\{(.*?)\}\}/g, (_, expression) => String(evaluate(expression, context)));
}

// ------------------------------------------------------------------ the scratch git repository
const SCRATCH = mkdtempSync(join(tmpdir(), 'proof-walk-m1-'));
const GIT_ENV = { PATH: process.env.PATH ?? '', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: devNull };
function git(...args) {
  const result = spawnSync('git', ['-c', 'user.name=Proof Walk', '-c', 'user.email=proof-walk@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'init.defaultBranch=main', ...args], { cwd: SCRATCH, encoding: 'utf8', env: GIT_ENV });
  if (result.status !== 0) throw new Error(`git ${args[0]} failed in the scratch repository`);
  return result.stdout.trim();
}

function runValidate(vars) {
  const result = spawnSync(process.execPath, [join(ROOT, 'scripts', 'release-validate.mjs')], {
    cwd: SCRATCH,
    encoding: 'utf8',
    env: { ...GIT_ENV, ...vars },
  });
  return { status: result.status, out: `${result.stdout}${result.stderr}`.trim() };
}

// ------------------------------------------------------------------ P1
function walkP1() {
  section('P1', 'only a valid version tag, on main, at expected_commit, by listed actors, with valid inputs gets past validate; a push only builds after the checks');
  git('init', '-q');
  git('commit', '-q', '--allow-empty', '-m', 'A: on main');
  const onMain = git('rev-parse', 'HEAD');
  git('commit', '-q', '--allow-empty', '-m', 'B: not on main');
  const offMain = git('rev-parse', 'HEAD');
  git('update-ref', 'refs/remotes/origin/main', onMain);
  did('built a scratch git repository: commit A is origin/main, commit B is a child of A that is not on main');

  const valid = {
    GITHUB_REF_TYPE: 'tag',
    GITHUB_REF_NAME: 'v1.2.3',
    GITHUB_SHA: onMain,
    INPUT_EXPECTED_COMMIT: onMain,
    GITHUB_ACTOR: 'owner-user',
    GITHUB_TRIGGERING_ACTOR: 'owner-user',
    RELEASE_ACTORS: 'owner-user',
    INPUT_MODE: 'deploy',
    INPUT_CHECKS: 'full',
    INPUT_PERSIST_FROM: '',
    INPUT_ROLLED_BACK_FROM: '',
    INPUT_SINCE: '',
  };
  const cases = [
    ['a valid dispatch: tag v1.2.3 at commit A = expected_commit, owner-user listed, mode deploy', {}, 0, 'release-validate: passed'],
    ['a branch ref (named v1.2.3, like a version)', { GITHUB_REF_TYPE: 'branch' }, 1, 'release-validate: refused: ref-type'],
    ['a tag that is not a release version (v0.0.0-probe)', { GITHUB_REF_NAME: 'v0.0.0-probe' }, 1, 'release-validate: refused: ref-name'],
    ['a tag not on main (commit B, expected_commit B)', { GITHUB_SHA: offMain, INPUT_EXPECTED_COMMIT: offMain }, 1, 'release-validate: refused: on-main'],
    ['a commit other than expected_commit (tag at A, expected B)', { INPUT_EXPECTED_COMMIT: offMain }, 1, 'release-validate: refused: commit'],
    ['an actor not on RELEASE_ACTORS', { GITHUB_ACTOR: 'zz-stranger-actor' }, 1, 'release-validate: refused: actor'],
    ['a triggering actor not on RELEASE_ACTORS (a re-run by someone else)', { GITHUB_TRIGGERING_ACTOR: 'zz-stranger-trigger' }, 1, 'release-validate: refused: triggering-actor'],
    ['github-actions[bot] as the actor, even when listed', { GITHUB_ACTOR: 'github-actions[bot]', RELEASE_ACTORS: 'owner-user,github-actions[bot]' }, 1, 'release-validate: refused: actor'],
    ['github-actions[bot] as the triggering actor, even when listed', { GITHUB_TRIGGERING_ACTOR: 'github-actions[bot]', RELEASE_ACTORS: 'owner-user,github-actions[bot]' }, 1, 'release-validate: refused: triggering-actor'],
    ['an empty RELEASE_ACTORS', { RELEASE_ACTORS: '' }, 1, 'release-validate: refused: actor'],
    ['RELEASE_ACTORS holding only separators', { RELEASE_ACTORS: ' , ,' }, 1, 'release-validate: refused: actor'],
    ['a bad input: mode zz-mode-marker', { INPUT_MODE: 'zz-mode-marker' }, 1, 'release-validate: refused: input-mode'],
    ['a bad input: expected_commit in upper case', { INPUT_EXPECTED_COMMIT: onMain.toUpperCase() }, 1, 'release-validate: refused: input-expected-commit'],
    ['a bad input: checks zz-checks-marker', { INPUT_CHECKS: 'zz-checks-marker' }, 1, 'release-validate: refused: input-checks'],
    ['a bad input: persist_from zz-persist-marker', { INPUT_PERSIST_FROM: 'zz-persist-marker' }, 1, 'release-validate: refused: input-persist-from'],
    ['a bad input: mode rollback with no rolled_back_from', { INPUT_MODE: 'rollback' }, 1, 'release-validate: refused: input-rolled-back-from'],
    ['a bad input: mode logs with since 2026-02-30T00:00:00Z', { INPUT_MODE: 'logs', INPUT_SINCE: '2026-02-30T00:00:00Z' }, 1, 'release-validate: refused: input-since'],
  ];
  const markers = ['zz-', 'v1.2.3', onMain, onMain.slice(0, 7), offMain.slice(0, 7), 'owner-user'];
  did('ran the real scripts/release-validate.mjs as a command in that repository, once per case (environment variables only, as the workflow passes them)');
  for (const [label, changes, code, line] of cases) {
    const result = runValidate({ ...valid, ...changes });
    saw(`${label} -> exit ${result.status}, printed "${result.out}"`);
    expect(result.status === code && result.out === line, `exit ${code} and "${line}"`);
    const leaked = markers.filter((marker) => result.out.includes(marker));
    expect(leaked.length === 0, 'the line names no actor, ref, commit or input value');
  }

  did('read .github/workflows/release.yml: its triggers and the push chain');
  const triggers = Object.keys(RELEASE.on ?? {});
  saw(`triggers: ${triggers.join(', ')}; push branches: ${JSON.stringify(RELEASE.on?.push?.branches)}`);
  expect(JSON.stringify(triggers) === JSON.stringify(['push', 'workflow_dispatch']), 'no pull_request trigger: only a push to a branch and a dispatch start a run');
  expect(JSON.stringify(RELEASE.on?.push) === JSON.stringify({ branches: ['batch/**'] }), 'a push runs only on batch/** (no tags, no main)');
  const pushJobs = Object.entries(JOBS).filter(([, job]) => isPush(job)).map(([name]) => name);
  const pushEnvironments = pushJobs.filter((name) => JOBS[name].environment !== undefined);
  saw(`push jobs: ${pushJobs.join(', ')}; push jobs declaring an Environment: ${pushEnvironments.length === 0 ? 'none' : pushEnvironments.join(', ')}`);
  expect(pushEnvironments.length === 0, 'no push job declares an Environment, so no push reaches production');
  const unconditioned = Object.entries(JOBS).filter(([, job]) => !isPush(job) && !isDispatched(job)).map(([name]) => name);
  expect(unconditioned.length === 0, `every job names its trigger in its if (unconditioned: ${unconditioned.join(', ') || 'none'})`);
  saw(`push-checks uses ${JOBS['push-checks']?.uses}; push-build needs ${JSON.stringify(JOBS['push-build']?.needs)}`);
  expect(JOBS['push-checks']?.uses === CI_CALL, 'push-checks calls ci.yml');
  expect(asList(JOBS['push-build']?.needs).includes('push-checks'), 'push-build needs push-checks: an image is built only after the checks pass');
  close();
}

// ------------------------------------------------------------------ P2
// The registry's refusal of a pull by its rate limit: HTTP 429, Docker Hub's "toomanyrequests".
const REGISTRY_REFUSED = /\b429\b|toomanyrequests|too many requests|rate[ -]limit/i;
// A download inside the build refused for TLS trust: a proxy that re-signs HTTPS with a certificate
// authority the build container does not trust (Node's and OpenSSL's wordings of that one fault).
const CERT_UNTRUSTED = /SELF_SIGNED_CERT_IN_CHAIN|self[- ]signed certificate in (the )?certificate chain|UNABLE_TO_GET_ISSUER_CERT_LOCALLY|unable to get local issuer certificate|certificate verify failed/i;

function walkP2() {
  section('P2', "the image is built only after every check passes on the commit, carries the commit in its revision label, and its attestation is verified before anything follows");
  did('read .github/workflows/release.yml: the needs of the two build jobs, their build, attest and verify steps');
  saw(`build needs ${JSON.stringify(JOBS.build?.needs)}; checks uses ${JOBS.checks?.uses}; deploy needs ${JSON.stringify(JOBS.deploy?.needs)}`);
  expect(asList(JOBS.build?.needs).includes('checks') && JOBS.checks?.uses === CI_CALL, 'the dispatched build needs checks, which calls the whole of ci.yml on the tag\'s commit');
  expect(asList(JOBS['push-build']?.needs).includes('push-checks') && JOBS['push-checks']?.uses === CI_CALL, 'the push build needs push-checks, which calls ci.yml');
  expect(asList(JOBS.deploy?.needs).includes('build'), 'deploy needs build, so nothing follows before the build job (and its verification) succeeds');

  let dockerLine = null;
  for (const name of ['push-build', 'build']) {
    const job = JOBS[name];
    const ids = asList(job?.steps).map((step) => step.id ?? '(checkout)');
    saw(`${name} steps: ${ids.join(', ')}`);
    const build = findStep(job, 'build');
    const lines = runLines(build ?? {});
    const docker = lines.filter((line) => line.startsWith('docker build '));
    if (name === 'push-build') dockerLine = docker[0] ?? null;
    saw(`${name} build line: ${docker[0] ?? '(none)'}`);
    expect(build?.env?.COMMIT === '${{ github.sha }}', `${name}: COMMIT is github.sha, the run's own commit`);
    expect(docker.length === 1 && docker[0].includes('--label "org.opencontainers.image.revision=${COMMIT}"'), `${name}: one docker build, labelled org.opencontainers.image.revision=<the commit>`);
    const pushAt = lines.findIndex((line) => line.startsWith('docker push "${tag}"'));
    const digestAt = lines.findIndex((line) => line.startsWith('digest="$(docker image inspect') && line.includes('"${tag}"'));
    saw(`${name}: docker push at line ${pushAt + 1}, digest read from the pushed tag's RepoDigests at line ${digestAt + 1}`);
    expect(pushAt >= 0 && digestAt > pushAt, `${name}: the digest is read from this run's own push`);
    expect(!lines.some((line) => /docker pull|buildx|--cache|crane |skopeo|manifest inspect/.test(line)), `${name}: no pull, buildx, cache import or registry lookup`);
    const attest = findStep(job, 'attest');
    const verify = findStep(job, 'verify');
    expect(attest?.with?.['subject-digest'] === '${{ steps.build.outputs.digest }}', `${name}: the attestation's subject is the digest the build returned`);
    const verifyLine = runLines(verify ?? {}).find((line) => line.startsWith('gh attestation verify ')) ?? '(none)';
    saw(`${name} verify: ${verifyLine}`);
    expect(verifyLine === 'gh attestation verify "oci://${IMAGE}@${DIGEST}" --repo "${GITHUB_REPOSITORY}" --signer-workflow "${GITHUB_REPOSITORY}/.github/workflows/release.yml" --source-ref "${SOURCE_REF}" --source-digest "${SOURCE_DIGEST}"', `${name}: rollback's exact verification command`);
    expect(verify?.env?.DIGEST === '${{ steps.build.outputs.digest }}' && verify?.env?.SOURCE_REF === '${{ github.ref }}' && verify?.env?.SOURCE_DIGEST === '${{ github.sha }}', `${name}: verified against the build's digest, the run's ref and its commit`);
    expect(runLines(verify ?? {}).at(-1) === 'exit 1' && !('continue-on-error' in (verify ?? {})), `${name}: a failed verification fails the job`);
    const verifyAt = ids.indexOf('verify');
    expect(verifyAt > ids.indexOf('attest') && verifyAt > ids.indexOf('build') && ids.slice(verifyAt + 1).every((id) => ['summary', 'prune'].includes(id)), `${name}: verify comes after attest, and only the summary (and the pruning) after it`);
  }

  const docker = spawnSync('docker', ['info'], { encoding: 'utf8' });
  if (docker.status !== 0 || docker.error) {
    note('the local docker build is not shown here: Docker is not running on this machine (docker info failed)');
  } else if (!dockerLine) {
    expect(false, 'a docker build line to run');
  } else {
    const tag = `proof-walk-m1:local-${process.pid}`;
    const commit = '0123456789abcdef0123456789abcdef01234567';
    did(`ran push-build's own docker build line from the file, in the repository root, with COMMIT=${commit}, a throwaway local tag, no push and no login`);
    const built = spawnSync('bash', ['-c', `set -euo pipefail\n${dockerLine}`], {
      cwd: ROOT,
      encoding: 'utf8',
      env: { ...process.env, COMMIT: commit, SOURCE_URL: 'https://example.invalid/proof-walk', tag },
    });
    // Only three failures are not the build's own: Docker not running (above), the registry
    // refusing the base image's pull by its rate limit, and a download inside the build refused
    // because the machine's proxy certificate is not trusted there. Any other failure fails P2.
    const output = `${built.stderr ?? ''}\n${built.stdout ?? ''}`;
    const lastError = (re) => output.split('\n').map((line) => line.trim()).filter((line) => re.test(line)).at(-1)?.replaceAll(ROOT, '<root>/') ?? '(no output)';
    if (built.status !== 0 && REGISTRY_REFUSED.test(output)) {
      saw(`docker build exited ${built.status}: ${lastError(REGISTRY_REFUSED)}`);
      note('the local docker build is not shown here: the registry refused the pull of the base image (rate limit)');
    } else if (built.status !== 0 && CERT_UNTRUSTED.test(output)) {
      saw(`docker build exited ${built.status}: ${lastError(CERT_UNTRUSTED)}`);
      note("the local docker build is not shown here: the machine's proxy certificate is not trusted inside the build");
    } else if (built.status !== 0 || built.error) {
      saw(`docker build exited ${built.status ?? built.error?.code}: ${lastError(/\S/)}`);
      expect(false, `the local docker build failed (exit ${built.status ?? built.error?.code}), and not because Docker is not running, the registry refused the pull or the machine's proxy certificate is not trusted inside the build`);
    } else {
      const label = spawnSync('docker', ['image', 'inspect', '--format', '{{ index .Config.Labels "org.opencontainers.image.revision" }}', tag], { encoding: 'utf8' });
      saw(`the built image's org.opencontainers.image.revision label: ${label.stdout.trim()}`);
      expect(label.stdout.trim() === commit, 'the built image carries the commit in its revision label');
      spawnSync('docker', ['image', 'rm', '--force', tag], { encoding: 'utf8' });
      did('removed the local image');
    }
  }
  close();
}

// ------------------------------------------------------------------ P5
function walkP5() {
  section('P5', 'two production runs never run at once and none is cancelled; a push build never shares a group with a production run; called checks never share a group with a CI run');
  did("read both workflows' concurrency and worked out each group with GitHub's expression rules");
  saw(`release.yml: group ${JSON.stringify(RELEASE.concurrency?.group)}, cancel-in-progress ${JSON.stringify(RELEASE.concurrency?.['cancel-in-progress'])}`);
  saw(`ci.yml: group ${JSON.stringify(CI.concurrency?.group)}, cancel-in-progress ${JSON.stringify(CI.concurrency?.['cancel-in-progress'])}`);
  const runs = [
    ['release.yml, a dispatched run on v1.2.3', RELEASE, { github: { event_name: 'workflow_dispatch', ref: 'refs/tags/v1.2.3', workflow: 'Release' } }],
    ['release.yml, a dispatched run on v1.2.4', RELEASE, { github: { event_name: 'workflow_dispatch', ref: 'refs/tags/v1.2.4', workflow: 'Release' } }],
    ['release.yml, a push run on batch/x', RELEASE, { github: { event_name: 'push', ref: 'refs/heads/batch/x', workflow: 'Release' } }],
    ['ci.yml called by a dispatched run on v1.2.3', CI, { github: { event_name: 'workflow_dispatch', ref: 'refs/tags/v1.2.3', workflow: 'Release' } }],
    ['ci.yml called by a push run on batch/x', CI, { github: { event_name: 'push', ref: 'refs/heads/batch/x', workflow: 'Release' } }],
    ['ci.yml, its own run on a pull request', CI, { github: { event_name: 'pull_request', ref: 'refs/pull/7/merge', workflow: 'CI' } }],
    ['ci.yml, its own run on a push to main', CI, { github: { event_name: 'push', ref: 'refs/heads/main', workflow: 'CI' } }],
  ];
  const groups = [];
  for (const [label, workflow, context] of runs) {
    let group;
    let cancel;
    try {
      group = resolve(workflow.concurrency?.group, context);
      cancel = resolve(workflow.concurrency?.['cancel-in-progress'], context);
    } catch (error) {
      group = `(cannot evaluate: ${error.message})`;
    }
    groups.push({ label, group: String(group), cancel });
    saw(`${label}: group "${group}", cancel-in-progress ${JSON.stringify(cancel)}`);
  }
  const [d1, d2, push, calledD, calledP, pr, main] = groups;
  expect(d1.group === d2.group, 'two dispatched runs share one group, so two production runs never run at once');
  expect(d1.cancel === false && d2.cancel === false && push.cancel === false, 'release.yml never cancels a run in progress (cancel-in-progress is the boolean false)');
  expect(push.group !== d1.group, 'a push build run does not share the production group');
  expect(calledD.group !== pr.group && calledD.group !== main.group && calledP.group !== pr.group && calledP.group !== main.group, 'a release\'s called checks never share a group with a CI run');
  expect(calledD.group !== d1.group && calledP.group !== push.group, 'the called checks do not wait on their own caller\'s group');
  expect(calledD.cancel !== true && calledP.cancel !== true && pr.cancel === true && main.cancel !== true, 'only a pull request\'s CI run cancels the one before it');
  close();
}

// ------------------------------------------------------------------ P6
async function walkP6() {
  section('P6', 'least privilege, the production Environment only on dispatched jobs, no imported cache, and the pruning keeps every version-tagged image');
  did('read the permissions and the Environment of every job of release.yml');
  saw(`default permissions: ${JSON.stringify(RELEASE.permissions)}`);
  expect(JSON.stringify(RELEASE.permissions) === JSON.stringify({ contents: 'read' }), 'contents: read by default');
  const writers = [];
  const readers = [];
  for (const [name, job] of Object.entries(JOBS)) {
    const permissions = job.permissions ?? '(the default)';
    saw(`${name}: permissions ${JSON.stringify(permissions)}, environment ${job.environment ?? 'none'}`);
    if (typeof job.permissions === 'string') writers.push(`${name} (${job.permissions})`);
    for (const [scope, level] of Object.entries(job.permissions ?? {})) {
      if (level === 'write') writers.push(`${name}.${scope}`);
      if (level === 'read' && scope !== 'contents') readers.push(`${name}.${scope}`);
    }
  }
  const expectedWriters = ['push-build.packages', 'push-build.id-token', 'push-build.attestations', 'build.packages', 'build.id-token', 'build.attestations'];
  expect(JSON.stringify(writers.sort()) === JSON.stringify(expectedWriters.sort()), `packages, id-token and attestations write in the two build jobs only (found: ${writers.join(', ') || 'none'})`);
  expect(JSON.stringify(readers.sort()) === JSON.stringify(['rollback.attestations', 'rollback.packages']), `packages and attestations read in rollback only (found: ${readers.join(', ') || 'none'})`);
  const envJobs = Object.entries(JOBS).filter(([, job]) => job.environment !== undefined);
  expect(envJobs.every(([, job]) => isDispatched(job) && job.environment === 'production'), 'only dispatched jobs declare an Environment, and it is production');
  expect(JOBS.checks?.environment === undefined && JOBS.checks?.permissions === undefined && JOBS.checks?.secrets === undefined, 'the job that calls ci.yml holds no Environment, permission or secret');
  const cache = /cache-from|cache-to|--cache|buildx|actions\/cache|type=gha|type=registry/i.exec(RELEASE_TEXT);
  saw(`cache import in release.yml: ${cache ? cache[0] : 'none'}`);
  expect(!cache, 'no build imports a cache another ref\'s run can write');

  did('ran the real scripts/prune-build-images.mjs as a command against a local server on 127.0.0.1 serving a synthetic listing');
  const sha = (c) => c.repeat(40);
  const listing = [
    { id: 101, tags: [`build-${sha('1')}`], at: '2026-11-01T08:00:00Z', kind: 'build' },
    { id: 102, tags: [`build-${sha('2')}`], at: '2026-11-02T08:00:00Z', kind: 'build' },
    { id: 103, tags: [`build-${sha('3')}`], at: '2026-11-03T08:00:00Z', kind: 'build' },
    { id: 104, tags: [`build-${sha('4')}`], at: '2026-11-04T08:00:00Z', kind: 'build' },
    { id: 105, tags: [`build-${sha('5')}`], at: '2026-11-05T08:00:00Z', kind: 'build' },
    { id: 106, tags: [`build-${sha('6')}`], at: '2026-11-06T08:00:00Z', kind: 'build' },
    { id: 107, tags: [`build-${sha('7')}`], at: '2026-11-07T08:00:00Z', kind: 'build' },
    { id: 108, tags: [`build-${sha('8')}`], at: '2026-11-08T08:00:00Z', kind: 'build' },
    { id: 201, tags: [`build-${sha('a')}`, 'v1.0.0'], at: '2026-10-01T08:00:00Z', kind: 'version tag beside a build tag' },
    { id: 202, tags: ['v1.1.0'], at: '2026-10-02T08:00:00Z', kind: 'version tag' },
    { id: 203, tags: [], at: '2026-10-03T08:00:00Z', kind: 'untagged' },
    { id: 204, tags: ['latest'], at: '2026-10-04T08:00:00Z', kind: 'other tag' },
    { id: 205, tags: [`build-${sha('b')}`, 'v0.9.0'], at: '2026-09-01T08:00:00Z', kind: 'version tag beside a build tag' },
  ];
  const body = JSON.stringify(listing.map((v) => ({ id: v.id, name: `sha256:${String(v.id).padStart(64, '0')}`, created_at: v.at, updated_at: v.at, metadata: { package_type: 'container', container: { tags: v.tags } } })));
  for (const v of listing) saw(`listing: id ${v.id}, ${v.kind}, tags ${JSON.stringify(v.tags.map((t) => (t.startsWith('build-') ? `build-${t[6]}...` : t)))}, created ${v.at}`);
  const deleted = [];
  const requests = [];
  const server = createServer((request, response) => {
    requests.push(`${request.method} ${request.url.replace(/\?.*$/, '')}`);
    if (request.method === 'GET') {
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(body);
      return;
    }
    if (request.method === 'DELETE') {
      deleted.push(Number(request.url.split('/').pop()));
      response.writeHead(204);
      response.end();
      return;
    }
    response.writeHead(405);
    response.end();
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address();
  // Run asynchronously: the server answering it lives in this process.
  const child = await new Promise((done) => {
    let out = '';
    const proc = spawn(process.execPath, [join(ROOT, 'scripts', 'prune-build-images.mjs')], {
      cwd: ROOT,
      env: { PATH: process.env.PATH ?? '', GH_TOKEN: 'synthetic-proof-walk-token', OWNER: 'example-owner', OWNER_TYPE: 'User', GITHUB_API_URL: `http://127.0.0.1:${port}` },
    });
    proc.stdout.on('data', (chunk) => { out += chunk; });
    proc.stderr.on('data', (chunk) => { out += chunk; });
    proc.on('close', (code) => done({ out, code }));
  });
  server.close();
  saw(`requests the server received: ${requests.join(', ')}`);
  saw(`the script exited ${child.code} and printed "${child.out.trim()}"`);
  saw(`version ids it asked to delete: ${JSON.stringify(deleted)}`);
  const protectedIds = listing.filter((v) => v.kind !== 'build').map((v) => v.id);
  expect(child.code === 0, 'the pruning succeeded');
  expect(JSON.stringify(deleted) === JSON.stringify([101, 102, 103]), 'it deleted exactly the three oldest build-only versions, oldest first, and kept the newest five');
  expect(!deleted.some((id) => protectedIds.includes(id)), `no version-tagged, untagged or otherwise tagged version was deleted (protected: ${protectedIds.join(', ')})`);
  expect(!child.out.includes('synthetic-proof-walk-token') && !/\b10[1-8]\b|\b20[1-5]\b/.test(child.out), 'its output names no token and no version id');
  close();
}

// ------------------------------------------------------------------ P7
function walkP7() {
  section('P7', 'no step can make a paid OpenRouter call: no workflow holds an OpenRouter key');
  const files = readdirSync(WORKFLOWS).filter((name) => /\.ya?ml$/i.test(name)).sort();
  did(`parsed every workflow and read every key and value at every depth (comments are not read): ${files.join(', ')}`);
  for (const file of files) {
    const words = [];
    const collect = (value) => {
      if (Array.isArray(value)) value.forEach(collect);
      else if (value && typeof value === 'object') {
        for (const [key, inner] of Object.entries(value)) {
          words.push(key);
          collect(inner);
        }
      } else if (value !== null && value !== undefined) words.push(String(value));
    };
    collect(parse(readFileSync(join(WORKFLOWS, file), 'utf8')));
    const openrouter = words.filter((word) => /openrouter/i.test(word)).length;
    const secrets = words.filter((word) => /secrets\.|\bsecrets\b/.test(word)).length;
    const keyLike = words.filter((word) => /(API_KEY|APIKEY|api-key)/i.test(word)).length;
    saw(`${file}: a key or value naming OpenRouter ${openrouter} times, a secret ${secrets} times, an API key ${keyLike} times`);
    expect(openrouter === 0 && secrets === 0 && keyLike === 0, `${file} names no OpenRouter key and no secret`);
  }
  close();
}

// ------------------------------------------------------------------ P10
function walkP10() {
  section('P10', 'inputs reach steps only through env:, and every dispatched job needs validate and starts with the checkout and the whole validation, on every attempt');
  did('read every job of release.yml whose if names workflow_dispatch');
  const dispatched = Object.entries(JOBS).filter(([, job]) => isDispatched(job));
  saw(`dispatched jobs: ${dispatched.map(([name]) => name).join(', ')}`);
  expect(dispatched.length > 0 && JOBS.validate && isDispatched(JOBS.validate), 'validate is a dispatched job');
  expect(asList(JOBS.validate?.needs).length === 0, 'validate needs nothing, so it is the first job of a dispatched run');
  for (const [name, job] of dispatched) {
    if (name === 'validate') {
      const ids = asList(job.steps).map((step) => step.uses ?? step.run);
      saw(`validate: steps ${JSON.stringify(ids)}`);
    } else {
      saw(`${name}: needs ${JSON.stringify(job.needs)}`);
      expect(asList(job.needs).includes('validate'), `${name} needs validate`);
    }
    if (job.uses !== undefined) {
      saw(`${name}: calls ${job.uses}; secrets ${JSON.stringify(job.secrets ?? 'none')}, environment ${job.environment ?? 'none'}, permissions ${JSON.stringify(job.permissions ?? 'the default')}`);
      expect(job.uses === CI_CALL && job.secrets === undefined && job.environment === undefined && job.permissions === undefined, `${name} only calls ci.yml, with no secret, Environment or write permission`);
      continue;
    }
    const [first, second] = asList(job.steps);
    saw(`${name}: first step ${first?.uses ?? first?.run ?? '(none)'}; second step ${second?.run ?? second?.uses ?? '(none)'}`);
    expect(CHECKOUT.test(first?.uses ?? '') && first?.with?.['persist-credentials'] === false && first?.with?.['fetch-depth'] === 0 && first?.with?.ref === undefined, `${name} first checks out the run's commit, with main's history and no kept credentials`);
    expect(second?.run === VALIDATE_RUN, `${name} then runs ${VALIDATE_RUN}`);
    expect([first, second].every((step) => step && step.if === undefined && step['continue-on-error'] === undefined), `${name}: neither first step can be skipped or ignored`);
    expect(job['continue-on-error'] === undefined && job.env === undefined, `${name}: no job-level continue-on-error and no job-level env`);
    const inputs = Object.entries(second?.env ?? {});
    expect(inputs.every(([key, value]) => (key === 'RELEASE_ACTORS' && value === '${{ vars.RELEASE_ACTORS }}') || (key.startsWith('INPUT_') && value === `\${{ inputs.${key.slice(6).toLowerCase()} }}`)), `${name}: the validation's env holds RELEASE_ACTORS and the six inputs, each under its own name, and nothing that overrides a GitHub variable`);
  }

  did('read every run: line of every job, and every place an input is read');
  const withExpression = allSteps().filter(({ step }) => typeof step.run === 'string' && step.run.includes('${{'));
  saw(`run: values holding an expression: ${withExpression.length === 0 ? 'none' : withExpression.map(({ name, step }) => `${name}/${step.id ?? step.name}`).join(', ')}`);
  expect(withExpression.length === 0, 'no value reaches a run: line except through env:');
  const inputUses = [];
  for (const [name, job] of Object.entries(JOBS)) {
    for (const [key, value] of Object.entries(job)) {
      if (key !== 'if' && key !== 'steps' && JSON.stringify(value).includes('inputs.')) inputUses.push(`${name}.${key}`);
    }
    for (const step of asList(job.steps)) {
      for (const [key, value] of Object.entries(step)) {
        if (key === 'env') {
          for (const [envKey, envValue] of Object.entries(value)) if (String(envValue).includes('inputs.') && !envKey.startsWith('INPUT_')) inputUses.push(`${name}/${step.id}.env.${envKey}`);
        } else if (JSON.stringify(value).includes('inputs.')) inputUses.push(`${name}/${step.id}.${key}`);
      }
    }
  }
  saw(`inputs read outside a job's if and an INPUT_ env value: ${inputUses.length === 0 ? 'nowhere' : inputUses.join(', ')}`);
  expect(inputUses.length === 0, 'an input is read only in a job\'s if and in the validation\'s INPUT_ env');
  close();
}

// ------------------------------------------------------------------ P14
function walkP14() {
  console.log('\n== P14: the security bar holds against a workflow token, by experiment');
  console.log('  note: not shown by this walk: it is shown by the experiment of TASK-23.7 and its record (live GitHub runs, not Delivery)');
}

try {
  console.log('Proof Walk, Milestone 1 (TASK-23, Release workflow). Synthetic data only; no GitHub, registry or OpenRouter call.');
  walkP1();
  walkP2();
  walkP5();
  await walkP6();
  walkP7();
  walkP10();
  walkP14();
} catch (error) {
  if (current) current.failures.push(`the walk stopped: ${error.message}`);
  console.log(`  the walk stopped: ${error.message}`);
} finally {
  rmSync(SCRATCH, { recursive: true, force: true });
}

console.log('\n== Summary');
for (const { id, failures } of sections) console.log(`  ${id}: ${failures.length === 0 ? 'GREEN' : 'RED'}`);
console.log('  P14: shown by TASK-23.7, not by this walk');
const red = sections.filter((s) => s.failures.length > 0);
console.log(red.length === 0 ? '  All proofs green.' : `  ${red.length} proof(s) red: ${red.map((s) => s.id).join(', ')}`);
process.exitCode = red.length === 0 ? 0 : 1;
