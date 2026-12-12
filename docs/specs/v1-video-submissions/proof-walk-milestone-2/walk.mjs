// The Proof Walk of Milestone 2 of v1-video-submissions (TASK-66, "Fake text video jobs, admitted safely"). It uses
// the real feature once for each acceptance criterion of the Milestone (V2, V3, V5 to V14, V16, V22 of the spec's
// section 5) and prints, per criterion, what it did, what it saw and PASS or FAIL. Run it from the repository root:
//
//   TEST_DATABASE_URL=postgres://<superuser>:<password>@<host>:<port>/<database> \
//     node docs/specs/v1-video-submissions/proof-walk-milestone-2/walk.mjs \
//     > docs/specs/v1-video-submissions/proof-walk-milestone-2/output.txt
//
// It exits 0 only when every proof passes. It needs:
// - Node 26 (the `engines` of shared/) and `pnpm install` in shared/. It imports the service's TypeScript sources
//   from shared/src with Node's own type stripping, as `node src/main.ts` runs them, so no build is needed; it loads
//   `pg` from shared/, and the MCP client from shared/tests/support/mcp.ts, as the integration tests do;
// - TEST_DATABASE_URL: a disposable PostgreSQL 18 whose user may create roles and databases. The walk creates its
//   own databases (one for each criterion, two for V13) and, for V22, two roles, all named `pw66_<...>`, and drops
//   them before it ends.
//
// What is real: the service as `createService` builds it (or, where the fake must answer otherwise, the same wiring
// with the fake handed in: see `composedApp`), the real migrations, the real Hono app, its admin route that creates
// the users, its settings pages through which each user sets, replaces and clears an OpenRouter key, and its MCP
// endpoint, reached by a real MCP client signed in with the user's token, which calls `generate_video`. V3 starts the
// real entry, `node src/main.ts`, on 127.0.0.1; V22 runs the real migration entry, `node src/db/migrate.ts`.
// What is synthetic: the users, their tokens, their OpenRouter keys (`sk-or-v1-` and letters and digits, which only
// the fake accepts), the secrets, and the clock: each service is given a clock the walk moves (createService's `now`),
// so "5 seconds later" takes no time; only V3's entry runs on the real clock, so its times differ from run to run. The
// provider is always the fake (shared/src/openrouter/fake.ts). Where a
// criterion needs what a user cannot do from outside, the walk uses the service's own seams and says which. It never
// calls OpenRouter, Northflank or any outside service, sends nothing beyond 127.0.0.1, and prints no key, token,
// password or local path (connection strings are never printed).
//
// Each proof was shown able to fail: able-to-fail.txt beside this file lists each break made in a scratch copy of
// the repository, and the criteria this walk marked FAIL there.
import { spawn } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer as createTcpServer } from 'node:net';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const SHARED = join(ROOT, 'shared');
const pg = createRequire(join(SHARED, 'package.json'))('pg');
const ADMIN_URL = process.env.TEST_DATABASE_URL;
if (!ADMIN_URL) {
  console.error('TEST_DATABASE_URL is not set: see the header of this file.');
  process.exit(2);
}
const load = (file) => import(pathToFileURL(join(SHARED, file)).href);

const { loadConfig } = await load('src/config.ts');
const { connectDatabase, runMigrations, createReadinessCheck, expectedMigrationCount } = await load('src/db/client.ts');
const { createService } = await load('src/service.ts');
const { createApp } = await load('src/app.ts');
const { createLogger } = await load('src/logger.ts');
const { createFakeOpenRouterClient, fakeVideoModels } = await load('src/openrouter/fake.ts');
const { createKeyStore } = await load('src/openrouter/key-store.ts');
const { createModelCatalog } = await load('src/openrouter/catalog-cache.ts');
const { selectModelPolicy } = await load('src/openrouter/provider.ts');
const { createUploadObjectStore } = await load('src/uploads/objects.ts');
const { createUploadService } = await load('src/uploads/service.ts');
const { createUserService } = await load('src/users/service.ts');
const { createSettingsAccess } = await load('src/auth/settings-access.ts');
const { hasActiveVideoJobs } = await load('src/videos/active-jobs.ts');
const { createFixtureJobService } = await load('src/videos/fixture-jobs.ts');
const { loadFixtureVideo } = await load('src/videos/fixture-video.ts');
const { createPlaybackSigner } = await load('src/videos/playback-links.ts');
const { createVideoJobService } = await load('src/videos/video-jobs.ts');
const { connectClient } = await load('tests/support/mcp.ts');

// ------------------------------------------------------------------ output and results
const printed = [];
const results = [];
const say = (line = '') => {
  printed.push(line);
  console.log(line);
};
const did = (text) => say(`  did:  ${text}`);
const saw = (text) => say(`  saw:  ${text}`);
const seam = (text) => say(`  seam: ${text}`);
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
const configFor = (databaseUrl, extra = {}) => loadConfig({ ...settingsEnv, DATABASE_URL: databaseUrl, ...extra });

/** A synthetic OpenRouter key: the fake accepts `sk-or-v1-` and 16 or more letters or digits. */
function syntheticKey() {
  const key = `sk-or-v1-pw66${hex(12)}`;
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
  const ms = new Date(value).getTime();
  if (Math.abs(ms - BASE) >= 10 * 86_400_000) return new Date(ms).toISOString();
  return `${ms < BASE ? '-' : '+'}${(Math.abs(ms - BASE) / 1000).toFixed(3)}s`;
};

// ------------------------------------------------------------------ databases and roles
const createdDatabases = [];
const createdRoles = [];
async function adminRun(database, statements) {
  const url = new URL(ADMIN_URL);
  if (database !== null) url.pathname = `/${database}`;
  const client = new pg.Client({ connectionString: url.toString() });
  await client.connect();
  try {
    const out = [];
    for (const [text, values] of statements) out.push(await client.query(text, values));
    return out;
  } finally {
    await client.end();
  }
}
const ident = (name) => pg.escapeIdentifier(name);
const connectionFor = (databaseUrl, poolMax) => ({
  nodeEnv: 'test',
  databaseUrl,
  databasePoolMax: poolMax,
  databaseAllowPlaintext: false,
  databaseCaCert: null,
});

/** A database of the walk's own, migrated with the real migrations, and a handle on it as TEST_DATABASE_URL's user. */
async function walkDatabase(tag, poolMax = 5) {
  const name = `pw66_${tag}_${hex(5)}`;
  await adminRun(null, [[`create database ${ident(name)}`]]);
  createdDatabases.push(name);
  const url = new URL(ADMIN_URL);
  url.pathname = `/${name}`;
  const handle = connectDatabase(connectionFor(url.toString(), poolMax));
  // Closed at the end of its section, before the database is dropped.
  openHandles.push(handle);
  await runMigrations(handle.db);
  return { name, url: url.toString(), handle, query: async (text, values) => (await handle.pool.query(text, values)).rows };
}

async function dropAll() {
  for (const name of createdDatabases.splice(0)) await adminRun(null, [[`drop database if exists ${ident(name)} with (force)`]]);
  for (const role of createdRoles.splice(0)) await adminRun(null, [[`drop role if exists ${ident(role)}`]]);
}

// ------------------------------------------------------------------ the services
const openApps = [];
const openHandles = [];

/** The service as production builds it: `createService`, with the walk's clock and a memory logger. */
async function serviceApp(db, { config = configFor(db.url), now, handle = db.handle } = {}) {
  const built = await createService(config, { logger: memoryLogger(), database: handle, now });
  openApps.push(built.app);
  return { app: built.app, fake: null };
}

/**
 * createService's wiring, line for line (shared/src/service.ts), with the one thing it cannot be given: the fake
 * OpenRouter client, so the walk can count what the fake received and set its test-only answer
 * (`createFakeOpenRouterClient({ submitVideo })`). `models` replaces the model catalog; `jobHooks` are the job
 * service's test-only hooks. Production passes neither.
 */
async function composedApp(db, { config = configFor(db.url), now, submitVideo, models, jobHooks } = {}) {
  const logger = memoryLogger();
  const fake = createFakeOpenRouterClient(submitVideo === undefined ? {} : { submitVideo });
  const store = createUploadObjectStore(config);
  const uploads = createUploadService(db.handle.db, store, {
    now,
    unclaimedTtlMs: config.uploadUnclaimedTtlMs,
    tempByteLimit: config.uploadTempByteLimit,
  });
  const keyStore = createKeyStore(db.handle.db, {
    encryptionSecret: config.openrouterKeyEncryptionSecret,
    hasActiveJobs: hasActiveVideoJobs(now),
  });
  const videoJobs = createVideoJobService(db.handle.db, {
    config,
    openRouter: fake,
    keyStore,
    uploads,
    now,
    ...(jobHooks === undefined ? {} : { hooks: jobHooks }),
  });
  const modelCatalog =
    models === undefined
      ? createModelCatalog({
          client: fake,
          ttlMs: config.modelCatalogTtlSeconds * 1000,
          maxStaleMs: config.modelCatalogMaxStaleSeconds * 1000,
          logger,
          now: () => now().getTime(),
        })
      : { models: async () => models };
  const app = createApp({
    config,
    logger,
    checkReadiness: createReadinessCheck(db.handle.db, await expectedMigrationCount()),
    users: createUserService(db.handle.db),
    fixtureJobs: createFixtureJobService(db.handle.db),
    keyStore,
    settingsAccess: createSettingsAccess(db.handle.db),
    openRouter: fake,
    uploads,
    uploadStorage: store.kind,
    playbackSigner: createPlaybackSigner(config.playbackSigningSecret),
    fixtureVideo: await loadFixtureVideo(),
    videoJobs,
    modelCatalog,
    modelPolicy: selectModelPolicy(config),
  });
  openApps.push(app);
  return { app, fake, videoJobs, keyStore };
}

async function closeApps() {
  for (const app of openApps.splice(0)) await app.closeMcp();
  for (const handle of openHandles.splice(0)) await handle.close();
}

// ------------------------------------------------------------------ a user's side: HTTP, settings pages, MCP
/** Requests to an app in this process, at the public origin. */
const inProcess = (app) => ({ send: (path, init = {}) => app.fetch(new Request(`${ORIGIN}${path}`, init)), mcp: app });
/** Requests over 127.0.0.1 to a service listening on `port`. */
function overNetwork(port) {
  const base = `http://127.0.0.1:${port}`;
  return { send: (path, init = {}) => fetch(`${base}${path}`, { ...init, redirect: 'manual' }), mcp: new URL('/mcp', base) };
}

const names = new Map();
/** A user made through the admin route; with a key stored through the settings pages unless `withKey` is false. */
async function newUser(target, name, { withKey = true } = {}) {
  const response = await target.send('/admin/users', {
    method: 'POST',
    headers: { authorization: `Bearer ${settingsEnv.ADMIN_BEARER_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ label: `pw66 ${name}` }),
  });
  const body = await response.json();
  if (response.status !== 201) throw new Error(`the admin route answered ${response.status} for user ${name}`);
  secret(body.token, 'a user token');
  const user = { name, id: body.user.id, token: body.token, key: null };
  names.set(user.id, name);
  if (withKey) {
    user.key = syntheticKey();
    const outcome = await settingsChange(target, user, 'set', user.key);
    if (outcome.status !== 200) throw new Error(`storing ${name}'s key answered ${outcome.shown}`);
  }
  return user;
}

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

/** generate_video as `user`, with the call and the reply printed as sent and received. */
async function generate(target, user, args, { quiet = false } = {}) {
  const reply = await callTool(target, user, 'generate_video', args);
  if (!quiet) {
    say(`  call: ${user.name} generate_video ${oneLine(args)}`);
    say(`  reply${reply.isError ? ' (error)' : ''}: ${reply.text}`);
  }
  return reply;
}

const settingsCookie = '__Host-mmcp_settings';
const hiddenField = (body, name) => new RegExp(`<input type="hidden" name="${name}" value="([^"]*)">`).exec(body)?.[1];
function browserPost(fields, session) {
  return {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      origin: ORIGIN,
      ...(session ? { cookie: `${settingsCookie}=${session}` } : {}),
    },
    body: new URLSearchParams(fields).toString(),
  };
}

/**
 * A key change as the user makes it: the MCP tool `<action>_openrouter_key` gives a settings link; the walk confirms
 * it (POST /settings/open), loads the action form and submits it, as a browser does. Returns the final page's status
 * and its heading and notice, as `shown`.
 */
async function settingsChange(target, user, action, key) {
  const link = new URL((await callTool(target, user, `${action}_openrouter_key`, {})).json.settings_url);
  const grant = link.searchParams.get('grant');
  const linkAction = link.searchParams.get('action');
  secret(grant, 'a settings grant');
  const opened = await target.send('/settings/open', browserPost({ grant, action: linkAction }));
  const session = new RegExp(`^${settingsCookie}=([^;]+);`).exec(opened.headers.get('set-cookie') ?? '')?.[1];
  if (!session) throw new Error(`the settings link gave no session (${opened.status})`);
  secret(session, 'a settings session');
  const form = await (await target.send(`/settings?action=${linkAction}`, { headers: { cookie: `${settingsCookie}=${session}` } })).text();
  const revision = hiddenField(form, 'revision');
  const csrf = hiddenField(form, 'csrf');
  secret(csrf, 'a CSRF token');
  const fields = linkAction === 'clear' ? { revision, csrf } : { revision, csrf, key };
  const done = await target.send(`/settings?action=${linkAction}`, browserPost(fields, session));
  const page = await done.text();
  const heading = /<h1>([^<]*)<\/h1>/.exec(page)?.[1] ?? '';
  const notice = /<strong>([^<]*)<\/strong>/.exec(page)?.[1];
  return { status: done.status, action: linkAction, shown: `${done.status} "${heading}"${notice ? `, "${notice}"` : ''}` };
}

// ------------------------------------------------------------------ what the database holds
async function jobRows(db) {
  return db.query(
    `select user_id, request_id, provider, status, rejection, key_revision, created_at, submitted_at, finished_at, provider_job_id
     from video_jobs order by created_at, request_id`,
  );
}
const providerJob = (value) => (value === null ? '-' : /^fixture-job-[0-9a-f-]{36}$/.test(value) ? 'fixture-job-<uuid>' : value);
function rowLine(row) {
  return `${names.get(row.user_id) ?? 'unknown user'} ${row.request_id}: ${row.provider} ${row.status}${row.rejection ? ` (${row.rejection})` : ''}, created ${when(row.created_at)}, submitted ${when(row.submitted_at)}, finished ${when(row.finished_at)}, provider job ${providerJob(row.provider_job_id)}`;
}
/**
 * Prints the rows, or with `counted` (where a race picks the users and the request IDs) only how many there are of
 * each kind, each request ID shown as `counted` names it.
 */
async function showRows(db, label, { counted } = {}) {
  const rows = await jobRows(db);
  saw(`video_jobs ${label}: ${rows.length === 0 ? 'no rows' : `${rows.length} row${rows.length === 1 ? '' : 's'}`}`);
  if (!counted) {
    for (const row of rows) say(`          ${rowLine(row)}`);
    return rows;
  }
  const kinds = new Map();
  for (const row of rows) {
    const kind = `${counted(row.request_id)}: ${row.provider} ${row.status}, created ${when(row.created_at)}, finished ${when(row.finished_at)}`;
    kinds.set(kind, [...(kinds.get(kind) ?? []), row.user_id]);
  }
  for (const [kind, owners] of kinds) {
    const users = new Set(owners).size;
    say(`          ${owners.length} x ${kind} (${users} user${users === 1 ? '' : 's'})`);
  }
  return rows;
}
const statusOf = (rows, requestId, userName) =>
  rows.filter((r) => r.request_id === requestId && (userName === undefined || names.get(r.user_id) === userName)).map((r) => r.status);
const submissions = (...fakes) => fakes.reduce((sum, fake) => sum + fake.submissions.length, 0);

// ------------------------------------------------------------------ a barrier for forced interleavings
/**
 * Holds every call that reaches the hook (`arrive`) until `arrived + waiting >= parties`, where `waiting` counts the
 * sessions of `db` that wait on a lock (pg_stat_activity), or until `released()` says so. It records the most
 * sessions it saw waiting, and opens anyway after 10 seconds (recorded as `timedOut`), so a broken interleaving fails
 * a check instead of hanging.
 */
async function lockBarrier(db, parties, released = () => false) {
  const client = new pg.Client({ connectionString: db.url });
  await client.connect();
  const state = { arrived: 0, open: false, timedOut: false, maxWaiting: 0 };
  let release;
  const gate = new Promise((done) => (release = done));
  const started = Date.now();
  const poller = (async () => {
    while (!state.open) {
      const result = await client.query(
        `select count(*)::int as waiting from pg_stat_activity where datname = $1 and pid <> pg_backend_pid() and wait_event_type = 'Lock'`,
        [db.name],
      );
      const waiting = result.rows[0].waiting;
      state.maxWaiting = Math.max(state.maxWaiting, waiting);
      if (state.arrived + waiting >= parties || (state.arrived > 0 && released())) break;
      if (Date.now() - started > 10_000) {
        state.timedOut = true;
        break;
      }
      await sleep(15);
    }
    state.open = true;
    release();
  })();
  return {
    state,
    arrive: async () => {
      state.arrived += 1;
      if (!state.open) await gate;
    },
    async waitForArrivals(count) {
      const begun = Date.now();
      while (state.arrived < count && Date.now() - begun < 10_000) await sleep(10);
    },
    async close() {
      await poller;
      await client.end();
    },
  };
}
const outcomeText = (settled) =>
  settled.status === 'fulfilled'
    ? `${settled.value.outcome} (${settled.value.job.status})`
    : `refused: ${settled.reason?.message ?? String(settled.reason)}`;

// ------------------------------------------------------------------ the requests
const PROMPT = 'A red fox crossing a snowy field at dawn';
/** A complete text request for the fixture text model: 5 seconds, 720p, 16:9, no audio field. */
const textArgs = (requestId, extra = {}) => ({
  request_id: requestId,
  prompt: PROMPT,
  model: 'fixture/text-video',
  duration: 5,
  resolution: '720p',
  aspect_ratio: '16:9',
  ...extra,
});
/** The reservation `generate_video` makes for `textArgs`, for the sections that call the job service itself. */
const textReservation = (userId, requestId) => ({
  userId,
  requestId,
  input: { prompt: PROMPT, model: 'fixture/text-video', duration: 5, resolution: '720p', aspectRatio: '16:9' },
  model: 'fixture/text-video',
  settings: { mode: 'text', frameImages: [], referenceImages: 0, duration: 5, resolution: '720p', aspectRatio: '16:9', generateAudio: false },
});

const refusals = {
  perUser: (n) => `At capacity: your limit of active video jobs (${n}) is reached. Nothing was reserved.`,
  total: (n) => `At capacity: the service's limit of active video jobs (${n}) is reached. Nothing was reserved.`,
  noKey: 'Set your OpenRouter key first. Nothing was reserved. Nothing was submitted.',
  conflict: 'Request ID already has different inputs. Nothing was reserved or submitted.',
  unavailable: 'Media service unavailable',
};
const meanings = {
  submitted: 'Accepted. This is a fixture job: it completes 5 seconds after acceptance and makes no video.',
  completed: 'The fixture job finished. It made no video, and its slot is free.',
  reserved:
    'The request may or may not have reached the provider. It will not be sent again, and it holds a generation slot. This fixture job ends as rejected (interrupted) 60 seconds after it was reserved.',
  submitUnknown: 'The provider may have accepted the request. It will not be sent again, and it holds a generation slot.',
  interrupted: 'The service stopped before this job was submitted. It was not accepted as a job. Its slot is free. To try again, use a new request ID.',
};
const audioNote = 'Audio was not requested, but a silent result is not guaranteed.';
const isRefusal = (reply, text) => reply.isError && reply.text === text;
const isJob = (reply, status) => !reply.isError && reply.json?.status === status;

// ------------------------------------------------------------------ the walk
async function guard(criterion, body) {
  try {
    await body();
  } catch (error) {
    say(`  FAIL  the section stopped: ${error instanceof Error ? error.message : 'an error'}`);
    results.push({ criterion, ok: false });
  } finally {
    await closeApps();
  }
}

// ---------------------------------------------------------------- V2: the limits under forced concurrency
async function walkV2() {
  say('== V2: one per user and five in total hold under forced concurrency');
  const db = await walkDatabase('v2', 20);
  const clock = makeClock();
  const config = configFor(db.url);
  const front = await composedApp(db, { config, now: clock.now });
  const target = inProcess(front.app);
  const users = [];
  for (let index = 1; index <= 10; index++) users.push(await newUser(target, `user${String(index).padStart(2, '0')}`));
  did(`made 10 users through the admin route, each with a synthetic key stored through the settings pages; limits at their defaults (per user ${config.generationLimitPerUser}, total ${config.generationLimitTotal})`);
  seam('the job service built as the service builds it, with its test-only hook `afterCount`: the first reservation to pass its count is held there until');
  seam('every other one has passed its own count or is seen waiting on a lock (pg_stat_activity); the 10 calls to `start` (reserve, read the key, submit once)');
  seam('are made at once, each with the reservation generate_video makes for the same text request');
  await showRows(db, 'before');
  // Which users and which of one user's request IDs win is the race's: the rows are shown as counts.
  const racy = { counted: (id) => (/^v2-[abc]$/.test(id) ? 'one of v2-a, v2-b, v2-c' : id) };
  const fake = createFakeOpenRouterClient();
  const run = async (reservations) => {
    const barrier = await lockBarrier(db, reservations.length);
    const keyStore = createKeyStore(db.handle.db, { encryptionSecret: config.openrouterKeyEncryptionSecret, hasActiveJobs: hasActiveVideoJobs(clock.now) });
    const jobs = createVideoJobService(db.handle.db, {
      config,
      openRouter: fake,
      keyStore,
      uploads: createUploadService(db.handle.db, createUploadObjectStore(config), { now: clock.now }),
      now: clock.now,
      hooks: { afterCount: barrier.arrive },
    });
    const settled = await Promise.allSettled(reservations.map((r) => jobs.start(r)));
    await barrier.close();
    return { settled, barrier: barrier.state };
  };
  const ten = await run(users.map((u) => textReservation(u.id, 'v2-together')));
  const tally = (settled) => {
    const counts = new Map();
    for (const s of settled) counts.set(outcomeText(s), (counts.get(outcomeText(s)) ?? 0) + 1);
    return [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([text, n]) => `${n} x ${text}`).join('; ');
  };
  saw(`10 users at once: ${tally(ten.settled)}`);
  saw(`the barrier: ${ten.barrier.arrived} reached the hook (a call refused by its count never does), a session seen waiting on a lock: ${ten.barrier.maxWaiting >= 1 ? 'yes' : 'no'}, opened ${ten.barrier.timedOut ? 'by its 10 s timeout' : 'by the count'}`);
  const tenRows = await showRows(db, 'after the 10', racy);
  saw(`submissions the fake received: ${fake.submissions.length}`);
  const created = ten.settled.filter((s) => s.status === 'fulfilled' && s.value.outcome === 'created');
  const refused = ten.settled.filter((s) => s.status === 'rejected');
  check('V2', 'of 10 concurrent requests by 10 users exactly 5 are accepted (submitted), and 5 refused naming the total limit (5)', created.length === 5 && created.every((s) => s.value.job.status === 'submitted') && refused.length === 5 && refused.every((s) => s.reason?.message === refusals.total(5)));
  check('V2', 'exactly 5 rows and 5 submissions', tenRows.length === 5 && fake.submissions.length === 5);
  check('V2', 'the others were held on a lock while the first was past its count, and no deadlock (40P01)', !ten.barrier.timedOut && ten.barrier.maxWaiting >= 1 && ten.settled.every((s) => s.status === 'fulfilled' || s.reason?.cause?.code !== '40P01'));
  const eleventh = await newUser(target, 'user11');
  did('an eleventh user calls generate_video through MCP while the 5 are active');
  const r11 = await generate(target, eleventh, textArgs('v2-eleventh'));
  check('V2', "the eleventh user's request is refused naming the service's limit (5), and stores nothing", isRefusal(r11, refusals.total(5)) && (await jobRows(db)).length === 5);
  clock.set(5);
  did('the clock moved to +5 s; the eleventh user sends the same request again (its refusal stored nothing): the 5 fixture jobs end first');
  const r11again = await generate(target, eleventh, textArgs('v2-eleventh'));
  const rows5 = await showRows(db, 'at +5 s', racy);
  check('V2', 'the eleventh user is accepted once the 5 have ended', isJob(r11again, 'submitted') && rows5.filter((r) => r.status === 'completed').length === 5);
  // Nothing is left for the completer to end, so the 3 calls below meet only the reservation's own locks.
  const one = users[0];
  did(`${one.name} makes 3 requests at once (v2-a, v2-b, v2-c), held the same way`);
  const three = await run(['v2-a', 'v2-b', 'v2-c'].map((id) => textReservation(one.id, id)));
  saw(`3 requests of one user at once: ${tally(three.settled)}`);
  saw(`the barrier: ${three.barrier.arrived} reached the hook, a session seen waiting on a lock: ${three.barrier.maxWaiting >= 1 ? 'yes' : 'no'}, opened ${three.barrier.timedOut ? 'by its 10 s timeout' : 'by the count'}`);
  const threeRows = await showRows(db, 'after the 3', racy);
  saw(`submissions: the hooked service's fake ${fake.submissions.length}, the MCP front's fake ${front.fake.submissions.length}`);
  const created3 = three.settled.filter((s) => s.status === 'fulfilled' && s.value.outcome === 'created');
  const refused3 = three.settled.filter((s) => s.status === 'rejected');
  check('V2', `of 3 concurrent requests by one user exactly 1 is accepted, 2 refused naming the per-user limit (1)`, created3.length === 1 && refused3.length === 2 && refused3.every((s) => s.reason?.message === refusals.perUser(1)));
  check('V2', 'one new row and one more submission; the others waited on a lock, no deadlock', threeRows.filter((r) => r.user_id === one.id).length === 2 && fake.submissions.length === 6 && threeRows.length === 7 && !three.barrier.timedOut && three.barrier.maxWaiting >= 1);
}

// ---------------------------------------------------------------- V3: the limits configurable and checked at start
function freePort() {
  return new Promise((done) => {
    const server = createTcpServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => done(port));
    });
  });
}
/** Starts `node src/main.ts` in shared/ with `env` only; resolves at its `listening` line or its exit. */
function startEntry(env) {
  const child = spawn(process.execPath, ['src/main.ts'], { cwd: SHARED, env: { PATH: process.env.PATH, ...env } });
  let stdout = '';
  let stderr = '';
  const exited = new Promise((done) => child.on('close', (code) => done(code)));
  const ready = new Promise((done) => {
    const timer = setTimeout(() => done('timeout'), 20_000);
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      if (/"msg":"listening"/.test(stdout)) {
        clearTimeout(timer);
        done('listening');
      }
    });
    child.stderr.on('data', (chunk) => (stderr += chunk));
    exited.then(() => {
      clearTimeout(timer);
      done('exited');
    });
  });
  return { child, ready, exited, output: () => ({ stdout, stderr }) };
}
const configMessage = (text) => /Invalid configuration \((?:[A-Z_]+: [a-z_]+(?:; )?)+\)/.exec(text)?.[0] ?? null;

async function walkV3() {
  say('== V3: the limits are configurable and checked at start');
  const db = await walkDatabase('v3');
  const baseEnv = { ...settingsEnv, DATABASE_URL: db.url, HOST: '127.0.0.1' };
  const refusedStarts = [
    ['GENERATION_LIMIT_PER_USER=3, GENERATION_LIMIT_TOTAL=2 (per user above total)', { GENERATION_LIMIT_PER_USER: '3', GENERATION_LIMIT_TOTAL: '2' }, 'GENERATION_LIMIT_TOTAL'],
    ['GENERATION_LIMIT_PER_USER=6, total at its default 5', { GENERATION_LIMIT_PER_USER: '6' }, 'GENERATION_LIMIT_TOTAL'],
    ['GENERATION_LIMIT_PER_USER=0', { GENERATION_LIMIT_PER_USER: '0' }, 'GENERATION_LIMIT_PER_USER'],
    ['GENERATION_LIMIT_TOTAL=0', { GENERATION_LIMIT_TOTAL: '0' }, 'GENERATION_LIMIT_TOTAL'],
    ['GENERATION_LIMIT_TOTAL=many', { GENERATION_LIMIT_TOTAL: 'many' }, 'GENERATION_LIMIT_TOTAL'],
  ];
  for (const [label, limits, variable] of refusedStarts) {
    did(`started the real entry, \`node src/main.ts\`, with ${label}`);
    const entry = startEntry({ ...baseEnv, PORT: String(await freePort()), ...limits });
    const how = await entry.ready;
    if (how !== 'exited') entry.child.kill('SIGKILL');
    const code = await entry.exited;
    const { stdout, stderr } = entry.output();
    const message = configMessage(stdout + stderr);
    // The uncaught error ends in a stack, which holds local paths: only its message is shown.
    saw(`exit ${code}; it ${how === 'listening' ? 'LISTENED' : 'never listened'}; the error's message ${oneLine(message)}`);
    check('V3', `${label}: refused at start (exit 1, never listening), naming ${variable} and not the value`, how === 'exited' && code === 1 && message !== null && message.includes(variable) && !message.includes(limits[variable] ?? '\u0000'));
  }
  const port = await freePort();
  did('started the real entry with GENERATION_LIMIT_PER_USER=2 and GENERATION_LIMIT_TOTAL=3, on 127.0.0.1 (the real clock, the fake provider)');
  const entry = startEntry({ ...baseEnv, PORT: String(port), GENERATION_LIMIT_PER_USER: '2', GENERATION_LIMIT_TOTAL: '3' });
  const how = await entry.ready;
  const listening = entry.output().stdout.split('\n').filter((line) => line.includes('"msg":"listening"')).map((line) => JSON.parse(line));
  saw(`it ${how === 'listening' ? `logged listening, provider ${listening[0]?.provider}` : `did not listen (${how})`}`);
  check('V3', 'with limits 2 and 3 the entry starts and listens', how === 'listening' && listening[0]?.provider === 'fake');
  try {
    if (how !== 'listening') throw new Error('the entry did not start');
    const target = overNetwork(port);
    const [a, b, c] = [await newUser(target, 'alice'), await newUser(target, 'bob'), await newUser(target, 'carol')];
    did('made alice, bob and carol over HTTP, each with a key stored through the settings pages; then, within a second:');
    const a1 = await generate(target, a, textArgs('v3-a1'));
    const a2 = await generate(target, a, textArgs('v3-a2'));
    const a3 = await generate(target, a, textArgs('v3-a3'));
    const b1 = await generate(target, b, textArgs('v3-b1'));
    const c1 = await generate(target, c, textArgs('v3-c1'));
    const rows = await showRows(db, 'after');
    check('V3', "alice's first two requests are accepted: the per-user limit is 2, not the default 1", isJob(a1, 'submitted') && isJob(a2, 'submitted'));
    check('V3', "alice's third is refused naming her limit (2)", isRefusal(a3, refusals.perUser(2)));
    check('V3', "bob's first is accepted (3 active), carol's refused naming the service's limit (3)", isJob(b1, 'submitted') && isRefusal(c1, refusals.total(3)));
    check('V3', 'three rows, all submitted', rows.length === 3 && rows.every((r) => r.status === 'submitted'));
  } finally {
    entry.child.kill('SIGTERM');
    const code = await entry.exited;
    const lines = entry.output().stdout.split('\n').filter((line) => line.startsWith('{')).map((line) => JSON.parse(line));
    logLines.push(entry.output().stdout, entry.output().stderr);
    saw(`stopped it with SIGTERM: exit ${code}; its log: ${lines.map((l) => l.msg).filter((m, i, all) => all.indexOf(m) === i).join(', ')}`);
  }
}

// ---------------------------------------------------------------- V5: a retry never sends again, in every state
async function walkV5() {
  say('== V5: a retry never sends again, in every state, and returns that state\'s reply');
  const db = await walkDatabase('v5');
  const clock = makeClock();
  const config = configFor(db.url);
  seam("four copies of the service on one database (as replicas), each with a fake set by its test-only answer: accept, timeout, refuse with 429, throw");
  const accept = await composedApp(db, { config, now: clock.now });
  const timeout = await composedApp(db, { config, now: clock.now, submitVideo: { answer: 'timeout' } });
  const refuse = await composedApp(db, { config, now: clock.now, submitVideo: { answer: 'refuse', status: 429 } });
  const crash = await composedApp(db, { config, now: clock.now, submitVideo: { answer: 'throw', error: new Error('pw66 synthetic failure after the reservation') } });
  const fakes = [accept.fake, timeout.fake, refuse.fake, crash.fake];
  const t = inProcess(accept.app);
  const u = {};
  for (const name of ['completer', 'submitter', 'unknowner', 'rejectee', 'reservee']) u[name] = await newUser(t, name);
  did('made five users; each makes one request that ends in one state:');
  await generate(t, u.completer, textArgs('v5-completed'));
  clock.set(5);
  did('the clock moved to +5 s');
  await generate(t, u.submitter, textArgs('v5-submitted'));
  await generate(inProcess(timeout.app), u.unknowner, textArgs('v5-submit-unknown'));
  await generate(inProcess(refuse.app), u.rejectee, textArgs('v5-rejected'));
  await generate(inProcess(crash.app), u.reservee, textArgs('v5-reserved'));
  const before = await showRows(db, 'before the retries');
  const sentBefore = submissions(...fakes);
  saw(`submissions the fakes received: ${sentBefore} (accept ${accept.fake.submissions.length}, timeout ${timeout.fake.submissions.length}, refuse ${refuse.fake.submissions.length}, throw ${crash.fake.submissions.length})`);
  check('V5', 'one row in each state: completed, submitted, submit_unknown, rejected, reserved', ['completed', 'submitted', 'submit_unknown', 'rejected', 'reserved'].every((s) => before.filter((r) => r.status === s).length === 1));
  did('each user retries: the same request ID and inputs, through the copy whose fake accepts every request');
  const retries = {
    completed: await generate(t, u.completer, textArgs('v5-completed')),
    submitted: await generate(t, u.submitter, textArgs('v5-submitted')),
    submit_unknown: await generate(t, u.unknowner, textArgs('v5-submit-unknown')),
    rejected: await generate(t, u.rejectee, textArgs('v5-rejected')),
    reserved: await generate(t, u.reservee, textArgs('v5-reserved')),
  };
  const after = await showRows(db, 'after the retries');
  saw(`submissions the fakes received: ${submissions(...fakes)} (accept ${accept.fake.submissions.length})`);
  check('V5', 'no retry sent anything: the fakes received no new submission', submissions(...fakes) === sentBefore);
  check('V5', 'no row changed', JSON.stringify(after) === JSON.stringify(before));
  check('V5', 'each retry returns its job (its request ID and created_at)', Object.entries(retries).every(([status, reply]) => {
    const row = before.find((r) => r.status === status);
    return !reply.isError && reply.json.status === status && reply.json.request_id === row.request_id && reply.json.created_at === new Date(row.created_at).toISOString();
  }));
  check('V5', 'completed: the fixture job finished, made no video, its slot is free', retries.completed.json?.meaning === meanings.completed);
  check('V5', 'submitted: accepted, a fixture job that completes 5 seconds after acceptance and makes no video', retries.submitted.json?.meaning === meanings.submitted);
  check('V5', 'submit_unknown: may have been accepted, will not be sent again, holds the slot', retries.submit_unknown.json?.meaning === meanings.submitUnknown);
  check('V5', 'rejected (429): the provider did not accept it as a job, try later under a new request ID', retries.rejected.json?.rejection === '429' && /did not accept this request as a job \(HTTP 429\)\. Too many requests: wait before trying again\. Its slot is free\. To try again, use a new request ID\./.test(retries.rejected.json?.meaning ?? ''));
  check('V5', 'reserved: may or may not have reached the provider, will not be sent again, holds the slot, ends as interrupted after 60 s', retries.reserved.json?.meaning === meanings.reserved);
}

// ---------------------------------------------------------------- V6: a lost answer
async function walkV6() {
  say('== V6: a lost answer leaves submit_unknown, holding the slot, never resubmitted');
  const db = await walkDatabase('v6');
  const clock = makeClock();
  const config = configFor(db.url);
  seam("the fake's test-only answer `timeout` (an unknown outcome); a second copy of the service on the same database whose fake accepts");
  const lost = await composedApp(db, { config, now: clock.now, submitVideo: { answer: 'timeout' } });
  const accept = await composedApp(db, { config, now: clock.now });
  const t = inProcess(lost.app);
  const u = await newUser(t, 'dora');
  await showRows(db, 'before');
  const first = await generate(t, u, textArgs('v6-lost'));
  const rows1 = await showRows(db, 'after the request');
  saw(`submissions: the timing-out fake ${lost.fake.submissions.length}, the accepting fake ${accept.fake.submissions.length}`);
  check('V6', 'the job is submit_unknown, sent once; the reply says it may have been accepted, will not be sent again, holds the slot', isJob(first, 'submit_unknown') && first.json.meaning === meanings.submitUnknown && statusOf(rows1, 'v6-lost').join() === 'submit_unknown' && lost.fake.submissions.length === 1);
  did('a new request under another request ID, through the copy whose fake accepts');
  const second = await generate(inProcess(accept.app), u, textArgs('v6-second'));
  check('V6', 'it is refused at capacity: the lost job holds the slot', isRefusal(second, refusals.perUser(1)));
  did('the same request again, through the copy whose fake accepts');
  const retry = await generate(inProcess(accept.app), u, textArgs('v6-lost'));
  clock.set(3600);
  did('the clock moved to +1 hour; the retry and the new request again');
  const later = await generate(inProcess(accept.app), u, textArgs('v6-lost'));
  const laterNew = await generate(inProcess(accept.app), u, textArgs('v6-second'));
  const rows2 = await showRows(db, 'after');
  saw(`submissions: the timing-out fake ${lost.fake.submissions.length}, the accepting fake ${accept.fake.submissions.length}`);
  check('V6', 'the retries return submit_unknown and send nothing, an hour later too', isJob(retry, 'submit_unknown') && isJob(later, 'submit_unknown') && lost.fake.submissions.length === 1 && accept.fake.submissions.length === 0);
  check('V6', 'an hour later the job is still submit_unknown and still holds the slot', statusOf(rows2, 'v6-lost').join() === 'submit_unknown' && rows2.length === 1 && isRefusal(laterNew, refusals.perUser(1)));
}

// ---------------------------------------------------------------- V7: a provider refusal
async function walkV7() {
  say('== V7: a provider refusal leaves rejected, frees the slot, and says the provider did not accept it');
  const db = await walkDatabase('v7');
  const clock = makeClock();
  const config = configFor(db.url);
  seam("the fake's test-only answer `refuse` with 402; a second copy of the service on the same database whose fake accepts");
  const refuse = await composedApp(db, { config, now: clock.now, submitVideo: { answer: 'refuse', status: 402 } });
  const accept = await composedApp(db, { config, now: clock.now });
  const u = await newUser(inProcess(refuse.app), 'erin');
  await showRows(db, 'before');
  const first = await generate(inProcess(refuse.app), u, textArgs('v7-refused'));
  const rows1 = await showRows(db, 'after the request');
  check('V7', 'the job is rejected with 402, finished, sent once', isJob(first, 'rejected') && first.json.rejection === '402' && statusOf(rows1, 'v7-refused').join() === 'rejected' && rows1[0]?.rejection === '402' && rows1[0]?.finished_at !== null && refuse.fake.submissions.length === 1);
  check('V7', 'the reply says the provider did not accept it as a job, the credits or the in-flight budget, and that the slot is free', first.json?.meaning === "The provider did not accept this request as a job (HTTP 402). There are not enough credits, or OpenRouter's in-flight budget is used up. Its slot is free. To try again, use a new request ID.");
  did('a new request under another request ID, through the copy whose fake accepts; then the refused one again');
  const next = await generate(inProcess(accept.app), u, textArgs('v7-next'));
  const retry = await generate(inProcess(accept.app), u, textArgs('v7-refused'));
  const rows2 = await showRows(db, 'after');
  saw(`submissions: the refusing fake ${refuse.fake.submissions.length}, the accepting fake ${accept.fake.submissions.length}`);
  check('V7', 'the slot is free: the new request is accepted at once', isJob(next, 'submitted') && statusOf(rows2, 'v7-next').join() === 'submitted');
  check('V7', 'the refused request is not sent again: its retry returns it rejected, and the accepting fake received only the new request', isJob(retry, 'rejected') && refuse.fake.submissions.length === 1 && accept.fake.submissions.length === 1);
}

// ---------------------------------------------------------------- V8: a crash after the reservation
async function walkV8() {
  say('== V8: a crash after the reservation leaves reserved, active, never resubmitted');
  const db = await walkDatabase('v8');
  const clock = makeClock();
  const config = configFor(db.url);
  seam("the fake's test-only answer `throw` (an Error that is not a provider outcome, thrown after the reservation committed); a second copy whose fake accepts");
  const crash = await composedApp(db, { config, now: clock.now, submitVideo: { answer: 'throw', error: new Error('pw66 synthetic failure after the reservation') } });
  const accept = await composedApp(db, { config, now: clock.now });
  const u = await newUser(inProcess(crash.app), 'finn');
  await showRows(db, 'before');
  const logStart = logLines.length;
  const first = await generate(inProcess(crash.app), u, textArgs('v8-crash'));
  const failures = logLines.slice(logStart).map((line) => JSON.parse(line)).filter((l) => l.msg === 'tool failed');
  saw(`the service logged: ${failures.map((l) => oneLine({ level: l.level, msg: l.msg, tool: l.tool, 'err.message': l.err?.message })).join('; ')} (its stack left out)`);
  const rows1 = await showRows(db, 'after the request');
  check('V8', 'the caller gets the generic failure, and the job stays reserved; the fake was called once', isRefusal(first, refusals.unavailable) && statusOf(rows1, 'v8-crash').join() === 'reserved' && crash.fake.submissions.length === 1);
  did('the same request again and a new request, through the copy whose fake accepts');
  const retry = await generate(inProcess(accept.app), u, textArgs('v8-crash'));
  const other = await generate(inProcess(accept.app), u, textArgs('v8-other'));
  clock.set(59);
  did('the clock moved to +59 s; the same two again');
  const retry59 = await generate(inProcess(accept.app), u, textArgs('v8-crash'));
  const other59 = await generate(inProcess(accept.app), u, textArgs('v8-other'));
  const rows2 = await showRows(db, 'after');
  saw(`submissions: the throwing fake ${crash.fake.submissions.length}, the accepting fake ${accept.fake.submissions.length}`);
  check('V8', 'the retries return the reserved job with its meaning, and send nothing', isJob(retry, 'reserved') && isJob(retry59, 'reserved') && retry.json.meaning === meanings.reserved && crash.fake.submissions.length === 1 && accept.fake.submissions.length === 0);
  check('V8', 'the reserved job is active: a new request is refused at capacity, at once and at +59 s', isRefusal(other, refusals.perUser(1)) && isRefusal(other59, refusals.perUser(1)) && rows2.length === 1 && statusOf(rows2, 'v8-crash').join() === 'reserved');
  check('V8', 'the log names the tool and the failure only', failures.length === 1 && failures[0].tool === 'generate_video' && failures[0].err?.message === 'pw66 synthetic failure after the reservation');
}

// ---------------------------------------------------------------- V9: price options
async function walkV9() {
  say('== V9: missing duration or resolution reserves nothing and returns the options; a model with no resolutions is refused');
  const db = await walkDatabase('v9');
  const clock = makeClock();
  const noResolution = {
    id: 'fixture/no-resolution-video',
    name: 'Fixture: No Resolution Video',
    inputs: ['text'],
    frameRoles: [],
    durations: [4, 8],
    resolutions: null,
    aspectRatios: ['16:9'],
    sizes: null,
    audio: false,
  };
  seam('the model catalog handed to the service: the fake catalog and one more model whose entry declares no resolutions (the fake catalog has none)');
  const svc = await composedApp(db, { now: clock.now, models: [...fakeVideoModels, noResolution] });
  const t = inProcess(svc.app);
  const u = await newUser(t, 'gina');
  const noDuration = await generate(t, u, { request_id: 'v9-options', prompt: PROMPT, model: 'fixture/text-video' });
  const noRes = await generate(t, u, { request_id: 'v9-no-resolution', prompt: PROMPT, model: 'fixture/text-video', duration: 5 });
  const defaultModel = await generate(t, u, { request_id: 'v9-default', prompt: PROMPT });
  const nullModel = await generate(t, u, { request_id: 'v9-null', prompt: PROMPT, model: 'fixture/no-resolution-video', duration: 4 });
  const rows1 = await showRows(db, 'after the four');
  saw(`submissions the fake received: ${svc.fake.submissions.length}`);
  const optionsMeaning = 'Nothing was reserved or submitted. Choose a duration and a resolution from these options, then send the confirmed request under a new request ID.';
  check('V9', 'no duration: the options of fixture/text-video (durations 3, 5; resolutions 480p, 720p; aspect ratios 16:9, 9:16), missing duration and resolution, nothing reserved', isJob(noDuration, 'needs_confirmation') && oneLine(noDuration.json.durations) === '[3,5]' && oneLine(noDuration.json.resolutions) === '["480p","720p"]' && oneLine(noDuration.json.aspect_ratios) === '["16:9","9:16"]' && oneLine(noDuration.json.missing) === '["duration","resolution"]' && noDuration.json.meaning === optionsMeaning);
  check('V9', 'a duration but no resolution: the options, missing resolution only', isJob(noRes, 'needs_confirmation') && oneLine(noRes.json.missing) === '["resolution"]');
  check('V9', 'no model: the options of the default text model, marked as the default', isJob(defaultModel, 'needs_confirmation') && defaultModel.json.model === 'fixture/text-video' && defaultModel.json.default_model === true);
  check('V9', 'a model with no resolutions: refused with that reason and the models that take a 4 s text request and declare resolutions, not an options reply', isRefusal(nullModel, 'The catalog declares no resolutions for fixture/no-resolution-video, so no resolution can be confirmed. Models in the catalog that support this request: fixture/frame-video, fixture/reference-video. Nothing was reserved or submitted.'));
  check('V9', 'none of the four left a row or reached the fake', rows1.length === 0 && svc.fake.submissions.length === 0);
  did('the confirmed request, with a duration and a resolution from the options, under the first request ID (an options reply stores nothing, so it is free)');
  const confirmed = await generate(t, u, textArgs('v9-options'));
  const rows2 = await showRows(db, 'after');
  check('V9', 'it is accepted, as the first and only row, and the fake received one submission', isJob(confirmed, 'submitted') && rows2.length === 1 && svc.fake.submissions.length === 1);
}

// ---------------------------------------------------------------- V10: the audio warning
async function walkV10() {
  say('== V10: the audio warning appears exactly when audio is not requested and the audio flag is not false');
  const db = await walkDatabase('v10');
  const clock = makeClock();
  const svc = await serviceApp(db, { now: clock.now });
  const t = inProcess(svc.app);
  did('createService; the fake catalog: fixture/frame-video has audio true, fixture/first-frame-video null, fixture/text-video false. One user per request');
  const cases = [
    ['fixture/frame-video (true), no audio field', 'harry', { model: 'fixture/frame-video' }, true],
    ['fixture/frame-video (true), audio false', 'iris', { model: 'fixture/frame-video', audio: false }, true],
    ['fixture/frame-video (true), audio true', 'jack', { model: 'fixture/frame-video', audio: true }, false],
    ['fixture/first-frame-video (null), no audio field', 'kim', { model: 'fixture/first-frame-video' }, true],
    ['fixture/text-video (false), no audio field', 'leo', { model: 'fixture/text-video' }, false],
  ];
  const replies = [];
  for (const [label, name, extra, warn] of cases) {
    const user = await newUser(t, name);
    const reply = await generate(t, user, textArgs(`v10-${name}`, extra));
    replies.push([label, reply, warn, user, extra]);
  }
  for (const [label, reply, warn] of replies) {
    check('V10', `${label}: accepted, ${warn ? 'with' : 'without'} the warning`, isJob(reply, 'submitted') && reply.json.notes.includes(audioNote) === warn);
  }
  const [, , , harry, extra] = replies[0];
  did("harry's request again (a retry)");
  const retry = await generate(t, harry, textArgs('v10-harry', extra));
  check('V10', 'the retry carries the warning again', isJob(retry, 'submitted') && retry.json.notes.includes(audioNote));
}

// ---------------------------------------------------------------- V11: the key change and the jobs
async function walkV11() {
  say('== V11: a key change is refused while a job is active, allowed after a fake job\'s 5 s, and serializes with a reservation');
  const db = await walkDatabase('v11');
  const clock = makeClock();
  const config = configFor(db.url);
  const svc = await serviceApp(db, { config, now: clock.now });
  const t = inProcess(svc.app);
  seam("two more copies of the service on the same database, whose fakes answer `throw` (a job left reserved) and `timeout` (submit_unknown)");
  const crash = await composedApp(db, { config, now: clock.now, submitVideo: { answer: 'throw', error: new Error('pw66 synthetic failure after the reservation') } });
  const lost = await composedApp(db, { config, now: clock.now, submitVideo: { answer: 'timeout' } });
  const [mona, nick, olga] = [await newUser(t, 'mona'), await newUser(t, 'nick'), await newUser(t, 'olga')];
  await generate(t, mona, textArgs('v11-submitted'));
  await generate(inProcess(crash.app), nick, textArgs('v11-reserved'));
  await generate(inProcess(lost.app), olga, textArgs('v11-unknown'));
  await showRows(db, 'before the key changes');
  const keyRow = async (user) => (await db.query('select revision, ciphertext is not null as stored from openrouter_keys where user_id = $1', [user.id]))[0];
  did('each of them tries to replace and to clear the key through the settings pages (the MCP tool, the link, the form), at +0 s');
  const blocked = [];
  for (const user of [mona, nick, olga]) {
    const before = await keyRow(user);
    const replaced = await settingsChange(t, user, 'replace', syntheticKey());
    const cleared = await settingsChange(t, user, 'clear');
    const after = await keyRow(user);
    saw(`${user.name}: replace ${replaced.shown}; clear ${cleared.shown}; the key row unchanged: ${before.revision === after.revision && after.stored}`);
    blocked.push(replaced.status === 409 && cleared.status === 409 && /A video is still in progress/.test(replaced.shown + cleared.shown) && before.revision === after.revision && after.stored);
  }
  check('V11', 'a submitted, a reserved and a submit_unknown job each block replace and clear, and the key row stays as it was', blocked.length === 3 && blocked.every(Boolean));
  clock.set(4.9);
  const at49 = await settingsChange(t, mona, 'replace', syntheticKey());
  saw(`+4.9 s: mona's replace ${at49.shown}`);
  clock.set(5);
  const monaBefore = await keyRow(mona);
  const newKey = syntheticKey();
  const at5 = await settingsChange(t, mona, 'replace', newKey);
  const monaAfter = await keyRow(mona);
  saw(`+5.0 s: mona's replace ${at5.shown}; the revision changed: ${monaBefore.revision !== monaAfter.revision}`);
  const nickAt5 = await settingsChange(t, nick, 'replace', syntheticKey());
  const olgaAt5 = await settingsChange(t, olga, 'replace', syntheticKey());
  saw(`+5.0 s: nick's replace (reserved job) ${nickAt5.shown}; olga's replace (submit_unknown job) ${olgaAt5.shown}`);
  await showRows(db, 'after');
  check('V11', "at +4.9 s mona's replace is still refused; at +5.0 s it goes through and the revision changes", at49.status === 409 && at5.status === 200 && monaBefore.revision !== monaAfter.revision);
  check('V11', 'at +5.0 s the reserved and the submit_unknown jobs still block', nickAt5.status === 409 && olgaAt5.status === 409);

  seam("the test-only hooks `afterUserLock` of the job service and of the key store (built as the service builds them): one side is held after it");
  seam('has locked the user row, the other is started and released once it is seen waiting on a lock, or has finished');
  const forced = async (held, user) => {
    const r0 = (await keyRow(user)).revision;
    const fake = createFakeOpenRouterClient();
    let otherDone = false;
    const barrier = await lockBarrier(db, 2, () => otherDone);
    const uploads = createUploadService(db.handle.db, createUploadObjectStore(config), { now: clock.now });
    const keyStore = createKeyStore(db.handle.db, {
      encryptionSecret: config.openrouterKeyEncryptionSecret,
      hasActiveJobs: hasActiveVideoJobs(clock.now),
      ...(held === 'change' ? { hooks: { afterUserLock: barrier.arrive } } : {}),
    });
    const jobs = createVideoJobService(db.handle.db, {
      config,
      openRouter: fake,
      keyStore,
      uploads,
      now: clock.now,
      ...(held === 'reservation' ? { hooks: { afterUserLock: barrier.arrive } } : {}),
    });
    const key = syntheticKey();
    const reserve = () => jobs.start(textReservation(user.id, `v11-forced-${held}`));
    const change = () => keyStore.change(user.id, r0, key);
    let first;
    let second;
    if (held === 'reservation') {
      first = reserve();
      first.catch(() => {});
      await barrier.waitForArrivals(1);
      second = change();
    } else {
      first = change();
      first.catch(() => {});
      await barrier.waitForArrivals(1);
      second = reserve();
    }
    second.then(() => (otherDone = true), () => (otherDone = true));
    const [a, b] = await Promise.allSettled([first, second]);
    await barrier.close();
    const [job, changed] = held === 'reservation' ? [a, b] : [b, a];
    const current = (await keyRow(user)).revision;
    const row = (await db.query('select status, key_revision from video_jobs where user_id = $1 and request_id = $2', [user.id, `v11-forced-${held}`]))[0];
    const sentKey = fake.submissions[0]?.apiKey;
    return { r0, job, changed, current, row, barrier: barrier.state, sentNew: sentKey === key, sentOld: sentKey === user.key, deadlock: [a, b].some((s) => s.status === 'rejected' && s.reason?.cause?.code === '40P01') };
  };
  const [paul, quinn] = [await newUser(t, 'paul'), await newUser(t, 'quinn')];
  clock.set(10);
  did('the clock at +10 s. Order 1: paul\'s reservation (start) is held after its user row lock; then paul\'s key replace is started');
  const o1 = await forced('reservation', paul);
  saw(`order 1: the key change ${o1.changed.status === 'fulfilled' ? 'applied' : `refused: ${o1.changed.reason?.message}`}; the job ${outcomeText(o1.job)}; the job's revision ${o1.row?.key_revision === o1.r0 ? 'r0 (the old one)' : o1.row?.key_revision === o1.current ? 'the new one' : 'another'}; the current revision ${o1.current === o1.r0 ? 'r0' : 'new'}; the key the fake received ${o1.sentOld ? 'the old one' : o1.sentNew ? 'the new one' : 'none'}; the change seen waiting on a lock: ${o1.barrier.maxWaiting >= 1}`);
  check('V11', 'order 1: the key change waits for the reservation, then is refused (active jobs); the job is under the old revision, which still exists', o1.barrier.maxWaiting >= 1 && !o1.barrier.timedOut && o1.changed.status === 'rejected' && o1.changed.reason?.code === 'active_jobs' && o1.row?.key_revision === o1.r0 && o1.current === o1.r0 && o1.sentOld && !o1.deadlock);
  did('Order 2: quinn\'s key replace is held after its user row lock; then quinn\'s reservation (start) is started');
  const o2 = await forced('change', quinn);
  saw(`order 2: the key change ${o2.changed.status === 'fulfilled' ? 'applied' : `refused: ${o2.changed.reason?.message}`}; the job ${outcomeText(o2.job)}; the job's revision ${o2.row?.key_revision === o2.r0 ? 'r0 (the old one)' : o2.row?.key_revision === o2.current ? 'the new one' : 'another'}; the current revision ${o2.current === o2.r0 ? 'r0' : 'new'}; the key the fake received ${o2.sentOld ? 'the old one' : o2.sentNew ? 'the new one' : 'none'}; the reservation seen waiting on a lock: ${o2.barrier.maxWaiting >= 1}`);
  check('V11', 'order 2: the reservation waits for the key change, which applies; the job is under the new revision and was sent with the new key', o2.barrier.maxWaiting >= 1 && !o2.barrier.timedOut && o2.changed.status === 'fulfilled' && o2.current !== o2.r0 && o2.row?.key_revision === o2.current && o2.sentNew && !o2.deadlock);
}

// ---------------------------------------------------------------- V12: no stored key
async function walkV12() {
  say('== V12: no stored key, no reservation (no key row; cleared key)');
  const db = await walkDatabase('v12');
  const clock = makeClock();
  const svc = await composedApp(db, { now: clock.now });
  const t = inProcess(svc.app);
  const keyRows = async (user) => db.query('select ciphertext is null as cleared, last_four is null as no_last_four from openrouter_keys where user_id = $1', [user.id]);
  const rose = await newUser(t, 'rose', { withKey: false });
  saw(`rose never stored a key: her openrouter_keys rows: ${(await keyRows(rose)).length}`);
  const r1 = await generate(t, rose, textArgs('v12-no-row'));
  const sam = await newUser(t, 'sam');
  const cleared = await settingsChange(t, sam, 'clear');
  const samRows = await keyRows(sam);
  saw(`sam stored a key, then cleared it through the settings pages: ${cleared.shown}; his rows: ${samRows.length}, the ciphertext NULL: ${samRows[0]?.cleared}`);
  const r2 = await generate(t, sam, textArgs('v12-cleared'));
  const rows = await showRows(db, 'after the two');
  saw(`submissions the fake received: ${svc.fake.submissions.length}`);
  check('V12', 'no key row: refused with "Set your OpenRouter key first", nothing reserved or submitted', isRefusal(r1, refusals.noKey));
  check('V12', 'a cleared key (the row kept, ciphertext NULL): refused the same way', samRows.length === 1 && samRows[0].cleared === true && isRefusal(r2, refusals.noKey));
  check('V12', 'no row and no submission', rows.length === 0 && svc.fake.submissions.length === 0);
  did('control: sam sets a key again through the settings pages and repeats the request');
  const set = await settingsChange(t, sam, 'set', syntheticKey());
  const r3 = await generate(t, sam, textArgs('v12-cleared'));
  check('V12', 'with a key the same request is accepted', set.status === 200 && isJob(r3, 'submitted') && svc.fake.submissions.length === 1);
}

// ---------------------------------------------------------------- V13: the fixture completer's times
async function walkV13() {
  say('== V13: a fake job completes at 5 s; a fake reserved job is interrupted after 60 s; a real job is never moved');
  const db = await walkDatabase('v13');
  const clock = makeClock();
  const config = configFor(db.url);
  const svc = await serviceApp(db, { config, now: clock.now });
  const t = inProcess(svc.app);
  seam('the clock handed to createService, moved by the walk');
  const tess = await newUser(t, 'tess');
  await generate(t, tess, textArgs('v13-five'));
  await showRows(db, 'at +0 s');
  clock.set(4.9);
  did('+4.9 s: tess retries, and sends a new request');
  const r49 = await generate(t, tess, textArgs('v13-five'));
  const n49 = await generate(t, tess, textArgs('v13-next'));
  const rows49 = await showRows(db, 'at +4.9 s');
  clock.set(5);
  did('+5.0 s: the same two again');
  const r50 = await generate(t, tess, textArgs('v13-five'));
  const n50 = await generate(t, tess, textArgs('v13-next'));
  const rows50 = await showRows(db, 'at +5.0 s');
  check('V13', 'at +4.9 s the job is submitted and still holds the slot', isJob(r49, 'submitted') && isRefusal(n49, refusals.perUser(1)) && statusOf(rows49, 'v13-five').join() === 'submitted');
  check('V13', 'at +5.0 s it is completed, finished at +5.0 s, and the slot is free', isJob(r50, 'completed') && r50.json.meaning === meanings.completed && isJob(n50, 'submitted') && statusOf(rows50, 'v13-five').join() === 'completed' && when(rows50.find((r) => r.request_id === 'v13-five')?.finished_at) === '+5.000s');

  seam("a copy of the service on the same database whose fake answers `throw`, so a fake job is left reserved at +10 s");
  const crash = await composedApp(db, { config, now: clock.now, submitVideo: { answer: 'throw', error: new Error('pw66 synthetic failure after the reservation') } });
  const uma = await newUser(t, 'uma');
  clock.set(10);
  await generate(inProcess(crash.app), uma, textArgs('v13-reserved'));
  clock.set(70);
  did('+70.0 s (60.0 s after the reservation): uma retries through createService, and sends a new request');
  const r60 = await generate(t, uma, textArgs('v13-reserved'));
  const n60 = await generate(t, uma, textArgs('v13-after'));
  const rows60 = await showRows(db, 'at +70.0 s');
  clock.set(70.1);
  did('+70.1 s (60.1 s after): the same two again');
  const r601 = await generate(t, uma, textArgs('v13-reserved'));
  const n601 = await generate(t, uma, textArgs('v13-after'));
  const rows601 = await showRows(db, 'at +70.1 s');
  check('V13', 'at 60.0 s the fake reserved job is still reserved and still holds the slot', isJob(r60, 'reserved') && isRefusal(n60, refusals.perUser(1)) && statusOf(rows60, 'v13-reserved').join() === 'reserved');
  check('V13', 'at 60.1 s it is rejected (interrupted), finished at +70.1 s, says the service stopped before it was submitted, and the slot is free', isJob(r601, 'rejected') && r601.json.rejection === 'interrupted' && r601.json.meaning === meanings.interrupted && isJob(n601, 'submitted') && when(rows601.find((r) => r.request_id === 'v13-reserved')?.finished_at) === '+70.100s');
  check('V13', 'the reserved job was sent once only (by the throwing fake)', crash.fake.submissions.length === 1);

  did('why the real jobs are seeded: createService with MEDIA_PROVIDER=openrouter, whose fetch the walk replaces with one that records and refuses every call');
  seam("the user's key row written as TEST_DATABASE_URL's user (a settings page would verify a key through that fetch), so the refusal is not for want of a key");
  const gateDb = await walkDatabase('v13gate');
  const calls = [];
  const gate = await createService(configFor(gateDb.url, { MEDIA_PROVIDER: 'openrouter' }), {
    logger: memoryLogger(),
    database: gateDb.handle,
    now: clock.now,
    fetch: async (input) => {
      calls.push(String(input));
      throw new Error('pw66: no network in the walk');
    },
  });
  openApps.push(gate.app);
  const gateUser = await newUser(inProcess(gate.app), 'gate', { withKey: false });
  await gateDb.query(`insert into openrouter_keys (user_id, revision, ciphertext, iv, last_four, updated_at) values ($1, $2, 'synthetic', 'synthetic', 'abcd', now())`, [gateUser.id, randomUUID()]);
  const gated = await generate(inProcess(gate.app), gateUser, textArgs('v13-gate'));
  const gateRows = await gateDb.query('select count(*)::int as n from video_jobs');
  saw(`calls the replaced fetch received: ${calls.length}; video_jobs rows: ${gateRows[0].n}`);
  check('V13', 'under openrouter a request is refused before any reservation, and the real client is never called: no real job can be reserved yet', isRefusal(gated, 'Video generation through OpenRouter is not available yet. Nothing was reserved or submitted.') && calls.length === 0 && gateRows[0].n === 0);

  seam('two `openrouter` jobs written into video_jobs as TEST_DATABASE_URL\'s user, satisfying the table\'s checks: vera\'s submitted and wes\'s reserved, an hour before +0 s');
  const [vera, wes] = [await newUser(t, 'vera'), await newUser(t, 'wes')];
  const seed = (user, requestId, status) =>
    db.query(
      `insert into video_jobs (id, user_id, request_id, fingerprint, provider, status, key_revision, prompt, model, settings, provider_job_id, rejection, created_at, submitted_at, finished_at)
       values ($1, $2, $3, $4, 'openrouter', $5, $6, 'A seeded real job', 'fixture/text-video', $7, $8, null, $9, $10, null)`,
      [randomUUID(), user.id, requestId, createHash('sha256').update(requestId).digest('hex'), status, randomUUID(), JSON.stringify(textReservation(user.id, requestId).settings), status === 'submitted' ? 'seeded-openrouter-job' : null, new Date(BASE - 3_600_000), status === 'submitted' ? new Date(BASE - 3_600_000) : null],
    );
  await seed(vera, 'v13-real-submitted', 'submitted');
  await seed(wes, 'v13-real-reserved', 'reserved');
  const realBefore = (await jobRows(db)).filter((r) => r.provider === 'openrouter');
  for (const row of realBefore) say(`          before: ${rowLine(row)}`);
  clock.set(86_400);
  did('+1 day: vera and wes each send a new request (each runs the completer first)');
  const vNew = await generate(t, vera, textArgs('v13-vera-new'));
  const wNew = await generate(t, wes, textArgs('v13-wes-new'));
  const realAfter = (await jobRows(db)).filter((r) => r.provider === 'openrouter');
  for (const row of realAfter) say(`          after:  ${rowLine(row)}`);
  check('V13', 'the openrouter jobs, submitted and reserved, are not moved a day later', realBefore.length === 2 && JSON.stringify(realAfter) === JSON.stringify(realBefore));
  check('V13', 'and they still hold their slots: both new requests are refused at capacity', isRefusal(vNew, refusals.perUser(1)) && isRefusal(wNew, refusals.perUser(1)));
}

// ---------------------------------------------------------------- V14: across a restart
async function walkV14() {
  say('== V14: a fake job accepted before a restart completes after it and frees the slot');
  const db = await walkDatabase('v14');
  seam('a restart is a second createService on a new connection to the same database, its clock 5 seconds on');
  const first = makeClock();
  const handle1 = connectDatabase(connectionFor(db.url, 5));
  openHandles.push(handle1);
  const svc1 = await serviceApp(db, { now: first.now, handle: handle1 });
  const xena = await newUser(inProcess(svc1.app), 'xena');
  const accepted = await generate(inProcess(svc1.app), xena, textArgs('v14-before'));
  await showRows(db, 'before the restart');
  did('closed the first service: its MCP endpoint and its database connections');
  await svc1.app.closeMcp();
  openApps.splice(openApps.indexOf(svc1.app), 1);
  await handle1.close();
  openHandles.splice(openHandles.indexOf(handle1), 1);
  const rowsBetween = await showRows(db, 'while no service runs');
  const second = makeClock();
  second.set(5);
  const handle2 = connectDatabase(connectionFor(db.url, 5));
  openHandles.push(handle2);
  const svc2 = await serviceApp(db, { now: second.now, handle: handle2 });
  did('built the second service at +5 s; xena retries, then sends a new request');
  const retry = await generate(inProcess(svc2.app), xena, textArgs('v14-before'));
  const after = await generate(inProcess(svc2.app), xena, textArgs('v14-after'));
  const rows = await showRows(db, 'after the restart');
  check('V14', 'before the restart the job is submitted, and nothing moves it while no service runs', isJob(accepted, 'submitted') && statusOf(rowsBetween, 'v14-before').join() === 'submitted');
  check('V14', 'after it the retry returns the job completed, finished at +5.0 s', isJob(retry, 'completed') && statusOf(rows, 'v14-before').join() === 'completed' && when(rows.find((r) => r.request_id === 'v14-before')?.finished_at) === '+5.000s');
  check('V14', 'and the slot is free: the new request is accepted', isJob(after, 'submitted') && rows.length === 2);
}

// ---------------------------------------------------------------- V16: a user sees only their own jobs
async function walkV16() {
  say('== V16: a user sees only their own jobs');
  const db = await walkDatabase('v16');
  const clock = makeClock();
  const svc = await serviceApp(db, { now: clock.now });
  const t = inProcess(svc.app);
  const [yuri, zoe] = [await newUser(t, 'yuri'), await newUser(t, 'zoe')];
  const yuriArgs = textArgs('v16-shared');
  const zoeArgs = { request_id: 'v16-shared', prompt: 'A lighthouse in fog, from the sea', model: 'fixture/frame-video', duration: 4, resolution: '1080p', aspect_ratio: '1:1', audio: true };
  const y1 = await generate(t, yuri, yuriArgs);
  clock.set(1);
  did('+1 s: zoe uses the same request ID with her own inputs');
  const z1 = await generate(t, zoe, zoeArgs);
  const zRetry = await generate(t, zoe, zoeArgs);
  const yRetry = await generate(t, yuri, yuriArgs);
  did("zoe sends yuri's exact inputs under the same request ID");
  const zAsYuri = await generate(t, zoe, yuriArgs);
  const rows = await showRows(db, 'after');
  check('V16', "zoe's request under yuri's request ID is a new job of her own: accepted, her model, her time", isJob(z1, 'submitted') && z1.json.model === 'fixture/frame-video' && z1.json.created_at === new Date(BASE + 1000).toISOString());
  check('V16', 'each retry returns its own user\'s job', isJob(zRetry, 'submitted') && zRetry.json.model === 'fixture/frame-video' && isJob(yRetry, 'submitted') && yRetry.json.model === 'fixture/text-video' && yRetry.json.created_at === y1.json.created_at);
  check('V16', "yuri's inputs from zoe are compared with zoe's own job only: a conflict, never yuri's job", isRefusal(zAsYuri, refusals.conflict));
  check('V16', 'two rows under one request ID, one per user', rows.length === 2 && new Set(rows.map((r) => r.user_id)).size === 2 && rows.every((r) => r.request_id === 'v16-shared'));
}

// ---------------------------------------------------------------- V22: the restricted database user
function runNode(args, env) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, { cwd: SHARED, env: { PATH: process.env.PATH, ...env } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    const timer = setTimeout(() => child.kill(), 60_000);
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

async function walkV22() {
  say('== V22: the restricted database user can write and read video_jobs after a migration run as the migration user');
  const suffix = hex(5);
  const db = { name: `pw66_v22_${suffix}`, mig: `pw66_mig_${suffix}`, svc: `pw66_svc_${suffix}` };
  const migPassword = hex(16);
  const svcPassword = hex(16);
  secret(migPassword, 'a role password');
  secret(svcPassword, 'a role password');
  createdRoles.push(db.mig, db.svc);
  await adminRun(null, [
    [`create role ${ident(db.mig)} login nosuperuser nocreatedb nocreaterole password ${pg.escapeLiteral(migPassword)}`],
    [`create role ${ident(db.svc)} login password ${pg.escapeLiteral(svcPassword)}`],
    [`create database ${ident(db.name)} owner ${ident(db.mig)}`],
    [`revoke all on database ${ident(db.name)} from public`],
    [`grant connect on database ${ident(db.name)} to ${ident(db.svc)}`],
  ]);
  createdDatabases.push(db.name);
  const urlFor = (role, password) => {
    const url = new URL(ADMIN_URL);
    url.pathname = `/${db.name}`;
    url.username = encodeURIComponent(role);
    url.password = password;
    return url.toString();
  };
  const migUrl = urlFor(db.mig, migPassword);
  const svcUrl = urlFor(db.svc, svcPassword);
  did('made a database owned by a migration role (LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE) and a service role with CONNECT only (each named pw66_..., not printed)');
  did('ran the real migration entry, `node src/db/migrate.ts` in shared/, with MIGRATION_DATABASE_URL (the migration role) and DATABASE_URL (the service role)');
  const run = await runNode(['src/db/migrate.ts'], { NODE_ENV: 'test', MIGRATION_DATABASE_URL: migUrl, DATABASE_URL: svcUrl });
  const lines = run.stdout.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
  saw(`exit ${run.code}; stderr ${oneLine(run.stderr)}; log: ${lines.map((l) => l.msg).join(', ')}`);
  const [privileges] = (await adminRun(db.name, [[
    `select pg_get_userbyid(c.relowner) = $2 as owned_by_migrator,
            has_table_privilege($1, c.oid, 'SELECT') as s, has_table_privilege($1, c.oid, 'INSERT') as i,
            has_table_privilege($1, c.oid, 'UPDATE') as u, has_table_privilege($1, c.oid, 'DELETE') as d
     from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'video_jobs'`,
    [db.svc, db.mig],
  ]]))[0].rows;
  saw(`video_jobs: owned by the migration role ${privileges?.owned_by_migrator}; the service role may SELECT ${privileges?.s}, INSERT ${privileges?.i}, UPDATE ${privileges?.u}, DELETE ${privileges?.d}`);
  check('V22', 'the migration ran as the migration role and granted the service role: exit 0, `migrations applied` then `migration grants applied`', run.code === 0 && lines.map((l) => l.msg).join('|') === 'migrations applied|migration grants applied');
  check('V22', 'video_jobs is owned by the migration role, and the service role may select, insert, update and delete it', privileges?.owned_by_migrator && privileges.s && privileges.i && privileges.u && privileges.d);
  const handle = connectDatabase(connectionFor(svcUrl, 5));
  openHandles.push(handle);
  const clock = makeClock();
  const built = await createService(configFor(svcUrl), { logger: memoryLogger(), database: handle, now: clock.now });
  openApps.push(built.app);
  const t = inProcess(built.app);
  did('built the service with createService on the service role\'s DATABASE_URL, and drove it as a user');
  const ready = await t.send('/readyz');
  saw(`GET /readyz: ${ready.status} ${await ready.text()}`);
  const ada = await newUser(t, 'ada');
  const first = await generate(t, ada, textArgs('v22-restricted'));
  clock.set(5);
  const retry = await generate(t, ada, textArgs('v22-restricted'));
  const asService = new pg.Client({ connectionString: svcUrl });
  await asService.connect();
  let read;
  try {
    read = (await asService.query('select request_id, provider, status, finished_at from video_jobs where user_id = $1', [ada.id])).rows;
  } finally {
    await asService.end();
  }
  saw(`read back as the service role: ${oneLine(read.map((r) => ({ request_id: r.request_id, provider: r.provider, status: r.status, finished_at: when(r.finished_at) })))}`);
  check('V22', 'on the restricted role the service is ready, accepts a fake job (insert and update), and completes it at +5 s', ready.status === 200 && isJob(first, 'submitted') && isJob(retry, 'completed'));
  check('V22', 'the row reads back as the service role', read.length === 1 && read[0].status === 'completed' && read[0].provider === 'fake');
}

// ------------------------------------------------------------------ the run
const CRITERIA = ['V2', 'V3', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10', 'V11', 'V12', 'V13', 'V14', 'V16', 'V22'];
const SECTIONS = { V2: walkV2, V3: walkV3, V5: walkV5, V6: walkV6, V7: walkV7, V8: walkV8, V9: walkV9, V10: walkV10, V11: walkV11, V12: walkV12, V13: walkV13, V14: walkV14, V16: walkV16, V22: walkV22 };

let failedRun = false;
try {
  say('Proof Walk, Milestone 2 of v1-video-submissions (TASK-66, Fake text video jobs, admitted safely).');
  say('The real service in fake mode on the disposable PostgreSQL at ' + new URL(ADMIN_URL).host + ', one database of its own per criterion; synthetic');
  say('users, tokens and OpenRouter keys; the clock handed to the service, starting at 2026-03-01T12:00:00Z and shown as +seconds from it.');
  say('No OpenRouter, Northflank or outside call; nothing beyond 127.0.0.1. Lines marked `seam:` say where the walk uses a seam of the service.');
  say();
  for (const criterion of CRITERIA) {
    await guard(criterion, SECTIONS[criterion]);
    verdict(criterion);
  }
} catch (error) {
  failedRun = true;
  say(`the walk stopped: ${error instanceof Error ? error.message : 'an error'}`);
} finally {
  await closeApps().catch(() => undefined);
  await dropAll();
}
const leftover = await adminRun(null, [[`select (select count(*)::int from pg_roles where rolname like 'pw66\\_%') + (select count(*)::int from pg_database where datname like 'pw66\\_%') as n`]]);
const text = printed.join('\n');
const logs = logLines.join('');
// A service log may hold a local path (an error's stack, for the operator); it must hold no credential.
const inLogs = (value, kind) => kind !== 'the local path' && logs.includes(value);
const leaked = [...secrets]
  .filter(([value, kind]) => value && (text.includes(value) || inLogs(value, kind)))
  .map(([value, kind]) => `${kind} (in ${text.includes(value) ? 'this output' : 'a service log'})`);
say('== Summary');
for (const criterion of CRITERIA) {
  const mine = results.filter((r) => r.criterion === criterion);
  say(`  ${criterion}: ${mine.length > 0 && mine.every((r) => r.ok) ? 'PASS' : 'FAIL'}`);
}
say(`  databases and roles left behind: ${leftover[0].rows[0].n}; a key, token, grant, session or password in this output or the service logs, or a local path in this output: ${leaked.length === 0 ? 'none' : `FOUND: ${[...new Set(leaked)].join(', ')}`}`);
const ok = !failedRun && results.length > 0 && results.every((r) => r.ok) && leftover[0].rows[0].n === 0 && leaked.length === 0;
say(ok ? '  All proofs PASS.' : '  A proof FAILED.');
process.exitCode = ok ? 0 : 1;
