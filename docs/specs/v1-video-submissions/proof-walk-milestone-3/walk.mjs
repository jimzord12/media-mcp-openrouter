// The Proof Walk of Milestone 3 of v1-video-submissions (TASK-67, "Image requests, the real provider, and the live
// checks"). It uses the real feature once for each acceptance criterion of the Milestone (V1, V4, V15, V17, V18, V19
// and V21 of the spec's section 5, and the runbook text that V20's live check needs) and prints, per criterion, what
// it did, what it saw and PASS or FAIL. Run it from the repository root:
//
//   TEST_DATABASE_URL=postgres://<superuser>:<password>@<host>:<port>/<database> \
//     node docs/specs/v1-video-submissions/proof-walk-milestone-3/walk.mjs \
//     > docs/specs/v1-video-submissions/proof-walk-milestone-3/output.txt
//
// It exits 0 only when every proof passes. It takes about 20 seconds, most of it V19's real waits. It needs:
// - Node 26 (the `engines` of shared/) and `pnpm install` in shared/. It imports the service's TypeScript sources
//   from shared/src with Node's own type stripping, as `node src/main.ts` runs them, so no build is needed; it loads
//   `pg` from shared/, and from shared/tests/support the MCP client, the synthetic images, the S3 double and the
//   smoke script's runner, as the integration tests do;
// - TEST_DATABASE_URL: a disposable PostgreSQL 18 whose user may create databases. The walk creates one database for
//   each criterion that needs one, named `pw67_<...>`, and drops them before it ends.
//
// What is real: the service as `createService` builds it, with no wiring repeated here; the real migrations; the real
// Hono app, its admin route that creates the users, its settings pages through which each user stores an OpenRouter
// key, its upload link and page through which each image goes up, and its MCP endpoint, reached by a real MCP client
// signed in with the user's token. V17 runs the real OpenRouter client. V19 serves the service on 127.0.0.1, on the
// real clock, and runs the real shared/scripts/smoke-live.mjs as a child process, as the release runner does; V21
// runs the real `node scripts/northflank-deploy.mjs summary` on the lines that run printed.
// What is synthetic: the users, their tokens, their keys (`sk-or-v1-` and letters and digits), the secrets, the
// images (a few pixels of one colour), and, but for V19, the clock, which the walk moves (createService's `now`). The
// S3 storage is the tests' double (`s3Double`), in memory. The provider is a recording fake that the walk hands to
// createService (its `openRouter` option), the service's own fake (V19), or the real client on a `fetch` of the
// walk's own (V17, and V18's recorded catalog), which records each request and answers from a table.
//
// Nothing leaves 127.0.0.1. The real client gets the walk's `fetch` and no other, and the walk first replaces the
// global `fetch` with one that refuses, and counts, any address but 127.0.0.1. It prints no key, token, grant,
// password, upload reference, signed link or local path: an upload reference is shown as <its owner's file>, and a
// link the smoke script masks as its path only.
//
// Each proof was shown able to fail: able-to-fail.txt beside this file lists each break made in a scratch copy of
// the repository, and the criteria this walk marked FAIL there.
import { spawn } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const SHARED = join(ROOT, 'shared');
const pg = createRequire(join(SHARED, 'package.json'))('pg');
const ADMIN_URL = process.env.TEST_DATABASE_URL;
if (!ADMIN_URL) {
  console.error('TEST_DATABASE_URL is not set: see the header of this file.');
  process.exit(2);
}

// Before anything of the service is loaded: no code in this process can reach another host through `fetch`.
const blockedHosts = [];
const networkFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const { hostname } = new URL(input instanceof Request ? input.url : String(input));
  if (hostname !== '127.0.0.1') {
    blockedHosts.push(hostname);
    throw new Error('pw67: the walk reaches 127.0.0.1 only');
  }
  return networkFetch(input, init);
};

const load = (file) => import(pathToFileURL(join(SHARED, file)).href);
const { loadConfig } = await load('src/config.ts');
const { connectDatabase, runMigrations } = await load('src/db/client.ts');
const { createService } = await load('src/service.ts');
const { createLogger } = await load('src/logger.ts');
const { createFakeOpenRouterClient } = await load('src/openrouter/fake.ts');
const { createOpenRouterClient } = await load('src/openrouter/client.ts');
const { connectClient } = await load('tests/support/mcp.ts');
const { syntheticUploadImage } = await load('tests/support/video-jobs.ts');
const { checkNames, listen, mcpMethod, runSmoke, s3Double } = await load('tests/support/smoke.ts');

// ------------------------------------------------------------------ output and results
const printed = [];
const results = [];
/** Upload references, and what is printed in their place. */
const references = new Map();
const masked = (text) => {
  let line = text;
  for (const [reference, label] of references) line = line.replaceAll(reference, `<${label}>`);
  return line;
};
const say = (line = '') => {
  const text = masked(line);
  printed.push(text);
  console.log(text);
};
const did = (text) => say(`  did:  ${text}`);
const saw = (text) => say(`  saw:  ${text}`);
const seam = (text) => say(`  seam: ${text}`);
const more = (text) => say(`          ${text}`);
function check(criterion, label, ok) {
  results.push({ criterion, ok: Boolean(ok) });
  say(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}`);
}
function verdict(criterion) {
  const mine = results.filter((r) => r.criterion === criterion);
  const ok = mine.length > 0 && mine.every((r) => r.ok);
  say(`RESULT ${criterion}: ${ok ? 'PASS' : 'FAIL'}`);
  say();
  return ok;
}
const oneLine = (value) => JSON.stringify(value);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const hex = (n) => randomBytes(n).toString('hex');
const same = isDeepStrictEqual;

// Values neither this output nor any service log may hold, added to as the walk makes them.
// Each is kept with its kind, so a leak can be named without printing it.
const secrets = new Map([
  [decodeURIComponent(new URL(ADMIN_URL).password), 'the database password'],
  [ROOT.replace(/\/$/, ''), 'the local path'],
]);
const secret = (value, kind) => secrets.set(value, kind);
const logLines = [];

// ------------------------------------------------------------------ synthetic settings
const ORIGIN = 'https://media.example.test';
const settingsEnv = {
  NODE_ENV: 'test',
  ADMIN_BEARER_TOKEN: randomBytes(32).toString('base64url'),
  OPENROUTER_KEY_ENCRYPTION_SECRET: randomBytes(32).toString('base64'),
  PLAYBACK_SIGNING_SECRET: randomBytes(32).toString('base64url'),
  PUBLIC_ORIGIN: ORIGIN,
};
for (const name of ['ADMIN_BEARER_TOKEN', 'OPENROUTER_KEY_ENCRYPTION_SECRET', 'PLAYBACK_SIGNING_SECRET']) {
  secret(settingsEnv[name], name);
}

/** A synthetic OpenRouter key: the fake accepts `sk-or-v1-` and 16 or more letters or digits. */
function syntheticKey() {
  const key = `sk-or-v1-pw67${hex(12)}`;
  secret(key, 'an OpenRouter key');
  return key;
}

/** Every service log line goes to memory, to be searched for secrets at the end. */
function memoryLogger() {
  const sink = new Writable({
    write(chunk, _encoding, done) {
      logLines.push(chunk.toString());
      done();
    },
  });
  return createLogger({ logLevel: 'info', nodeEnv: 'test' }, sink);
}

// ------------------------------------------------------------------ the clock
// One fixed start, so the times the walk prints are the same on every run. The clock moves only when the walk says.
const BASE = Date.parse('2026-03-01T12:00:00.000Z');
function makeClock() {
  let ms = BASE;
  return { now: () => new Date(ms), set: (seconds) => (ms = BASE + Math.round(seconds * 1000)) };
}
const when = (value) => {
  if (value === null || value === undefined) return '-';
  const ms = new Date(value).getTime() - BASE;
  return `${ms < 0 ? '-' : '+'}${Math.abs(ms) / 1000}s`;
};

// ------------------------------------------------------------------ databases
const createdDatabases = [];
async function adminRun(statements) {
  const client = new pg.Client({ connectionString: ADMIN_URL });
  await client.connect();
  try {
    const out = [];
    for (const text of statements) out.push(await client.query(text));
    return out;
  } finally {
    await client.end();
  }
}
const ident = (name) => pg.escapeIdentifier(name);

const openApps = [];
const openHandles = [];
const openListeners = [];
function connect(databaseUrl) {
  const handle = connectDatabase({
    nodeEnv: 'test',
    databaseUrl,
    databasePoolMax: 10,
    databaseAllowPlaintext: false,
    databaseCaCert: null,
  });
  openHandles.push(handle);
  return handle;
}

/** A database of the walk's own, migrated with the real migrations. */
async function walkDatabase(tag) {
  const name = `pw67_${tag}_${hex(5)}`;
  await adminRun([`create database ${ident(name)}`]);
  createdDatabases.push(name);
  const url = new URL(ADMIN_URL);
  url.pathname = `/${name}`;
  const handle = connect(url.toString());
  await runMigrations(handle.db);
  return { name, url: url.toString(), handle, query: async (text, values) => (await handle.pool.query(text, values)).rows };
}

async function closeAll() {
  for (const listener of openListeners.splice(0)) await listener.close();
  for (const app of openApps.splice(0)) await app.closeMcp();
  for (const handle of openHandles.splice(0)) await handle.close();
}
async function dropAll() {
  for (const name of createdDatabases.splice(0)) await adminRun([`drop database if exists ${ident(name)} with (force)`]);
}

// ------------------------------------------------------------------ the services
/**
 * The service as production builds it: `createService`, with the walk's clock, a memory logger, the S3 double (or
 * `objects`), and what `resources` gives it. Requests to it go into the app in this process, at `origin`.
 */
async function serviceFor(db, { env = {}, origin = ORIGIN, handle = db.handle, objects = s3Double(), ...resources } = {}) {
  const config = loadConfig({ ...settingsEnv, DATABASE_URL: db.url, PUBLIC_ORIGIN: origin, ...env });
  const built = await createService(config, { logger: memoryLogger(), database: handle, uploadObjects: objects, ...resources });
  openApps.push(built.app);
  return { app: built.app, send: (path, init = {}) => built.app.fetch(new Request(`${origin}${path}`, init)), mcp: built.app, origin };
}

/** The fake provider, recording what it receives. `watch` runs at each submission, before the answer. */
function recordingFake(watch) {
  const fake = createFakeOpenRouterClient();
  if (watch === undefined) return fake;
  return {
    ...fake,
    submitVideo: async (submission) => {
      await watch(submission);
      return fake.submitVideo(submission);
    },
  };
}

// ------------------------------------------------------------------ a user's side: HTTP, pages, MCP
const names = new Map();
/** Calls one MCP tool as `user`, through a real MCP client signed in with the user's token. */
async function callTool(target, user, name, args) {
  const { client } = await connectClient(target.mcp, user.token, 'auto');
  try {
    const result = await client.callTool({ name, arguments: args });
    const text = result.content?.[0]?.text ?? '';
    return { isError: result.isError === true, text, json: result.structuredContent ?? null };
  } finally {
    await client.close();
  }
}

/** A tool call printed as sent and received. */
async function callShown(target, user, name, args) {
  const reply = await callTool(target, user, name, args);
  say(`  call: ${user.name} ${name} ${oneLine(args)}`);
  say(`  reply${reply.isError ? ' (error)' : ''}: ${reply.text}`);
  return reply;
}
const generate = (target, user, args) => callShown(target, user, 'generate_video', args);

/** A user made through the admin route; with a key stored through the settings pages unless `withKey` is false. */
async function newUser(target, name, { withKey = true, label = `pw67 ${name}` } = {}) {
  const response = await target.send('/admin/users', {
    method: 'POST',
    headers: { authorization: `Bearer ${settingsEnv.ADMIN_BEARER_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ label }),
  });
  if (response.status !== 201) throw new Error(`the admin route answered ${response.status} for user ${name}`);
  const body = await response.json();
  secret(body.token, 'a user token');
  const user = { name, id: body.user.id, token: body.token, key: null };
  names.set(user.id, name);
  if (withKey) await storeKey(target, user);
  return user;
}

const settingsCookie = '__Host-mmcp_settings';
/** Stores a key as the user does: the MCP tool gives a settings link; the walk confirms it and submits the form. */
async function storeKey(target, user) {
  const key = syntheticKey();
  const link = new URL((await callTool(target, user, 'set_openrouter_key', {})).json.settings_url);
  const grant = link.searchParams.get('grant');
  secret(grant, 'a settings grant');
  const post = (fields, session) => ({
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      origin: target.origin,
      ...(session ? { cookie: `${settingsCookie}=${session}` } : {}),
    },
    body: new URLSearchParams(fields).toString(),
  });
  const opened = await target.send('/settings/open', post({ grant, action: 'set' }));
  const session = new RegExp(`^${settingsCookie}=([^;]+);`).exec(opened.headers.get('set-cookie') ?? '')?.[1];
  if (!session) throw new Error(`the settings link gave no session (${opened.status})`);
  secret(session, 'a settings session');
  const form = await (await target.send('/settings?action=set', { headers: { cookie: `${settingsCookie}=${session}` } })).text();
  const field = (name) => new RegExp(`<input type="hidden" name="${name}" value="([^"]*)">`).exec(form)?.[1];
  secret(field('csrf'), 'a CSRF token');
  const done = await target.send('/settings?action=set', post({ revision: field('revision'), csrf: field('csrf'), key }, session));
  if (done.status !== 200) throw new Error(`storing ${user.name}'s key answered ${done.status}`);
  user.key = key;
}

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 12);
let nextWidth = 5;
/**
 * Uploads a synthetic image as the user does: the MCP tool gives an upload link; the walk loads the page the link
 * opens, and posts the image with the link's grant and the chosen role, as the page does.
 */
async function upload(target, user, role, format = 'png') {
  const width = nextWidth++;
  const image = await syntheticUploadImage(format, { width, background: `#${(width * 7).toString(16).padStart(2, '0')}6b9c` });
  const file = `${user.name}'s ${role}-${width}.${format}`;
  const link = new URL((await callTool(target, user, 'create_upload_link', {})).json.upload_url);
  const grant = new URLSearchParams(link.hash.slice(1)).get('grant');
  secret(grant, 'an upload grant');
  const page = await target.send(link.pathname);
  const saved = await target.send(link.pathname, {
    method: 'POST',
    headers: { origin: target.origin, 'x-upload-grant': grant, 'x-upload-role': role, 'content-type': image.contentType },
    body: image.bytes,
  });
  if (page.status !== 200 || saved.status !== 201) throw new Error(`the upload page answered ${page.status}, the upload ${saved.status}`);
  const { reference } = await saved.json();
  references.set(reference, file);
  did(`${user.name} uploaded ${file} through an upload link as ${role}: ${image.contentType}, ${image.bytes.length} bytes, sha256 ${sha(image.bytes)}`);
  return { reference, role, file, contentType: image.contentType, bytes: Buffer.from(image.bytes) };
}
const refs = (...uploads) => uploads.map((u) => u.reference);

// ------------------------------------------------------------------ what the database holds
const jobsOf = (db) =>
  db.query('select *, xmin::text as written_by from video_jobs order by created_at, request_id');
const providerJob = (value) => (value === null ? '-' : value.replace(/^fixture-job-[0-9a-f-]{36}$/, 'fixture-job-<uuid>'));
const rowLine = (row) =>
  `${names.get(row.user_id) ?? 'unknown user'} ${row.request_id}: ${row.provider} ${row.status}${row.rejection ? ` (${row.rejection})` : ''}, created ${when(row.created_at)}, submitted ${when(row.submitted_at)}, finished ${when(row.finished_at)}, provider job ${providerJob(row.provider_job_id)}`;
async function showJobs(db, label) {
  const rows = await jobsOf(db);
  saw(`video_jobs ${label}: ${rows.length === 0 ? 'no rows' : `${rows.length} row${rows.length === 1 ? '' : 's'}`}`);
  for (const row of rows) more(rowLine(row));
  return rows;
}
const jobOf = (rows, requestId) => rows.find((r) => r.request_id === requestId);

/** The `uploads` rows of `uploads`, in that order; `written_by` is the transaction that last wrote the row. */
async function holdsOf(db, uploads) {
  const rows = await db.query('select id::text, claim_id, consumed_at, cleanup_after, xmin::text as written_by from uploads');
  return uploads.map((u) => rows.find((r) => u.reference === `mmup_${r.id}`));
}
async function showHolds(db, label, uploads) {
  const [rows, jobs] = [await holdsOf(db, uploads), await jobsOf(db)];
  saw(`uploads ${label}:`);
  for (const [index, row] of rows.entries()) {
    const owner = jobs.find((job) => job.id === row.claim_id);
    const claim = row.claim_id === null ? '-' : owner ? `the ID of job ${owner.request_id}` : 'an ID of no job';
    more(`<${uploads[index].file}>: claim_id ${claim}, consumed_at ${when(row.consumed_at)}, cleanup_after ${when(row.cleanup_after)}`);
  }
  return rows;
}
const isFree = (hold) => hold.claim_id === null && hold.consumed_at === null;
const isHeldBy = (hold, job) => job !== undefined && hold.claim_id === job.id && hold.consumed_at === null && hold.cleanup_after === null;
const isConsumedBy = (hold, job) =>
  job !== undefined && hold.claim_id === job.id && hold.consumed_at !== null && String(hold.cleanup_after) === String(hold.consumed_at);

// ------------------------------------------------------------------ the requests and replies
const PROMPT = 'A red fox crossing a snowy field at dawn';
/** A complete request: 720p, 16:9, no audio field; `extra` adds the model, the images or another field. */
const request = (requestId, extra = {}) => ({ request_id: requestId, prompt: PROMPT, duration: 5, resolution: '720p', aspect_ratio: '16:9', ...extra });
const isJob = (reply, status) => !reply.isError && reply.json?.status === status;
const isRefusal = (reply, text) => reply.isError && reply.text === text;
const unavailableUpload = 'Upload reference is unavailable. Nothing was reserved or submitted.';
const conflict = 'Request ID already has different inputs. Nothing was reserved or submitted.';
const atCapacity = 'At capacity: your limit of active video jobs (1) is reached. Nothing was reserved.';
const serviceFailure = 'Media service unavailable';

/** What the fake received, with each image named by the upload whose bytes it holds. */
function showSubmission(submission, user, uploads) {
  const images = submission.images.map((image) => {
    const from = uploads.find((u) => u.bytes.equals(Buffer.from(image.bytes)));
    return `${image.role} ${image.contentType} ${image.bytes.length} bytes sha256 ${sha(image.bytes)} (${from ? `the bytes of <${from.file}>` : 'NO UPLOAD HAS THESE BYTES'})`;
  });
  saw(`the fake received: model ${submission.model}, settings ${oneLine(submission.settings)}, key ${submission.apiKey === user.key ? "the user's stored key" : 'ANOTHER KEY'}, ${images.length === 0 ? 'no image' : `${images.length} image${images.length === 1 ? '' : 's'}:`}`);
  for (const line of images) more(line);
}
/** Whether `submission` is that of `user` with exactly `uploads`, in order, each with its role, type and bytes. */
const carries = (submission, user, uploads) =>
  submission !== undefined &&
  submission.apiKey === user.key &&
  submission.prompt === PROMPT &&
  same(
    submission.images.map((i) => [i.role, i.contentType, i.byteLength, Buffer.from(i.bytes).toString('hex')]),
    uploads.map((u) => [u.role, u.contentType, u.bytes.length, u.bytes.toString('hex')]),
  );

async function guard(criterion, body) {
  try {
    await body();
  } catch (error) {
    say(`  FAIL  the section stopped: ${error instanceof Error ? error.message : 'an error'}`);
    results.push({ criterion, ok: false });
  } finally {
    await closeAll();
  }
}

// ---------------------------------------------------------------- V1: images reach the provider in their roles
async function walkV1() {
  say('== V1: text, first and last frames, and references reach the provider with their roles and bytes; refusals reserve nothing');
  const db = await walkDatabase('v1');
  const clock = makeClock();
  const fake = recordingFake();
  const t = await serviceFor(db, { now: clock.now, openRouter: fake });
  seam('the recording fake is handed to createService as `openRouter`; it keeps what the service submits');
  const [alice, bob, carol, dave] = [await newUser(t, 'alice'), await newUser(t, 'bob'), await newUser(t, 'carol'), await newUser(t, 'dave')];
  await showJobs(db, 'before');

  const text = await generate(t, alice, request('v1-text'));
  showSubmission(fake.submissions[0], alice, []);
  check('V1', 'a text request is accepted on the default text model, and the fake received no image', isJob(text, 'submitted') && text.json.model === 'fixture/text-video' && text.json.settings.mode === 'text' && carries(fake.submissions[0], alice, []));

  // The last frame is given first: the role comes from the upload, not from the place in the list.
  const last = await upload(t, bob, 'last_frame', 'jpeg');
  const first = await upload(t, bob, 'first_frame', 'png');
  const frames = await generate(t, bob, request('v1-frames', { images: refs(last, first) }));
  showSubmission(fake.submissions[1], bob, [last, first]);
  check('V1', 'a request with a last and a first frame, given in that order, is accepted on the default image model, and the fake received each image with its role, type and bytes', isJob(frames, 'submitted') && frames.json.model === 'fixture/frame-video' && frames.json.settings.mode === 'image' && carries(fake.submissions[1], bob, [last, first]));

  const one = await upload(t, carol, 'reference', 'webp');
  const two = await upload(t, carol, 'reference', 'png');
  const reference = await generate(t, carol, request('v1-references', { duration: 4, images: refs(one, two) }));
  showSubmission(fake.submissions[2], carol, [one, two]);
  check('V1', 'a request with two references is accepted on the default reference model, and the fake received both as references with their bytes', isJob(reference, 'submitted') && reference.json.model === 'fixture/reference-video' && reference.json.settings.mode === 'reference' && carries(fake.submissions[2], carol, [one, two]));
  await showJobs(db, 'after the three');

  did('now what must be refused, by dave, who has a key and a free slot');
  const daveLast = await upload(t, dave, 'last_frame');
  const daveRef = await upload(t, dave, 'reference');
  const supporting = (ids) => `Models in the catalog that support this request: ${ids}. Nothing was submitted: choose a model and settings, then try again. Nothing was reserved.`;
  const badFrame = await generate(t, dave, request('v1-bad-frame', { model: 'fixture/first-frame-video', images: refs(daveLast) }));
  check('V1', 'a last frame on a model that takes a first frame only is refused, naming the model that takes it', isRefusal(badFrame, `fixture/first-frame-video does not accept a last_frame image. It accepts only: first_frame. ${supporting('fixture/frame-video')}`));
  const badReference = await generate(t, dave, request('v1-bad-reference', { model: 'fixture/frame-video', duration: 4, images: refs(daveRef) }));
  check('V1', 'a reference on a model not verified to take one is refused, naming the model that is', badReference.isError && badReference.text.includes('they could be silently ignored') && badReference.text.endsWith(supporting('fixture/reference-video')));
  const badModel = await generate(t, dave, request('v1-bad-model', { model: 'fixture/no-such-model' }));
  check('V1', 'a model that is not in the catalog is refused, with the models that take the request', badModel.isError && badModel.text.startsWith("fixture/no-such-model is not in OpenRouter's video model catalog. Models in the catalog that support this request: ") && badModel.text.endsWith('Nothing was reserved.'));
  const nobody = `mmup_${randomUUID()}`;
  references.set(nobody, 'a well-formed reference of no upload');
  const unknown = await generate(t, dave, request('v1-unknown-upload', { images: [nobody] }));
  const consumed = await generate(t, bob, request('v1-consumed-upload', { images: refs(first) }));
  const foreignFree = await upload(t, alice, 'first_frame');
  const foreign = await generate(t, dave, request('v1-foreign-upload', { images: refs(foreignFree) }));
  check('V1', "an unavailable upload is refused, with one text for all three: one that does not exist, bob's own that his job used, and alice's free one from dave", [unknown, consumed, foreign].every((r) => isRefusal(r, unavailableUpload)));
  const rows = await showJobs(db, 'after the six refusals');
  const holds = await showHolds(db, 'of the refused requests', [daveLast, daveRef, foreignFree]);
  saw(`submissions the fake received in all: ${fake.submissions.length}`);
  check('V1', 'the refusals left no row, sent nothing, and claimed no upload', rows.length === 3 && rows.every((r) => r.user_id !== dave.id) && fake.submissions.length === 3 && holds.every(isFree));
  did("control: dave's refused last frame, on a model that takes it");
  const control = await generate(t, dave, request('v1-control', { model: 'fixture/frame-video', images: refs(daveLast) }));
  check('V1', 'the same upload is then accepted: the refusals left it usable', isJob(control, 'submitted') && carries(fake.submissions[3], dave, [daveLast]));
}

// ---------------------------------------------------------------- V4: identical calls end in one job
/**
 * Holds this handle's own reads of `uploads` outside a transaction (the tool's `inspect`) until `release()`: each
 * `before` it runs, or `after` it has run, with what it read then.
 */
function holdUploadReads(handle, when) {
  const arrival = Promise.withResolvers();
  const gate = Promise.withResolvers();
  const state = { held: 0, rowsRead: null };
  const query = handle.pool.query.bind(handle.pool);
  handle.pool.query = async (...args) => {
    const text = typeof args[0] === 'string' ? args[0] : args[0]?.text;
    if (!/^select .* from "uploads"/.test(text ?? '')) return query(...args);
    state.held += 1;
    const hold = () => {
      arrival.resolve();
      return gate.promise;
    };
    if (when === 'before') await hold();
    const result = await query(...args);
    state.rowsRead = result.rowCount;
    if (when === 'after') await hold();
    return result;
  };
  return { state, arrived: arrival.promise, release: () => gate.resolve() };
}

async function walkV4() {
  say('== V4: concurrent identical calls end in one job and one submission; a reused request ID with another input is a conflict');
  const db = await walkDatabase('v4');
  const clock = makeClock();
  const objects = s3Double();
  const fake = recordingFake();
  const t = await serviceFor(db, { now: clock.now, openRouter: fake, objects });
  const [erin, finn, gina, ivan] = [await newUser(t, 'erin'), await newUser(t, 'finn'), await newUser(t, 'gina'), await newUser(t, 'ivan')];
  await showJobs(db, 'before');
  const together = (user, args) => Promise.all(Array.from({ length: 5 }, () => callTool(t, user, 'generate_video', args)));
  const oneJob = (replies) => replies.every((r) => !r.isError && r.json.request_id === replies[0].json.request_id && r.json.created_at === replies[0].json.created_at);
  // Which call wins, and whether the others see its job before or after the answer, is the race's: only what holds
  // for every order is printed.
  const accepted = (replies) => replies.every((r) => isJob(r, 'submitted') || isJob(r, 'reserved'));
  const tell = (replies) => saw(`the 5 replies: ${replies.filter((r) => r.isError).length} errors, ${new Set(replies.map((r) => r.json?.created_at)).size} distinct job`);

  did(`erin makes 5 identical text calls at once: ${oneLine(request('v4-text'))}`);
  const texts = await together(erin, request('v4-text'));
  tell(texts);
  const rowsText = await showJobs(db, 'after them');
  saw(`submissions: ${fake.submissions.length}`);
  check('V4', '5 concurrent identical text calls: one row, one submission, and each reply is that job', rowsText.length === 1 && fake.submissions.length === 1 && oneJob(texts) && accepted(texts));

  const frame = await upload(t, finn, 'first_frame');
  const imageArgs = request('v4-image', { images: refs(frame) });
  did(`finn makes 5 identical calls with one image at once: ${oneLine(imageArgs)}`);
  const images = await together(finn, imageArgs);
  tell(images);
  const rowsImage = await showJobs(db, 'after them');
  saw(`submissions: ${fake.submissions.length}`);
  check('V4', '5 concurrent identical image calls: one row, one submission with the image, and each reply is that job, never "upload unavailable"', rowsImage.length === 2 && fake.submissions.length === 2 && carries(fake.submissions[1], finn, [frame]) && oneJob(images) && accepted(images));

  seam('the two orders a race seldom gives, each forced: a second createService on the same database and storage (a replica), whose own');
  seam('connection pool holds its read of `uploads`. Its call has then found no job, and goes on only once the first call has claimed the upload');
  const pair = async (user, when, requestId) => {
    const handle = connect(db.url);
    const held = holdUploadReads(handle, when);
    const replica = await serviceFor(db, { now: clock.now, openRouter: fake, objects, handle });
    const contested = await upload(t, user, 'first_frame');
    const args = request(requestId, { images: refs(contested) });
    const second = callTool(replica, user, 'generate_video', args);
    await held.arrived;
    did(`${user.name} calls through the replica, held just ${when} its read of the upload; the same call through the first service runs to its end`);
    const firstReply = await generate(t, user, args);
    await showHolds(db, 'when the held call goes on', [contested]);
    held.release();
    const secondReply = await second;
    saw(`the held call read ${held.state.rowsRead} free upload row${held.state.rowsRead === 1 ? '' : 's'}, and replied${secondReply.isError ? ' (error)' : ''}: ${secondReply.text}`);
    return { read: held.state.held === 1 ? held.state.rowsRead : null, sameJob: isJob(firstReply, 'submitted') && same(secondReply.json, firstReply.json) };
  };
  const taken = await pair(gina, 'before', 'v4-held-before');
  check('V4', "the call that finds the upload already taken returns the first call's job instead of a refusal", taken.read === 0 && taken.sameJob);
  const free = await pair(ivan, 'after', 'v4-held-after');
  check('V4', "the call that saw the upload free, and reserves after the first call did, returns the first call's job too", free.read === 1 && free.sameJob);
  const rowsHeld = await showJobs(db, 'after');
  saw(`submissions: ${fake.submissions.length}`);
  check('V4', 'one row and one submission for each pair', rowsHeld.length === 4 && fake.submissions.length === 4);

  const other = await upload(t, finn, 'first_frame');
  const otherPrompt = await generate(t, erin, request('v4-text', { prompt: 'A lighthouse in fog, from the sea' }));
  const otherImage = await generate(t, finn, request('v4-image', { images: refs(other) }));
  const noImage = await generate(t, finn, request('v4-image'));
  const rowsEnd = await jobsOf(db);
  const [otherHold] = await showHolds(db, "of finn's other image", [other]);
  saw(`video_jobs rows: ${rowsEnd.length}; submissions: ${fake.submissions.length}`);
  check('V4', 'another prompt, another image, or no image under a used request ID is refused as a conflict', [otherPrompt, otherImage, noImage].every((r) => isRefusal(r, conflict)));
  check('V4', 'the conflicts changed no row, sent nothing and left the other image free', same(rowsEnd, rowsHeld) && fake.submissions.length === 4 && isFree(otherHold));
}

// ---------------------------------------------------------------- V15: the uploads of a job
async function walkV15() {
  say('== V15: uploads are claimed with the reservation, read back from storage, and consumed with the final state');
  const db = await walkDatabase('v15');
  const clock = makeClock();
  const seen = { atRead: [], atSubmit: null };
  let watched = [];
  let failsFor = null;
  // The double, watched: what the rows say while storage is read, and a read that fails for one object.
  const double = s3Double();
  const objects = {
    ...double,
    read: async (key, versionId, byteLength) => {
      seen.atRead.push({ key, holds: await holdsOf(db, watched), jobs: await jobsOf(db) });
      if (failsFor !== null && key === `uploads/${failsFor.reference.slice('mmup_'.length)}`) throw new Error('pw67 synthetic storage failure');
      return double.read(key, versionId, byteLength);
    },
  };
  const submissions = [];
  const fake = recordingFake(async (submission) => {
    submissions.push(submission);
    seen.atSubmit = { holds: await holdsOf(db, watched), jobs: await jobsOf(db) };
  });
  const t = await serviceFor(db, { now: clock.now, openRouter: fake, objects });
  seam("the S3 double and the fake are watched: at each storage read and at the submission the walk reads the job's and the uploads' rows");
  const [hugo, iris, jack, kim] = [await newUser(t, 'hugo'), await newUser(t, 'iris'), await newUser(t, 'jack'), await newUser(t, 'kim')];
  const [first, last] = [await upload(t, hugo, 'first_frame'), await upload(t, hugo, 'last_frame', 'webp')];
  watched = [first, last];
  const before = await showHolds(db, 'before', watched);
  clock.set(1);
  const reply = await generate(t, hugo, request('v15-accepted', { images: refs(first, last) }));
  const atRead = seen.atRead[0];
  const [readJob] = atRead?.jobs ?? [];
  saw(`at the first storage read: the job ${readJob?.status}; claimed by its ID: ${atRead?.holds.map((h) => isHeldBy(h, readJob)).join(', ')}; the job's row and the claims written by one transaction: ${atRead?.holds.every((h) => h.written_by === readJob?.written_by)}`);
  const [sentJob] = seen.atSubmit?.jobs ?? [];
  saw(`at the submission: the job ${sentJob?.status}; the uploads still held, not consumed: ${seen.atSubmit?.holds.map((h) => isHeldBy(h, sentJob)).join(', ')}; storage reads so far: ${seen.atRead.length}`);
  const after = await showHolds(db, 'after', watched);
  const rows = await showJobs(db, 'after');
  const job = jobOf(rows, 'v15-accepted');
  saw(`the job's final state and the uploads' release written by one transaction: ${after.every((h) => h.written_by === job?.written_by)}`);
  check('V15', 'before the request both uploads are free', before.every(isFree));
  check('V15', "both are claimed with the job's ID in the transaction that reserved the job", readJob?.status === 'reserved' && atRead.holds.every((h) => isHeldBy(h, readJob) && h.written_by === readJob.written_by));
  check('V15', 'both were read back from storage before the one submission, which carried what storage returned', seen.atRead.length === 2 && sentJob?.status === 'reserved' && seen.atSubmit.holds.every((h) => isHeldBy(h, sentJob)) && submissions.length === 1 && carries(submissions[0], hugo, [first, last]));
  check('V15', 'after it the job is submitted and both are consumed, due for cleanup at once, in the transaction that settled the job', isJob(reply, 'submitted') && job?.status === 'submitted' && after.every((h) => isConsumedBy(h, job) && h.written_by === job.written_by && when(h.consumed_at) === '+1s'));

  const [good, bad] = [await upload(t, iris, 'first_frame'), await upload(t, iris, 'last_frame')];
  watched = [good, bad];
  failsFor = bad;
  await showHolds(db, 'before the failing read', watched);
  did(`from here the double fails to read <${bad.file}>`);
  const failed = await generate(t, iris, request('v15-unreadable', { images: refs(good, bad) }));
  const failedRows = await showJobs(db, 'after');
  const failedJob = jobOf(failedRows, 'v15-unreadable');
  const failedHolds = await showHolds(db, 'after', watched);
  saw(`submissions: ${submissions.length}`);
  check('V15', 'a failing read ends the job as rejected (input_unavailable), says nothing was sent, and sends nothing', isJob(failed, 'rejected') && failed.json.rejection === 'input_unavailable' && failed.json.meaning === 'Nothing was sent to the provider: an image of this job could not be read back from storage. It was not accepted as a job. Its slot is free. To try again, use a new request ID.' && failedJob?.status === 'rejected' && failedJob.rejection === 'input_unavailable' && submissions.length === 1);
  check('V15', 'both of its uploads are consumed, the readable one too, in the transaction that rejected it', failedHolds.every((h) => isConsumedBy(h, failedJob) && h.written_by === failedJob.written_by));
  failsFor = null;
  const next = await generate(t, iris, request('v15-after-unreadable'));
  check('V15', 'and its slot is free: the next request is accepted', isJob(next, 'submitted'));

  seam('a database trigger of the walk makes every release of an upload fail, so the fault falls between the state write and the release');
  await db.query(`create function pw67_refuse_release() returns trigger language plpgsql as $$
    begin
      if new.consumed_at is not null and old.consumed_at is null then raise exception 'pw67 synthetic fault'; end if;
      return new;
    end $$`);
  await db.query('create trigger pw67_refuse_release before update on uploads for each row execute function pw67_refuse_release()');
  const sentBefore = submissions.length;
  const jackImage = await upload(t, jack, 'first_frame');
  const kimImage = await upload(t, kim, 'first_frame');
  const jackArgs = request('v15-fault-accepted', { images: refs(jackImage) });
  const jackReply = await generate(t, jack, jackArgs);
  failsFor = kimImage;
  const kimReply = await generate(t, kim, request('v15-fault-unreadable', { images: refs(kimImage) }));
  failsFor = null;
  const faultRows = await showJobs(db, "after jack's accepted submission and kim's failed read, each with the fault");
  const faultHolds = await showHolds(db, 'after', [jackImage, kimImage]);
  const [jackJob, kimJob] = [jobOf(faultRows, 'v15-fault-accepted'), jobOf(faultRows, 'v15-fault-unreadable')];
  check('V15', 'with the fault both jobs stay reserved with their uploads claimed: no state without its release', [jackReply, kimReply].every((r) => isRefusal(r, serviceFailure)) && jackJob?.status === 'reserved' && kimJob?.status === 'reserved' && isHeldBy(faultHolds[0], jackJob) && isHeldBy(faultHolds[1], kimJob));
  const again = await generate(t, jack, jackArgs);
  saw(`submissions since the trigger: ${submissions.length - sentBefore}`);
  check('V15', "jack's retry returns the reserved job and is not sent again", isJob(again, 'reserved') && submissions.length - sentBefore === 1);
  clock.set(62);
  did('the clock moved to +62 s, past the 60 s of a fake reserved job, with the fault still there; jack retries');
  const blocked = await generate(t, jack, jackArgs);
  const blockedRows = await jobsOf(db);
  const blockedHolds = await holdsOf(db, [jackImage, kimImage]);
  saw(`v15-fault-accepted ${jobOf(blockedRows, 'v15-fault-accepted')?.status}, v15-fault-unreadable ${jobOf(blockedRows, 'v15-fault-unreadable')?.status}`);
  check('V15', "the completer's `interrupted` rolls back with its release too: both jobs still reserved, both uploads still claimed", isRefusal(blocked, serviceFailure) && blockedRows.filter((r) => r.request_id.startsWith('v15-fault')).every((r) => r.status === 'reserved') && isHeldBy(blockedHolds[0], jackJob) && isHeldBy(blockedHolds[1], kimJob));
  await db.query('drop trigger pw67_refuse_release on uploads');
  did('dropped the trigger; jack retries');
  const ended = await generate(t, jack, jackArgs);
  const endRows = await showJobs(db, 'after');
  const endHolds = await showHolds(db, 'after', [jackImage, kimImage]);
  check('V15', 'both jobs end as rejected (interrupted) with their uploads consumed in the same transaction, and nothing was sent again', isJob(ended, 'rejected') && ['v15-fault-accepted', 'v15-fault-unreadable'].every((id, index) => jobOf(endRows, id)?.rejection === 'interrupted' && isConsumedBy(endHolds[index], jobOf(endRows, id)) && endHolds[index].written_by === jobOf(endRows, id).written_by) && submissions.length - sentBefore === 1);
}

// ---------------------------------------------------------------- V17: the real client
const API = 'https://openrouter.ai/api/v1';
const PROVIDER_JOB = 'gen-vid-1700000000-SyntheticJob00000001';
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const acceptedAnswer = () => json(202, { id: PROVIDER_JOB, polling_url: `${API}/videos/${PROVIDER_JOB}`, status: 'pending' });

/**
 * A `fetch` of the walk's own, for the real client. It touches no network: it records each request and gives it to
 * the entry of `routes` for its method and address, and throws when there is none.
 */
function walkFetch(routes) {
  const calls = [];
  const fetch = async (input, init = {}) => {
    const call = {
      route: `${init.method} ${String(input)}`,
      headers: Object.fromEntries(new Headers(init.headers)),
      redirect: init.redirect,
      credentials: init.credentials,
      duplex: init.duplex,
      stream: init.body instanceof ReadableStream,
      body: init.body ? Buffer.from(await new Response(init.body).arrayBuffer()) : null,
    };
    calls.push(call);
    const answer = routes[call.route];
    if (!answer) throw new Error('pw67: an address the walk does not answer');
    return answer(init, call);
  };
  return { fetch, calls, posts: () => calls.filter((c) => c.route.startsWith('POST ')) };
}

/** A recorded request as printed: the key and each image's base64 named, not shown. */
function showRequest(call, key, uploads) {
  const mask = (text) => {
    let line = text.replaceAll(key, "<the user's key>");
    for (const u of uploads) {
      const base64 = u.bytes.toString('base64');
      line = line.replaceAll(base64, `<${base64.length} characters: the base64 of ${u.file}>`);
    }
    return line;
  };
  saw(`the walk's fetch received: ${call.route}`);
  for (const [name, value] of Object.entries(call.headers)) more(`${name}: ${mask(value)}`);
  more(`(redirect ${call.redirect}, credentials ${call.credentials}, body a stream sent once: ${call.stream && call.duplex === 'half'})`);
  more(mask(call.body.toString('utf8')));
}
const dataUrl = (u) => `data:${u.contentType};base64,${u.bytes.toString('base64')}`;
const imageItem = (u) => ({ type: 'image_url', image_url: { url: dataUrl(u) } });
const frameItem = (u) => ({ ...imageItem(u), frame_type: u.role });
const hasProtections = (call, key) =>
  call.route === `POST ${API}/videos` &&
  call.redirect === 'manual' &&
  call.credentials === 'omit' &&
  call.stream &&
  call.duplex === 'half' &&
  same(call.headers, { authorization: `Bearer ${key}`, 'content-type': 'application/json', accept: 'application/json', 'content-length': String(call.body.length) });

async function walkV17() {
  say("== V17: the real client's one POST /videos and what it makes of each answer; the whole service on it");
  say("   Every address below is the first argument of the walk's own fetch. Nothing is sent to it.");
  const key = syntheticKey();
  const made = async (role, format, width) => {
    const image = await syntheticUploadImage(format, { width });
    return { role, contentType: image.contentType, bytes: Buffer.from(image.bytes), file: `${role}.${format}` };
  };
  const [ref, last, first] = [await made('reference', 'webp', 61), await made('last_frame', 'jpeg', 62), await made('first_frame', 'png', 63)];
  const submission = {
    apiKey: key,
    model: 'fixture/live-path-video',
    prompt: PROMPT,
    settings: { duration: 5, resolution: '720p', aspectRatio: '16:9', generateAudio: false },
    images: [ref, last, first].map(({ role, contentType, bytes }) => ({ role, contentType, bytes, byteLength: bytes.length })),
  };
  // The time limit each call asks for, read where the client asks for it.
  const limits = [];
  const realTimeout = AbortSignal.timeout;
  AbortSignal.timeout = (ms) => {
    limits.push(ms);
    return realTimeout.call(AbortSignal, ms);
  };
  try {
    did('createOpenRouterClient with the walk\'s fetch; submitVideo with a reference, a last frame and a first frame');
    const full = walkFetch({ [`POST ${API}/videos`]: acceptedAnswer });
    const outcome = await createOpenRouterClient({ fetch: full.fetch }).submitVideo(submission);
    showRequest(full.calls[0], key, [ref, last, first]);
    saw(`the time limit asked for: ${limits.join(', ')} ms; the outcome: ${oneLine(outcome)}`);
    check('V17', 'one POST to https://openrouter.ai/api/v1/videos with the key, exactly four headers, no redirect followed, no credentials, a body that cannot be sent twice, and 60 seconds', full.calls.length === 1 && hasProtections(full.calls[0], key) && same(limits, [60_000]));
    check('V17', 'the body is exactly the documented one: model, prompt, duration, resolution, aspect_ratio, generate_audio, frame_images with their frame_type, input_references', same(JSON.parse(full.calls[0].body), {
      model: 'fixture/live-path-video',
      prompt: PROMPT,
      duration: 5,
      resolution: '720p',
      aspect_ratio: '16:9',
      generate_audio: false,
      frame_images: [frameItem(last), frameItem(first)],
      input_references: [imageItem(ref)],
    }));
    const plain = walkFetch({ [`POST ${API}/videos`]: acceptedAnswer });
    await createOpenRouterClient({ fetch: plain.fetch }).submitVideo({ ...submission, settings: { duration: 3, resolution: '480p', generateAudio: false }, images: [] });
    did('the same without images and without an aspect ratio');
    more(plain.calls[0].body.toString('utf8'));
    check('V17', 'a text submission leaves out aspect_ratio, frame_images and input_references', same(JSON.parse(plain.calls[0].body), { model: 'fixture/live-path-video', prompt: PROMPT, duration: 3, resolution: '480p', generate_audio: false }));

    did('one submission for each answer below; each answer that has a body echoes the key and the prompt in it');
    const echo = { error: { message: `${key} ${PROMPT}` } };
    const valid = { id: PROVIDER_JOB, status: 'pending' };
    // Fails when the client's own time limit aborts the call. That limit's timer does not keep Node running, so
    // another one does until then.
    const abortedBy = (signal) =>
      new Promise((_resolve, reject) => {
        const alive = setInterval(() => {}, 1000);
        signal.addEventListener('abort', () => {
          clearInterval(alive);
          reject(signal.reason);
        }, { once: true });
      });
    const accepted = { outcome: 'accepted', providerJobId: PROVIDER_JOB };
    const unknown = (cause) => ({ outcome: 'unknown', cause });
    const table = [
      ['202 with a valid id and status', () => json(202, { ...valid, ...echo }), accepted],
      ['200 with a valid id and status', () => json(200, { ...valid, ...echo }), accepted],
      ...[400, 401, 402, 403, 404, 413, 429].map((status) => [String(status), () => json(status, echo), { outcome: 'refused', status }]),
      ...[409, 499, 500, 503].map((status) => [`${status}, with a valid id and status in it`, () => json(status, { ...valid, ...echo }), unknown('status')]),
      ['307 to another address', () => new Response(null, { status: 307, headers: { location: 'https://redirect.example.test/videos' } }), unknown('redirect')],
      ['202 that is not JSON', () => new Response(`<p>${key} ${PROMPT}</p>`, { status: 202 }), unknown('unreadable')],
      ['202 without an id', () => json(202, { status: 'pending', ...echo }), unknown('unreadable')],
      ['202 with a 257-character id', () => json(202, { id: 'j'.repeat(257), status: 'pending', ...echo }), unknown('unreadable')],
      ['202 with an unknown status', () => json(202, { id: PROVIDER_JOB, status: 'queued', ...echo }), unknown('unreadable')],
      ['no answer within the time limit (set to 50 ms for this row)', (init) => abortedBy(init.signal), unknown('timeout')],
      ['a lost connection', () => Promise.reject(new TypeError(`fetch failed: ${key} ${PROMPT}`)), unknown('connection')],
    ];
    const wrong = [];
    const outcomes = [];
    for (const [label, answer, expected] of table) {
      const one = walkFetch({ [`POST ${API}/videos`]: answer });
      // Only the timeout row waits, so only it depends on the limit.
      const client = createOpenRouterClient({ fetch: one.fetch, ...(expected.cause === 'timeout' ? { timeoutMs: 50 } : {}) });
      const got = await client.submitVideo(submission).catch((error) => ({ threw: error instanceof Error ? error.name : 'an error' }));
      outcomes.push(got);
      const ok = same(got, expected) && one.calls.length === 1;
      if (!ok) wrong.push(label);
      more(`${label}: ${oneLine(got)}, ${one.calls.length} request${one.calls.length === 1 ? '' : 's'}${ok ? '' : `   EXPECTED ${oneLine(expected)} and 1 request`}`);
    }
    check('V17', 'a 202 and a 200 are accepted; the seven refusal statuses are refused; 409, 499, 500, 503, a redirect, an answer that names no job, a timeout and a lost connection are unknown; each was sent once', wrong.length === 0);
    // Every other status too: a refusal read where a job may run would free its slot, and the user could pay twice.
    const refused = [];
    const other = [];
    for (let status = 400; status <= 599; status += 1) {
      const one = walkFetch({ [`POST ${API}/videos`]: () => json(status, valid) });
      const got = await createOpenRouterClient({ fetch: one.fetch }).submitVideo(submission);
      if (same(got, { outcome: 'refused', status })) refused.push(status);
      else if (same(got, unknown('status'))) other.push(status);
    }
    saw(`of every status from 400 to 599, refused: ${refused.join(', ')}; unknown: the other ${other.length}`);
    check('V17', 'of all of 400 to 599 only 400, 401, 402, 403, 404, 413 and 429 are refusals; the other 193 are unknown', same(refused, [400, 401, 402, 403, 404, 413, 429]) && other.length === 193);
    check('V17', 'no outcome holds the key or the prompt the answers echoed', !outcomes.some((o) => oneLine(o).includes(key) || oneLine(o).includes(PROMPT)));
  } finally {
    AbortSignal.timeout = realTimeout;
  }

  did('the whole service: createService with MEDIA_PROVIDER=openrouter, its real client on the walk\'s fetch, and the S3 double');
  const db = await walkDatabase('v17');
  const clock = makeClock();
  const model = {
    id: 'fixture/live-path-video',
    name: 'Fixture: Live Path Video',
    supported_durations: [5],
    supported_resolutions: ['720p'],
    supported_aspect_ratios: ['16:9'],
    supported_frame_images: ['first_frame'],
    generate_audio: false,
    input_modalities: [{ type: 'text' }, { type: 'image', supported_inputs: { role: { values: ['first_frame'] } } }],
  };
  let answer = acceptedAnswer;
  const provider = walkFetch({
    [`GET ${API}/videos/models`]: () => json(200, { data: [model] }),
    [`GET ${API}/key`]: () => json(200, { data: { limit: 10, limit_remaining: 10, limit_reset: 'monthly', expires_at: null, is_management_key: false, is_provisioning_key: false } }),
    [`POST ${API}/videos`]: () => answer(),
  });
  const t = await serviceFor(db, { env: { MEDIA_PROVIDER: 'openrouter' }, now: clock.now, fetch: provider.fetch });
  const [liam, mona, nora, owen] = [await newUser(t, 'liam'), await newUser(t, 'mona'), await newUser(t, 'nora'), await newUser(t, 'owen')];
  const image = await upload(t, liam, 'first_frame');
  await showJobs(db, 'before');
  const args = request('v17-accepted', { model: model.id, images: refs(image) });
  const reply = await generate(t, liam, args);
  const [post] = provider.posts();
  showRequest(post, liam.key, [image]);
  const rows = await showJobs(db, 'after');
  const [hold] = await showHolds(db, 'after', [image]);
  const job = jobOf(rows, 'v17-accepted');
  check('V17', "the service reserved the job and sent one POST, with the user's stored key and the uploaded image as first_frame", provider.posts().length === 1 && hasProtections(post, liam.key) && same(JSON.parse(post.body), { model: model.id, prompt: PROMPT, duration: 5, resolution: '720p', aspect_ratio: '16:9', generate_audio: false, frame_images: [frameItem(image)] }));
  check('V17', "the job is submitted under openrouter with the provider's job ID, its upload consumed; the reply says the video cannot be retrieved yet", isJob(reply, 'submitted') && reply.json.provider === 'openrouter' && reply.json.meaning === 'Accepted by the provider. The video cannot be retrieved yet.' && job?.status === 'submitted' && job.provider === 'openrouter' && job.provider_job_id === PROVIDER_JOB && isConsumedBy(hold, job));
  clock.set(3600);
  did('the clock moved to +1 hour; the same call again, then a new request');
  const retry = await generate(t, liam, args);
  const another = await generate(t, liam, request('v17-another', { model: model.id }));
  saw(`POSTs in all: ${provider.posts().length}`);
  check('V17', 'an hour later the retry returns the same job, still submitted, and a new request is at capacity: no second POST', same(retry.json, reply.json) && isRefusal(another, atCapacity) && provider.posts().length === 1);

  did('a 409 for mona, a 500 for nora, and a 402 for owen; each then retries, and sends a new request that would be accepted');
  const ends = {};
  for (const [user, status] of [[mona, 409], [nora, 500], [owen, 402]]) {
    const sent = provider.posts().length;
    answer = () => json(status, { error: { message: 'pw67 synthetic answer' } });
    const own = request(`v17-${status}`, { model: model.id });
    const firstReply = await generate(t, user, own);
    answer = acceptedAnswer;
    const again = await generate(t, user, own);
    const afterRetry = provider.posts().length - sent;
    const fresh = await generate(t, user, request(`v17-${status}-next`, { model: model.id }));
    ends[status] = { firstReply, again, fresh, afterRetry, posts: provider.posts().length - sent };
    saw(`POSTs for ${user.name}: ${afterRetry} after the retry, ${ends[status].posts} after the new request`);
  }
  await showJobs(db, 'after');
  const lost = (end) => isJob(end.firstReply, 'submit_unknown') && same(end.again.json, end.firstReply.json) && isRefusal(end.fresh, atCapacity) && end.posts === 1;
  check('V17', 'a 409 may hide a paid job: submit_unknown, never sent again, and it holds the slot', lost(ends[409]));
  check('V17', 'a 500 the same', lost(ends[500]));
  check('V17', 'a 402 is a refusal: rejected (402), not sent again, and its slot is free for the new request', isJob(ends[402].firstReply, 'rejected') && ends[402].firstReply.json.rejection === '402' && isJob(ends[402].again, 'rejected') && ends[402].afterRetry === 1 && isJob(ends[402].fresh, 'submitted'));
  const routes = [...new Set(provider.calls.map((c) => c.route))].sort();
  saw(`the addresses the service gave the walk's fetch: ${routes.join(', ')}`);
  check('V17', 'the service gave the fetch no other address than the catalog, the key check and the submission', same(routes, [`GET ${API}/key`, `GET ${API}/videos/models`, `POST ${API}/videos`]));
}

// ---------------------------------------------------------------- V18: list_video_models
async function walkV18() {
  say('== V18: list_video_models lists the offered models with their options and defaults, and refuses an unknown one');
  const db = await walkDatabase('v18');
  const clock = makeClock();
  const t = await serviceFor(db, { now: clock.now });
  did("createService in fake mode; the tool needs no key, so pia has none");
  const pia = await newUser(t, 'pia', { withKey: false });
  const all = await callTool(t, pia, 'list_video_models', {});
  say('  call: pia list_video_models {}');
  say(`  reply${all.isError ? ` (error): ${all.text}` : `, its ${all.json.models.length} models one to a line:`}`);
  const listed = all.json?.models ?? [];
  for (const entry of listed) more(oneLine(entry));
  const entry = (id, name, rest) => ({ id: `fixture/${id}`, name: `Fixture: ${name}`, reference_images: null, notes: [], ...rest });
  const expected = [
    entry('text-video', 'Text Video', { frame_roles: [], durations: [3, 5], resolutions: ['480p', '720p'], aspect_ratios: ['16:9', '9:16'], audio: false, default_for: ['text'] }),
    entry('frame-video', 'Frame Video', { frame_roles: ['first_frame', 'last_frame'], durations: [3, 4, 5, 6, 7, 8], resolutions: ['480p', '720p', '1080p'], aspect_ratios: ['16:9', '9:16', '1:1'], audio: true, default_for: ['image'] }),
    entry('first-frame-video', 'First Frame Video', { frame_roles: ['first_frame'], durations: [5, 10], resolutions: ['720p'], aspect_ratios: ['16:9'], audio: null, default_for: [] }),
    entry('reference-video', 'Reference Video', { frame_roles: ['first_frame'], durations: [4, 6, 8], resolutions: ['720p', '1080p'], aspect_ratios: ['16:9', '9:16'], audio: true, reference_images: { max_images: 3, with_frame_images: true }, default_for: ['reference'] }),
  ];
  check('V18', 'the four fixture models that make video from a prompt, each with its frame roles, durations, resolutions, aspect ratios, audio flag, references and the inputs it is the default for', same(listed, expected));
  check('V18', 'the fifth, fixture/avatar, which declares no durations, is not offered', !listed.some((m) => m.id === 'fixture/avatar'));
  const one = await callShown(t, pia, 'list_video_models', { model: 'fixture/frame-video' });
  check('V18', 'asked for one model it lists that one only', same(one.json, { models: [expected[1]] }));
  const unknown = await callShown(t, pia, 'list_video_models', { model: 'fixture/no-such-model' });
  const avatar = await callShown(t, pia, 'list_video_models', { model: 'fixture/avatar' });
  const offered = `Models in the catalog that support this request: ${expected.map((m) => m.id).join(', ')}. Nothing was submitted: choose a model and settings, then try again.`;
  check('V18', 'an unknown model is refused with the offered ones, and so is fixture/avatar', isRefusal(unknown, `fixture/no-such-model is not in OpenRouter's video model catalog. ${offered}`) && avatar.isError && avatar.text.startsWith('fixture/avatar cannot be used') && avatar.text.endsWith(offered));

  did('the recorded OpenRouter catalog (shared/tests/fixtures/openrouter-video-models.json), read by the real client through the walk\'s fetch');
  const catalog = JSON.parse(readFileSync(join(SHARED, 'tests/fixtures/openrouter-video-models.json'), 'utf8'));
  const provider = walkFetch({ [`GET ${API}/videos/models`]: () => json(200, catalog) });
  const live = await serviceFor(db, { env: { MEDIA_PROVIDER: 'openrouter' }, now: clock.now, fetch: provider.fetch });
  const recorded = await callTool(live, pia, 'list_video_models', {});
  // Read from the recording itself: a text input, and a duration above zero.
  const takesPrompt = catalog.data.filter((m) => m.input_modalities?.some((i) => i.type === 'text') && m.supported_durations?.some((d) => d > 0));
  const got = recorded.json?.models ?? [];
  saw(`the recording has ${catalog.data.length} models; ${takesPrompt.length} take a text prompt and declare durations; the tool lists ${got.length}, in the catalog's order: ${same(got.map((m) => m.id), takesPrompt.map((m) => m.id))}`);
  if (got[0]) more(`the first: ${oneLine(got[0])}`);
  check('V18', 'on the recorded catalog it lists exactly those, each with the durations, resolutions, aspect ratios and audio flag the catalog declares', got.length > 0 && same(
    got.map((m) => [m.id, m.name, m.durations, m.resolutions, m.aspect_ratios, m.audio]),
    takesPrompt.map((m) => [m.id, m.name, m.supported_durations.filter((d) => d > 0).sort((a, b) => a - b), m.supported_resolutions, m.supported_aspect_ratios, m.generate_audio]),
  ));
  check('V18', 'with no default configured under openrouter none is claimed, and no price is shown', got.every((m) => m.default_for.length === 0) && !/pric|usd|cost/i.test(oneLine(Object.keys(got[0] ?? {}))));
}

// ---------------------------------------------------------------- V19: the live smoke script
/** Raw stdout of the first full run, for V21. It holds masked links, so it is never printed as it is. */
let smokeOutput = null;
const smokeLine = /^smoke: (?:check (?:[1-9]|1[0-7]) [a-z0-9-]{1,40}: (?:pass|fail)|passed|failed|refused: [a-z0-9-]{1,40})$/;
const maskLine = /^::add-mask::(http:\/\/127\.0\.0\.1:\d+)(\/settings\/open|\/uploads\/open|\/playback\/fixture\/[a-z0-9_-]+)[?#]\S+$/;
const smokeLines = (run) => run.stdout.replace(/\n$/, '').split('\n');
function showSmoke(run) {
  saw(`exit ${run.code}; stderr ${oneLine(run.stderr)}; stdout, each masked link cut to its path:`);
  for (const line of smokeLines(run)) more(smokeLine.test(line) ? line : line.replace(maskLine, '::add-mask::<a link to $2>').replace(/^(?!::add-mask::<).*$/, 'A LINE THE HEADER DOES NOT ALLOW'));
}

async function walkV19() {
  say('== V19: both tools are listed; the live smoke script passes checks 1 to 17 against the service on 127.0.0.1');
  const db = await walkDatabase('v19');
  const listener = await listen();
  openListeners.push(listener);
  const service = await serviceFor(db, { origin: listener.origin });
  const requests = [];
  listener.setHandler(async (incoming) => {
    const { tool, args } = await mcpMethod(incoming);
    requests.push({ id: tool === 'generate_video' ? String(args?.request_id) : null, at: performance.now() });
    return service.app.fetch(incoming);
  });
  const t = { ...service, send: (path, init = {}) => fetch(`${listener.origin}${path}`, { ...init, redirect: 'manual' }), mcp: new URL('/mcp', listener.origin) };
  did('createService in fake mode with its own fake, the S3 double and the real clock, served on http://127.0.0.1:<port>');
  const user = await newUser(t, 'smoke', { withKey: false, label: 'smoke' });
  const { client } = await connectClient(t.mcp, user.token, 'auto');
  const { tools } = await client.listTools();
  await client.close();
  saw(`tools/list: ${tools.length} names: ${tools.map((tool) => tool.name).join(', ')}`);
  check('V19', 'the tool list has 11 names, generate_video and list_video_models among them, list_video_models marked read-only', tools.length === 11 && tools.some((x) => x.name === 'generate_video') && tools.find((x) => x.name === 'list_video_models')?.annotations?.readOnlyHint === true);

  const env = {
    SMOKE_ORIGIN: listener.origin,
    SMOKE_MCP_TOKEN: user.token,
    SMOKE_CHECKS: 'full',
    SMOKE_PERSIST_FROM: '',
    SMOKE_VERSION: 'v1.0.0',
    SMOKE_RUN_ID: '6701',
    SMOKE_RUN_ATTEMPT: '1',
    SMOKE_ALLOW_LOOPBACK_HTTP: '1',
  };
  const keyRows = async () => (await db.query('select count(*)::int as n from openrouter_keys where ciphertext is not null'))[0].n;
  const allPass = (run) => same(smokeLines(run).filter((line) => !line.startsWith('::add-mask::')), [...checkNames.map((name, i) => `smoke: check ${i + 1} ${name}: pass`), 'smoke: passed']) && run.code === 0;
  // What the script's header allows: the two kinds of line, and a link's secret in a masked line only.
  const keepsRules = (run) =>
    smokeLines(run).every((line) => smokeLine.test(line) || (maskLine.exec(line)?.[1] === listener.origin)) &&
    run.stderr === '' &&
    !(run.stdout + run.stderr).includes(user.token) &&
    !/sk-or-v1-|mmss_|mmup_/.test(run.stdout + run.stderr);

  saw(`keys stored before: ${await keyRows()}`);
  did('ran `node shared/scripts/smoke-live.mjs` from the repository root, its env only SMOKE_CHECKS=full, SMOKE_ORIGIN, the smoke user\'s token, SMOKE_VERSION=v1.0.0, SMOKE_PERSIST_FROM=, SMOKE_RUN_ID=6701, SMOKE_RUN_ATTEMPT=1 and SMOKE_ALLOW_LOOPBACK_HTTP=1');
  const run1 = await runSmoke(env, { killAfterMs: 60_000 });
  smokeOutput = run1;
  showSmoke(run1);
  const at = (suffix) => requests.find((r) => r.id === `smoke-video-6701-1-${suffix}`)?.at;
  const waited = at('after') - at('frame');
  const rows1 = (await jobsOf(db)).map((r) => `${r.request_id}: ${r.provider} ${r.status}`);
  saw(`keys stored after: ${await keyRows()}; video_jobs: ${rows1.join('; ')}`);
  saw(`check 17's request came 6 seconds or more after check 15's: ${waited >= 6000}`);
  check('V19', 'checks 1 to 17 pass, exit 0', allPass(run1));
  check('V19', 'its output holds only what its header allows: the check lines and masked links to this service, nothing on stderr, no token, key, session or upload reference', keepsRules(run1));
  check('V19', 'check 13 stored a fake key for the smoke user, who had none; checks 15 and 17 left one job each, and checks 14 and 16 none', (await keyRows()) === 1 && same(rows1, ['smoke-video-6701-1-frame: fake completed', 'smoke-video-6701-1-after: fake submitted']));
  check('V19', 'check 17 waited its real 6 seconds', waited >= 6000);

  // As between two live runs: the last job of the first run holds the user's one slot for 5 seconds.
  await sleep(5_200);
  did('a re-run 5 seconds later: the same SMOKE_RUN_ID, SMOKE_RUN_ATTEMPT=2');
  const run2 = await runSmoke({ ...env, SMOKE_RUN_ATTEMPT: '2' }, { killAfterMs: 60_000 });
  showSmoke(run2);
  const rows2 = (await jobsOf(db)).map((r) => r.request_id);
  saw(`video_jobs: ${rows2.join(', ')}`);
  check('V19', 'the re-run passes too, under request IDs of its own, with the same output rules', allPass(run2) && keepsRules(run2) && same(rows2.slice(2), ['smoke-video-6701-2-frame', 'smoke-video-6701-2-after']));

  const { SMOKE_RUN_ATTEMPT: _attempt, ...withoutAttempt } = env;
  const before = requests.length;
  did('the same without SMOKE_RUN_ATTEMPT');
  const run3 = await runSmoke(withoutAttempt, { killAfterMs: 60_000 });
  showSmoke(run3);
  saw(`requests that reached the service: ${requests.length - before}`);
  check('V19', 'without SMOKE_RUN_ATTEMPT the script refuses to start: exit 2, no request sent', run3.code === 2 && run3.stdout === 'smoke: refused: bad-run-attempt\n' && requests.length === before);
}

// ---------------------------------------------------------------- V21: the deploy's run summary
function runDeployScript(env) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['scripts/northflank-deploy.mjs', 'summary'], { cwd: ROOT, env: { PATH: process.env.PATH, ...env } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    const timer = setTimeout(() => child.kill(), 30_000);
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

async function walkV21() {
  say("== V21: a full deploy run's summary lists checks 1 to 17, and a failing one shows as failed");
  if (smokeOutput === null) throw new Error("V19 left no smoke output");
  const dir = mkdtempSync(join(tmpdir(), 'pw67-summary-'));
  try {
    const deployOutput = join(dir, 'deploy-output.txt');
    writeFileSync(deployOutput, `northflank-deploy: previous digest: sha256:${'a'.repeat(64)}\nnorthflank-deploy: new digest: sha256:${'b'.repeat(64)}\n`);
    const summaryOf = async (name, text, exit, checks = 'full') => {
      const smokeFile = join(dir, `${name}.txt`);
      const summaryFile = join(dir, `${name}.md`);
      writeFileSync(smokeFile, text);
      const run = await runDeployScript({
        SUMMARY_MODE: 'deploy',
        SUMMARY_VERSION: 'v1.0.0',
        SUMMARY_STARTED_AT: '2026-03-01T12:00:00Z',
        SUMMARY_DEPLOY_OUTPUT: deployOutput,
        SUMMARY_CHECKS: checks,
        SUMMARY_SMOKE_EXIT: String(exit),
        SUMMARY_SMOKE_OUTPUT: smokeFile,
        GITHUB_STEP_SUMMARY: summaryFile,
      });
      const markdown = readFileSync(summaryFile, 'utf8');
      const rows = [...markdown.matchAll(/^\| (\d+) \| (\S+) \| (\S+) \|$/gm)].map((m) => [Number(m[1]), m[2], m[3]]);
      return { ...run, markdown, rows, last: (run.stdout + run.stderr).trimEnd().split('\n').at(-1) };
    };
    const show = (result) => {
      saw(`exit ${result.code}; its last line: ${result.last}; the summary file:`);
      for (const line of result.markdown.trimEnd().split('\n')) more(line);
    };
    did("ran `node scripts/northflank-deploy.mjs summary` from the repository root, as the workflow's Summary step does, on two synthetic digest lines and the stdout V19's first run just printed; the summary goes to a temporary file (this mode calls no network)");
    const passed = await summaryOf('passed', smokeOutput.stdout, smokeOutput.code);
    show(passed);
    check('V21', 'the summary has 17 rows, checks 1 to 17 by name, each pass, and the script passes', same(passed.rows, checkNames.map((name, i) => [i + 1, name, 'pass'])) && passed.code === 0 && passed.last === 'northflank-deploy: summary passed');

    did('the same lines with check 15 failing, the end line `smoke: failed` and exit 1');
    const broken = smokeOutput.stdout.replace('smoke: check 15 generate-with-frame: pass', 'smoke: check 15 generate-with-frame: fail').replace('smoke: passed', 'smoke: failed');
    const failed = await summaryOf('failed', broken, 1);
    show(failed);
    check('V21', 'still 17 rows: row 15 is fail, the others pass, and the script fails on the smoke checks', same(failed.rows, checkNames.map((name, i) => [i + 1, name, i === 14 ? 'fail' : 'pass'])) && failed.code === 1 && failed.last === 'northflank-deploy: failed: summary (smoke)');

    did('checks: basic, on the first three lines');
    const three = `${checkNames.slice(0, 3).map((name, i) => `smoke: check ${i + 1} ${name}: pass`).join('\n')}\nsmoke: passed\n`;
    const basic = await summaryOf('basic', three, 0, 'basic');
    saw(`exit ${basic.code}; its last line: ${basic.last}; rows: ${basic.rows.length}`);
    check('V21', 'a basic run still counts 3 checks', basic.rows.length === 3 && basic.code === 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------- the runbook text of V20
async function walkRunbook() {
  say("== runbook: the text V20's live check follows, in docs/DEPLOY.md (V20 itself is proven in Release)");
  const runbook = readFileSync(join(ROOT, 'docs/DEPLOY.md'), 'utf8');
  const spec = readFileSync(join(ROOT, 'docs/specs/v1-video-submissions/spec.md'), 'utf8');
  const section = /### The users, the smoke token, the phone check and the spend\n([\s\S]*?)\n##+ /.exec(runbook)?.[1] ?? '';
  const [, oldSentence, newSentence] = /the sentence "(The smoke user [^"]+)" is replaced by "(The smoke user [^"]+)"/.exec(spec) ?? [];
  const sentences = section.match(/The smoke user needs [^.]*\./g) ?? [];
  saw(`the runbook's sentence on the smoke user's key: ${sentences.join(' | ')}`);
  saw(`the spec's: ${newSentence}`);
  check('runbook', "the runbook holds the spec's sentence, once, and the replaced one nowhere", newSentence !== undefined && same(sentences, [newSentence]) && !runbook.includes(oldSentence));
  const steps = (/\*\*The phone check \(L7\),\*\*[^\n]*\n([\s\S]*?)\n\n/.exec(section)?.[1] ?? '').split('\n').map((line) => line.trim());
  saw(`the phone check's steps, in order:`);
  for (const step of steps) more(step);
  const uploadStep = steps.findIndex((step) => step.includes('upload link') && step.includes('inspect_upload'));
  const [key, accepted, retried] = steps.slice(uploadStep + 1);
  check('runbook', 'right after the upload: store a fake-format key through the settings link, never a real one', uploadStep >= 0 && /fake-format key \(`sk-or-v1-` and 16 letters or digits, never a real key\)/.test(key ?? '') && /settings link/.test(key));
  check('runbook', 'then generate_video with a duration and a resolution from list_video_models, accepted', /`generate_video` with a short prompt, a duration and a resolution from `list_video_models`, and see it accepted/.test(accepted ?? ''));
  check('runbook', 'then the same request_id again, and the same job returned', /again with the same `request_id`/.test(retried ?? '') && /see the same job returned/.test(retried));
}

// ------------------------------------------------------------------ the run
const SECTIONS = { V1: walkV1, V4: walkV4, V15: walkV15, V17: walkV17, V18: walkV18, V19: walkV19, V21: walkV21, runbook: walkRunbook };

let failedRun = false;
try {
  say('Proof Walk, Milestone 3 of v1-video-submissions (TASK-67, Image requests, the real provider, and the live checks).');
  say('The real service, built by createService, on the disposable PostgreSQL at ' + new URL(ADMIN_URL).host + ', one database of its own per criterion; the S3');
  say('double; synthetic users, tokens, keys and images; the clock handed to the service, shown as +seconds from its start (V19: the real clock).');
  say('No OpenRouter, Northflank or outside call: the real client gets a fetch of the walk\'s own. Lines marked `seam:` say where the walk uses a seam.');
  say();
  for (const [criterion, section] of Object.entries(SECTIONS)) {
    await guard(criterion, section);
    verdict(criterion);
  }
} catch (error) {
  failedRun = true;
  say(`the walk stopped: ${error instanceof Error ? error.message : 'an error'}`);
} finally {
  await closeAll().catch(() => undefined);
  await dropAll();
}
const [leftover] = (await adminRun([`select count(*)::int as n from pg_database where datname like 'pw67\\_%'`]))[0].rows;
const text = printed.join('\n');
const logs = logLines.join('');
// A service log may hold a local path (an error's stack, for the operator); it must hold no credential.
const leaked = [...secrets]
  .filter(([value, kind]) => value && (text.includes(value) || (kind !== 'the local path' && logs.includes(value))))
  .map(([value, kind]) => `${kind} (in ${text.includes(value) ? 'this output' : 'a service log'})`);
// What the smoke script made itself, the walk never saw: found by its form.
const credentialForm = /sk-or-v1-[A-Za-z0-9]{8}|\bmm[a-z]{2,3}_[A-Za-z0-9_-]{16}/;
if (credentialForm.test(text)) leaked.push('a value in the form of a credential (in this output)');
if (credentialForm.test(logs)) leaked.push('a value in the form of a credential (in a service log)');
say('== Summary');
for (const criterion of Object.keys(SECTIONS)) {
  const mine = results.filter((r) => r.criterion === criterion);
  say(`  ${criterion}: ${mine.length > 0 && mine.every((r) => r.ok) ? 'PASS' : 'FAIL'}`);
}
say(`  databases left behind: ${leftover.n}; calls of the global fetch to a host other than 127.0.0.1: ${blockedHosts.length === 0 ? 'none' : `REFUSED: ${blockedHosts.length}`}`);
say(`  a key, token, grant, session, reference or password in this output or the service logs, or a local path in this output: ${leaked.length === 0 ? 'none' : `FOUND: ${[...new Set(leaked)].join(', ')}`}`);
const ok = !failedRun && results.length > 0 && results.every((r) => r.ok) && leftover.n === 0 && blockedHosts.length === 0 && leaked.length === 0;
say(ok ? '  All proofs PASS.' : '  A proof FAILED.');
process.exitCode = ok ? 0 : 1;
