// The Proof Walk of Milestone 1 of v1-deploy-fix (TASK-64, "Read the service as Northflank reports
// it"). It uses the real feature once for each acceptance criterion of the spec's section 5 that
// Delivery can show (C1 to C8 and C10; C9 is a document, checked by the Review), and prints what it
// did and what it saw, one section per criterion. Run it from the repository root:
//
//   node docs/specs/v1-deploy-fix/proof-walk-milestone-1/walk.mjs > docs/specs/v1-deploy-fix/proof-walk-milestone-1/output.txt
//
// It exits 0 only when every proof is green. It uses Node built-ins and npm. Its data is synthetic:
// one local HTTP server on 127.0.0.1 per case stands in for Northflank's API (answering the shapes
// S1 to S5 of the spec's section 3), GHCR's registry and the service's /readyz; a stand-in `gh` on
// PATH decides the attestation. Every token and ID is made up and carries the marker "pwmark", as do
// the free-text fields of every service answer (reason, lastTransitionTime, notes); the walk never
// prints the marker and checks the script never prints it. It prints no local path. It never calls
// Northflank, GitHub, a registry or OpenRouter.
//
// The cases run the real command, `node scripts/northflank-deploy.mjs <mode>`, as a child process.
// The one limit the command cannot shorten, the rollout's 10 minutes, is shown through the script's
// exported main(['deploy']) instead, with the real fetch against the same kind of server and an
// injected clock. Rollback's registry address is fixed to https://ghcr.io, so its child process starts
// with a preload (`--import`) that sends only the requests to ghcr.io and to the stand-in blob storage
// to the local server; the script itself runs unchanged.
//
// Each proof is shown able to fail. The walk copies the script into a temporary folder, breaks the
// copy in a named way (the reading as it was before the fix, a paused service read as unknown, and so
// on), and runs the same cases against each broken copy its section names. A section is green only
// when every check holds on the real script and every check goes red on at least one broken copy.
// The project's own files are never changed.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { availableParallelism } from 'node:os';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const SCRIPT = join(ROOT, 'scripts', 'northflank-deploy.mjs');
const SCRATCH = mkdtempSync(join(tmpdir(), 'proof-walk-deploy-fix-m1-'));
const BIN = join(SCRATCH, 'bin');
const PREFIX = 'northflank-deploy: ';

// ------------------------------------------------------------------ synthetic data
const TOKEN = 'pwmark-nf-token-made-up-0064';
const PROJECT = 'pwmark-project';
const SERVICE = 'pwmark-service';
const JOB = 'pwmark-job';
const RUN_ID = 'pwmark-run-0001';
const OWNER = 'pwmark-owner';
const IMAGE = `ghcr.io/${OWNER}/media-mcp`;
const REPOSITORY = 'Pwmark-Owner/media-mcp-openrouter';
const VERSION = 'v1.0.0';
const COMMIT = createHash('sha1').update('proof walk commit v1.0.0').digest('hex');
const sha = (text) => `sha256:${createHash('sha256').update(text).digest('hex')}`;
const OLD = sha('proof walk: the image the paused service points at');
const NEW = sha('proof walk: the image the deploy brings');
const ERROR_BODY = { error: 'pwmark-error-body', requestId: 'pwmark-request-id' };
// Values the output must never hold.
const SECRETS = [TOKEN, COMMIT, '127.0.0.1', 'proof-walk.invalid', 'pwmark'];
// The count of root tests on the Batch Branch before the Milestone (commit 9b07e34), from the
// Milestone Notes: C10 asks that no test is removed.
const TESTS_BEFORE = 2155;

// ------------------------------------------------------------------ the service answers (spec section 3)
// One GET service answer: the image path, deployment.instances and data.status as given; `edit`
// changes data after. Free text carries the marker, as Northflank's reason and time fields would.
function service({ digest = OLD, image = IMAGE, instances = 1, status = {}, edit } = {}) {
  const data = { id: SERVICE, name: 'pwmark-service-name', deployment: { external: { imagePath: `${image}@${digest}` }, instances }, status };
  if (edit) edit(data);
  return { status: 200, json: { data, note: 'pwmark-answer-note' } };
}
const dep = (status, reason) => ({
  deployment: { status, reason: `pwmark-reason-${reason}`, lastTransitionTime: 'pwmark-time-2026-12-11T16:27:52Z' },
});
// S1 paused and settled; S2 instances and no deployment; S3 a pause under way; S4 a rollout just
// started; S5 a rollout under way; DONE the success no live read has shown yet (section 3).
const S1 = { instances: 0, status: {} };
const S2 = { instances: 1, status: {} };
const S3 = { instances: 0, status: dep('PENDING', 'SCALING') };
const S4 = { instances: 1, status: dep('PENDING', 'DEPLOYING') };
const S5 = { instances: 1, status: dep('IN_PROGRESS', 'DEPLOYING') };
const DONE = { instances: 1, status: dep('COMPLETED', 'DEPLOYING') };
const DONE0 = { instances: 0, status: dep('COMPLETED', 'SCALING') };
const OUTSIDE = { instances: 1, status: { deployment: { status: 'pwmark-status-PAUSED', reason: 'pwmark-reason-X' } } };
const withNote = (shape) => ({ ...shape, status: { ...shape.status, note: 'pwmark-status-note' } });

// The unknown answers of section 4's table, and S2, which every first read refuses with body.
const UNKNOWN = [
  ['S2 (instances 1, status {})', S2],
  ['S1 with data.status missing', { instances: 0, edit: (d) => delete d.status }],
  ['S1 with data.status null', { instances: 0, status: null }],
  ['S1 with data.status an array', { instances: 0, status: [] }],
  ['S1 with status.deployment null', { instances: 0, status: { deployment: null } }],
  ['S1 with status.deployment holding no status', { instances: 0, status: { deployment: { reason: 'pwmark-reason-SCALING' } } }],
  ['S1 with a deployment status that is a number', { instances: 0, status: { deployment: { status: 5 } } }],
  ['S1 with a deployment status outside the four', { instances: 0, status: { deployment: { status: 'pwmark-status-PAUSED' } } }],
  ['COMPLETED with instances missing', { ...DONE, edit: (d) => delete d.deployment.instances }],
  ['COMPLETED with instances 1.5', { ...DONE, instances: 1.5 }],
  ["COMPLETED with instances '1'", { ...DONE, instances: '1' }],
  ['COMPLETED with instances -1', { ...DONE, instances: -1 }],
  ['S1 with the image path missing', { ...S1, edit: (d) => delete d.deployment.external.imagePath }],
];
const BAD_INSTANCES = UNKNOWN.filter(([name]) => name.startsWith('COMPLETED with instances') && name !== "COMPLETED with instances '1'");

// ------------------------------------------------------------------ the stand-in servers
const NF = `/projects/${PROJECT}`;
function routeOf(method, path) {
  if (path === `${NF}/services/${SERVICE}`) return `nf ${method} service`;
  if (path === `${NF}/services/deployment/${SERVICE}`) return `nf ${method} service image`;
  for (const action of ['resume', 'restart']) if (path === `${NF}/services/${SERVICE}/${action}`) return `nf ${method} ${action}`;
  if (path === `${NF}/jobs/${JOB}`) return `nf ${method} job`;
  if (path === `${NF}/jobs/${JOB}/runs`) return `nf ${method} job runs`;
  if (path.startsWith(`${NF}/jobs/${JOB}/runs/`)) return `nf ${method} job run`;
  if (path === '/readyz') return `origin ${method} /readyz`;
  if (path === '/token') return `registry ${method} token`;
  if (path.startsWith(`/v2/${OWNER}/media-mcp/manifests/`)) return `registry ${method} manifest`;
  if (path.startsWith(`/v2/${OWNER}/media-mcp/blobs/`)) return `registry ${method} blob`;
  if (path.startsWith('/storage/')) return `storage ${method} blob`;
  return `unknown ${method}`;
}

// routes: { key: answer | [answer, ...] }; a list is answered in order and its last answer repeats.
async function startServer(routes) {
  const requests = [];
  const served = {};
  const server = createServer((req, res) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const key = routeOf(req.method, new URL(req.url, 'http://127.0.0.1').pathname);
      requests.push({ key, auth: req.headers.authorization ?? null, body: Buffer.concat(chunks).toString('utf8') });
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
  return {
    base: `http://127.0.0.1:${server.address().port}`,
    keys: () => requests.map((r) => r.key),
    nfKeys: () => requests.filter((r) => r.key.startsWith('nf ')).map((r) => r.key.slice(3)),
    close: () => {
      server.closeAllConnections();
      return new Promise((done) => server.close(() => done()));
    },
  };
}

const ok = (data, extra = {}) => ({ status: 200, json: { data, note: 'pwmark-answer-note', ...extra } });
const empty = (code) => ({ status: code, json: { data: {}, note: 'pwmark-action-note' } });
const plain = (code) => ({ status: code, json: { note: 'pwmark-readyz-body' } });
const JOB_ROUTES = {
  'nf GET job': ok({ id: JOB, name: 'pwmark-job-name' }),
  'nf GET job runs': ok({ runs: [{ id: 'pwmark-old-run-1', status: 'SUCCESS', concluded: true, active: 0 }] }, { pagination: { hasNextPage: false } }),
  'nf POST job runs': { status: 201, json: { data: { id: RUN_ID, note: 'pwmark-run-note' } } },
  'nf GET job run': ok({ id: RUN_ID, status: 'SUCCESS', concluded: true }),
};

// The registry a rollback reads, and the digest its image resolves to.
const REGISTRY = (() => {
  const config = Buffer.from(JSON.stringify({ architecture: 'amd64', os: 'linux', config: { Labels: { 'org.opencontainers.image.revision': COMMIT } }, rootfs: { type: 'layers', diff_ids: [] } }));
  const configDigest = sha(config);
  const manifest = Buffer.from(
    JSON.stringify({
      schemaVersion: 2,
      mediaType: 'application/vnd.oci.image.manifest.v1+json',
      config: { mediaType: 'application/vnd.oci.image.config.v1+json', digest: configDigest, size: config.length },
      layers: [],
    }),
  );
  const digest = sha(manifest);
  return {
    digest,
    routes: {
      'registry GET token': { status: 200, json: { token: 'pwmark-registry-token' } },
      'registry GET manifest': { status: 200, raw: manifest, type: 'application/vnd.oci.image.manifest.v1+json', headers: { 'Docker-Content-Digest': digest } },
      'registry GET blob': { status: 307, text: '', headers: { Location: `https://storage.proof-walk.invalid/blobs/${configDigest.slice(7)}?signature=pwmark-signed` } },
      'storage GET blob': { status: 200, raw: config },
    },
  };
})();

// ------------------------------------------------------------------ the cases
// A case: the mode, the GET service answers in turn (the first read, then the polls), and for
// restart the /readyz answers. The other routes are the reference ones.
const deployCase = (serviceList) => ({ mode: 'deploy', serviceList });
const rollbackCase = (serviceList) => ({ mode: 'rollback', serviceList });
const restartCase = (serviceList) => ({ mode: 'restart', serviceList });
// The rollout's polls, after the image change: on the new digest (the deploy's or the rollback's).
const polls = (digest, ...shapes) => shapes.map((shape) => service({ ...shape, digest }));

function routesFor(c) {
  const list = c.serviceList.map((x) => (x.json ? x : service(x)));
  if (c.mode === 'restart') return { 'nf GET service': list, 'nf POST restart': empty(200), 'origin GET /readyz': [plain(200)] };
  const digest = c.mode === 'deploy' ? NEW : REGISTRY.digest;
  return {
    ...(c.mode === 'deploy' ? JOB_ROUTES : { ...JOB_ROUTES, ...REGISTRY.routes }),
    'nf GET service': list,
    'nf PATCH service image': service({ ...S1, digest }),
    'nf POST resume': empty(200),
  };
}
function envFor(c, base) {
  const common = { NORTHFLANK_API_TOKEN: TOKEN, NORTHFLANK_PROJECT_ID: PROJECT, NORTHFLANK_SERVICE_ID: SERVICE, NORTHFLANK_API_URL: base };
  if (c.mode === 'restart') return { ...common, SERVICE_PUBLIC_ORIGIN: base, SERVICE_ORIGIN_ALLOW_LOOPBACK_HTTP: '1' };
  if (c.mode === 'deploy') return { ...common, NORTHFLANK_JOB_ID: JOB, DEPLOY_IMAGE: IMAGE, DEPLOY_DIGEST: NEW };
  return {
    ...common,
    NORTHFLANK_JOB_ID: JOB,
    ROLLBACK_REPOSITORY: REPOSITORY,
    ROLLBACK_VERSION: VERSION,
    ROLLBACK_COMMIT: COMMIT,
    GH_TOKEN: 'pwmark-gh-token-made-up',
    PROOF_WALK_REGISTRY: base,
    PROOF_WALK_ATTESTATION: JSON.stringify({ subject: `oci://${IMAGE}@${REGISTRY.digest}`, repo: REPOSITORY, workflow: `${REPOSITORY}/.github/workflows/release.yml`, ref: `refs/tags/${VERSION}`, commit: COMMIT }),
  };
}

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

// At most this many child processes at once; the command sleeps 10 s between its polls.
const LIMIT = Math.max(8, Math.min(32, availableParallelism() * 4));
let running = 0;
const waiting = [];
async function limited(fn) {
  while (running >= LIMIT) await new Promise((go) => waiting.push(go));
  running += 1;
  try {
    return await fn();
  } finally {
    running -= 1;
    waiting.shift()?.();
  }
}

// A run that goes on longer than this is stopped and counts as red: no case here needs a minute.
const CHILD_LIMIT_MS = 150000;
function runChild(script, mode, env) {
  const args = mode === 'rollback' ? ['--import', PRELOAD, script, mode] : [script, mode];
  const childEnv = { PATH: [BIN, dirname(process.execPath), '/usr/bin', '/bin'].join(':'), HOME: SCRATCH, ...env };
  return new Promise((done) => {
    const child = spawn(process.execPath, args, { cwd: ROOT, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
    let text = '';
    const stop = setTimeout(() => child.kill('SIGKILL'), CHILD_LIMIT_MS);
    child.stdout.on('data', (chunk) => (text += chunk));
    child.stderr.on('data', (chunk) => (text += chunk));
    child.on('close', (code) => {
      clearTimeout(stop);
      done({ code, text, lines: text.split('\n').filter((l) => l !== '').map((l) => (l.startsWith(PREFIX) ? l.slice(PREFIX.length) : `(not prefixed) ${l}`)) });
    });
  });
}
const runCase = (script, c) =>
  limited(async () => {
    const server = await startServer(routesFor(c));
    const result = await runChild(script, c.mode, envFor(c, server.base));
    await server.close();
    return { ...result, keys: server.keys().map((k) => k.replace(/^(nf|origin) /, '')), nf: server.nfKeys() };
  });

// The exported main, for the 10-minute limit: the real fetch, a clock that each sleep moves on.
async function runInProcess(script, c) {
  const m = await import(pathToFileURL(script).href);
  const server = await startServer(routesFor(c));
  let t = Date.UTC(2026, 11, 11, 17, 0, 0);
  const lines = [];
  const deps = {
    fetch: (url, init) => globalThis.fetch(url, init),
    now: () => t,
    sleep: async (ms) => {
      t += ms;
    },
    out: (line) => lines.push(line),
    err: (line) => lines.push(line),
  };
  const code = await m.main([c.mode], envFor(c, server.base), deps);
  await server.close();
  const text = lines.join('\n');
  return { code, text, lines: lines.map((l) => (l.startsWith(PREFIX) ? l.slice(PREFIX.length) : `(not prefixed) ${l}`)), keys: server.keys(), nf: server.nfKeys() };
}

// ------------------------------------------------------------------ the stand-in gh
function writeGh() {
  mkdirSync(BIN, { recursive: true });
  const gh = join(BIN, 'gh');
  writeFileSync(
    gh,
    `#!/usr/bin/env node
// Stand-in gh: passes only when an attestation is on record for exactly this image, repository,
// workflow, ref and commit.
const args = process.argv.slice(2);
const att = JSON.parse(process.env.PROOF_WALK_ATTESTATION || 'null');
const flag = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
const passes = att !== null && args[0] === 'attestation' && args[1] === 'verify' && args[2] === att.subject &&
  flag('--repo') === att.repo && flag('--signer-workflow') === att.workflow &&
  flag('--source-ref') === att.ref && flag('--source-digest') === att.commit;
process.stdout.write('pwmark gh output\\n');
process.exit(passes ? 0 : 1);
`,
  );
  chmodSync(gh, 0o755);
}

// ------------------------------------------------------------------ the broken copies
// Each break changes the copy's text at one anchor. A reading break wraps serviceReading: the copy's
// own function still runs, and the break changes what it returns.
const READING_ANCHOR = 'function serviceReading(data) {';
const wrapReading = (body) => [
  READING_ANCHOR,
  `function serviceReading(data) { return pwBreak(pwReal(data), data); }\nfunction pwBreak(reading, data) { ${body} }\nfunction pwReal(data) {`,
];
const BREAKS = {
  B1: {
    text: 'the reading as before the fix: deployment.instances not read, no paused and no waiting',
    edits: [
      wrapReading(`const d = data.deployment, s = data.status;
  const ip = d && typeof d === 'object' && d.external && typeof d.external === 'object' ? d.external.imagePath : undefined;
  const st = s && typeof s === 'object' && s.deployment && typeof s.deployment === 'object' ? s.deployment.status : undefined;
  if (typeof ip !== 'string' || typeof st !== 'string') return null;
  return { imagePath: ip, state: DEPLOYMENT_STATUSES.includes(st) ? st : 'other' };`),
    ],
  },
  B2: { text: 'a paused service read as unknown', edits: [wrapReading("return reading && reading.state === 'paused' ? null : reading;")] },
  B3: { text: 'a waiting service read as COMPLETED', edits: [wrapReading("return reading && reading.state === 'waiting' ? { ...reading, state: 'COMPLETED' } : reading;")] },
  B5: {
    text: "the paused and waiting words carry the answer's data.status",
    edits: [wrapReading("return reading && (reading.state === 'paused' || reading.state === 'waiting') ? { ...reading, state: reading.state + ' ' + JSON.stringify(data.status) } : reading;")],
  },
  B6: { text: 'a paused restart round counts as the rollout seen in progress', edits: [["} else if (state !== 'paused') {", '} else {']] },
  B7: { text: 'a status string outside the four read as a body it cannot read', edits: [wrapReading("return reading && reading.state === 'other' ? null : reading;")] },
  B8: {
    text: 'the image check skipped on a waiting poll round, in both polls',
    edits: [
      ["if (service.imagePath !== imagePath) return fail('rollout-poll', 'image');", "if (service.state !== 'waiting' && service.imagePath !== imagePath) return fail('rollout-poll', 'image');"],
      ["if (service.imagePath !== imagePath) return fail('restart-poll', 'image');", "if (service.state !== 'waiting' && service.imagePath !== imagePath) return fail('restart-poll', 'image');"],
    ],
  },
  B9: {
    text: 'an unknown answer read as paused',
    edits: [wrapReading("return reading === null || reading.state === 'other' ? { imagePath: data.deployment?.external?.imagePath, state: 'paused' } : reading;")],
  },
  B11: { text: 'a running service (instances 1 or more, a known status) read as paused', edits: [wrapReading("return reading && DEPLOYMENT_STATUSES.includes(reading.state) ? { ...reading, state: 'paused' } : reading;")] },
};
function makeBreaks() {
  const source = readFileSync(SCRIPT, 'utf8');
  for (const [id, b] of Object.entries(BREAKS)) {
    let text = source;
    b.applied = true;
    for (const [find, replace] of b.edits) {
      if (text.split(find).length !== 2) b.applied = false;
      else text = text.replace(find, () => replace);
    }
    const dir = join(SCRATCH, `break-${id}`);
    mkdirSync(dir, { recursive: true });
    b.script = join(dir, 'northflank-deploy.mjs');
    writeFileSync(b.script, text);
  }
}

// ------------------------------------------------------------------ helpers for checks
const has = (r, line) => r.lines.includes(line);
const last = (r) => r.lines.at(-1) ?? '(nothing)';
const WRITES = ['POST job runs', 'PATCH service image', 'POST resume', 'POST restart'];
const writes = (r) => r.nf.filter((k) => WRITES.includes(k));
const matches = (r, re) => r.lines.some((l) => re.test(l));
const readyzAt = (r) => r.keys.map((k, i) => (k === 'GET /readyz' ? i : -1)).filter((i) => i >= 0);
const sameList = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const leaksIn = (text) => SECRETS.filter((value) => text.toLowerCase().includes(value.toLowerCase()));

// ------------------------------------------------------------------ the sections
// A section: its cases (name -> case, or { inProcess: case }), its checks over the results
// ([label, holds]), what it shows of the real run, and the broken copies it is run against.
const SECTIONS = [
  {
    id: 'C1',
    title: 'deploy on S1 reads the service as paused, runs the migration and the rollout, and passes',
    did: 'ran `node scripts/northflank-deploy.mjs deploy`; the service answered S1 to the first read, then S4, S5 and COMPLETED (instances 1) to the rollout polls',
    cases: { s1: deployCase([service(S1), ...polls(NEW, S4, S5, DONE)]) },
    saw: ({ s1 }) => [`exit ${s1.code}; lines: ${s1.lines.join(' | ')}`, `Northflank calls: ${s1.nf.join(', ')}`],
    checks: ({ s1 }) => [
      ['exit 0 and the last line "deploy passed"', s1.code === 0 && last(s1) === 'deploy passed'],
      ['the first line "read service: HTTP 200, deployment paused"', s1.lines[0] === 'read service: HTTP 200, deployment paused'],
      ['the migration ran ("migration passed") before the image change', has(s1, 'migration passed') && s1.nf.indexOf('POST job runs') >= 0 && s1.nf.indexOf('POST job runs') < s1.nf.indexOf('PATCH service image')],
      ['the rollout polled PENDING, IN_PROGRESS, COMPLETED and printed "rollout completed"', sameList(s1.lines.filter((l) => l.startsWith('rollout')).map((l) => l.replace(/, \d+ s$/, '')), ['rollout: PENDING', 'rollout: IN_PROGRESS', 'rollout: COMPLETED', 'rollout completed'])],
    ],
    breaks: ['B1'],
  },
  {
    id: 'C2',
    title: 'deploy on S3 reads it as paused, not as a rollout PENDING',
    did: 'ran `deploy` with S3 (instances 0, status.deployment PENDING, reason SCALING) at the first read, then COMPLETED',
    cases: { s3: deployCase([service(S3), ...polls(NEW, DONE)]) },
    saw: ({ s3 }) => [`exit ${s3.code}; first line "${s3.lines[0]}"; last line "${last(s3)}"`],
    checks: ({ s3 }) => [
      ['the line "read service: HTTP 200, deployment paused"', has(s3, 'read service: HTTP 200, deployment paused')],
      ['no line "deployment PENDING"', !matches(s3, /deployment PENDING/)],
      ['exit 0 and "deploy passed"', s3.code === 0 && last(s3) === 'deploy passed'],
    ],
    breaks: ['B1', 'B2'],
  },
  {
    id: 'C3',
    title: 'rollback on S1 and on S3 reads it as paused and passes',
    did: 'ran `node scripts/northflank-deploy.mjs rollback` to v1.0.0 (stand-in registry and gh), once with S1 and once with S3 at the first read',
    cases: { s1: rollbackCase([service(S1), ...polls(REGISTRY.digest, S5, DONE)]), s3: rollbackCase([service(S3), ...polls(REGISTRY.digest, DONE)]) },
    saw: ({ s1, s3 }) => [`S1: exit ${s1.code}; lines: ${s1.lines.join(' | ')}`, `S3: exit ${s3.code}; read line "${s3.lines.find((l) => l.startsWith('read service')) ?? '(none)'}"; last line "${last(s3)}"`],
    checks: ({ s1, s3 }) => [
      ['S1: "read service: HTTP 200, deployment paused"', has(s1, 'read service: HTTP 200, deployment paused')],
      ['S1: exit 0 and "rollback passed", with no migration run', s1.code === 0 && last(s1) === 'rollback passed' && !s1.nf.includes('POST job runs')],
      ['S3: "read service: HTTP 200, deployment paused" and no "deployment PENDING"', has(s3, 'read service: HTTP 200, deployment paused') && !matches(s3, /deployment PENDING/)],
      ['S3: exit 0 and "rollback passed"', s3.code === 0 && last(s3) === 'rollback passed'],
    ],
    breaks: ['B1', 'B2'],
  },
  {
    id: 'C4',
    title: 'an unknown state, and S2, still stop deploy and rollback at the first read',
    did: `ran \`deploy\` and \`rollback\` once for each of ${UNKNOWN.length} answers: S2 and each unknown case of section 4's table (the instances cases built on a COMPLETED answer)`,
    cases: Object.fromEntries(UNKNOWN.flatMap(([name, shape], i) => [[`d${i}`, deployCase([service(shape), ...polls(NEW, DONE)])], [`r${i}`, rollbackCase([service(shape), ...polls(REGISTRY.digest, DONE)])]])),
    saw: (r) => UNKNOWN.map(([name], i) => `${name}: deploy -> exit ${r[`d${i}`].code}, "${last(r[`d${i}`])}"; rollback -> exit ${r[`r${i}`].code}, "${last(r[`r${i}`])}"`),
    checks: (r) =>
      UNKNOWN.flatMap(([name], i) =>
        ['d', 'r'].map((m) => {
          const x = r[`${m}${i}`];
          const mode = m === 'd' ? 'deploy' : 'rollback';
          return [`${mode}, ${name}: exit 1, "failed: read-service (body); service not changed", no POST or PATCH, no Northflank call after the service GET`, x.code === 1 && last(x) === 'failed: read-service (body); service not changed' && writes(x).length === 0 && sameList(x.nf, ['GET service'])];
        }),
      ),
    breaks: ['B1', 'B3', 'B9'],
  },
  {
    id: 'C5',
    title: 'restart refuses a paused service with its reason, and still refuses what it refused',
    did: `ran \`node scripts/northflank-deploy.mjs restart\` on S1, S3 and COMPLETED with instances 0; on S2 and each unknown case (${UNKNOWN.length} answers); and on COMPLETED with instances 1`,
    cases: {
      p1: restartCase([service(S1)]),
      p3: restartCase([service(S3)]),
      p0: restartCase([service(DONE0)]),
      ...Object.fromEntries(UNKNOWN.map(([, shape], i) => [`u${i}`, restartCase([service(shape)])])),
      running: restartCase([service(DONE), service(DONE)]),
    },
    saw: (r) => [
      ...[['S1', 'p1'], ['S3', 'p3'], ['COMPLETED with instances 0', 'p0']].map(([name, k]) => `${name}: exit ${r[k].code}; lines: ${r[k].lines.join(' | ')}`),
      ...UNKNOWN.map(([name], i) => `${name}: exit ${r[`u${i}`].code}, "${last(r[`u${i}`])}"`),
      `COMPLETED with instances 1: exit ${r.running.code}; calls: ${r.running.keys.join(', ')}; last line "${last(r.running)}"`,
    ],
    checks: (r) => [
      ...[['S1', 'p1'], ['S3', 'p3'], ['COMPLETED with instances 0', 'p0']].map(([name, k]) => [
        `${name}: "read service: HTTP 200, deployment paused", then "failed: service-state (paused); service not changed", and no restart call`,
        r[k].code === 1 && sameList(r[k].lines, ['read service: HTTP 200, deployment paused', 'failed: service-state (paused); service not changed']) && sameList(r[k].keys, ['GET service']),
      ]),
      ...UNKNOWN.map(([name], i) => [
        `${name}: "failed: read-service (body); service not changed" with no read service line and no restart call`,
        r[`u${i}`].code === 1 && sameList(r[`u${i}`].lines, ['failed: read-service (body); service not changed']) && sameList(r[`u${i}`].keys, ['GET service']),
      ]),
      ['COMPLETED with instances 1: restarts and passes', r.running.code === 0 && r.running.nf.includes('POST restart') && last(r.running) === 'restart passed'],
    ],
    breaks: ['B1', 'B3', 'B9', 'B11'],
  },
  {
    id: 'C6',
    title: 'the rollout poll reads waiting and paused as "not yet", and nothing else changes in it',
    did: 'ran `deploy` from S1 with these rollout polls; the 10-minute case through the exported main([\'deploy\']) with an injected clock',
    cases: {
      waiting: deployCase([service(S1), ...polls(NEW, S2, S5, DONE)]),
      paused: deployCase([service(S1), ...polls(NEW, DONE0, DONE)]),
      ...Object.fromEntries(BAD_INSTANCES.map(([, shape], i) => [`i${i}`, deployCase([service(S1), ...polls(NEW, shape, DONE)])])),
      image: deployCase([service(S1), service({ ...S2, digest: OLD }), ...polls(NEW, DONE)]),
      outside: deployCase([service(S1), ...polls(NEW, OUTSIDE, DONE)]),
      forever: { inProcess: deployCase([service(S1), ...polls(NEW, S2)]) },
    },
    saw: (r) => [
      `S2, IN_PROGRESS, COMPLETED: exit ${r.waiting.code}; rollout lines: ${r.waiting.lines.filter((l) => l.startsWith('rollout')).join(' | ')}; last "${last(r.waiting)}"`,
      `COMPLETED with instances 0, then COMPLETED: exit ${r.paused.code}; rollout lines: ${r.paused.lines.filter((l) => l.startsWith('rollout')).join(' | ')}; last "${last(r.paused)}"`,
      ...BAD_INSTANCES.map(([name], i) => `a poll ${name}: exit ${r[`i${i}`].code}, "${last(r[`i${i}`])}"`),
      `a waiting poll on the previous image: exit ${r.image.code}, "${last(r.image)}"`,
      `a poll with a status outside the four, instances 1: exit ${r.outside.code}, "${last(r.outside)}"`,
      `S2 on every poll (injected clock): exit ${r.forever.code}, ${r.forever.nf.filter((k) => k === 'GET service').length - 1} polls, the last "${r.forever.lines.filter((l) => l.startsWith('rollout:')).at(-1)}", then "${last(r.forever)}"`,
    ],
    checks: (r) => [
      ['S2, IN_PROGRESS, COMPLETED: exit 0 and "deploy passed"', r.waiting.code === 0 && last(r.waiting) === 'deploy passed'],
      ['S2, IN_PROGRESS, COMPLETED: the first round prints "rollout: waiting, <s> s"', /^rollout: waiting, \d+ s$/.test(r.waiting.lines.find((l) => l.startsWith('rollout:')) ?? '')],
      ['COMPLETED with instances 0 first: that round prints "rollout: paused, <s> s" and is not success', /^rollout: paused, \d+ s$/.test(r.paused.lines.find((l) => l.startsWith('rollout:')) ?? '') && r.paused.nf.filter((k) => k === 'GET service').length === 3],
      ['COMPLETED with instances 0 first: the run passes on the second poll', r.paused.code === 0 && last(r.paused) === 'deploy passed'],
      ...BAD_INSTANCES.map(([name], i) => [`a poll ${name}: exit 1, "failed: rollout-poll (body); service changed"`, r[`i${i}`].code === 1 && last(r[`i${i}`]) === 'failed: rollout-poll (body); service changed']),
      ['a waiting poll on another image: exit 1, "failed: rollout-poll (image); service changed"', r.image.code === 1 && last(r.image) === 'failed: rollout-poll (image); service changed'],
      ['a status outside the four with instances 1: exit 1, "failed: rollout (status); service changed"', r.outside.code === 1 && last(r.outside) === 'failed: rollout (status); service changed'],
      [
        'S2 on every poll: 60 polls, "rollout: waiting, 600 s" last, then "failed: rollout (timeout); service changed"',
        r.forever.code === 1 && r.forever.nf.filter((k) => k === 'GET service').length === 61 && r.forever.lines.at(-2) === 'rollout: waiting, 600 s' && last(r.forever) === 'failed: rollout (timeout); service changed',
      ],
    ],
    breaks: ['B1', 'B3', 'B7', 'B8'],
  },
  {
    id: 'C7',
    title: 'the restart poll reads waiting and paused as "not yet"',
    did: 'ran `restart` on COMPLETED (instances 1) with these rounds after the restart call; /readyz always answers 200',
    cases: {
      waiting: restartCase([service(DONE), service(S2), service(DONE)]),
      s3: restartCase([service(DONE), service(S3), service(DONE)]),
      done0: restartCase([service(DONE), service(DONE0), service(DONE)]),
      image: restartCase([service(DONE), service({ ...S2, digest: NEW }), service(DONE)]),
      ...Object.fromEntries(BAD_INSTANCES.map(([, shape], i) => [`i${i}`, restartCase([service(DONE), service(shape), service(DONE)])])),
      outside: restartCase([service(DONE), service(OUTSIDE), service(DONE)]),
    },
    saw: (r) => [
      ...[['S2, then COMPLETED', 'waiting'], ['S3, then COMPLETED', 's3'], ['COMPLETED with instances 0, then COMPLETED', 'done0']].map(([name, k]) => `${name}: exit ${r[k].code}; requests: ${r[k].keys.join(', ')}; lines: ${r[k].lines.slice(2).join(' | ')}`),
      `a waiting round on another image: exit ${r.image.code}, "${last(r.image)}"`,
      ...BAD_INSTANCES.map(([name], i) => `a round ${name}: exit ${r[`i${i}`].code}, "${last(r[`i${i}`])}"`),
      `a round with a status outside the four, instances 1: exit ${r.outside.code}, "${last(r.outside)}"`,
    ],
    checks: (r) => {
      const order = ['GET service', 'POST restart', 'GET service', 'GET service', 'GET /readyz'];
      const round = (x, word) => new RegExp(`^rollout: ${word}, \\d+ s$`).test(x.lines.find((l) => l.startsWith('rollout:')) ?? '');
      return [
        ...[['S2', 'waiting', 'waiting', 'yes'], ['S3', 's3', 'paused', 'no'], ['COMPLETED with instances 0', 'done0', 'paused', 'no']].flatMap(([name, k, word, seen]) => [
          [`${name}: exit 0 and "restart passed"`, r[k].code === 0 && last(r[k]) === 'restart passed'],
          [`${name}: the first round prints "rollout: ${word}, <s> s"`, round(r[k], word)],
          [`${name}: no /readyz request in that round, one after the COMPLETED round`, sameList(r[k].keys, order)],
          [`${name}: "rollout seen in progress: ${seen}"`, has(r[k], `rollout seen in progress: ${seen}`)],
        ]),
        ['a waiting round on another image: exit 1, "failed: restart-poll (image); service changed"', r.image.code === 1 && last(r.image) === 'failed: restart-poll (image); service changed'],
        ...BAD_INSTANCES.map(([name], i) => [`a round ${name}: exit 1, "failed: restart-poll (body); service changed"`, r[`i${i}`].code === 1 && last(r[`i${i}`]) === 'failed: restart-poll (body); service changed']),
        ['a status outside the four with instances 1: exit 1, "failed: restart (status); service changed"', r.outside.code === 1 && last(r.outside) === 'failed: restart (status); service changed'],
      ];
    },
    breaks: ['B1', 'B2', 'B3', 'B6', 'B7', 'B8'],
  },
  {
    id: 'C8',
    title: 'nothing from the body is printed',
    did: 'ran `deploy`, `rollback` and `restart` on paused, waiting and running answers whose reason, lastTransitionTime and an extra key of data.status carry the marker, and read every line they printed; then read every output of every run of the real script in this walk',
    cases: {
      deploy: deployCase([service(withNote(S3)), ...polls(NEW, withNote(S2), DONE0, DONE)]),
      rollback: rollbackCase([service(withNote(S1)), ...polls(REGISTRY.digest, withNote(S2), DONE)]),
      refused: restartCase([service(withNote(S3))]),
      restart: restartCase([service(DONE), service(withNote(S2)), service(withNote(S3)), service(DONE)]),
    },
    saw: (r) => Object.entries(r).map(([name, x]) => `${name}: exit ${x.code}, ${x.lines.length} lines; values that must not be printed found: ${leaksIn(x.text).length}`),
    checks: (r, all) => [
      ...Object.entries(r).map(([name, x]) => [`${name}: no marker, token, ID or address in its ${x.lines.length} lines`, x.lines.length > 0 && leaksIn(x.text).length === 0]),
      [`every output of the script in this walk (${all.length} runs): no marker, token, ID or address`, all.length > 0 && all.every((x) => leaksIn(x.text).length === 0)],
    ],
    breaks: ['B5'],
  },
];

// ------------------------------------------------------------------ C10: the root's tests
const countsOf = (text) => Object.fromEntries(['tests', 'pass', 'fail', 'skipped'].map((k) => [k, Number(new RegExp(`^ℹ ${k} (\\d+)$`, 'm').exec(text)?.[1] ?? NaN)]));
const c10Checks = (run) => [
  ['exit 0', run.code === 0],
  ['no test failed', run.counts.fail === 0],
  [`no test removed: at least ${TESTS_BEFORE} tests, the count before the Milestone`, run.counts.tests >= TESTS_BEFORE],
];
function walkC10() {
  const real = spawnSync('npm', ['test'], { cwd: ROOT, encoding: 'utf8', env: process.env, maxBuffer: 1 << 28 });
  const run = { code: real.status, counts: countsOf(real.stdout ?? '') };
  // The broken copy: the Milestone's two test files and their fixtures, against B1's script.
  const tree = join(SCRATCH, 'c10-B1');
  mkdirSync(join(tree, 'scripts'), { recursive: true });
  cpSync(BREAKS.B1.script, join(tree, 'scripts', 'northflank-deploy.mjs'));
  for (const file of ['northflank-deploy.test.mjs', 'northflank-deploy-restart.test.mjs']) cpSync(join(ROOT, 'tests', file), join(tree, 'tests', file));
  cpSync(join(ROOT, 'tests', 'fixtures', 'northflank-deploy'), join(tree, 'tests', 'fixtures', 'northflank-deploy'), { recursive: true });
  cpSync(join(ROOT, 'package.json'), join(tree, 'package.json'));
  symlinkSync(join(ROOT, 'node_modules'), join(tree, 'node_modules'), 'dir');
  const broken = spawnSync(process.execPath, ['--test', 'tests/northflank-deploy.test.mjs', 'tests/northflank-deploy-restart.test.mjs'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 });
  const brokenRun = { code: broken.status, counts: countsOf(broken.stdout ?? '') };
  return { run, brokenRun };
}

// ------------------------------------------------------------------ run
console.log('Proof Walk, Milestone 1 of v1-deploy-fix (TASK-64, Read the service as Northflank reports it).');
console.log('Synthetic data only; no Northflank, GitHub, registry or OpenRouter call. Each section runs its cases against the real');
console.log('script, then against copies of it broken in a temporary folder: a check that never goes red proves nothing.');
const report = [];
let green = true;
let stopped = null;
try {
  writeGh();
  makeBreaks();
  const runAll = (script, cases) =>
    Promise.all(Object.entries(cases).map(async ([name, c]) => [name, c.inProcess ? await runInProcess(script, c.inProcess) : await runCase(script, c)])).then(Object.fromEntries);
  const jobs = SECTIONS.map(async (s) => {
    const real = await runAll(SCRIPT, s.cases);
    const broken = {};
    await Promise.all(s.breaks.map(async (id) => (broken[id] = BREAKS[id].applied ? await runAll(BREAKS[id].script, s.cases) : null)));
    return { s, real, broken };
  });
  const done = await Promise.all(jobs);
  const everyReal = done.flatMap(({ real }) => Object.values(real));
  for (const { s, real, broken } of done) {
    const lines = [`\n== ${s.id}: ${s.title}`, `  did:  ${s.did}`];
    for (const text of s.saw(real)) lines.push(`  saw:  ${text}`);
    const checks = s.checks(real, everyReal);
    checks.forEach(([label, holds], i) => lines.push(`  ${holds ? 'ok  ' : 'FAIL'}  ${i + 1}. ${label}`));
    const red = new Set();
    for (const id of s.breaks) {
      if (!broken[id]) {
        lines.push(`  break ${id} (${BREAKS[id].text}): could not be applied, the script's text changed`);
        continue;
      }
      // On a broken copy, C8's last check reads that copy's outputs.
      const failing = s.checks(broken[id], Object.values(broken[id])).map(([, holds], i) => (holds ? null : i + 1)).filter((n) => n !== null);
      for (const n of failing) red.add(n);
      lines.push(`  break ${id} (${BREAKS[id].text}): red ${failing.length ? `checks ${failing.join(', ')}` : 'no check'}`);
    }
    const neverRed = checks.map((_, i) => i + 1).filter((n) => !red.has(n));
    const allHold = checks.every(([, holds]) => holds);
    lines.push(`  ${neverRed.length === 0 ? 'ok  ' : 'FAIL'}  every check went red on at least one broken copy${neverRed.length ? ` (never red: ${neverRed.join(', ')})` : ''}`);
    const sectionGreen = allHold && neverRed.length === 0;
    lines.push(`  ${s.id}: ${sectionGreen ? 'GREEN' : 'RED'}`);
    report.push([s.id, sectionGreen]);
    green &&= sectionGreen;
    for (const l of lines) console.log(l);
  }

  console.log('\n== C9: the provider notes record what was seen');
  console.log('  note: a document (docs/NORTHFLANK-AND-B2.md, dated section): checked by the Review, not by this walk');

  const { run, brokenRun } = walkC10();
  console.log('\n== C10: the existing tests still hold');
  console.log('  did:  ran `npm test` at the repository root');
  console.log(`  saw:  exit ${run.code}; tests ${run.counts.tests}, pass ${run.counts.pass}, fail ${run.counts.fail}, skipped ${run.counts.skipped}`);
  const checks = c10Checks(run);
  checks.forEach(([label, holds], i) => console.log(`  ${holds ? 'ok  ' : 'FAIL'}  ${i + 1}. ${label}`));
  const failing = c10Checks(brokenRun).map(([, holds], i) => (holds ? null : i + 1)).filter((n) => n !== null);
  console.log(`  did:  ran the Milestone's two test files against break B1 (${BREAKS.B1.text}) in a temporary folder`);
  console.log(`  saw:  exit ${brokenRun.code}; tests ${brokenRun.counts.tests}, pass ${brokenRun.counts.pass}, fail ${brokenRun.counts.fail}`);
  console.log(`  break B1: red ${failing.length ? `checks ${failing.join(', ')}` : 'no check'} (check 3 also because the copy runs two test files only)`);
  const c10Green = checks.every(([, holds]) => holds) && failing.length === checks.length && BREAKS.B1.applied;
  console.log(`  ${failing.length === checks.length ? 'ok  ' : 'FAIL'}  every check went red on the broken copy`);
  console.log(`  C10: ${c10Green ? 'GREEN' : 'RED'}`);
  report.push(['C10', c10Green]);
  green &&= c10Green;
} catch (error) {
  stopped = error;
} finally {
  rmSync(SCRATCH, { recursive: true, force: true });
}
if (stopped) console.log(`\n  the walk stopped: ${String(stopped.message).replaceAll(SCRATCH, '<scratch>').replaceAll(ROOT, '<root>/')}`);
console.log('\n== Summary');
for (const [id, ok] of report) console.log(`  ${id}: ${ok ? 'GREEN' : 'RED'}`);
console.log('  C9: the Review, not this walk');
const all = !stopped && green && report.length === SECTIONS.length + 1;
console.log(all ? '  All proofs green, each shown able to fail.' : `  Not green: ${stopped ? 'the walk stopped; ' : ''}${report.filter(([, ok]) => !ok).map(([id]) => id).join(', ') || 'a section did not run'}`);
process.exitCode = all ? 0 : 1;
