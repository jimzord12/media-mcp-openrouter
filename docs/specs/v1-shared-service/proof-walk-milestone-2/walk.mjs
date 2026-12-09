// The Proof Walk of Milestone 2 (TASK-24, "Deploy script"). It uses the real feature once for each
// acceptance criterion that Delivery can show without Northflank or GitHub, and prints what it did
// and what it saw, one section per criterion. Run it from the repository root:
//
//   node docs/specs/v1-shared-service/proof-walk-milestone-2/walk.mjs > docs/specs/v1-shared-service/proof-walk-milestone-2/output.txt
//
// It exits 0 only when every proof is green. It uses Node built-ins, git, and `yaml` from the root
// node_modules. Its data is synthetic: local HTTP servers on 127.0.0.1 stand in for Northflank's
// API, GHCR's registry and the service's /healthz and /readyz; a stand-in `gh` on PATH decides the
// attestation; a scratch git repository holds fixture migration journals. Every token and ID is
// made up and carries the marker "pwmark", which the walk never prints and checks the script never
// prints. It prints no local path. It never calls Northflank, GitHub, a registry or OpenRouter.
//
// Most cases run the real command, `node scripts/northflank-deploy.mjs <mode>`, as a child process.
// Two things the command does not let a test shorten are shown through the script's own exported
// functions instead, with the real fetch against the same local servers and an injected clock: the
// 10-minute migration and rollout limits, the pause's 2-minute limit, and the log watch, which
// always waits 15 real minutes. The rollback's registry address is fixed to https://ghcr.io, so its
// child process starts with a preload (`--import`) that sends only the requests to ghcr.io and to
// the stand-in blob storage to the local server; the script itself runs unchanged.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse } from 'yaml';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const SCRIPT = join(ROOT, 'scripts', 'northflank-deploy.mjs');
const RELEASE = parse(readFileSync(join(ROOT, '.github', 'workflows', 'release.yml'), 'utf8'));
const JOBS = RELEASE.jobs ?? {};
const SCRATCH = mkdtempSync(join(tmpdir(), 'proof-walk-m2-'));
const BIN = join(SCRATCH, 'bin');

// ------------------------------------------------------------------ synthetic data
const MARK = 'pwmark';
const TOKEN = 'pwmark-nf-token-made-up-0001';
const PROJECT = 'pwmark-project';
const SERVICE = 'pwmark-service';
const JOB = 'pwmark-job';
const RUN_ID = 'pwmark-run-0001';
const CURSOR = 'pwmarkcursor000000000001';
const OWNER = 'pwmark-owner';
const IMAGE = `ghcr.io/${OWNER}/media-mcp`;
const REPOSITORY = 'Pwmark-Owner/media-mcp-openrouter';
const COMMIT = createHash('sha1').update('proof walk commit v1.4.0').digest('hex');
const OTHER_COMMIT = createHash('sha1').update('proof walk commit v1.5.0').digest('hex');
const VERSION = 'v1.4.0';
const sha = (text) => `sha256:${createHash('sha256').update(text).digest('hex')}`;
const OLD = sha('proof walk: the image running before the deploy');
const NEW = sha('proof walk: the image the deploy brings');
const ERROR_BODY = { error: 'pwmark-error-body', requestId: 'pwmark-request-id' };
// Values the output must never hold, besides the marker itself.
const SECRETS = [TOKEN, COMMIT, OTHER_COMMIT, '127.0.0.1', 'proof-walk.invalid', 'pwmark'];

// ------------------------------------------------------------------ output, buffered per section
const sections = [];
function makeSection(id, title) {
  const s = { id, title, lines: [`\n== ${id}: ${title}`], failures: [] };
  s.did = (text) => s.lines.push(`  did:  ${text}`);
  s.saw = (text) => s.lines.push(`  saw:  ${text}`);
  s.note = (text) => s.lines.push(`  note: ${text}`);
  s.expect = (ok, text) => {
    s.lines.push(`  ${ok ? 'ok  ' : 'FAIL'}  ${text}`);
    if (!ok) s.failures.push(text);
    return ok;
  };
  sections.push(s);
  return s;
}
// Everything the script printed, and every step summary it wrote, for P12.
const printed = [];
const record = (mode, kind, text) => printed.push({ mode, kind, text });

// ------------------------------------------------------------------ the stand-in servers
const NF = `/projects/${PROJECT}`;
function routeOf(method, path) {
  if (path === `${NF}/services/${SERVICE}`) return `nf ${method} service`;
  if (path === `${NF}/services/deployment/${SERVICE}`) return `nf ${method} service image`;
  for (const action of ['pause', 'resume', 'restart', 'logs', 'metrics']) {
    if (path === `${NF}/services/${SERVICE}/${action}`) return `nf ${method} ${action}`;
  }
  if (path === `${NF}/jobs/${JOB}`) return `nf ${method} job`;
  if (path === `${NF}/jobs/${JOB}/runs`) return `nf ${method} job runs`;
  if (path.startsWith(`${NF}/jobs/${JOB}/runs/`)) return `nf ${method} job run`;
  if (path === '/healthz' || path === '/readyz') return `origin ${method} ${path}`;
  if (path === '/token') return `registry ${method} token`;
  if (path.startsWith(`/v2/${OWNER}/media-mcp/manifests/`)) return `registry ${method} manifest`;
  if (path.startsWith(`/v2/${OWNER}/media-mcp/blobs/`)) return `registry ${method} blob`;
  if (path.startsWith('/storage/')) return `storage ${method} blob`;
  return `unknown ${method}`;
}

// routes: { key: answer | [answer, ...] }; a list is answered in order and its last answer repeats.
// An answer is { status, json | raw | text, headers }.
async function startServer(routes, clock = null) {
  const requests = [];
  const served = {};
  const server = createServer((req, res) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const url = new URL(req.url, 'http://127.0.0.1');
      const key = routeOf(req.method, url.pathname);
      requests.push({
        key,
        query: Object.fromEntries(url.searchParams),
        auth: req.headers.authorization ?? null,
        body: Buffer.concat(chunks).toString('utf8'),
        at: clock ? clock.now() : Date.now(),
      });
      const listed = routes[key];
      let answer = { status: 404, json: ERROR_BODY };
      if (Array.isArray(listed)) {
        served[key] = (served[key] ?? 0) + 1;
        answer = listed[Math.min(served[key], listed.length) - 1];
      } else if (listed !== undefined) answer = listed;
      const type = answer.raw !== undefined ? answer.type ?? 'application/octet-stream' : 'application/json';
      res.writeHead(answer.status, { 'content-type': type, ...(answer.headers ?? {}) });
      res.end(answer.raw ?? (answer.json !== undefined ? JSON.stringify(answer.json) : answer.text ?? ''));
    });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    base,
    requests,
    keys: () => requests.map((r) => r.key),
    nfKeys: () => requests.filter((r) => r.key.startsWith('nf ')).map((r) => r.key.slice(3)),
    close: () => {
      server.closeAllConnections();
      return new Promise((done) => server.close(() => done()));
    },
  };
}

// The Northflank answers.
const ok = (data, extra = {}) => ({ status: 200, json: { data, note: 'pwmark-answer-note', ...extra } });
const failing = (status) => ({ status, json: ERROR_BODY });
const service = (digest, status, image = IMAGE) =>
  ok({ id: SERVICE, name: 'pwmark-service-name', deployment: { external: { imagePath: `${image}@${digest}` } }, status: { deployment: { status } } });
const job = ok({ id: JOB, name: 'pwmark-job-name' });
const doneRun = (n) => ({ id: `pwmark-old-run-${n}`, status: 'SUCCESS', concluded: true, active: 0 });
const runsPage = (runs, next = null) =>
  ok({ runs }, { pagination: next ? { hasNextPage: true, cursor: next } : { hasNextPage: false } });
const runStarted = { status: 201, json: { data: { id: RUN_ID, note: 'pwmark-run-note' } } };
const run = (status, concluded) => ok({ id: RUN_ID, status, concluded });
const empty = (status) => ({ status, json: { data: {}, note: 'pwmark-action-note' } });

// ------------------------------------------------------------------ running the real command
const PRELOAD =
  'data:text/javascript,' +
  encodeURIComponent(
    'const real = globalThis.fetch; const to = process.env.PROOF_WALK_REGISTRY;' +
      "const hosts = [['https://ghcr.io/', '/'], ['https://storage.proof-walk.invalid/', '/storage/']];" +
      'globalThis.fetch = (url, init) => { const text = String(url);' +
      ' for (const [from, path] of hosts) if (text.startsWith(from)) return real(to + path + text.slice(from.length), init);' +
      ' return real(url, init); };',
  );

function runScript(mode, env, { cwd = ROOT, preload = false } = {}) {
  const args = preload ? ['--import', PRELOAD, SCRIPT, mode] : [SCRIPT, mode];
  const childEnv = { PATH: [BIN, dirname(process.execPath), '/usr/bin', '/bin'].join(':'), HOME: SCRATCH, ...env };
  return new Promise((done) => {
    const child = spawn(process.execPath, args, { cwd, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('close', (code) => {
      record(mode, 'stdout', stdout);
      record(mode, 'stderr', stderr);
      done({ code, stdout, stderr, lines: (stdout + stderr).split('\n').filter((l) => l !== '') });
    });
  });
}
const lastLine = (result) => result.lines[result.lines.length - 1] ?? '(nothing)';
const has = (result, line) => result.lines.includes(`northflank-deploy: ${line}`);

// The script's exported functions, for the cases the command cannot shorten.
const load = () => import(pathToFileURL(SCRIPT).href);
function fakeDeps(start, extra = {}) {
  let t = start;
  const trace = [];
  const lines = [];
  const clock = { now: () => t };
  const deps = {
    fetch: (url, init) => {
      trace.push(`call ${routeOf(init.method, new URL(url).pathname)}`);
      return globalThis.fetch(url, init);
    },
    now: () => t,
    sleep: async (ms) => {
      t += ms;
    },
    out: (line) => (lines.push(line), trace.push(`out ${line}`)),
    err: (line) => (lines.push(line), trace.push(`err ${line}`)),
    ...extra,
  };
  return { deps, trace, lines, clock, elapsed: () => t - start };
}

// ------------------------------------------------------------------ the stand-in gh
function writeGh() {
  mkdirSync(BIN, { recursive: true });
  const gh = join(BIN, 'gh');
  writeFileSync(
    gh,
    `#!/usr/bin/env node
// Stand-in gh: records its arguments and the names of its environment, and passes only when an
// attestation is on record for exactly this image, repository, workflow, ref and commit.
const { appendFileSync } = require('node:fs');
const args = process.argv.slice(2);
appendFileSync(process.env.PROOF_WALK_GH_RECORD, JSON.stringify({ args, names: Object.keys(process.env), at: Date.now() }) + '\\n');
const att = JSON.parse(process.env.PROOF_WALK_ATTESTATION || 'null');
const flag = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
const passes = att !== null && args[0] === 'attestation' && args[1] === 'verify' && args[2] === att.subject &&
  flag('--repo') === att.repo && flag('--signer-workflow') === att.workflow &&
  flag('--source-ref') === att.ref && flag('--source-digest') === att.commit;
process.stdout.write('pwmark gh output\\n');
process.stderr.write('pwmark gh error output\\n');
process.exit(passes ? 0 : 1);
`,
  );
  chmodSync(gh, 0o755);
}
const ghCalls = (file) => {
  try {
    return readFileSync(file, 'utf8').split('\n').filter((l) => l !== '').map((l) => JSON.parse(l));
  } catch {
    return [];
  }
};

// ------------------------------------------------------------------ deploy env
const deployEnv = (base) => ({
  NORTHFLANK_API_TOKEN: TOKEN,
  NORTHFLANK_PROJECT_ID: PROJECT,
  NORTHFLANK_SERVICE_ID: SERVICE,
  NORTHFLANK_JOB_ID: JOB,
  NORTHFLANK_API_URL: base,
  DEPLOY_IMAGE: IMAGE,
  DEPLOY_DIGEST: NEW,
});
const deployRoutes = (changes = {}) => ({
  'nf GET service': [service(OLD, 'COMPLETED'), service(NEW, 'COMPLETED')],
  'nf GET job': job,
  'nf GET job runs': [runsPage([doneRun(1), doneRun(2)], CURSOR), runsPage([doneRun(3)])],
  'nf POST job runs': runStarted,
  'nf GET job run': run('SUCCESS', true),
  'nf PATCH service image': service(NEW, 'PENDING'),
  'nf POST resume': empty(200),
  ...changes,
});
const WRITES = ['POST job runs', 'PATCH service image', 'POST resume', 'POST pause', 'POST restart'];
const writesOf = (server) => server.nfKeys().filter((k) => WRITES.includes(k));

// The deploy output of the passing deploy, which P13's summary reads, as the workflow's tee keeps it.
let deployOutput = null;

// ------------------------------------------------------------------ P3 and P4
async function walkP3P4() {
  const p3 = makeSection('P3', 'a migration run that does not end in SUCCESS stops the run before the service changes; an active run blocks a new one');
  const p4 = makeSection('P4', 'read calls first, stop before change on an unexpected answer, the previous digest printed first, a FAILED or timed-out rollout fails the run, a paused service is resumed and 409 counts as success');
  const cases = {
    passed: deployRoutes(),
    notPaused: deployRoutes({ 'nf POST resume': failing(409) }),
    migrationFailed: deployRoutes({ 'nf GET job run': run('FAILED', true) }),
    activeRun: deployRoutes({ 'nf GET job runs': [runsPage([doneRun(1)], CURSOR), runsPage([{ id: 'pwmark-busy', status: 'RUNNING', concluded: false, active: 1 }])] }),
    readJob500: deployRoutes({ 'nf GET job': failing(500) }),
    foreignImage: deployRoutes({ 'nf GET service': service(OLD, 'COMPLETED', 'docker.io/pwmark/other-image') }),
    rolloutFailed: deployRoutes({ 'nf GET service': [service(OLD, 'COMPLETED'), service(NEW, 'FAILED')] }),
    // A rollout poll that still shows the previous deployment: COMPLETED, on the old image.
    rolloutOldImage: deployRoutes({ 'nf GET service': [service(OLD, 'COMPLETED'), service(OLD, 'COMPLETED')] }),
  };
  const servers = {};
  for (const [name, routes] of Object.entries(cases)) servers[name] = await startServer(routes);
  const results = {};
  await Promise.all(Object.keys(cases).map(async (name) => (results[name] = await runScript('deploy', deployEnv(servers[name].base)))));
  for (const server of Object.values(servers)) await server.close();
  p3.did('ran the real command `node scripts/northflank-deploy.mjs deploy` against a local stand-in for Northflank, once per case');
  p4.did('the same command and stand-in; the stand-in records every call, in order');

  // P4: the passing deploy, a paused service resumed with 200.
  const passed = results.passed;
  deployOutput = passed.stdout;
  const order = servers.passed.nfKeys();
  p4.saw(`a passing deploy (resume answers 200, as for a paused service) -> exit ${passed.code}, last line "${lastLine(passed)}"`);
  p4.saw(`its calls: ${order.join(', ')}`);
  p4.expect(passed.code === 0 && has(passed, 'deploy passed'), 'exit 0 and "deploy passed"');
  p4.expect(
    JSON.stringify(order) ===
      JSON.stringify(['GET service', 'GET job', 'GET job runs', 'GET job runs', 'POST job runs', 'GET job run', 'PATCH service image', 'POST resume', 'GET service']),
    'the read calls (service, job, both pages of runs) come before any write; then the migration, the image change, the resume and the rollout poll',
  );
  p4.expect(has(passed, `previous digest: ${OLD}`) && has(passed, `new digest: ${NEW}`), 'it prints the previous digest and the new one');
  const patch = servers.passed.requests.find((r) => r.key === 'nf PATCH service image');
  p4.expect(patch !== undefined && JSON.parse(patch.body).deployment?.external?.imagePath === `${IMAGE}@${NEW}`, 'the image change names the new digest');
  const notPaused = results.notPaused;
  p4.saw(`a deploy whose resume answers 409 "not paused" -> exit ${notPaused.code}, "${notPaused.lines.find((l) => l.includes('resume'))}"`);
  p4.expect(notPaused.code === 0 && has(notPaused, 'service resume: HTTP 409') && has(notPaused, 'deploy passed'), '409 counts as success');

  // P4: unexpected answers stop before any change.
  for (const [name, text, line] of [
    ['readJob500', 'the job read answering 500, with a body', 'failed: read-job (HTTP 500); service not changed'],
    ['foreignImage', 'the service running an image not named ghcr.io/<owner>/media-mcp@sha256:...', 'failed: read-service (image); service not changed'],
  ]) {
    const r = results[name];
    p4.saw(`${text} -> exit ${r.code}, "${lastLine(r)}", calls: ${servers[name].nfKeys().join(', ')}`);
    p4.expect(r.code === 1 && has(r, line), `exit 1 and "${line}"`);
    p4.expect(writesOf(servers[name]).length === 0, 'no write call was made');
  }
  const rf = results.rolloutFailed;
  p4.saw(`a rollout that ends FAILED -> exit ${rf.code}, "${lastLine(rf)}"`);
  p4.expect(rf.code === 1 && has(rf, 'failed: rollout (FAILED); service changed'), 'the run fails, and says the service changed');
  const ro = results.rolloutOldImage;
  p4.saw(`a rollout poll showing COMPLETED on the previous image -> exit ${ro.code}, "${lastLine(ro)}"`);
  p4.expect(ro.code === 1 && has(ro, 'failed: rollout-poll (image); service changed') && !has(ro, 'deploy passed'), "the previous deployment's COMPLETED never passes the deploy");

  // P3: through the command.
  const mf = results.migrationFailed;
  p3.saw(`a migration run that ends FAILED -> exit ${mf.code}, "${lastLine(mf)}", calls: ${servers.migrationFailed.nfKeys().join(', ')}`);
  p3.expect(mf.code === 1 && has(mf, 'failed: migration (FAILED); service not changed'), 'exit 1, "migration (FAILED); service not changed"');
  p3.expect(!servers.migrationFailed.nfKeys().some((k) => ['PATCH service image', 'POST resume'].includes(k)), 'no image change and no resume');
  const ar = results.activeRun;
  p3.saw(`a run still active on the second page of runs -> exit ${ar.code}, "${lastLine(ar)}", calls: ${servers.activeRun.nfKeys().join(', ')}`);
  p3.expect(ar.code === 1 && has(ar, 'failed: migration-active (1); service not changed'), 'exit 1, "migration-active (1)"');
  p3.expect(writesOf(servers.activeRun).length === 0, 'no new migration run, no image change');

  // The limits and the order of lines and calls, through the exported functions.
  const m = await load();
  const inProcess = async (routes) => {
    const server = await startServer(routes);
    const f = fakeDeps(Date.UTC(2026, 11, 9, 12, 0, 0));
    const code = await m.main(['deploy'], deployEnv(server.base), f.deps);
    await server.close();
    record('deploy', 'in-process', f.lines.join('\n'));
    return { code, f, server };
  };
  p3.did('ran the exported main([\'deploy\']) with the real fetch against the stand-in and an injected clock, for the 10-minute limit');
  const timeout = await inProcess(deployRoutes({ 'nf GET job run': run('RUNNING', false) }));
  const polls = timeout.server.nfKeys().filter((k) => k === 'GET job run').length;
  p3.saw(`a migration still RUNNING -> exit ${timeout.code}, ${polls} polls over ${timeout.f.elapsed() / 1000} s of clock, last line "${timeout.f.lines.at(-1)}"`);
  p3.expect(timeout.code === 1 && timeout.f.lines.at(-1) === 'northflank-deploy: failed: migration (timeout); service not changed', 'it times out at the limit and stops');
  p3.expect(!timeout.server.nfKeys().some((k) => ['PATCH service image', 'POST resume'].includes(k)), 'no image change and no resume');

  p4.did('ran the exported main([\'deploy\']) the same way, recording its lines and calls in one order');
  const traced = await inProcess(deployRoutes());
  const at = (text) => traced.f.trace.findIndex((t) => t.startsWith(text));
  const firstWrite = Math.min(...['call nf POST job runs', 'call nf PATCH service image', 'call nf POST resume'].map(at).filter((i) => i >= 0));
  p4.saw(`lines and calls, in order: ${traced.f.trace.map((t) => t.replace('northflank-deploy: ', '')).join(' | ')}`);
  p4.expect(at('out northflank-deploy: previous digest:') >= 0 && at('out northflank-deploy: previous digest:') < firstWrite, 'the previous digest is printed before the first write call');
  const rolloutTimeout = await inProcess(deployRoutes({ 'nf GET service': [service(OLD, 'COMPLETED'), service(NEW, 'IN_PROGRESS')] }));
  p4.saw(`a rollout still IN_PROGRESS -> exit ${rolloutTimeout.code}, after ${rolloutTimeout.f.elapsed() / 1000} s of clock, "${rolloutTimeout.f.lines.at(-1)}"`);
  p4.expect(rolloutTimeout.code === 1 && rolloutTimeout.f.lines.at(-1) === 'northflank-deploy: failed: rollout (timeout); service changed', 'a timed-out rollout fails the run');
  return [p3, p4];
}

// ------------------------------------------------------------------ P8
function registryRoutes({ label = COMMIT, manifestDigest = null } = {}) {
  const config = Buffer.from(JSON.stringify({ architecture: 'amd64', os: 'linux', config: { Labels: { 'org.opencontainers.image.revision': label, note: 'pwmark-label' } }, rootfs: { type: 'layers', diff_ids: [] } }));
  const configDigest = sha(config);
  const manifest = Buffer.from(
    JSON.stringify({
      schemaVersion: 2,
      mediaType: 'application/vnd.oci.image.manifest.v1+json',
      config: { mediaType: 'application/vnd.oci.image.config.v1+json', digest: configDigest, size: config.length },
      layers: [],
      annotations: { note: 'pwmark-annotation' },
    }),
  );
  const digest = sha(manifest);
  return {
    digest,
    routes: {
      'registry GET token': { status: 200, json: { token: 'pwmark-registry-token' } },
      'registry GET manifest': { status: 200, raw: manifest, type: 'application/vnd.oci.image.manifest.v1+json', headers: { 'Docker-Content-Digest': manifestDigest ?? digest } },
      'registry GET blob': { status: 307, text: '', headers: { Location: `https://storage.proof-walk.invalid/blobs/${configDigest.slice(7)}?signature=pwmark-signed` } },
      'storage GET blob': { status: 200, raw: config },
      'nf GET service': [service(NEW, 'COMPLETED'), service(digest, 'COMPLETED')],
      'nf GET job': job,
      'nf GET job runs': runsPage([doneRun(1)]),
      'nf PATCH service image': service(digest, 'PENDING'),
      'nf POST resume': empty(200),
    },
  };
}

// Milestone 1's verification command, from release.yml's build job, as gh's argument list.
function milestoneOneArgs(digest) {
  const line = asList(JOBS.build?.steps)
    .flatMap((step) => String(step.run ?? '').split('\n'))
    .map((l) => l.trim())
    .find((l) => l.startsWith('gh attestation verify '));
  if (!line) return null;
  const values = { IMAGE, DIGEST: digest, GITHUB_REPOSITORY: REPOSITORY, SOURCE_REF: `refs/tags/${VERSION}`, SOURCE_DIGEST: COMMIT };
  return [...line.matchAll(/"([^"]*)"|(\S+)/g)].slice(1).map((m) => (m[1] ?? m[2]).replace(/\$\{(\w+)\}/g, (_, n) => values[n] ?? `<${n}?>`));
}

async function walkP8() {
  const s = makeSection('P8', 'rollback deploys the earlier image by digest without checks, build or migration, only after verifying its attestation; a matching label without a valid attestation is refused');
  const attestation = (digest, changes = {}) =>
    JSON.stringify({ subject: `oci://${IMAGE}@${digest}`, repo: REPOSITORY, workflow: `${REPOSITORY}/.github/workflows/release.yml`, ref: `refs/tags/${VERSION}`, commit: COMMIT, ...changes });
  const good = registryRoutes();
  const cases = {
    passed: { reg: good, att: attestation(good.digest) },
    noAttestation: { reg: good, att: 'null' },
    otherWorkflow: { reg: good, att: attestation(good.digest, { workflow: `${REPOSITORY}/.github/workflows/ci.yml` }) },
    otherRef: { reg: good, att: attestation(good.digest, { ref: 'refs/tags/v1.5.0' }) },
    wrongLabel: { reg: registryRoutes({ label: OTHER_COMMIT }), att: null },
    wrongHash: { reg: registryRoutes({ manifestDigest: sha('proof walk: another manifest') }), att: null },
    readJob500: { reg: registryRoutes(), att: null },
  };
  cases.readJob500.reg.routes['nf GET job'] = failing(500);
  for (const c of Object.values(cases)) if (c.att === null) c.att = attestation(c.reg.digest);
  const servers = {};
  const results = {};
  await Promise.all(
    Object.entries(cases).map(async ([name, c]) => {
      servers[name] = await startServer(c.reg.routes);
      const record = join(SCRATCH, `gh-${name}.jsonl`);
      writeFileSync(record, '');
      results[name] = await runScript(
        'rollback',
        {
          NORTHFLANK_API_TOKEN: TOKEN,
          NORTHFLANK_PROJECT_ID: PROJECT,
          NORTHFLANK_SERVICE_ID: SERVICE,
          NORTHFLANK_JOB_ID: JOB,
          NORTHFLANK_API_URL: servers[name].base,
          ROLLBACK_REPOSITORY: REPOSITORY,
          ROLLBACK_VERSION: VERSION,
          ROLLBACK_COMMIT: COMMIT,
          GH_TOKEN: 'pwmark-gh-token-made-up',
          PROOF_WALK_REGISTRY: servers[name].base,
          PROOF_WALK_GH_RECORD: record,
          PROOF_WALK_ATTESTATION: c.att,
        },
        { preload: true },
      );
      results[name].gh = ghCalls(record);
    }),
  );
  for (const server of Object.values(servers)) await server.close();
  s.did('ran the real command `node scripts/northflank-deploy.mjs rollback` for v1.4.0, with a stand-in registry and Northflank on 127.0.0.1 and a stand-in gh on PATH that passes only for an attestation on record');

  const p = results.passed;
  const nf = servers.passed.requests.filter((r) => r.key.startsWith('nf '));
  s.saw(`a version whose label and attestation match -> exit ${p.code}, "${lastLine(p)}"`);
  s.saw(`its requests: ${servers.passed.keys().join(', ')}; gh calls: ${p.gh.length}`);
  s.expect(p.code === 0 && has(p, 'rollback passed'), 'exit 0 and "rollback passed"');
  s.expect(has(p, `new digest: ${good.digest}`) && JSON.parse(nf.find((r) => r.key === 'nf PATCH service image')?.body ?? '{}').deployment?.external?.imagePath === `${IMAGE}@${good.digest}`, 'the image change names the digest whose bytes were hashed and whose attestation was verified');
  s.expect(!servers.passed.nfKeys().includes('POST job runs'), 'no migration run');
  s.expect(p.gh.length === 1 && nf.length > 0 && p.gh[0].at <= nf[0].at, 'gh verified the attestation before the first Northflank call');
  const expectedArgs = milestoneOneArgs(good.digest);
  s.expect(expectedArgs !== null && JSON.stringify(p.gh[0]?.args) === JSON.stringify(expectedArgs), "gh's arguments are Milestone 1's verification command from release.yml, word for word");
  s.expect(p.gh.length > 0 && p.gh.every((call) => !call.names.some((n) => /^NORTHFLANK_/i.test(n))), 'gh runs with no NORTHFLANK_ name in its environment');
  const storage = servers.passed.requests.find((r) => r.key === 'storage GET blob');
  s.expect(storage !== undefined && storage.auth === null, 'the redirect to blob storage carries no registry token');

  for (const [name, text, line, ghExpected] of [
    ['noAttestation', 'a matching label and no attestation', 'failed: attestation (refused); service not changed', 3],
    ['otherWorkflow', 'a matching label and an attestation from ci.yml', 'failed: attestation (refused); service not changed', 3],
    ['otherRef', 'a matching label and an attestation from refs/tags/v1.5.0', 'failed: attestation (refused); service not changed', 3],
    ['wrongLabel', "a revision label naming another commit", 'failed: registry-config (label); service not changed', 0],
    ['wrongHash', 'a manifest whose bytes do not hash to its digest header', 'failed: registry-manifest (digest); service not changed', 0],
  ]) {
    const r = results[name];
    s.saw(`${text} -> exit ${r.code}, "${lastLine(r)}", gh calls ${r.gh.length}, Northflank calls ${servers[name].nfKeys().length}`);
    s.expect(r.code === 1 && has(r, line), `exit 1 and "${line}"`);
    s.expect(r.gh.length === ghExpected && servers[name].nfKeys().length === 0, `gh called ${ghExpected} times, and no Northflank call`);
  }
  const rj = results.readJob500;
  s.saw(`a verified version, the job read answering 500 with a body -> exit ${rj.code}, "${lastLine(rj)}", Northflank calls: ${servers.readJob500.nfKeys().join(', ')}`);
  s.expect(rj.code === 1 && has(rj, 'failed: read-job (HTTP 500); service not changed') && writesOf(servers.readJob500).length === 0, 'an unexpected read answer stops the rollback before any change');
  const needs = asList(JOBS.rollback?.needs);
  s.saw(`release.yml's rollback job needs: ${needs.join(', ')}`);
  s.expect(JSON.stringify(needs) === JSON.stringify(['validate']), 'the rollback job runs no checks and no build');
  return [s];
}

// ------------------------------------------------------------------ P11: pause and restart
const originEnv = (base) => ({
  NORTHFLANK_API_TOKEN: TOKEN,
  NORTHFLANK_PROJECT_ID: PROJECT,
  NORTHFLANK_SERVICE_ID: SERVICE,
  NORTHFLANK_API_URL: base,
  SERVICE_PUBLIC_ORIGIN: base,
  SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP: '1',
});
const status = (code) => ({ status: code, json: { note: 'pwmark-health-body' } });

async function walkPauseRestart() {
  const s = makeSection('P11 pause and restart', 'pause passes only once /healthz stops answering; restart waits for the rollout and readiness');
  const pauseCases = {
    passed: { 'nf POST pause': empty(200), 'origin GET /healthz': [status(200), status(503), status(200), status(503), status(503)] },
    alreadyPaused: { 'nf POST pause': failing(409), 'origin GET /healthz': [status(503)] },
    pause500: { 'nf POST pause': failing(500), 'origin GET /healthz': [status(200)] },
  };
  const restartCases = {
    passed: {
      'nf GET service': [service(OLD, 'COMPLETED'), service(OLD, 'IN_PROGRESS'), service(OLD, 'COMPLETED'), service(OLD, 'COMPLETED')],
      'nf POST restart': empty(200),
      'origin GET /readyz': [status(503), status(200)],
    },
    inProgress: { 'nf GET service': service(OLD, 'IN_PROGRESS'), 'nf POST restart': empty(200), 'origin GET /readyz': status(200) },
    failed: { 'nf GET service': [service(OLD, 'COMPLETED'), service(OLD, 'FAILED')], 'nf POST restart': empty(200), 'origin GET /readyz': status(200) },
    restart409: { 'nf GET service': service(OLD, 'COMPLETED'), 'nf POST restart': failing(409), 'origin GET /readyz': status(200) },
  };
  const servers = {};
  const results = {};
  await Promise.all([
    ...Object.entries(pauseCases).map(async ([name, routes]) => {
      const server = (servers[`pause ${name}`] = await startServer(routes));
      results[`pause ${name}`] = await runScript('pause', originEnv(server.base));
    }),
    ...Object.entries(restartCases).map(async ([name, routes]) => {
      const server = (servers[`restart ${name}`] = await startServer(routes));
      results[`restart ${name}`] = await runScript('restart', originEnv(server.base));
    }),
  ]);
  for (const server of Object.values(servers)) await server.close();
  s.did('ran the real commands `pause` and `restart` against one local server per case standing in for Northflank and for the service\'s public origin');

  const p = results['pause passed'];
  s.saw(`pause, /healthz answering 200, then 503, 200, 503, 503 -> exit ${p.code}, "${lastLine(p)}"`);
  s.saw(`its requests: ${servers['pause passed'].keys().join(', ')}`);
  s.expect(p.code === 0 && has(p, 'pause passed'), 'exit 0 and "pause passed"');
  s.expect(servers['pause passed'].keys().filter((k) => k === 'origin GET /healthz').length === 5, 'it passed only on the second 503 in a row: one 503 followed by a 200 did not count');
  s.expect(JSON.stringify(servers['pause passed'].nfKeys()) === JSON.stringify(['POST pause']), 'one Northflank call, the pause: the pause is confirmed from outside');
  s.expect(servers['pause passed'].requests.filter((r) => r.key.startsWith('origin')).every((r) => r.auth === null), 'no /healthz request carries a token');
  const ap = results['pause alreadyPaused'];
  s.saw(`pause on a service already paused (409) -> exit ${ap.code}, "${lastLine(ap)}"`);
  s.expect(ap.code === 0 && has(ap, 'service pause: HTTP 409') && has(ap, 'pause passed'), '/healthz decides: the pause passes');
  const p5 = results['pause pause500'];
  s.saw(`pause answered 500 -> exit ${p5.code}, "${lastLine(p5)}"`);
  s.expect(p5.code === 1 && has(p5, 'failed: service-pause (HTTP 500); service may have changed'), 'exit 1, "service-pause (HTTP 500)"');

  const m = await load();
  s.did('ran the exported main([\'pause\']) with the real fetch and an injected clock, /healthz always answering 200, for the 2-minute limit');
  const always = await startServer({ 'nf POST pause': empty(200), 'origin GET /healthz': status(200) });
  const f = fakeDeps(Date.UTC(2026, 11, 9, 12, 0, 0));
  const code = await m.main(['pause'], originEnv(always.base), f.deps);
  await always.close();
  record('pause', 'in-process', f.lines.join('\n'));
  s.saw(`-> exit ${code} after ${f.elapsed() / 1000} s of clock, "${f.lines.at(-1)}"`);
  s.expect(code === 1 && f.lines.at(-1) === 'northflank-deploy: failed: pause (timeout); service may have changed', 'a service still answering after 2 minutes fails the pause');

  const r = results['restart passed'];
  const keys = servers['restart passed'].keys().map((k) => k.replace(/^(nf|origin) /, ''));
  s.saw(`restart: COMPLETED, restart 200, then IN_PROGRESS, COMPLETED with /readyz 503, COMPLETED with /readyz 200 -> exit ${r.code}, "${lastLine(r)}"`);
  s.saw(`its requests: ${keys.join(', ')}`);
  s.expect(r.code === 0 && has(r, 'restart passed') && has(r, 'rollout seen in progress: yes'), 'exit 0, "restart passed", the rollout seen in progress');
  s.expect(
    JSON.stringify(keys) === JSON.stringify(['GET service', 'POST restart', 'GET service', 'GET service', 'GET /readyz', 'GET service', 'GET /readyz']),
    '/readyz is asked only in a round whose rollout is COMPLETED, and the restart passes on its first 200',
  );
  for (const [name, text, line, restarted] of [
    ['inProgress', 'restart while a rollout is IN_PROGRESS', 'failed: service-state (IN_PROGRESS); service not changed', false],
    ['failed', 'restart whose rollout ends FAILED', 'failed: restart (FAILED); service changed', true],
    ['restart409', 'restart answered 409', 'failed: service-restart (HTTP 409); service may have changed', true],
  ]) {
    const x = results[`restart ${name}`];
    s.saw(`${text} -> exit ${x.code}, "${lastLine(x)}"`);
    s.expect(x.code === 1 && has(x, line), `exit 1 and "${line}"`);
    s.expect(servers[`restart ${name}`].nfKeys().includes('POST restart') === restarted, restarted ? 'the restart call was made' : 'no restart call');
  }
  return [s];
}

// ------------------------------------------------------------------ P11: logs
async function walkLogs() {
  const s = makeSection('P11 logs', 'logs reads from since, prints only counts, times and memory percent, and ends passed, errors found or watch could not run');
  s.note('the command always waits 15 real minutes and has no setting to shorten it, so the log watch is shown through the exported main([\'logs\']) with the real fetch against a local stand-in and an injected clock; the command itself is run once, for a since in the future');
  const T0 = Date.UTC(2026, 11, 9, 12, 0, 0);
  const SINCE = '2026-12-09T11:30:00Z';
  const line = (ts, log) => ({ ts, containerId: 'pwmark-container', log });
  const quiet = [
    line('2026-12-09T11:29:59Z', '{"level":50,"msg":"pwmark before since"}'),
    line('2026-12-09T11:31:00Z', '{"level":30,"msg":"pwmark started","token":"pwmark-in-a-log"}'),
    line('2026-12-09T11:32:00Z', 'stdout F {"level":40,"msg":"pwmark slow request"}'),
  ];
  const errors = [
    line('2026-12-09T11:40:00.250Z', '{"level":50,"msg":"pwmark failed for user pwmark-user"}'),
    line('2026-12-09T11:41:00Z', 'stderr F pwmark not json at all'),
  ];
  const metrics = ok({ memory: { metricInfo: { metricUnit: 'pct' }, values: [{ data: [{ value: 41.25, ts: 1 }, { value: 63.5, ts: 2 }] }] } });
  const m = await load();
  const watch = async (routes) => {
    const f = fakeDeps(T0, { appendFile: async (path, text) => appendFileSync(path, text) });
    // The stand-in stamps each request with the injected clock.
    const server = await startServer(routes, f.clock);
    const summary = join(SCRATCH, `logs-summary-${Math.random().toString(36).slice(2)}.md`);
    const code = await m.main(
      ['logs'],
      { NORTHFLANK_API_TOKEN: TOKEN, NORTHFLANK_PROJECT_ID: PROJECT, NORTHFLANK_SERVICE_ID: SERVICE, NORTHFLANK_API_URL: server.base, LOGS_SINCE: SINCE, GITHUB_STEP_SUMMARY: summary },
      f.deps,
    );
    await server.close();
    let written = '';
    try {
      written = readFileSync(summary, 'utf8');
    } catch {}
    record('logs', 'in-process', f.lines.join('\n'));
    record('logs', 'step summary', written);
    return { code, f, server, written, firstLogs: server.requests.find((r) => r.key === 'nf GET logs') };
  };
  const passed = await watch({ 'nf GET logs': ok(quiet), 'nf GET metrics': metrics });
  s.saw(`only info and warn lines (and an error line before since) -> exit ${passed.code}, lines: ${passed.f.lines.map((l) => l.replace('northflank-deploy: ', '')).join(' | ')}`);
  s.expect(passed.code === 0 && passed.f.lines.at(-1) === 'northflank-deploy: logs passed', 'exit 0 and "logs passed"');
  s.expect(passed.f.lines.includes('northflank-deploy: lines outside window: 1') && passed.f.lines.includes('northflank-deploy: error lines: 0'), 'the error line before since is counted outside the window, not as an error');
  s.expect(passed.firstLogs?.query.startTime === '2026-12-09T11:30:00.000Z' && passed.firstLogs?.query.endTime === '2026-12-09T12:15:00.000Z', 'the window starts at since and ends 15 minutes after the watch started');
  s.expect(passed.firstLogs?.at >= T0 + 900000, 'the logs are read only after the 15-minute wait');
  s.expect(passed.f.lines.includes('northflank-deploy: peak memory: 63.5 %'), 'the peak memory is printed in percent');
  s.expect(passed.written.includes('- Ending: passed'), 'the step summary names the ending');

  const found = await watch({ 'nf GET logs': ok([...quiet, ...errors]), 'nf GET metrics': metrics });
  s.saw(`two error lines -> exit ${found.code}, lines: ${found.f.lines.map((l) => l.replace('northflank-deploy: ', '')).join(' | ')}`);
  s.expect(found.code === 2 && found.f.lines.at(-1) === 'northflank-deploy: failed: logs (errors found)', 'exit 2 and "errors found"');
  s.expect(
    found.f.lines.includes('northflank-deploy: error lines: 2') &&
      found.f.lines.includes('northflank-deploy: error line at 2026-12-09T11:40:00.250Z') &&
      found.f.lines.includes('northflank-deploy: error line at 2026-12-09T11:41:00Z'),
    'it prints the count and the time of each error line, and no line\'s text',
  );

  const broken = await watch({ 'nf GET logs': failing(500), 'nf GET metrics': metrics });
  s.saw(`the logs call answering 500 -> exit ${broken.code}, "${broken.f.lines.at(-1)}"`);
  s.expect(broken.code === 1 && broken.f.lines.at(-1) === 'northflank-deploy: failed: read-logs (HTTP 500); watch could not run', 'exit 1, "watch could not run", not "errors found"');
  s.expect(!broken.f.lines.some((l) => l.includes('error lines:')), 'no count is printed for a watch that could not run');

  s.did('ran the real command `node scripts/northflank-deploy.mjs logs` with a since in the future');
  const future = await runScript('logs', { NORTHFLANK_API_TOKEN: TOKEN, NORTHFLANK_PROJECT_ID: PROJECT, NORTHFLANK_SERVICE_ID: SERVICE, LOGS_SINCE: '2099-01-01T00:00:00Z' });
  s.saw(`-> exit ${future.code}, "${lastLine(future)}"`);
  s.expect(future.code === 1 && has(future, 'failed: logs-config (LOGS_SINCE); watch could not run'), 'exit 1, "watch could not run"');
  return [s];
}

// ------------------------------------------------------------------ P13
function git(cwd, ...args) {
  const r = spawnSync('git', ['-c', 'user.name=Proof Walk', '-c', 'user.email=proof-walk@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', '-c', 'init.defaultBranch=main', ...args], {
    cwd,
    encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: SCRATCH, GIT_CONFIG_NOSYSTEM: '1' },
  });
  if (r.status !== 0) throw new Error(`git ${args[0]} failed`);
  return r.stdout;
}
const journal = (entries) => JSON.stringify({ version: '7', dialect: 'postgresql', entries: entries.map(([idx, tag]) => ({ idx, version: '7', when: 1796218750909 + idx, tag, breakpoints: true, note: 'pwmark-journal' })) }, null, 2);

async function walkP13() {
  const s = makeSection('P13', "the summary's schema state is the last migration tag of the deployed commit's journal for deploy, and of rolled_back_from's for rollback");
  const repo = join(SCRATCH, 'p13');
  const journalDir = join(repo, 'shared', 'migrations', 'meta');
  mkdirSync(journalDir, { recursive: true });
  git(repo, 'init', '-q');
  // v1.4.0: entries 0 to 2. v1.5.0: entries 0 to 4, out of order, the highest idx not last.
  writeFileSync(join(journalDir, '_journal.json'), journal([[0, '0000_pw_first'], [1, '0001_pw_second'], [2, '0002_pw_settings']]));
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'v1.4.0');
  git(repo, 'tag', 'v1.4.0');
  writeFileSync(journalDir + '/_journal.json', journal([[0, '0000_pw_first'], [4, '0004_pw_lifecycle'], [1, '0001_pw_second'], [3, '0003_pw_uploads'], [2, '0002_pw_settings']]));
  git(repo, 'commit', '-q', '-am', 'v1.5.0');
  git(repo, 'tag', 'v1.5.0');
  // The rollback runs on the tag of the version it goes back to.
  git(repo, 'checkout', '-q', 'v1.4.0');
  s.did('built a scratch git repository with fixture journals: v1.4.0 ends at 0002_pw_settings; v1.5.0 holds idx 0 to 4 out of order, its highest 0004_pw_lifecycle not last; the work tree is at v1.4.0');

  const files = join(SCRATCH, 'p13-files');
  mkdirSync(files);
  const deployFile = join(files, 'deploy-output.txt');
  writeFileSync(deployFile, deployOutput ?? '');
  const smokeFile = join(files, 'smoke-output.txt');
  writeFileSync(smokeFile, 'smoke: pwmark noise the summary ignores\nsmoke: check 1 healthz: pass\nsmoke: check 2 readyz: pass\nsmoke: check 3 mcp-initialize: pass\nsmoke: passed\n');
  const summaryRun = async (name, env) => {
    const summaryFile = join(files, `${name}.md`);
    const r = await runScript(
      'summary',
      { SUMMARY_VERSION: VERSION, SUMMARY_STARTED_AT: '2026-12-09T12:00:00Z', SUMMARY_CHECKS: 'basic', SUMMARY_SMOKE_EXIT: '0', SUMMARY_SMOKE_OUTPUT: smokeFile, SUMMARY_DEPLOY_OUTPUT: deployFile, GITHUB_STEP_SUMMARY: summaryFile, ...env },
      { cwd: repo },
    );
    try {
      r.written = readFileSync(summaryFile, 'utf8');
    } catch {
      r.written = '';
    }
    record('summary', 'step summary', r.written);
    return r;
  };
  s.did('ran the real command `node scripts/northflank-deploy.mjs summary` in that repository, reading the passing deploy\'s output from P4 and a stand-in smoke output');
  const d = await summaryRun('deploy', { SUMMARY_MODE: 'deploy' });
  s.saw(`mode deploy -> exit ${d.code}, "${d.lines.find((l) => l.includes('schema state'))}"`);
  s.expect(d.code === 0 && has(d, 'summary schema state: 0002_pw_settings') && d.written.includes('- Schema state: `0002_pw_settings`'), "deploy: the work tree's (the deployed commit's) last tag, in the output and the step summary");
  s.expect(has(d, `summary previous digest: ${OLD}`) && has(d, `summary new digest: ${NEW}`), 'the two digests come from the deploy output');
  const r = await summaryRun('rollback', { SUMMARY_MODE: 'rollback', SUMMARY_ROLLED_BACK_FROM: 'v1.5.0' });
  s.saw(`mode rollback from v1.5.0 -> exit ${r.code}, "${r.lines.find((l) => l.includes('schema state'))}"`);
  s.expect(r.code === 0 && has(r, 'summary schema state: 0004_pw_lifecycle') && r.written.includes('- Schema state: `0004_pw_lifecycle`'), "rollback: the highest idx of rolled_back_from's journal, not the work tree's and not the last entry");
  const missing = await summaryRun('rollback-missing', { SUMMARY_MODE: 'rollback', SUMMARY_ROLLED_BACK_FROM: 'v9.9.9' });
  s.saw(`mode rollback from a tag that does not exist -> exit ${missing.code}, "${missing.lines.find((l) => l.includes('schema state'))}"`);
  s.expect(missing.code === 1 && has(missing, 'summary schema state: unreadable') && has(missing, 'failed: summary (schema)'), 'a journal that cannot be read is named unreadable, never guessed, and the summary fails');
  return [s];
}

// ------------------------------------------------------------------ the workflow's wiring
const asList = (value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]);
const secretsOf = (value) => [...new Set([...JSON.stringify(value ?? '').matchAll(/secrets\.([A-Z_]+)/g)].map((m) => m[1]))].sort();
const NF4 = ['NORTHFLANK_API_TOKEN', 'NORTHFLANK_JOB_ID', 'NORTHFLANK_PROJECT_ID', 'NORTHFLANK_SERVICE_ID'];
const NF3 = ['NORTHFLANK_API_TOKEN', 'NORTHFLANK_PROJECT_ID', 'NORTHFLANK_SERVICE_ID'];
const SMOKE = ['SERVICE_PUBLIC_ORIGIN', 'SMOKE_MCP_TOKEN'];

async function walkWorkflow() {
  const s = makeSection('Workflow', "release.yml's dispatched jobs run the script's modes in the right order, and each secret reaches only the step that needs it");
  s.did('read .github/workflows/release.yml');
  const deploy = JOBS.deploy ?? {};
  const ids = asList(deploy.steps).map((step) => step.id ?? (step.uses ? 'checkout' : '?'));
  s.saw(`the deploy job: needs ${asList(deploy.needs).join(', ')}; steps ${ids.join(', ')}`);
  s.expect(JSON.stringify(ids) === JSON.stringify(['checkout', 'validate', 'started', 'precheck', 'deploy', 'smoke', 'summary']), 'checkout, validation, start time, smoke-token precheck, deploy, smoke, summary, in that order');
  s.expect(asList(deploy.needs).includes('build') && deploy.steps?.find((x) => x.id === 'deploy')?.env?.DEPLOY_DIGEST === '${{ needs.build.outputs.digest }}', 'it deploys the digest the build job verified');
  const expected = {
    deploy: { precheck: ['SMOKE_MCP_TOKEN'], deploy: NF4, smoke: SMOKE },
    smoke: { precheck: ['SMOKE_MCP_TOKEN'], smoke: SMOKE },
    rollback: { precheck: ['SMOKE_MCP_TOKEN'], rollback: NF4, smoke: SMOKE },
    pause: { pause: [...NF3, 'SERVICE_PUBLIC_ORIGIN'].sort() },
    restart: { restart: [...NF3, 'SERVICE_PUBLIC_ORIGIN'].sort() },
    logs: { logs: NF3 },
  };
  for (const [name, bySteps] of Object.entries(expected)) {
    const j = JOBS[name] ?? {};
    const outside = secretsOf(Object.fromEntries(Object.entries(j).filter(([k]) => k !== 'steps')));
    const seen = {};
    for (const step of asList(j.steps)) {
      const found = secretsOf(step);
      if (found.length) seen[step.id] = found;
      const notEnv = secretsOf(Object.fromEntries(Object.entries(step).filter(([k]) => k !== 'env')));
      if (notEnv.length) seen[`${step.id} outside env`] = notEnv;
    }
    s.saw(`${name}: secrets by step ${JSON.stringify(seen)}; at job level ${outside.length ? outside.join(', ') : 'none'}`);
    s.expect(outside.length === 0 && JSON.stringify(seen) === JSON.stringify(bySteps), `${name}: each secret only in the env of the step that needs it`);
  }
  const precheckValue = JOBS.deploy?.steps?.find((x) => x.id === 'precheck')?.env?.SMOKE_TOKEN_SET;
  s.expect(precheckValue === "${{ secrets.SMOKE_MCP_TOKEN != '' }}", 'the precheck gets only whether the smoke token is set, not the token');
  for (const [name, id, mode] of [['deploy', 'deploy', 'deploy'], ['rollback', 'rollback', 'rollback']]) {
    const lines = String(JOBS[name]?.steps?.find((x) => x.id === id)?.run ?? '').split('\n').map((l) => l.trim());
    s.expect(lines[0] === 'set -euo pipefail' && lines.some((l) => l.startsWith(`node scripts/northflank-deploy.mjs ${mode} | tee `)), `${name}: the ${mode} step keeps its output with tee under pipefail, so a failed ${mode} fails the job before the smoke`);
  }
  const inputUses = [];
  for (const [name, j] of Object.entries(JOBS)) {
    for (const step of asList(j.steps)) {
      for (const [key, value] of Object.entries(step)) {
        if (key !== 'env' && JSON.stringify(value).includes('inputs.')) inputUses.push(`${name}/${step.id}.${key}`);
      }
    }
    for (const [key, value] of Object.entries(j)) if (!['steps', 'if'].includes(key) && JSON.stringify(value).includes('inputs.')) inputUses.push(`${name}.${key}`);
  }
  s.saw(`inputs read outside a job's if and a step's env: ${inputUses.length ? inputUses.join(', ') : 'nowhere'}`);
  s.expect(inputUses.length === 0, 'an input reaches a step only through env');
  const modes = [];
  for (const j of Object.values(JOBS)) for (const step of asList(j.steps)) for (const m of String(step.run ?? '').matchAll(/node scripts\/northflank-deploy\.mjs ([a-z-]+)/g)) modes.push(m[1]);
  const unique = [...new Set(modes)];
  s.did(`ran the real command once per mode release.yml calls (${unique.join(', ')}) with no settings`);
  for (const mode of unique) {
    const r = await runScript(mode, {});
    s.expect(r.code === 1 && r.lines.length > 0 && !r.lines.some((l) => l.includes('failed: usage')), `${mode}: the script accepts the mode and refuses the missing settings ("${lastLine(r)}")`);
  }
  const pre = await runScript('smoke-precheck', { SMOKE_CHECKS: 'full', SMOKE_TOKEN_SET: 'false' });
  s.saw(`smoke-precheck with checks full and no smoke token -> exit ${pre.code}, "${lastLine(pre)}"`);
  s.expect(pre.code === 1 && has(pre, 'failed: smoke-precheck (no-smoke-token)'), 'checks full without a smoke token is refused, before the deploy step');
  return [s];
}

// ------------------------------------------------------------------ P12
function walkP12() {
  const s = makeSection('P12', 'the script never prints a response or error body, a token or an ID');
  s.note('every token, ID, error body, answer body, log line, label, gh output and smoke output above carries the marker "pwmark"; the origin and API address are 127.0.0.1');
  const modes = [...new Set(printed.map((p) => p.mode))].sort();
  s.did(`read everything the script printed or wrote to a step summary in the sections above: ${printed.length} outputs over the modes ${modes.join(', ')}`);
  for (const mode of ['deploy', 'rollback', 'pause', 'restart', 'logs', 'summary', 'smoke-precheck']) {
    const outputs = printed.filter((p) => p.mode === mode);
    const leaks = SECRETS.filter((value) => outputs.some((p) => p.text.toLowerCase().includes(value.toLowerCase())));
    s.saw(`${mode}: ${outputs.length} outputs, ${outputs.reduce((n, p) => n + p.text.split('\n').filter((l) => l !== '').length, 0)} lines; found ${leaks.length ? leaks.length + ' kinds of value that must not be printed' : 'none of the values'}`);
    s.expect(outputs.length > 0 && leaks.length === 0, `${mode}: no marker, token, ID, address or commit in its output`);
  }
  return [s];
}

// ------------------------------------------------------------------ run
console.log('Proof Walk, Milestone 2 (TASK-24, Deploy script). Synthetic data only; no Northflank, GitHub, registry or OpenRouter call.');
let stopped = null;
try {
  writeGh();
  // Independent sections run at once (the command sleeps 10 s between its polls); their output is
  // printed in order. P13 reads P4's deploy output, and P12 reads everything.
  await Promise.all([walkP3P4(), walkP8(), walkPauseRestart(), walkLogs(), walkWorkflow()]);
  await walkP13();
  walkP12();
} catch (error) {
  stopped = error;
} finally {
  rmSync(SCRATCH, { recursive: true, force: true });
}

const ORDER = ['P3', 'P4', 'P8', 'P11 pause and restart', 'P11 logs', 'P12', 'P13', 'Workflow'];
sections.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
for (const s of sections) {
  for (const l of s.lines) console.log(l);
  console.log(`  ${s.id}: ${s.failures.length === 0 ? 'GREEN' : `RED (${s.failures.length} failing)`}`);
}
if (stopped) console.log(`\n  the walk stopped: ${String(stopped.message).replaceAll(SCRATCH, '<scratch>').replaceAll(ROOT, '<root>/')}`);
console.log('\n== P9: the read calls answer as the script expects on the live API');
console.log("  note: not shown by this walk: it needs Northflank's live API, in Release's deploy run");
console.log('\n== Summary');
for (const { id, failures } of sections) console.log(`  ${id}: ${failures.length === 0 ? 'GREEN' : 'RED'}`);
console.log('  P9: Release only, not by this walk');
const red = sections.filter((s) => s.failures.length > 0);
const green = !stopped && red.length === 0 && sections.length === ORDER.length;
console.log(green ? '  All proofs green.' : `  Not green: ${stopped ? 'the walk stopped; ' : ''}${red.map((s) => s.id).join(', ') || 'a section did not run'}`);
process.exitCode = green ? 0 : 1;
