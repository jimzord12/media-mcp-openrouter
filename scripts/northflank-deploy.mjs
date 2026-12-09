// Deploys a release to Northflank: the deploy job of release.yml runs it. In mode deploy it reads
// the service, the job and every page of the job's runs; refuses while a migration run is still
// active; prints the digest the service runs now and the new one; then runs the migration job on
// the new digest and polls it for at most 10 minutes. Any unexpected answer up to there stops it
// before the service changes: the service changes only after the migration passed. Then it sets
// the service's image to the new digest, resumes the service and polls its rollout for at most
// 10 minutes until COMPLETED. No call is retried. It prints fixed words, env names, HTTP codes,
// the two digests, enum statuses, seconds and counts, never another value it read.
// In mode summary it makes no network call: it reads the run's facts (the two digest lines of the
// deploy output, the schema tag of the migration journal, at the deployed commit or by git show at
// the rolled-back-from tag, and the smoke output's fixed-format lines), prints them and appends
// them as Markdown to the step summary. A fact it cannot read is named missing or unreadable,
// never guessed. It prints fixed words, env names in failure lines and validated values only.
// In mode smoke-precheck it makes no network call and reads no file: it refuses checks full when
// no smoke token is set, and never falls back to basic. It sees only whether the token is set.
// In mode rollback, run on the tag of an earlier version, it resolves that version's GHCR tag
// once to a digest, checks that the manifest's bytes hash to it, that the image's revision label
// in the config blob (whose bytes hash to the manifest's config digest) is the tag's commit, and
// verifies that digest's attestation with gh, as the build jobs do, retried up to three times.
// Only then does it call Northflank: the read calls, the active-run refusal, the two digest lines,
// then the image change to that digest, the resume and the rollout, with no migration. It trusts
// no tag or label alone: the digest it deploys is the one whose bytes it hashed and whose
// attestation gh verified. Its registry reads are anonymous, and gh gets no Northflank name.
// In mode pause, run on the failed version's tag, it makes one GET of the public /healthz for the
// log only, then pauses the service with one Northflank call and no read call before it. The
// pause is checked from outside, by the public /healthz, never by a Northflank field: the mode
// passes once two checks in a row, 5 s apart, are not answered 200, within 2 minutes of the pause
// answer, and fails otherwise. From every answer it reads only the status.
// In mode restart it reads the service first and refuses unless its deployment is COMPLETED, then
// restarts the service with one Northflank call. It passes once a poll, every 10 s, sees the
// deployment COMPLETED with the image unchanged and the public /readyz then answers 200, within 5
// minutes of the restart answer, and fails on FAILED, an unexpected answer or the limit. From the
// restart and /readyz answers it reads only the status. No call is retried.
//   node scripts/northflank-deploy.mjs deploy         exits 0 when the mode passed, 1 on any
//                                                      failure
//   node scripts/northflank-deploy.mjs summary         exits 0 when every fact was read and the
//                                                      smoke checks passed, 1 otherwise
//   node scripts/northflank-deploy.mjs smoke-precheck  exits 0 when the checks can run, 1 when
//                                                      refused or on any failure
//   node scripts/northflank-deploy.mjs rollback        exits 0 when the mode passed, 1 on any
//                                                      failure
//   node scripts/northflank-deploy.mjs pause           exits 0 when /healthz stopped answering,
//                                                      1 on any failure
//   node scripts/northflank-deploy.mjs restart         exits 0 when the rollout completed and
//                                                      /readyz answered ready, 1 on any failure
// Mode deploy reads NORTHFLANK_API_TOKEN, NORTHFLANK_PROJECT_ID, NORTHFLANK_SERVICE_ID,
// NORTHFLANK_JOB_ID, DEPLOY_IMAGE, DEPLOY_DIGEST and NORTHFLANK_API_URL (optional).
// Mode summary reads SUMMARY_MODE, SUMMARY_VERSION, SUMMARY_STARTED_AT, SUMMARY_ROLLED_BACK_FROM
// (rollback), SUMMARY_DEPLOY_OUTPUT (deploy, rollback), SUMMARY_CHECKS, SUMMARY_SMOKE_EXIT,
// SUMMARY_SMOKE_OUTPUT (when the smoke step ran) and GITHUB_STEP_SUMMARY.
// Mode smoke-precheck reads SMOKE_CHECKS and SMOKE_TOKEN_SET (true or false) only.
// Mode rollback reads NORTHFLANK_API_TOKEN, NORTHFLANK_PROJECT_ID, NORTHFLANK_SERVICE_ID,
// NORTHFLANK_JOB_ID, ROLLBACK_REPOSITORY, ROLLBACK_VERSION, ROLLBACK_COMMIT, GH_TOKEN (checked
// only: gh reads it itself) and NORTHFLANK_API_URL (optional).
// Mode pause reads NORTHFLANK_API_TOKEN, NORTHFLANK_PROJECT_ID, NORTHFLANK_SERVICE_ID,
// SERVICE_PUBLIC_ORIGIN, NORTHFLANK_API_URL (optional) and, test-only,
// SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP: only its value 1 admits an http origin on 127.0.0.1.
// Mode restart reads the same names as mode pause, the test-only allowance included.
// In mode logs, the Log Watch, it waits 15 minutes from its own start, then reads the service's
// runtime logs page by page, and its memory, from LOGS_SINCE to the end of the wait. Lines outside
// that window are skipped and counted apart. It prints, and appends to the step summary, only
// counts, the time of each error line, the peak memory in percent and its ending, never a line's
// text. It reads NORTHFLANK_API_TOKEN, NORTHFLANK_PROJECT_ID, NORTHFLANK_SERVICE_ID, LOGS_SINCE,
// NORTHFLANK_API_URL (optional) and GITHUB_STEP_SUMMARY.
//   node scripts/northflank-deploy.mjs logs            exits 0 when passed, 2 when errors were
//                                                      found, 1 when the watch could not run
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFile as fsAppendFile, readFile as fsReadFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const DEFAULT_API_URL = 'https://api.northflank.com/v1';
export const MIGRATION_COMMAND = 'node dist/db/migrate.js';
export const POLL_INTERVAL_MS = 10000;
export const MIGRATION_LIMIT_MS = 600000;
export const MAX_MIGRATION_POLLS = 60;
export const ROLLOUT_LIMIT_MS = 600000;
export const MAX_ROLLOUT_POLLS = 60;
export const RUNS_PER_PAGE = 100;
export const MAX_RUN_PAGES = 50;
export const REQUEST_TIMEOUT_MS = 30000;
export const RUN_STATUSES = Object.freeze(['SUCCESS', 'RUNNING', 'FAILED']);
export const DEPLOYMENT_STATUSES = Object.freeze(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED']);
export const STEPS = Object.freeze([
  'usage',
  'config',
  'read-service',
  'read-job',
  'read-job-runs',
  'migration-active',
  'migration-start',
  'migration-poll',
  'migration',
  'error',
  'service-update',
  'service-resume',
  'rollout-poll',
  'rollout',
  'summary-config',
  'summary',
  'summary-write',
  'smoke-precheck-config',
  'smoke-precheck',
  'registry-token',
  'registry-manifest',
  'registry-config',
  'attestation',
  'service-pause',
  'pause',
  'service-state',
  'service-restart',
  'restart-poll',
  'restart',
  'logs-config',
  'read-logs',
  'read-metrics',
  'logs',
]);
export const JOURNAL_PATH = 'shared/migrations/meta/_journal.json';
export const MAX_INPUT_CHARS = 1048576;
export const SMOKE_CHECK_COUNTS = Object.freeze({ basic: 3, full: 11 });
// Fixed: no env name can point the rollback's registry reads elsewhere.
export const REGISTRY_URL = 'https://ghcr.io';
export const MAX_REGISTRY_BYTES = 4194304;
export const GH_ATTEMPTS = 3;
export const GH_RETRY_MS = 10000;
export const GH_TIMEOUT_MS = 60000;
export const REVISION_LABEL = 'org.opencontainers.image.revision';
export const MANIFEST_TYPES = Object.freeze([
  'application/vnd.oci.image.manifest.v1+json',
  'application/vnd.docker.distribution.manifest.v2+json',
]);
export const INDEX_TYPES = Object.freeze([
  'application/vnd.oci.image.index.v1+json',
  'application/vnd.docker.distribution.manifest.list.v2+json',
]);
export const CONFIG_TYPES = Object.freeze([
  'application/vnd.oci.image.config.v1+json',
  'application/vnd.docker.container.image.v1+json',
]);
export const MANIFEST_ACCEPT = [...MANIFEST_TYPES, ...INDEX_TYPES].join(', ');
export const CONFIG_ACCEPT = CONFIG_TYPES.join(', ');
export const PAUSE_LIMIT_MS = 120000;
export const HEALTHZ_PATH = '/healthz';
export const HEALTHZ_INTERVAL_MS = 5000;
export const HEALTHZ_TIMEOUT_MS = 5000;
export const HEALTHZ_STOPPED_IN_A_ROW = 2;
export const MAX_HEALTHZ_CHECKS = 25;
// Test-only: only its exact value '1' admits a loopback http origin. release.yml never sets it.
export const LOOPBACK_ALLOWANCE = 'SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP';
export const RESTART_LIMIT_MS = 300000;
export const MAX_RESTART_POLLS = 30;
export const READYZ_PATH = '/readyz';
// The Release Log Watch Window.
export const LOG_WATCH_MS = 900000;
// Northflank's documented maximum lineLimit.
export const LOG_LINE_LIMIT = 1000;
export const MAX_LOG_PAGES = 20;
export const MAX_WAIT_SLEEPS = 10;
export const ERROR_LEVEL = 50;
export const MAX_MEMORY_PERCENT = 1000;

const PREFIX = 'northflank-deploy: ';
const MODES = Object.freeze(['deploy', 'summary', 'smoke-precheck', 'rollback', 'pause', 'restart', 'logs']);
const DEPS = Object.freeze(['fetch', 'now', 'sleep', 'out', 'err']);
const TOKEN = /^[\x21-\x7e]{1,4096}$/;
const ID = /^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$/;
const IMAGE = /^ghcr\.io\/[a-z0-9][a-z0-9-]{0,38}\/media-mcp$/;
const DIGEST = /^sha256:[0-9a-f]{64}$/;
const API_URL = /^https:\/\/[A-Za-z0-9.-]+(:[0-9]+)?(\/[A-Za-z0-9._~-]+)*$|^http:\/\/127\.0\.0\.1:[0-9]+$/;
const CURSOR = /^[\x21-\x7e]{1,512}$/;
const RUN_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;

// A non-null object that is not an array.
function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fail(step, detail = null) {
  return { ok: false, step, detail };
}

// The env names of a mode, in the order they are checked, each with its rule.
const DEPLOY_ENV = [
  ['token', 'NORTHFLANK_API_TOKEN', (v) => TOKEN.test(v)],
  ['projectId', 'NORTHFLANK_PROJECT_ID', (v) => ID.test(v)],
  ['serviceId', 'NORTHFLANK_SERVICE_ID', (v) => ID.test(v)],
  ['jobId', 'NORTHFLANK_JOB_ID', (v) => ID.test(v)],
  ['image', 'DEPLOY_IMAGE', (v) => IMAGE.test(v)],
  ['digest', 'DEPLOY_DIGEST', (v) => DIGEST.test(v)],
  ['apiUrl', 'NORTHFLANK_API_URL', (v) => v === '' || API_URL.test(v)],
];

// The config of a mode from env, or the first env name that fails its rule. Values are used as
// given, with no trimming. Every mode of this Task reads the deploy names.
export function readConfig(env, mode) {
  const config = {};
  let name = DEPLOY_ENV[0][1];
  try {
    for (const [key, envName, isValid] of DEPLOY_ENV) {
      name = envName;
      const raw = isObject(env) ? env[envName] : undefined;
      const value = raw === undefined ? '' : raw;
      if (typeof value !== 'string' || !isValid(value)) return { ok: false, name };
      config[key] = value;
    }
    if (config.apiUrl === '') config.apiUrl = DEFAULT_API_URL;
    const { token, projectId, serviceId, jobId, apiUrl, image, digest } = config;
    return { ok: true, config: { token, projectId, serviceId, jobId, apiUrl, image, digest } };
  } catch {
    return { ok: false, name };
  }
}

// One request, awaited. Returns { ok: true, status, parsed, data } when the status is accepted and
// the body is a JSON object with an object data (an array data when dataIsArray), else
// { ok: false, detail }. The body of an answer whose status is not accepted is never read.
async function request(deps, config, method, url, accepted, body, dataIsArray = false) {
  const headers = { Authorization: `Bearer ${config.token}`, Accept: 'application/json' };
  const init = { method, headers };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  init.redirect = 'error';
  init.signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  let response;
  let status;
  try {
    const fetchFn = deps.fetch;
    response = await fetchFn(url, init);
    status = response.status;
  } catch {
    return { ok: false, detail: 'network' };
  }
  if (!Number.isInteger(status) || status < 100 || status > 599) return { ok: false, detail: 'network' };
  if (!accepted.includes(status)) return { ok: false, detail: `HTTP ${status}` };
  let parsed;
  try {
    const text = await response.text();
    if (typeof text !== 'string') return { ok: false, detail: 'body' };
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, detail: 'body' };
  }
  if (!isObject(parsed)) return { ok: false, detail: 'body' };
  const dataValid = dataIsArray ? Array.isArray(parsed.data) : isObject(parsed.data);
  if (!dataValid) return { ok: false, detail: 'body' };
  return { ok: true, status, parsed, data: parsed.data };
}

function out(deps, text) {
  const write = deps.out;
  write(PREFIX + text);
}

// The service's current digest and deployment status, or the detail that refuses the answer.
function readService(data, image) {
  const imagePath = isObject(data.deployment) && isObject(data.deployment.external)
    ? data.deployment.external.imagePath
    : undefined;
  if (typeof imagePath !== 'string') return { detail: 'body' };
  const status = isObject(data.status) && isObject(data.status.deployment)
    ? data.status.deployment.status
    : undefined;
  if (!DEPLOYMENT_STATUSES.includes(status)) return { detail: 'body' };
  const prefix = `${image}@`;
  const digest = imagePath.slice(prefix.length);
  if (!imagePath.startsWith(prefix) || !DIGEST.test(digest)) return { detail: 'image' };
  return { digest, status };
}

function isValidRun(run) {
  if (!isObject(run) || typeof run.status !== 'string' || typeof run.concluded !== 'boolean') return false;
  return !Object.hasOwn(run, 'active') || [0, 1, true, false].includes(run.active);
}

function isActiveRun(run) {
  return (
    run.concluded !== true ||
    (run.status !== 'SUCCESS' && run.status !== 'FAILED') ||
    run.active === 1 ||
    run.active === true
  );
}

// Makes the read calls in order (service, job, every page of the job's runs) and prints their
// lines. Does not refuse on active runs: deploy does.
export async function readState(config, deps) {
  try {
    const { apiUrl, projectId, serviceId, jobId } = config;
    const project = `${apiUrl}/projects/${projectId}`;

    const service = await request(deps, config, 'GET', `${project}/services/${serviceId}`, [200]);
    if (!service.ok) return fail('read-service', service.detail);
    const current = readService(service.data, config.image);
    if (current.detail) return fail('read-service', current.detail);
    out(deps, `read service: HTTP ${service.status}, deployment ${current.status}`);

    const job = await request(deps, config, 'GET', `${project}/jobs/${jobId}`, [200]);
    if (!job.ok) return fail('read-job', job.detail);
    if (job.data.id !== jobId) return fail('read-job', 'body');
    out(deps, `read job: HTTP ${job.status}`);

    const runsUrl = `${project}/jobs/${jobId}/runs?per_page=${RUNS_PER_PAGE}`;
    const usedCursors = new Set();
    let url = runsUrl;
    let pages = 0;
    let runs = 0;
    let active = 0;
    let status;
    for (;;) {
      const page = await request(deps, config, 'GET', url, [200]);
      if (!page.ok) return fail('read-job-runs', page.detail);
      pages += 1;
      status = page.status;
      const list = page.data.runs;
      const pagination = page.parsed.pagination;
      if (!Array.isArray(list) || !list.every(isValidRun)) return fail('read-job-runs', 'body');
      if (!isObject(pagination) || typeof pagination.hasNextPage !== 'boolean') {
        return fail('read-job-runs', 'body');
      }
      runs += list.length;
      active += list.filter(isActiveRun).length;
      if (!pagination.hasNextPage) break;
      const cursor = pagination.cursor;
      if (typeof cursor !== 'string' || !CURSOR.test(cursor)) return fail('read-job-runs', 'body');
      // A cursor seen before would loop for ever; more pages than the cap is not a listing to trust.
      if (usedCursors.has(cursor) || pages >= MAX_RUN_PAGES) return fail('read-job-runs', 'pages');
      usedCursors.add(cursor);
      url = `${runsUrl}&cursor=${encodeURIComponent(cursor)}`;
    }
    out(deps, `read job runs: HTTP ${status}, pages ${pages}, runs ${runs}, active ${active}`);

    return { ok: true, previousDigest: current.digest, deploymentStatus: current.status, pages, runs, active };
  } catch {
    return fail('error');
  }
}

// deps.now(), refused when it is not a finite number, so the limit is never measured with NaN.
function readNow(deps) {
  const now = deps.now;
  const value = now();
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('now');
  return value;
}

// Starts the migration run on the new digest and polls it until SUCCESS, a failure or the limit.
// It never retries a call.
export async function runMigration(config, deps) {
  try {
    const { apiUrl, projectId, jobId, image, digest } = config;
    const runsUrl = `${apiUrl}/projects/${projectId}/jobs/${jobId}/runs`;
    const body = {
      deployment: {
        external: { imagePath: `${image}@${digest}` },
        docker: { configType: 'customCommand', customCommand: MIGRATION_COMMAND },
      },
    };

    const start = await request(deps, config, 'POST', runsUrl, [200, 201], body);
    if (!start.ok) return fail('migration-start', start.detail);
    const runId = start.data.id;
    if (typeof runId !== 'string' || !RUN_ID.test(runId)) return fail('migration-start', 'body');
    out(deps, `migration run started: HTTP ${start.status}`);
    const t0 = readNow(deps);

    const sleep = deps.sleep;
    for (let polls = 1; polls <= MAX_MIGRATION_POLLS; polls += 1) {
      await sleep(POLL_INTERVAL_MS);
      const poll = await request(deps, config, 'GET', `${runsUrl}/${encodeURIComponent(runId)}`, [200]);
      if (!poll.ok) return fail('migration-poll', poll.detail);
      const { status, concluded } = poll.data;
      if (typeof status !== 'string' || typeof concluded !== 'boolean') return fail('migration-poll', 'body');
      const elapsed = readNow(deps) - t0;
      // An unexpected status string is never printed.
      if (RUN_STATUSES.includes(status)) out(deps, `migration run: ${status}, ${Math.floor(elapsed / 1000)} s`);
      if (status === 'SUCCESS' && concluded === true) {
        out(deps, 'migration passed');
        return { ok: true, polls };
      }
      if (status === 'FAILED') return fail('migration', 'FAILED');
      if (status !== 'RUNNING' || concluded !== false) return fail('migration', 'status');
      if (elapsed >= MIGRATION_LIMIT_MS || polls === MAX_MIGRATION_POLLS) return fail('migration', 'timeout');
    }
    return fail('migration', 'timeout');
  } catch {
    return fail('error');
  }
}

// The resume, pause or restart call: no body and no Content-Type, and its answer's body is never
// read, whatever the status. Returns { ok: true, status } on 2xx, or on 409 when conflictPasses,
// else { ok: false, detail }.
async function serviceAction(deps, config, url, conflictPasses = true) {
  const headers = { Authorization: `Bearer ${config.token}`, Accept: 'application/json' };
  const init = { method: 'POST', headers, redirect: 'error', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) };
  let status;
  try {
    const fetchFn = deps.fetch;
    const response = await fetchFn(url, init);
    status = response.status;
  } catch {
    return { ok: false, detail: 'network' };
  }
  if (!Number.isInteger(status) || status < 100 || status > 599) return { ok: false, detail: 'network' };
  // 409: the service was already in the state asked for; for a pause, /healthz decides. A restart
  // is never already done, so it passes no 409.
  if ((status >= 200 && status <= 299) || (status === 409 && conflictPasses)) return { ok: true, status };
  return { ok: false, detail: `HTTP ${status}` };
}

// Sets the service's image to the new digest, resumes the service and polls its rollout until
// COMPLETED, a failure or the limit. Runs only after the migration passed; never retries a call.
export async function runRollout(config, deps) {
  try {
    const { apiUrl, projectId, serviceId, image, digest } = config;
    const services = `${apiUrl}/projects/${projectId}/services`;
    const imagePath = `${image}@${digest}`;

    const body = { deployment: { external: { imagePath } } };
    const update = await request(deps, config, 'PATCH', `${services}/deployment/${serviceId}`, [200], body);
    if (!update.ok) return fail('service-update', update.detail);
    out(deps, `service image set: HTTP ${update.status}`);

    const resumed = await serviceAction(deps, config, `${services}/${serviceId}/resume`);
    if (!resumed.ok) return fail('service-resume', resumed.detail);
    out(deps, `service resume: HTTP ${resumed.status}`);
    const t0 = readNow(deps);

    const sleep = deps.sleep;
    for (let polls = 1; polls <= MAX_ROLLOUT_POLLS; polls += 1) {
      await sleep(POLL_INTERVAL_MS);
      const poll = await request(deps, config, 'GET', `${services}/${serviceId}`, [200]);
      if (!poll.ok) return fail('rollout-poll', poll.detail);
      const { deployment, status: serviceStatus } = poll.data;
      const polledPath = isObject(deployment) && isObject(deployment.external)
        ? deployment.external.imagePath
        : undefined;
      if (typeof polledPath !== 'string') return fail('rollout-poll', 'body');
      const status = isObject(serviceStatus) && isObject(serviceStatus.deployment)
        ? serviceStatus.deployment.status
        : undefined;
      if (typeof status !== 'string') return fail('rollout-poll', 'body');
      if (polledPath !== imagePath) return fail('rollout-poll', 'image');
      const elapsed = readNow(deps) - t0;
      // An unexpected status string is never printed.
      if (DEPLOYMENT_STATUSES.includes(status)) out(deps, `rollout: ${status}, ${Math.floor(elapsed / 1000)} s`);
      if (status === 'COMPLETED') {
        out(deps, 'rollout completed');
        return { ok: true, resumeStatus: resumed.status, polls };
      }
      if (status === 'FAILED') return fail('rollout', 'FAILED');
      if (status !== 'PENDING' && status !== 'IN_PROGRESS') return fail('rollout', 'status');
      if (elapsed >= ROLLOUT_LIMIT_MS || polls === MAX_ROLLOUT_POLLS) return fail('rollout', 'timeout');
    }
    return fail('rollout', 'timeout');
  } catch {
    return fail('error');
  }
}

// What a failure says about the service: nothing changes before service-update.
const SUFFIXES = Object.freeze({
  'service-update': '; service may have changed',
  'service-resume': '; service changed',
  'rollout-poll': '; service changed',
  rollout: '; service changed',
  'service-pause': '; service may have changed',
  pause: '; service may have changed',
  'service-restart': '; service may have changed',
  'restart-poll': '; service changed',
  restart: '; service changed',
  // The log watch changes no service: its suffix names its ending instead.
  'logs-config': '; watch could not run',
  'read-logs': '; watch could not run',
  'read-metrics': '; watch could not run',
});

// The summary and precheck steps change no service, so their failure lines have no suffix; nor
// has the log watch's errors found, whose line names its ending itself.
const SUMMARY_STEPS = Object.freeze([
  'summary-config',
  'summary',
  'summary-write',
  'smoke-precheck-config',
  'smoke-precheck',
  'logs',
]);

function failureLine(step, detail) {
  if (step === 'error') return `${PREFIX}failed: error`;
  const suffix = detail === null ? '' : ` (${detail})`;
  if (SUMMARY_STEPS.includes(step)) return `${PREFIX}failed: ${step}${suffix}`;
  const service = Object.hasOwn(SUFFIXES, step) ? SUFFIXES[step] : '; service not changed';
  return `${PREFIX}failed: ${step}${suffix}${service}`;
}

// Prints the final failure line once, and returns the failure. A throw while printing it becomes
// the error failure, whose line is tried once.
function report(deps, outcome) {
  try {
    const err = deps.err;
    err(failureLine(outcome.step, outcome.detail));
    return outcome;
  } catch {
    if (outcome.step !== 'error') {
      try {
        const err = deps.err;
        err(failureLine('error', null));
      } catch {
        // Nothing more can be printed.
      }
    }
    return fail('error');
  }
}

// Mode deploy: config (C4), the read calls, the active-run refusal, the digest lines, the
// migration run, then the image change, resume and rollout, in that order. Never rejects.
export async function deploy(env, deps) {
  try {
    if (!isObject(deps) || !DEPS.every((name) => typeof deps[name] === 'function')) {
      return report(isObject(deps) ? deps : {}, fail('error'));
    }

    const read = readConfig(env, 'deploy');
    if (!read.ok) return report(deps, fail('config', read.name));
    const config = read.config;

    const state = await readState(config, deps);
    if (!state.ok) return report(deps, fail(state.step, state.detail));
    if (state.active > 0) return report(deps, fail('migration-active', String(state.active)));

    // The rollback target, printed before any write call.
    out(deps, `previous digest: ${state.previousDigest}`);
    out(deps, `new digest: ${config.digest}`);

    const migration = await runMigration(config, deps);
    if (!migration.ok) return report(deps, fail(migration.step, migration.detail));

    // The service changes only from here, after the migration passed.
    const rollout = await runRollout(config, deps);
    if (!rollout.ok) return report(deps, fail(rollout.step, rollout.detail));

    out(deps, 'deploy passed');
    return { ok: true, step: null, detail: null };
  } catch {
    return report(isObject(deps) ? deps : {}, fail('error'));
  }
}

// --- Mode summary ---------------------------------------------------------------------------------

const SUMMARY_DEPS = Object.freeze(['readFile', 'appendFile', 'git', 'out', 'err']);
const SUMMARY_MODES = Object.freeze(['deploy', 'rollback', 'smoke']);
const VERSION = /^v[0-9]+\.[0-9]+\.[0-9]+$/;
const ISO_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d{1,9})?(Z|[+-](\d{2}):(\d{2}))$/;
const PATH = /^[^\x00-\x1f\x7f]{1,4096}$/;
const SMOKE_EXIT = /^[0-9]{1,3}$/;
const PREVIOUS_DIGEST_LINE = /^northflank-deploy: previous digest: (sha256:[0-9a-f]{64})$/;
const NEW_DIGEST_LINE = /^northflank-deploy: new digest: (sha256:[0-9a-f]{64})$/;
const JOURNAL_TAG = /^[0-9]{4}_[a-z0-9_]{1,60}$/;
const SMOKE_CHECK_LINE = /^smoke: check ([1-9]|1[01]) ([a-z0-9-]{1,40}): (pass|fail)$/;
const SMOKE_FINAL_LINE = /^smoke: (passed|failed)$/;
const SMOKE_REFUSED_LINE = /^smoke: refused: [a-z0-9-]{1,40}$/;

// Copied from release-validate.mjs's input-since rule, not imported.
function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function isValidTime(value) {
  const match = ISO_TIME.exec(value);
  if (!match) return false;
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
  if (month < 1 || month > 12) return false;
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  if (day < 1 || day > daysInMonth) return false;
  if (hour > 23 || minute > 59 || second > 59) return false;
  if (match[8] !== 'Z' && (Number(match[9]) > 23 || Number(match[10]) > 59)) return false;
  return true;
}

// Text that may be parsed: a string no longer than MAX_INPUT_CHARS.
function isInputText(text) {
  return typeof text === 'string' && text.length <= MAX_INPUT_CHARS;
}

// Splits on \n and drops one trailing \r from each line.
function splitLines(text) {
  return text.split('\n').map((line) => (line.endsWith('\r') ? line.slice(0, -1) : line));
}

// The two digests of the deploy output (C24): each a digest, 'missing' or 'unreadable'.
export function parseDigests(text) {
  try {
    if (!isInputText(text)) return { previous: 'unreadable', next: 'unreadable' };
    const previous = [];
    const next = [];
    for (const line of splitLines(text)) {
      const p = PREVIOUS_DIGEST_LINE.exec(line);
      if (p) previous.push(p[1]);
      const n = NEW_DIGEST_LINE.exec(line);
      if (n) next.push(n[1]);
    }
    const pick = (found) => (found.length === 0 ? 'missing' : found.length === 1 ? found[0] : 'unreadable');
    return { previous: pick(previous), next: pick(next) };
  } catch {
    return { previous: 'unreadable', next: 'unreadable' };
  }
}

// The tag of the journal entry with the highest idx (C25), or 'unreadable'.
export function parseJournal(text) {
  try {
    if (!isInputText(text)) return 'unreadable';
    const journal = JSON.parse(text);
    if (!isObject(journal)) return 'unreadable';
    const entries = journal.entries;
    if (!Array.isArray(entries) || entries.length === 0) return 'unreadable';
    const seen = new Set();
    let last = null;
    for (const entry of entries) {
      if (!isObject(entry)) return 'unreadable';
      const idx = entry.idx;
      if (!Number.isSafeInteger(idx) || idx < 0 || seen.has(idx)) return 'unreadable';
      seen.add(idx);
      if (last === null || idx > last.idx) last = entry;
    }
    const tag = last.tag;
    return typeof tag === 'string' && JOURNAL_TAG.test(tag) ? tag : 'unreadable';
  } catch {
    return 'unreadable';
  }
}

// The smoke output's fixed-format lines (C26). Every other line is ignored; the refusal word is
// never returned.
export function parseSmokeOutput(text, count) {
  try {
    if (!isInputText(text) || !Number.isSafeInteger(count) || count < 1) return { ok: false };
    const checks = [];
    let final = null;
    for (const line of splitLines(text)) {
      const check = SMOKE_CHECK_LINE.exec(line);
      if (check) {
        const n = Number(check[1]);
        if (final !== null || n > count) return { ok: false };
        if (checks.length > 0 && n <= checks[checks.length - 1].n) return { ok: false };
        checks.push({ n, name: check[2], outcome: check[3] });
        continue;
      }
      const end = SMOKE_FINAL_LINE.exec(line);
      const refused = SMOKE_REFUSED_LINE.test(line);
      if (end || refused) {
        if (final !== null) return { ok: false };
        final = end ? end[1] : 'refused';
      }
    }
    return { ok: true, checks, final };
  } catch {
    return { ok: false };
  }
}

// One env value checked by its rule: { value } when it holds, else { word: 'missing' } for a
// required '' or { word: 'unreadable' }. Unset or undefined counts as ''.
function readSummaryEnv(env, name, isValid, emptyIsValid = false) {
  const raw = isObject(env) ? env[name] : undefined;
  const value = raw === undefined ? '' : raw;
  if (typeof value !== 'string') return { word: 'unreadable' };
  if (value === '' && !emptyIsValid) return { word: 'missing' };
  return isValid(value) ? { value } : { word: 'unreadable' };
}

// The text of readFile(path) or of a git answer, or null when it rejects, throws, is not a string
// or is over MAX_INPUT_CHARS.
async function readInput(deps, path) {
  try {
    const readFile = deps.readFile;
    const text = await readFile(path);
    return isInputText(text) ? text : null;
  } catch {
    return null;
  }
}

async function readGitJournal(deps, tag) {
  try {
    const git = deps.git;
    const answer = await git(['show', `refs/tags/${tag}:${JOURNAL_PATH}`]);
    if (!isObject(answer) || answer.status !== 0) return null;
    const stdout = answer.stdout;
    return isInputText(stdout) ? stdout : null;
  } catch {
    return null;
  }
}

// A fact as printed: the value, or its word. In Markdown, a value is in backticks.
const shown = (fact) => (Object.hasOwn(fact, 'value') ? fact.value : fact.word);
const marked = (fact) => (Object.hasOwn(fact, 'value') ? `\`${fact.value}\`` : fact.word);

// Mode summary (C20 to C29): reads the facts, prints them, appends them as Markdown to the step
// summary, then prints the final line. Never rejects.
export async function summary(env, deps) {
  try {
    if (!isObject(deps) || !SUMMARY_DEPS.every((name) => typeof deps[name] === 'function')) {
      return report(isObject(deps) ? deps : {}, fail('error'));
    }

    // The env, in C22's order. Each entry is [name, fact]; the first failing one is the detail.
    const checked = [];
    const check = (name, isValid, emptyIsValid) => {
      const fact = readSummaryEnv(env, name, isValid, emptyIsValid);
      checked.push([name, fact]);
      return fact;
    };
    const modeFact = check('SUMMARY_MODE', (v) => SUMMARY_MODES.includes(v));
    const versionFact = check('SUMMARY_VERSION', (v) => VERSION.test(v));
    const startedFact = check('SUMMARY_STARTED_AT', isValidTime);
    const mode = Object.hasOwn(modeFact, 'value') ? modeFact.value : null;
    const isPath = (v) => PATH.test(v);

    let rolledBackFact = null;
    let deployOutputFact = null;
    let checksFact = null;
    let exitFact = null;
    let smokeOutputFact = null;
    if (mode !== null) {
      if (mode === 'rollback') rolledBackFact = check('SUMMARY_ROLLED_BACK_FROM', (v) => VERSION.test(v));
      if (mode !== 'smoke') deployOutputFact = check('SUMMARY_DEPLOY_OUTPUT', isPath);
      checksFact = check('SUMMARY_CHECKS', (v) => Object.hasOwn(SMOKE_CHECK_COUNTS, v));
      exitFact = check('SUMMARY_SMOKE_EXIT', (v) => v === '' || SMOKE_EXIT.test(v), true);
      if (!(Object.hasOwn(exitFact, 'value') && exitFact.value === '')) {
        smokeOutputFact = check('SUMMARY_SMOKE_OUTPUT', isPath);
      }
    }
    const summaryFact = check('GITHUB_STEP_SUMMARY', isPath);
    const configFailure = checked.find(([, fact]) => !Object.hasOwn(fact, 'value'));

    // The reads, in C23's order, each at most once.
    let previousFact = null;
    let nextFact = null;
    let schemaFact = null;
    if (mode === 'deploy' || mode === 'rollback') {
      if (Object.hasOwn(deployOutputFact, 'value')) {
        const text = await readInput(deps, deployOutputFact.value);
        const digests = parseDigests(text === null ? undefined : text);
        previousFact = DIGEST.test(digests.previous) ? { value: digests.previous } : { word: digests.previous };
        nextFact = DIGEST.test(digests.next) ? { value: digests.next } : { word: digests.next };
      } else {
        previousFact = { word: deployOutputFact.word };
        nextFact = { word: deployOutputFact.word };
      }

      let journal = null;
      if (mode === 'deploy') {
        journal = await readInput(deps, JOURNAL_PATH);
        schemaFact = { word: 'unreadable' };
      } else if (Object.hasOwn(rolledBackFact, 'value')) {
        journal = await readGitJournal(deps, rolledBackFact.value);
        schemaFact = { word: 'unreadable' };
      } else {
        schemaFact = { word: rolledBackFact.word };
      }
      if (journal !== null) {
        const tag = parseJournal(journal);
        schemaFact = tag === 'unreadable' ? { word: 'unreadable' } : { value: tag };
      }
    }

    // The smoke result word (C26), the first rule that applies.
    let smokeResult = null;
    let smokeChecks = null;
    let count = 0;
    if (mode !== null) {
      const exitValid = Object.hasOwn(exitFact, 'value');
      const checksValid = Object.hasOwn(checksFact, 'value');
      if (exitValid && exitFact.value === '') {
        smokeResult = 'not run';
      } else if (!exitValid || !checksValid) {
        smokeResult = 'unreadable';
      } else if (!Object.hasOwn(smokeOutputFact, 'value')) {
        smokeResult = smokeOutputFact.word;
      } else {
        count = SMOKE_CHECK_COUNTS[checksFact.value];
        const text = await readInput(deps, smokeOutputFact.value);
        const parsed = text === null ? { ok: false } : parseSmokeOutput(text, count);
        if (parsed.ok !== true) {
          smokeResult = 'unreadable';
        } else if (exitFact.value === '2') {
          smokeResult = 'refused';
        } else {
          const all = parsed.checks.length === count && parsed.checks.every((c) => c.outcome === 'pass');
          smokeResult = exitFact.value === '0' && parsed.final === 'passed' && all ? 'passed' : 'failed';
          smokeChecks = parsed.checks;
        }
      }
    }

    // The rows of the check table, when the result is passed or failed.
    const rows = [];
    if (smokeChecks !== null) {
      for (let n = 1; n <= count; n += 1) {
        const found = smokeChecks.find((c) => c.n === n);
        rows.push(found ? { n, name: found.name, outcome: found.outcome } : { n, name: null, outcome: 'missing' });
      }
    }

    // The out lines (C27) and the Markdown (C28), in the same order.
    const lines = [];
    const markdown = ['## Release run summary', ''];
    lines.push(`summary mode: ${mode !== null ? mode : modeFact.word}`);
    markdown.push(`- Mode: ${mode !== null ? mode : modeFact.word}`);
    lines.push(`summary version: ${shown(versionFact)}`);
    markdown.push(`- Version: ${marked(versionFact)}`);
    if (mode === 'rollback') {
      lines.push(`summary rolled back from: ${shown(rolledBackFact)}`);
      markdown.push(`- Rolled back from: ${marked(rolledBackFact)}`);
    }
    lines.push(`summary started: ${shown(startedFact)}`);
    markdown.push(`- Started: ${marked(startedFact)}`);
    if (mode === 'deploy' || mode === 'rollback') {
      lines.push(`summary previous digest: ${shown(previousFact)}`);
      markdown.push(`- Previous digest: ${marked(previousFact)}`);
      lines.push(`summary new digest: ${shown(nextFact)}`);
      markdown.push(`- New digest: ${marked(nextFact)}`);
      lines.push(`summary schema state: ${shown(schemaFact)}`);
      markdown.push(`- Schema state: ${marked(schemaFact)}`);
    }
    if (mode !== null) {
      lines.push(`summary smoke checks: ${shown(checksFact)}`);
      markdown.push(`- Smoke checks: ${shown(checksFact)}`);
      for (const row of rows) {
        lines.push(
          row.name === null
            ? `summary smoke check ${row.n}: missing`
            : `summary smoke check ${row.n} ${row.name}: ${row.outcome}`,
        );
      }
      lines.push(`summary smoke result: ${smokeResult}`);
      markdown.push(`- Smoke result: ${smokeResult}`);
      if (smokeChecks !== null) {
        markdown.push('', '| # | Check | Result |', '|---|---|---|');
        for (const row of rows) markdown.push(`| ${row.n} | ${row.name === null ? '-' : row.name} | ${row.outcome} |`);
      }
    }
    for (const line of lines) out(deps, line);

    let written = false;
    if (Object.hasOwn(summaryFact, 'value')) {
      try {
        const appendFile = deps.appendFile;
        await appendFile(summaryFact.value, `${markdown.join('\n')}\n`);
        written = true;
      } catch {
        written = false;
      }
    }

    // The final line: the first failure that applies, else summary passed.
    if (configFailure) return report(deps, fail('summary-config', configFailure[0]));
    const facts = [
      ['previous-digest', previousFact],
      ['new-digest', nextFact],
      ['schema', schemaFact],
    ];
    const factFailure = facts.find(([, fact]) => fact !== null && !Object.hasOwn(fact, 'value'));
    if (factFailure) return report(deps, fail('summary', factFailure[0]));
    if (smokeResult !== 'passed') return report(deps, fail('summary', 'smoke'));
    if (!written) return report(deps, fail('summary-write'));

    out(deps, 'summary passed');
    return { ok: true, step: null, detail: null };
  } catch {
    return report(isObject(deps) ? deps : {}, fail('error'));
  }
}

// --- Mode smoke-precheck --------------------------------------------------------------------------

const PRECHECK_DEPS = Object.freeze(['out', 'err']);
const SMOKE_CHECKS = Object.freeze(['basic', 'full']);
const TOKEN_SET = Object.freeze(['true', 'false']);

// One precheck env value as given: the string, '' when unset or undefined, or null when it is
// not a string.
function readPrecheckEnv(env, name) {
  const raw = isObject(env) ? env[name] : undefined;
  const value = raw === undefined ? '' : raw;
  return typeof value === 'string' ? value : null;
}

// Mode smoke-precheck (C31 to C35): refuses checks full when no smoke token is set, before any
// Northflank call, and never turns full into basic. Never rejects.
export async function smokePrecheck(env, deps) {
  try {
    if (!isObject(deps) || !PRECHECK_DEPS.every((name) => typeof deps[name] === 'function')) {
      return report(isObject(deps) ? deps : {}, fail('error'));
    }

    const checks = readPrecheckEnv(env, 'SMOKE_CHECKS');
    if (!SMOKE_CHECKS.includes(checks)) {
      return report(deps, fail('smoke-precheck-config', 'SMOKE_CHECKS'));
    }
    const tokenSet = readPrecheckEnv(env, 'SMOKE_TOKEN_SET');
    if (!TOKEN_SET.includes(tokenSet)) {
      return report(deps, fail('smoke-precheck-config', 'SMOKE_TOKEN_SET'));
    }
    if (checks === 'full' && tokenSet === 'false') {
      return report(deps, fail('smoke-precheck', 'no-smoke-token'));
    }

    out(deps, `smoke precheck: checks ${checks}, token ${tokenSet === 'true' ? 'set' : 'not set'}`);
    out(deps, 'smoke precheck passed');
    return { ok: true, step: null, detail: null };
  } catch {
    return report(isObject(deps) ? deps : {}, fail('error'));
  }
}

// --- Mode rollback --------------------------------------------------------------------------------

const ROLLBACK_DEPS = Object.freeze([...DEPS, 'gh']);
const REPOSITORY = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100}$/;
const COMMIT = /^[0-9a-f]{40}$/;
const REGISTRY_TOKEN = /^[\x21-\x7e]{1,8192}$/;
const REDIRECT_STATUSES = Object.freeze([301, 302, 303, 307, 308]);

function isRepository(value) {
  if (!REPOSITORY.test(value)) return false;
  const name = value.slice(value.indexOf('/') + 1);
  return name !== '.' && name !== '..';
}

// The env names of mode rollback, in the order they are checked, each with its rule.
const ROLLBACK_ENV = [
  ['token', 'NORTHFLANK_API_TOKEN', (v) => TOKEN.test(v)],
  ['projectId', 'NORTHFLANK_PROJECT_ID', (v) => ID.test(v)],
  ['serviceId', 'NORTHFLANK_SERVICE_ID', (v) => ID.test(v)],
  ['jobId', 'NORTHFLANK_JOB_ID', (v) => ID.test(v)],
  ['repository', 'ROLLBACK_REPOSITORY', isRepository],
  ['version', 'ROLLBACK_VERSION', (v) => VERSION.test(v)],
  ['commit', 'ROLLBACK_COMMIT', (v) => COMMIT.test(v)],
  ['ghToken', 'GH_TOKEN', (v) => TOKEN.test(v)],
  ['apiUrl', 'NORTHFLANK_API_URL', (v) => v === '' || API_URL.test(v)],
];

// The config of mode rollback from env, or the first env name that fails its rule. Values are
// used as given, with no trimming. The image is made from the repository's owner, lower-cased, as
// the build jobs make it; GH_TOKEN is checked but not kept.
export function readRollbackConfig(env) {
  const config = {};
  let name = ROLLBACK_ENV[0][1];
  try {
    for (const [key, envName, isValid] of ROLLBACK_ENV) {
      name = envName;
      const raw = isObject(env) ? env[envName] : undefined;
      const value = raw === undefined ? '' : raw;
      if (typeof value !== 'string' || !isValid(value)) return { ok: false, name };
      config[key] = value;
      if (key === 'repository') {
        config.image = `ghcr.io/${value.slice(0, value.indexOf('/')).toLowerCase()}/media-mcp`;
        if (!IMAGE.test(config.image)) return { ok: false, name };
      }
    }
    if (config.apiUrl === '') config.apiUrl = DEFAULT_API_URL;
    const { token, projectId, serviceId, jobId, apiUrl, repository, image, version, commit } = config;
    return { ok: true, config: { token, projectId, serviceId, jobId, apiUrl, repository, image, version, commit } };
  } catch {
    return { ok: false, name };
  }
}

// One registry GET, awaited, with no body. Returns { ok: true, response, status } for any status
// from 100 to 599, else { ok: false, detail: 'network' }. The body is not read here.
async function registryGet(deps, url, headers, redirect) {
  const init = { method: 'GET', headers, redirect, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) };
  let response;
  let status;
  try {
    const fetchFn = deps.fetch;
    response = await fetchFn(url, init);
    status = response.status;
  } catch {
    return { ok: false, detail: 'network' };
  }
  if (!Number.isInteger(status) || status < 100 || status > 599) return { ok: false, detail: 'network' };
  return { ok: true, response, status };
}

// The answer's bytes, read once: an ArrayBuffer of 1 to MAX_REGISTRY_BYTES bytes, or null.
async function readBytes(response) {
  try {
    const bytes = await response.arrayBuffer();
    if (Object.prototype.toString.call(bytes) !== '[object ArrayBuffer]') return null;
    if (bytes.byteLength < 1 || bytes.byteLength > MAX_REGISTRY_BYTES) return null;
    return bytes;
  } catch {
    return null;
  }
}

function sha256(bytes) {
  return 'sha256:' + createHash('sha256').update(new Uint8Array(bytes)).digest('hex');
}

// The bytes as strict UTF-8 JSON, or null when they do not decode or parse to an object.
function parseBytes(bytes) {
  try {
    const parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes));
    return isObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

// One header of an answer, or undefined when the headers cannot be read.
function headerOf(response, name) {
  try {
    const headers = response.headers;
    return headers.get(name);
  } catch {
    return undefined;
  }
}

// The registry reads of a rollback (C40): the anonymous registry token, the version's tag
// resolved once to the digest D (the header, equal to the sha256 of the bytes received), then the
// config blob, whose bytes must hash to the manifest's config digest and whose revision label must
// be the tag's commit. Prints fixed lines and D only. No request is retried.
export async function resolveImage(config, deps) {
  try {
    const owner = config.image.split('/')[1];
    const repo = `${REGISTRY_URL}/v2/${owner}/media-mcp`;

    // The registry token, for this pull only. It never leaves ghcr.io.
    const tokenUrl = `${REGISTRY_URL}/token?scope=repository:${owner}/media-mcp:pull&service=ghcr.io`;
    const tokenAnswer = await registryGet(deps, tokenUrl, { Accept: 'application/json' }, 'error');
    if (!tokenAnswer.ok) return fail('registry-token', tokenAnswer.detail);
    if (tokenAnswer.status !== 200) return fail('registry-token', `HTTP ${tokenAnswer.status}`);
    let registryToken;
    try {
      const text = await tokenAnswer.response.text();
      if (typeof text !== 'string') return fail('registry-token', 'body');
      const parsed = JSON.parse(text);
      registryToken = isObject(parsed) ? parsed.token : undefined;
    } catch {
      return fail('registry-token', 'body');
    }
    if (typeof registryToken !== 'string' || !REGISTRY_TOKEN.test(registryToken)) {
      return fail('registry-token', 'body');
    }
    out(deps, 'registry token: HTTP 200');

    // The manifest: the tag is resolved here, once, and never again.
    const manifestAnswer = await registryGet(
      deps,
      `${repo}/manifests/${config.version}`,
      { Authorization: `Bearer ${registryToken}`, Accept: MANIFEST_ACCEPT },
      'error',
    );
    if (!manifestAnswer.ok) return fail('registry-manifest', manifestAnswer.detail);
    if (manifestAnswer.status !== 200) return fail('registry-manifest', `HTTP ${manifestAnswer.status}`);
    const digest = headerOf(manifestAnswer.response, 'Docker-Content-Digest');
    if (typeof digest !== 'string' || !DIGEST.test(digest)) return fail('registry-manifest', 'digest');
    const manifestBytes = await readBytes(manifestAnswer.response);
    if (manifestBytes === null) return fail('registry-manifest', 'body');
    if (sha256(manifestBytes) !== digest) return fail('registry-manifest', 'digest');
    const manifest = parseBytes(manifestBytes);
    if (manifest === null) return fail('registry-manifest', 'body');
    // The build makes a single manifest; an index or a list is refused, never followed.
    if (Object.hasOwn(manifest, 'manifests') || INDEX_TYPES.includes(manifest.mediaType)) {
      return fail('registry-manifest', 'index');
    }
    const configRef = manifest.config;
    if (
      manifest.schemaVersion !== 2 ||
      !MANIFEST_TYPES.includes(manifest.mediaType) ||
      !isObject(configRef) ||
      !CONFIG_TYPES.includes(configRef.mediaType) ||
      typeof configRef.digest !== 'string' ||
      !DIGEST.test(configRef.digest) ||
      !Array.isArray(manifest.layers)
    ) {
      return fail('registry-manifest', 'body');
    }
    const configDigest = configRef.digest;
    out(deps, `registry manifest: HTTP 200, digest ${digest}`);

    // The config blob. GHCR answers with a redirect to its storage, followed here by hand, once,
    // to https only and without the registry token.
    const blobAnswer = await registryGet(
      deps,
      `${repo}/blobs/${configDigest}`,
      { Authorization: `Bearer ${registryToken}`, Accept: CONFIG_ACCEPT },
      'manual',
    );
    if (!blobAnswer.ok) return fail('registry-config', blobAnswer.detail);
    let blobResponse = blobAnswer.response;
    if (REDIRECT_STATUSES.includes(blobAnswer.status)) {
      let href;
      try {
        const location = headerOf(blobAnswer.response, 'Location');
        if (typeof location !== 'string') return fail('registry-config', 'redirect');
        const url = new URL(location);
        if (url.protocol !== 'https:' || url.username !== '' || url.password !== '') {
          return fail('registry-config', 'redirect');
        }
        href = url.href;
      } catch {
        return fail('registry-config', 'redirect');
      }
      const storageAnswer = await registryGet(deps, href, { Accept: CONFIG_ACCEPT }, 'error');
      if (!storageAnswer.ok) return fail('registry-config', storageAnswer.detail);
      if (storageAnswer.status !== 200) return fail('registry-config', `HTTP ${storageAnswer.status}`);
      blobResponse = storageAnswer.response;
    } else if (blobAnswer.status !== 200) {
      return fail('registry-config', `HTTP ${blobAnswer.status}`);
    }
    const configBytes = await readBytes(blobResponse);
    if (configBytes === null) return fail('registry-config', 'body');
    if (sha256(configBytes) !== configDigest) return fail('registry-config', 'digest');
    const imageConfig = parseBytes(configBytes);
    if (imageConfig === null) return fail('registry-config', 'body');
    // The label is checked before the attestation, and is never enough alone.
    const inner = Object.hasOwn(imageConfig, 'config') ? imageConfig.config : undefined;
    const labels = isObject(inner) && Object.hasOwn(inner, 'Labels') ? inner.Labels : undefined;
    const revision = isObject(labels) && Object.hasOwn(labels, REVISION_LABEL) ? labels[REVISION_LABEL] : undefined;
    if (typeof revision !== 'string' || revision !== config.commit) return fail('registry-config', 'label');
    out(deps, 'registry config: HTTP 200, revision matches');

    return { ok: true, digest };
  } catch {
    return fail('error');
  }
}

// Verifies the digest's attestation with Milestone 1's command (C41), up to GH_ATTEMPTS times,
// GH_RETRY_MS apart. Every attempt is the whole verification of the same digest with the same
// flags. Neither gh's arguments nor its output are printed.
export async function verifyAttestation(config, digest, deps) {
  try {
    const { image, repository, version, commit } = config;
    const args = [
      'attestation',
      'verify',
      `oci://${image}@${digest}`,
      '--repo',
      repository,
      '--signer-workflow',
      `${repository}/.github/workflows/release.yml`,
      '--source-ref',
      `refs/tags/${version}`,
      '--source-digest',
      commit,
    ];
    const sleep = deps.sleep;
    for (let attempt = 1; attempt <= GH_ATTEMPTS; attempt += 1) {
      let passed = false;
      try {
        const gh = deps.gh;
        const answer = await gh([...args]);
        passed = typeof answer === 'object' && answer !== null && answer.status === 0;
      } catch {
        passed = false;
      }
      if (passed) {
        out(deps, 'attestation verified');
        return { ok: true, attempts: attempt };
      }
      out(deps, `attestation verify: attempt ${attempt} failed`);
      if (attempt < GH_ATTEMPTS) await sleep(GH_RETRY_MS);
    }
    return fail('attestation', 'refused');
  } catch {
    return fail('error');
  }
}

// The environment gh runs with: every string value of env, except any NORTHFLANK_ name, so no
// Northflank secret reaches the child process. env itself is not changed.
export function ghEnv(env) {
  try {
    if (typeof env !== 'object' || env === null) return {};
    const entries = Object.keys(env)
      .filter((name) => !/^NORTHFLANK_/i.test(name))
      .map((name) => [name, env[name]])
      .filter(([, value]) => typeof value === 'string');
    return Object.fromEntries(entries);
  } catch {
    return {};
  }
}

// Mode rollback (C38): config, the registry reads and the label, the attestation, and only then
// the read calls, the active-run refusal, the digest lines, the image change, resume and rollout.
// No migration. Never rejects.
export async function rollback(env, deps) {
  try {
    if (!isObject(deps) || !ROLLBACK_DEPS.every((name) => typeof deps[name] === 'function')) {
      return report(isObject(deps) ? deps : {}, fail('error'));
    }

    const read = readRollbackConfig(env);
    if (!read.ok) return report(deps, fail('config', read.name));
    const config = read.config;

    const resolved = await resolveImage(config, deps);
    if (!resolved.ok) return report(deps, fail(resolved.step, resolved.detail));
    const digest = resolved.digest;

    const verified = await verifyAttestation(config, digest, deps);
    if (!verified.ok) return report(deps, fail(verified.step, verified.detail));

    // No Northflank call before this point.
    const { token, projectId, serviceId, jobId, apiUrl, image } = config;
    const deployConfig = { token, projectId, serviceId, jobId, apiUrl, image, digest };

    const state = await readState(deployConfig, deps);
    if (!state.ok) return report(deps, fail(state.step, state.detail));
    // A migration still running means the schema has not settled: no rollback onto it.
    if (state.active > 0) return report(deps, fail('migration-active', String(state.active)));

    out(deps, `previous digest: ${state.previousDigest}`);
    out(deps, `new digest: ${digest}`);

    const rollout = await runRollout(deployConfig, deps);
    if (!rollout.ok) return report(deps, fail(rollout.step, rollout.detail));

    out(deps, 'rollback passed');
    return { ok: true, step: null, detail: null };
  } catch {
    return report(isObject(deps) ? deps : {}, fail('error'));
  }
}

// --- Mode pause -----------------------------------------------------------------------------------

const LABEL = '[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?';
const HTTPS_ORIGIN = new RegExp(`^https:\\/\\/${LABEL}(?:\\.${LABEL})*(?::(?<port>[1-9][0-9]{0,4}))?$`);
const LOOPBACK_ORIGIN = /^http:\/\/127\.0\.0\.1:(?<port>[1-9][0-9]{0,4})$/;
const MAX_ORIGIN_CHARS = 2048;

// The public origin (C50): https, a host name and an optional port, nothing after it; or, only
// with the test-only allowance exactly '1', http on 127.0.0.1 with a port.
function isOrigin(value, env) {
  if (value.length > MAX_ORIGIN_CHARS) return false;
  const https = HTTPS_ORIGIN.exec(value);
  if (https) return https.groups.port === undefined || Number(https.groups.port) <= 65535;
  const loopback = LOOPBACK_ORIGIN.exec(value);
  if (!loopback || Number(loopback.groups.port) > 65535) return false;
  return env[LOOPBACK_ALLOWANCE] === '1';
}

// The env names of mode pause, in the order they are checked, each with its rule.
const PAUSE_ENV = [
  ['token', 'NORTHFLANK_API_TOKEN', (v) => TOKEN.test(v)],
  ['projectId', 'NORTHFLANK_PROJECT_ID', (v) => ID.test(v)],
  ['serviceId', 'NORTHFLANK_SERVICE_ID', (v) => ID.test(v)],
  ['origin', 'SERVICE_PUBLIC_ORIGIN', isOrigin],
  ['apiUrl', 'NORTHFLANK_API_URL', (v) => v === '' || API_URL.test(v)],
];

// The config of mode pause from env, or the first env name that fails its rule. Values are used
// as given, with no trimming.
export function readPauseConfig(env) {
  const config = {};
  let name = PAUSE_ENV[0][1];
  try {
    for (const [key, envName, isValid] of PAUSE_ENV) {
      name = envName;
      const raw = isObject(env) ? env[envName] : undefined;
      const value = raw === undefined ? '' : raw;
      if (typeof value !== 'string' || !isValid(value, env)) return { ok: false, name };
      config[key] = value;
    }
    if (config.apiUrl === '') config.apiUrl = DEFAULT_API_URL;
    const { token, projectId, serviceId, apiUrl, origin } = config;
    return { ok: true, config: { token, projectId, serviceId, apiUrl, origin } };
  } catch {
    return { ok: false, name };
  }
}

// One GET of /healthz (C51), or of /readyz (C63), with no header and no token. Only the answer's
// status is read: up only on the number 200, down on anything else, a failure or a timeout included.
async function healthz(deps, url) {
  const init = { method: 'GET', redirect: 'error', signal: AbortSignal.timeout(HEALTHZ_TIMEOUT_MS) };
  let status;
  try {
    const fetchFn = deps.fetch;
    const response = await fetchFn(url, init);
    status = response.status;
  } catch {
    status = undefined;
  }
  const valid = Number.isInteger(status) && status >= 100 && status <= 599;
  return { up: status === 200, shown: valid ? `HTTP ${status}` : 'no answer' };
}

// The checks after the pause answer (C52): passes once HEALTHZ_STOPPED_IN_A_ROW checks in a row,
// HEALTHZ_INTERVAL_MS apart, are down, and fails when PAUSE_LIMIT_MS have passed since its own
// start, measured by deps.now(), or after MAX_HEALTHZ_CHECKS checks. No request is retried.
export async function waitForHealthzToStop(config, deps) {
  try {
    const t0 = readNow(deps);
    const url = config.origin + HEALTHZ_PATH;
    const sleep = deps.sleep;
    let inARow = 0;
    for (let n = 1; n <= MAX_HEALTHZ_CHECKS; n += 1) {
      if (n > 1) await sleep(HEALTHZ_INTERVAL_MS);
      const answer = await healthz(deps, url);
      const elapsed = readNow(deps) - t0;
      out(deps, `healthz: ${answer.shown}, ${Math.floor(elapsed / 1000)} s`);
      inARow = answer.up ? 0 : inARow + 1;
      if (inARow >= HEALTHZ_STOPPED_IN_A_ROW) {
        out(deps, 'healthz stopped answering');
        return { ok: true, checks: n };
      }
      if (elapsed >= PAUSE_LIMIT_MS || n === MAX_HEALTHZ_CHECKS) return fail('pause', 'timeout');
    }
    return fail('pause', 'timeout');
  } catch {
    return fail('error');
  }
}

// Mode pause (C49): config, one /healthz probe for the log only, the pause call, then the checks
// that /healthz has stopped answering. The pause is confirmed from outside, never by a Northflank
// field, and no other Northflank call is made. Never rejects.
export async function pause(env, deps) {
  try {
    if (!isObject(deps) || !DEPS.every((name) => typeof deps[name] === 'function')) {
      return report(isObject(deps) ? deps : {}, fail('error'));
    }

    const read = readPauseConfig(env);
    if (!read.ok) return report(deps, fail('config', read.name));
    const config = read.config;

    // Evidence only: it never changes the result.
    const probe = await healthz(deps, config.origin + HEALTHZ_PATH);
    out(deps, `healthz before pause: ${probe.shown}`);

    const { apiUrl, projectId, serviceId } = config;
    const pauseUrl = `${apiUrl}/projects/${projectId}/services/${serviceId}/pause`;
    const paused = await serviceAction(deps, config, pauseUrl);
    if (!paused.ok) return report(deps, fail('service-pause', paused.detail));
    out(deps, `service pause: HTTP ${paused.status}`);

    const stopped = await waitForHealthzToStop(config, deps);
    if (!stopped.ok) return report(deps, fail(stopped.step, stopped.detail));

    out(deps, 'pause passed');
    return { ok: true, step: null, detail: null };
  } catch {
    return report(isObject(deps) ? deps : {}, fail('error'));
  }
}

// --- Mode restart ---------------------------------------------------------------------------------

// The image the service runs: C6's rule, with any lower-case owner, since restart has no DEPLOY_IMAGE.
const IMAGE_PATH = /^ghcr\.io\/[a-z0-9][a-z0-9-]{0,38}\/media-mcp@sha256:[0-9a-f]{64}$/;

// The service's imagePath and deployment status from a polled answer, or null when either is not
// a string.
function polledService(data) {
  const imagePath = isObject(data.deployment) && isObject(data.deployment.external)
    ? data.deployment.external.imagePath
    : undefined;
  const status = isObject(data.status) && isObject(data.status.deployment)
    ? data.status.deployment.status
    : undefined;
  if (typeof imagePath !== 'string' || typeof status !== 'string') return null;
  return { imagePath, status };
}

// The rounds after the restart answer (C61): every POLL_INTERVAL_MS, reads the service; fails when
// its image changed; asks /readyz only in a round whose deployment is COMPLETED, and passes on its
// first 200. Fails on FAILED, an unexpected status, or when RESTART_LIMIT_MS have passed since its
// own start, measured by deps.now(), or after MAX_RESTART_POLLS rounds. No request is retried.
export async function waitForRestart(config, imagePath, deps) {
  try {
    const t0 = readNow(deps);
    const { apiUrl, projectId, serviceId } = config;
    const serviceUrl = `${apiUrl}/projects/${projectId}/services/${serviceId}`;
    const readyzUrl = config.origin + READYZ_PATH;
    const sleep = deps.sleep;
    let inProgressSeen = false;
    for (let n = 1; n <= MAX_RESTART_POLLS; n += 1) {
      await sleep(POLL_INTERVAL_MS);
      const poll = await request(deps, config, 'GET', serviceUrl, [200]);
      if (!poll.ok) return fail('restart-poll', poll.detail);
      const service = polledService(poll.data);
      if (service === null) return fail('restart-poll', 'body');
      // Another change is under way: neither its COMPLETED nor /readyz proves this restart.
      if (service.imagePath !== imagePath) return fail('restart-poll', 'image');
      const status = service.status;
      let elapsed = readNow(deps) - t0;
      // An unexpected status string is never printed.
      if (DEPLOYMENT_STATUSES.includes(status)) out(deps, `rollout: ${status}, ${Math.floor(elapsed / 1000)} s`);
      if (status === 'FAILED') return fail('restart', 'FAILED');
      if (!DEPLOYMENT_STATUSES.includes(status)) return fail('restart', 'status');
      if (status === 'COMPLETED') {
        // While the rollout is under way an old container may still answer ready, so /readyz is
        // asked only here.
        const answer = await healthz(deps, readyzUrl);
        elapsed = readNow(deps) - t0;
        out(deps, `readyz: ${answer.shown}, ${Math.floor(elapsed / 1000)} s`);
        if (answer.up) {
          out(deps, 'readyz ready');
          return { ok: true, polls: n, inProgressSeen };
        }
      } else {
        inProgressSeen = true;
      }
      if (elapsed >= RESTART_LIMIT_MS || n === MAX_RESTART_POLLS) return fail('restart', 'timeout');
    }
    return fail('restart', 'timeout');
  } catch {
    return fail('error');
  }
}

// Mode restart (C59): config, the read of the service and the refusal unless its deployment is
// COMPLETED, the restart call, then the rounds. No other Northflank call is made. Never rejects.
export async function restart(env, deps) {
  try {
    if (!isObject(deps) || !DEPS.every((name) => typeof deps[name] === 'function')) {
      return report(isObject(deps) ? deps : {}, fail('error'));
    }

    const read = readPauseConfig(env);
    if (!read.ok) return report(deps, fail('config', read.name));
    const config = read.config;

    const { apiUrl, projectId, serviceId } = config;
    const serviceUrl = `${apiUrl}/projects/${projectId}/services/${serviceId}`;
    const service = await request(deps, config, 'GET', serviceUrl, [200]);
    if (!service.ok) return report(deps, fail('read-service', service.detail));
    const data = service.data;
    const imagePath = isObject(data.deployment) && isObject(data.deployment.external)
      ? data.deployment.external.imagePath
      : undefined;
    if (typeof imagePath !== 'string') return report(deps, fail('read-service', 'body'));
    const status = isObject(data.status) && isObject(data.status.deployment)
      ? data.status.deployment.status
      : undefined;
    if (!DEPLOYMENT_STATUSES.includes(status)) return report(deps, fail('read-service', 'body'));
    if (!IMAGE_PATH.test(imagePath)) return report(deps, fail('read-service', 'image'));
    out(deps, `read service: HTTP ${service.status}, deployment ${status}`);

    // A rollout already under way, or a failed one, is not restarted.
    if (status !== 'COMPLETED') return report(deps, fail('service-state', status));

    const restarted = await serviceAction(deps, config, `${serviceUrl}/restart`, false);
    if (!restarted.ok) return report(deps, fail('service-restart', restarted.detail));
    out(deps, `service restart: HTTP ${restarted.status}`);

    const ready = await waitForRestart(config, imagePath, deps);
    if (!ready.ok) return report(deps, fail(ready.step, ready.detail));

    // "no": the run never saw the restart's rollout, only a COMPLETED status.
    out(deps, `rollout seen in progress: ${ready.inProgressSeen ? 'yes' : 'no'}`);
    out(deps, 'restart passed');
    return { ok: true, step: null, detail: null };
  } catch {
    return report(isObject(deps) ? deps : {}, fail('error'));
  }
}

// --- Mode logs ------------------------------------------------------------------------------------

const LOGS_DEPS = Object.freeze(['fetch', 'now', 'sleep', 'appendFile', 'out', 'err']);
// The container runtime's prefix: an optional time, the stream, and the full or partial tag.
const RUNTIME_PREFIX = /^(?:\d{4}-\d{2}-\d{2}T\S+ )?(?:stdout|stderr) [FP] /;
const QUIET_LEVELS = Object.freeze(['trace', 'debug', 'info', 'warn']);
const ERROR_LEVELS = Object.freeze(['error', 'fatal']);

// The instant of a value that passed isValidTime, in milliseconds, from the rule's groups and
// never Date.parse: the fraction is truncated to milliseconds, and the offset is taken off.
function isoMs(value) {
  const match = ISO_TIME.exec(value);
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
  let ms = Date.UTC(year, month - 1, day, hour, minute, second);
  // Date.UTC reads a year below 100 as 19xx.
  if (year < 100) ms = new Date(ms).setUTCFullYear(year, month - 1, day);
  if (match[7] !== undefined) ms += Number(match[7].slice(1, 4).padEnd(3, '0'));
  if (match[8] !== 'Z') {
    const offset = (Number(match[9]) * 60 + Number(match[10])) * 60000;
    ms += match[8].startsWith('+') ? -offset : offset;
  }
  return ms;
}

// The env names of mode logs, in the order they are checked, each with its rule. now is the run's
// start: since may not be after it.
const LOGS_ENV = [
  ['token', 'NORTHFLANK_API_TOKEN', (v) => TOKEN.test(v)],
  ['projectId', 'NORTHFLANK_PROJECT_ID', (v) => ID.test(v)],
  ['serviceId', 'NORTHFLANK_SERVICE_ID', (v) => ID.test(v)],
  ['since', 'LOGS_SINCE', (v, now) => isValidTime(v) && isoMs(v) <= now],
  ['apiUrl', 'NORTHFLANK_API_URL', (v) => v === '' || API_URL.test(v)],
];

// The config of mode logs from env, or the first env name that fails its rule. Values are used as
// given, with no trimming; since is kept only as its instant.
export function readLogsConfig(env, now) {
  const config = {};
  let name = LOGS_ENV[0][1];
  try {
    for (const [key, envName, isValid] of LOGS_ENV) {
      name = envName;
      const raw = isObject(env) ? env[envName] : undefined;
      const value = raw === undefined ? '' : raw;
      if (typeof value !== 'string' || !isValid(value, now)) return { ok: false, name };
      config[key] = value;
    }
    if (config.apiUrl === '') config.apiUrl = DEFAULT_API_URL;
    const { token, projectId, serviceId, apiUrl } = config;
    return { ok: true, config: { token, projectId, serviceId, apiUrl, sinceMs: isoMs(config.since) } };
  } catch {
    return { ok: false, name };
  }
}

// The step summary's path (C22's rule), or null. It never fails the run.
export function readSummaryPath(env) {
  try {
    const value = isObject(env) ? env.GITHUB_STEP_SUMMARY : undefined;
    return typeof value === 'string' && PATH.test(value) ? value : null;
  } catch {
    return null;
  }
}

// Whether a log line counts as an error line: pino's error and fatal, and any line whose level
// cannot be read, a non-finite numeric level among them. Never throws.
export function isErrorLine(log) {
  try {
    if (typeof log !== 'string') return true;
    const parsed = JSON.parse(log.replace(RUNTIME_PREFIX, ''));
    if (!isObject(parsed)) return true;
    const level = parsed.level;
    if (typeof level === 'number') return !Number.isFinite(level) || level >= ERROR_LEVEL;
    if (typeof level === 'string') return ERROR_LEVELS.includes(level) || !QUIET_LEVELS.includes(level);
    return true;
  } catch {
    return true;
  }
}

// One log entry as the walk needs it: log, containerId and ts strings, ts a valid time.
function isLogEntry(entry) {
  return (
    isObject(entry) &&
    typeof entry.log === 'string' &&
    typeof entry.containerId === 'string' &&
    typeof entry.ts === 'string' &&
    isValidTime(entry.ts)
  );
}

// The log walk (C71): runtime log pages forward from since to end, each line counted once by its
// key, lines outside the window skipped and counted apart. Returns the counts and the times of the
// error lines, or the failure. No request is retried.
async function readLogs(config, end, deps) {
  const { apiUrl, projectId, serviceId, sinceMs } = config;
  const logsUrl = `${apiUrl}/projects/${projectId}/services/${serviceId}/logs`;
  const endTime = encodeURIComponent(new Date(end).toISOString());
  const seen = new Set();
  const errors = [];
  let pageStart = sinceMs;
  let pages = 0;
  let lines = 0;
  let outside = 0;
  for (;;) {
    pages += 1;
    const startTime = encodeURIComponent(new Date(pageStart).toISOString());
    const url =
      `${logsUrl}?type=runtime&startTime=${startTime}&endTime=${endTime}` +
      `&lineLimit=${LOG_LINE_LIMIT}&direction=forward`;
    const page = await request(deps, config, 'GET', url, [200], undefined, true);
    if (!page.ok) return fail('read-logs', page.detail);
    const data = page.data;
    // The whole page is checked, its time order included, before any line is counted.
    if (data.length > LOG_LINE_LIMIT || !data.every(isLogEntry)) return fail('read-logs', 'body');
    const instants = data.map((entry) => isoMs(entry.ts));
    if (instants.some((ms, i) => i > 0 && ms < instants[i - 1])) return fail('read-logs', 'body');

    data.forEach((entry, i) => {
      const key = JSON.stringify([entry.ts, entry.containerId, entry.log]);
      if (seen.has(key)) return;
      seen.add(key);
      if (instants[i] < sinceMs || instants[i] > end) {
        outside += 1;
        return;
      }
      lines += 1;
      if (isErrorLine(entry.log)) errors.push(entry.ts);
    });

    if (data.length < LOG_LINE_LIMIT) break;
    const next = instants[instants.length - 1];
    // Every later line is after the window.
    if (next > end) break;
    // A page that cannot move forward, or more pages than the cap, is not a walk to trust.
    if (next <= pageStart || pages === MAX_LOG_PAGES) return fail('read-logs', 'pages');
    pageStart = next;
  }
  out(deps, `read logs: HTTP 200, pages ${pages}, lines ${lines}`);
  out(deps, `lines outside window: ${outside}`);
  return { ok: true, pages, lines, outside, errors };
}

// The memory read (C72): one GET of the memory metric over the window, in percent. Returns the
// number of points and the peak, or the failure. A point's ts is never read.
async function readMemory(config, end, deps) {
  const { apiUrl, projectId, serviceId, sinceMs } = config;
  const startTime = encodeURIComponent(new Date(sinceMs).toISOString());
  const endTime = encodeURIComponent(new Date(end).toISOString());
  const url =
    `${apiUrl}/projects/${projectId}/services/${serviceId}/metrics` +
    `?queryType=range&metricTypes=memory&startTime=${startTime}&endTime=${endTime}`;
  const answer = await request(deps, config, 'GET', url, [200]);
  if (!answer.ok) return fail('read-metrics', answer.detail);
  const memory = answer.data.memory;
  if (!isObject(memory)) return fail('read-metrics', 'body');
  const info = memory.metricInfo;
  if (!isObject(info) || typeof info.metricUnit !== 'string') return fail('read-metrics', 'body');
  if (info.metricUnit !== 'pct') return fail('read-metrics', 'unit');
  const values = memory.values;
  if (!Array.isArray(values)) return fail('read-metrics', 'body');
  let points = 0;
  let peak = 0;
  for (const series of values) {
    if (!isObject(series) || !Array.isArray(series.data)) return fail('read-metrics', 'body');
    for (const point of series.data) {
      const value = isObject(point) ? point.value : undefined;
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > MAX_MEMORY_PERCENT) {
        return fail('read-metrics', 'body');
      }
      points += 1;
      peak = points === 1 ? value : Math.max(peak, value);
    }
  }
  if (points === 0) return fail('read-metrics', 'empty');
  out(deps, `read memory: HTTP 200, points ${points}`);
  return { ok: true, points, peak };
}

// Mode logs (C70): config, the 15-minute wait from its own start, the log walk and the memory read
// over [since, end], the result lines, one append to the step summary, then the ending: passed,
// errors found or watch could not run. Prints counts, times and the peak only, never a line's
// text. Never rejects.
export async function logs(env, deps) {
  let summaryWritten = false;
  // The result of an outcome: errors found is the logs step's; every other failure could not run.
  const result = (outcome) => {
    if (outcome.ok === true) return { ok: true, step: null, detail: null, ending: 'passed', summaryWritten };
    const ending = outcome.step === 'logs' ? 'errors found' : 'watch could not run';
    return { ok: false, step: outcome.step, detail: outcome.detail, ending, summaryWritten };
  };
  try {
    if (!isObject(deps) || !LOGS_DEPS.every((name) => typeof deps[name] === 'function')) {
      return result(report(isObject(deps) ? deps : {}, fail('error')));
    }

    const summaryPath = readSummaryPath(env);
    const t0 = readNow(deps);
    // The step summary's lines, each mirroring the out line printed with it.
    const markdown = [];

    // Once the ending is known: one append of the step summary, a notice when it was not written,
    // then the final line. The summary never changes the ending.
    const finish = async (outcome) => {
      let ending = 'passed';
      if (outcome.ok !== true) {
        ending = outcome.step === 'logs' ? 'errors found' : `watch could not run (${outcome.step}: ${outcome.detail})`;
      }
      const text = `${['## Log watch', '', ...markdown, `- Ending: ${ending}`].join('\n')}\n`;
      let notice = 'GITHUB_STEP_SUMMARY';
      if (summaryPath !== null) {
        notice = 'append';
        try {
          const appendFile = deps.appendFile;
          await appendFile(summaryPath, text);
          summaryWritten = true;
          notice = null;
        } catch {
          summaryWritten = false;
        }
      }
      if (notice !== null) {
        const err = deps.err;
        err(`${PREFIX}step summary not written: ${notice}`);
      }
      if (outcome.ok !== true) return result(report(deps, outcome));
      out(deps, 'logs passed');
      return result(outcome);
    };

    const read = readLogsConfig(env, t0);
    if (!read.ok) return await finish(fail('logs-config', read.name));
    const config = read.config;

    const end = t0 + LOG_WATCH_MS;
    const since = new Date(config.sinceMs).toISOString();
    const until = new Date(end).toISOString();
    out(deps, `watch window: ${since} to ${until}`);
    markdown.push(`- Window: \`${since}\` to \`${until}\``);

    // The wait: a sleep that wakes early is followed by a sleep of the rest.
    const sleep = deps.sleep;
    for (let n = 0; ; n += 1) {
      const remaining = end - readNow(deps);
      if (remaining <= 0) break;
      if (n === MAX_WAIT_SLEEPS) return result(report(deps, fail('error')));
      await sleep(remaining);
    }

    const walk = await readLogs(config, end, deps);
    if (!walk.ok) return await finish(walk);
    markdown.push(`- Log pages read: ${walk.pages}, lines: ${walk.lines}`);
    markdown.push(`- Lines outside window: ${walk.outside}`);

    const memory = await readMemory(config, end, deps);
    if (!memory.ok) return await finish(memory);
    markdown.push(`- Memory points read: ${memory.points}`);

    // Only once both reads succeeded: a run that could not finish never shows a count.
    const peak = memory.peak.toFixed(1);
    out(deps, `error lines: ${walk.errors.length}`);
    markdown.push(`- Error lines: ${walk.errors.length}`);
    for (const ts of walk.errors) {
      out(deps, `error line at ${ts}`);
      markdown.push(`- Error line at: \`${ts}\``);
    }
    out(deps, `peak memory: ${peak} %`);
    markdown.push(`- Peak memory: ${peak} %`);

    if (walk.errors.length > 0) return await finish(fail('logs', 'errors found'));
    return await finish({ ok: true });
  } catch {
    // A throw means the run's own state cannot be trusted to describe: no append.
    return result(report(isObject(deps) ? deps : {}, fail('error')));
  }
}

// The function of each mode.
const RUNS = Object.freeze({ deploy, summary, 'smoke-precheck': smokePrecheck, rollback, pause, restart, logs });

// Checks argv (exactly one accepted mode), then runs the mode. Resolves to the exit code: for
// logs, 2 is errors found and 1 a watch that could not run.
export async function main(argv, env, deps) {
  try {
    if (!Array.isArray(argv) || argv.length !== 1 || !MODES.includes(argv[0])) {
      report(isObject(deps) ? deps : {}, fail('usage'));
      return 1;
    }
    const outcome = await RUNS[argv[0]](env, deps);
    if (outcome.ok === true) return 0;
    return argv[0] === 'logs' && outcome.ending === 'errors found' ? 2 : 1;
  } catch {
    return 1;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const errorLine = `${PREFIX}failed: error\n`;
  const realDeps = {
    fetch: globalThis.fetch,
    now: () => Date.now(),
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    out: (line) => process.stdout.write(line + '\n'),
    err: (line) => process.stderr.write(line + '\n'),
    readFile: (path) => fsReadFile(path, 'utf8'),
    appendFile: (path, text) => fsAppendFile(path, text, 'utf8'),
    // No shell; git's stderr is never read.
    git: (args) =>
      new Promise((resolve) =>
        execFile(
          'git',
          args,
          { encoding: 'utf8', maxBuffer: MAX_INPUT_CHARS, timeout: 30000, windowsHide: true },
          (error, stdout) =>
            resolve({
              status: error ? (Number.isInteger(error.code) ? error.code : 1) : 0,
              stdout: typeof stdout === 'string' ? stdout : '',
            }),
        ),
      ),
    // No shell; gh's output is never read, and its environment holds no NORTHFLANK_ name.
    gh: (args) =>
      new Promise((resolve) =>
        execFile(
          'gh',
          args,
          {
            encoding: 'utf8',
            maxBuffer: MAX_INPUT_CHARS,
            timeout: GH_TIMEOUT_MS,
            windowsHide: true,
            env: ghEnv(process.env),
          },
          (error) => resolve({ status: error ? (Number.isInteger(error.code) ? error.code : 1) : 0 }),
        ),
      ),
  };
  main(process.argv.slice(2), process.env, realDeps)
    .then((code) => {
      process.exitCode = code;
    })
    .catch(() => {
      process.exitCode = 1;
      try {
        process.stderr.write(errorLine);
      } catch {
        // Nothing more can be printed.
      }
    });
}
