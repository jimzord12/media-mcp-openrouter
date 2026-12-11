// The Proof Walk of Milestone 1 of v1-video-submissions (TASK-65, "The Release path holds: build images
// kept, migrations run with rights"). It uses the real feature once for each acceptance criterion of the
// spec's section 5 that Delivery can show (R1 to R4, M1 to M7; M8 is live Release evidence) and prints,
// per criterion, what it did, what it saw and PASS or FAIL. Run it from the repository root:
//
//   TEST_DATABASE_URL=postgres://<superuser>:<password>@<host>:<port>/<database> \
//     node docs/specs/v1-video-submissions/proof-walk-milestone-1/walk.mjs \
//     > docs/specs/v1-video-submissions/proof-walk-milestone-1/output.txt
//
// It exits 0 only when every proof passes. It needs:
// - Node 26 (the `engines` of shared/), the root's `npm ci` (the runbook test imports `yaml`) and `pnpm install`
//   in shared/ (it loads `pg` from there, and runs `shared/src/db/migrate.ts` as the integration tests do, with
//   Node's own type stripping, so no build is needed);
// - TEST_DATABASE_URL: a disposable PostgreSQL 18 whose user may create roles and databases. The walk creates
//   its own databases and roles, all named `pw65_<...>_<random hex>`, and drops them before it ends.
//
// Its data is synthetic. The prune runs as the real command, `node scripts/prune-build-images.mjs`, against a
// stand-in of the GitHub packages API that the walk starts on 127.0.0.1, with a dummy token and the runner's
// real clock (the version dates are set relative to it); one case sets the clock to NaN with an `--import`
// preload, as the script's tests do. The migration runs as the real entry, `node src/db/migrate.ts` in shared/,
// with or without `--check`. It never calls GitHub, Northflank, OpenRouter or any outside service, prints no
// password (connection strings are shown with `***`), no local path and no value of TEST_DATABASE_URL beyond
// its host and port.
//
// Each proof was shown able to fail: able-to-fail.txt beside this file lists each break made in a scratch copy of
// the repository, and the criteria this walk marked FAIL there.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { createServer as createTcpServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const SHARED = join(ROOT, 'shared');
const pg = createRequire(join(SHARED, 'package.json'))('pg');
const ADMIN_URL = process.env.TEST_DATABASE_URL;
if (!ADMIN_URL) {
  console.error('TEST_DATABASE_URL is not set: see the header of this file.');
  process.exit(2);
}

// ------------------------------------------------------------------ output and results
const printed = [];
const results = [];
const say = (line = '') => {
  printed.push(line);
  console.log(line);
};
const did = (text) => say(`  did:  ${text}`);
const saw = (text) => say(`  saw:  ${text}`);
function check(criterion, label, ok) {
  results.push({ criterion, ok });
  say(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}`);
}
function verdict(criterion) {
  const mine = results.filter((r) => r.criterion === criterion);
  const ok = mine.length > 0 && mine.every((r) => r.ok);
  say(`RESULT ${criterion}: ${ok ? 'PASS' : 'FAIL'}`);
  say();
  return ok;
}
const oneLine = (text) => JSON.stringify(text);

// Values the output must never hold, added to as the walk makes them.
const secrets = new Set([decodeURIComponent(new URL(ADMIN_URL).password), ROOT.replace(/\/$/, '')]);

// ------------------------------------------------------------------ child processes
function runNode(args, { cwd = ROOT, env = {} } = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, { cwd, env: { PATH: process.env.PATH, ...env } });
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

// ------------------------------------------------------------------ the stand-in of the GitHub packages API
const TOKEN = 'pw65-dummy-token';
const OWNER = 'pw65-owner';
const VERSIONS_PATH = `/users/${OWNER}/packages/container/media-mcp/versions`;
secrets.add(TOKEN);

// answers: { page(n) -> { status, body }, remove(id, index) -> status }
async function startRegistry(answers) {
  const requests = [];
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    requests.push({ method: req.method, path: url.pathname, page: url.searchParams.get('page'), auth: req.headers.authorization });
    if (req.method === 'GET' && url.pathname === VERSIONS_PATH) {
      const { status, body } = answers.page(Number(url.searchParams.get('page')));
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(body);
      return;
    }
    if (req.method === 'DELETE' && url.pathname.startsWith(`${VERSIONS_PATH}/`)) {
      const deletes = requests.filter((r) => r.method === 'DELETE').length;
      res.writeHead(answers.remove ? answers.remove(Number(url.pathname.split('/').at(-1)), deletes) : 204);
      res.end();
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return {
    apiUrl: `http://127.0.0.1:${server.address().port}`,
    requests,
    deletes: () => requests.filter((r) => r.method === 'DELETE').map((r) => Number(r.path.split('/').at(-1))),
    close: () => new Promise((done) => server.close(done)),
  };
}

const DAY = 86_400_000;
const hex = (n) => randomBytes(n).toString('hex');
// A build version `ageMs` old by the real clock, with one build-<SHA> tag, or the tags given.
function version(id, ageMs, tags = [`build-${hex(20)}`]) {
  const created = new Date(Date.now() - ageMs).toISOString();
  return { id, name: `sha256:${hex(32)}`, created_at: created, updated_at: created, metadata: { package_type: 'container', container: { tags } } };
}
const onePage = (versions) => ({ page: (n) => ({ status: 200, body: JSON.stringify(n === 1 ? versions : []) }) });

async function prune(answers, nodeArgs = []) {
  const registry = await startRegistry(answers);
  try {
    const env = { GH_TOKEN: TOKEN, OWNER, OWNER_TYPE: 'User', GITHUB_API_URL: registry.apiUrl };
    const out = await runNode([...nodeArgs, 'scripts/prune-build-images.mjs'], { env });
    return { ...out, requests: registry.requests, deletes: registry.deletes() };
  } finally {
    await registry.close();
  }
}
const printedLine = (out) => (out.stdout + out.stderr).trimEnd();
const callsOf = (out) => out.requests.map((r) => (r.method === 'GET' ? `GET page ${r.page}` : `DELETE ${r.path.split('/').at(-1)}`)).join(', ');

// ------------------------------------------------------------------ the database: roles, databases, the entry
const created = [];
const masked = (url) => {
  const copy = new URL(url);
  if (copy.password) copy.password = '***';
  return copy.toString();
};
const urlFor = (database, role, password) => {
  const url = new URL(ADMIN_URL);
  url.pathname = `/${database}`;
  if (role !== undefined) {
    url.username = encodeURIComponent(role);
    url.password = password;
  }
  return url.toString();
};
async function adminRun(database, statements) {
  const client = new pg.Client({ connectionString: database === null ? ADMIN_URL : urlFor(database) });
  await client.connect();
  try {
    const results = [];
    for (const [text, values] of statements) results.push(await client.query(text, values));
    return results;
  } finally {
    await client.end();
  }
}
const id = (name) => pg.escapeIdentifier(name);

// A fresh database owned by a non-superuser migration role, and a service role with CONNECT only.
async function roleDatabase(tag) {
  const suffix = hex(5);
  const db = { name: `pw65_${tag}_${suffix}`, mig: `pw65_mig_${suffix}`, svc: `pw65_svc_${suffix}` };
  const migPassword = hex(16);
  const svcPassword = hex(16);
  secrets.add(migPassword);
  secrets.add(svcPassword);
  created.push(db);
  await adminRun(null, [
    [`create role ${id(db.mig)} login nosuperuser nocreatedb nocreaterole password ${pg.escapeLiteral(migPassword)}`],
    [`create role ${id(db.svc)} login password ${pg.escapeLiteral(svcPassword)}`],
    [`create database ${id(db.name)} owner ${id(db.mig)}`],
    [`revoke all on database ${id(db.name)} from public`],
    [`grant connect on database ${id(db.name)} to ${id(db.svc)}`],
  ]);
  db.migUrl = urlFor(db.name, db.mig, migPassword);
  db.svcUrl = urlFor(db.name, db.svc, svcPassword);
  db.admin = async (text, values) => (await adminRun(db.name, [[text, values]]))[0].rows;
  return db;
}
async function dropAll() {
  for (const db of created.splice(0)) {
    await adminRun(null, [
      [`drop database if exists ${id(db.name)} with (force)`],
      [`drop role if exists ${id(db.mig)}`],
      [`drop role if exists ${id(db.svc)}`],
    ]);
  }
}

// How many migrations the folder holds: every run that applies them must leave this many journal rows.
const MIGRATIONS = JSON.parse(readFileSync(join(SHARED, 'migrations', 'meta', '_journal.json'), 'utf8')).entries.length;
const migrate = (env, args = []) => runNode(['src/db/migrate.ts', ...args], { cwd: SHARED, env: { NODE_ENV: 'test', ...env } });
const logLines = (out) => out.stdout.split('\n').filter((line) => line.startsWith('{')).map((line) => JSON.parse(line));
// A log line as printed: whole, but for `migration failed`, whose `err` holds the server's message and a stack.
const shownLine = (line) => (line.msg === 'migration failed' ? `{"level":${line.level},"msg":"migration failed", ...its err left out}` : JSON.stringify(line));

const tablesOf = async (db) =>
  (await db.admin(`select c.relname as name from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r', 'p') order by 1`)).map((r) => r.name);
const journalCount = async (db) => (await db.admin(`select count(*)::int as n from drizzle.__drizzle_migrations`))[0].n;
// What a database holds and who may use it, read as TEST_DATABASE_URL's user.
async function snapshot(db) {
  const schemas = await db.admin(`select nspname, nspacl::text as acl from pg_namespace where nspname not like 'pg\\_%' and nspname <> 'information_schema' order by 1`);
  const relations = await db.admin(`select n.nspname || '.' || c.relname as name, c.relkind as kind, c.relacl::text as acl from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname not like 'pg\\_%' and n.nspname <> 'information_schema' order by 1`);
  const database = await db.admin(`select datacl::text as acl from pg_database where datname = current_database()`);
  return JSON.stringify({ schemas, relations, database });
}
// As the service role, on its own connection: what it can do with the tables.
async function asService(url, statements) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  const outcomes = [];
  try {
    for (const text of statements) {
      try {
        const result = await client.query(text);
        outcomes.push({ ok: true, rows: result.rowCount });
      } catch (error) {
        outcomes.push({ ok: false, code: error.code });
      }
    }
  } finally {
    await client.end();
  }
  return outcomes;
}

// ------------------------------------------------------------------ the walk
// Runs one criterion's section; an error stops that section only, as a failed check of its own.
async function guard(criterion, body) {
  try {
    await body();
  } catch (error) {
    say(`  FAIL  the section stopped: ${error instanceof Error ? error.message : 'an error'}`);
    results.push({ criterion, ok: false });
  }
}

async function walk() {
  say('Proof Walk, Milestone 1 of v1-video-submissions (TASK-65, The Release path holds: build images kept, migrations run with rights).');
  say('Synthetic data only: a stand-in of the GitHub packages API on 127.0.0.1, a dummy token, and databases and roles of its own');
  say(`on the disposable PostgreSQL at ${new URL(ADMIN_URL).host}. No GitHub, Northflank or OpenRouter call. Passwords are shown as ***.`);
  say();

  // ---------------------------------------------------------------- R1, R2, R3: the prune
  // R1's listing: the newest five (1 to 5 days old), three young ones beyond them (6 days, 29 days, 30 days less an
  // hour), three old ones (31, 45 and 400 days), and two version-tagged ones older than all.
  const ages = [
    [1001, 1 * DAY], [1002, 2 * DAY], [1003, 3 * DAY], [1004, 4 * DAY], [1005, 5 * DAY],
    [1006, 6 * DAY], [1029, 29 * DAY], [1030, 30 * DAY - 3_600_000],
    [1031, 31 * DAY], [1045, 45 * DAY], [1400, 400 * DAY],
  ];
  const tagged = [version(2001, 900 * DAY, ['v1.0.0']), version(2002, 800 * DAY, [`build-${hex(20)}`, 'v0.9.0'])];
  const r1Listing = () => [...ages.map(([vid, age]) => version(vid, age)), ...tagged].reverse();
  // Shared between sections: R3 reads R1's and R2's runs, M2 and M5 read M1's database.
  let r1;
  let r2;
  let m1;
  let m1Tables = [];

  await guard('R1', async () => {
  say('== R1: beyond the newest five, a version over 30 days old is picked; 30 days or younger is not');
  did('ran `node scripts/prune-build-images.mjs` against the stand-in, which lists 13 versions: build versions 1001-1005 (1 to 5 days old),');
  did('1006 (6 days), 1029 (29 days), 1030 (30 days less an hour), 1031 (31 days), 1045 (45 days), 1400 (400 days); version-tagged 2001 (v1.0.0, 900 days)');
  did('and 2002 (a build tag and v0.9.0, 800 days)');
  r1 = await prune(onePage(r1Listing()));
  saw(`exit ${r1.code}; printed: ${oneLine(printedLine(r1))}`);
  saw(`the stand-in received: ${callsOf(r1)}`);
  check('R1', 'exit 0', r1.code === 0);
  check('R1', 'the three versions older than 30 days are deleted, oldest first: 1400, 1045, 1031', JSON.stringify(r1.deletes) === '[1400,1045,1031]');
  check('R1', 'no version 30 days old or younger is deleted (1006, 1029, 1030 kept)', ![1006, 1029, 1030].some((v) => r1.deletes.includes(v)));
  check('R1', 'every request carried the dummy token', r1.requests.every((r) => r.auth === `Bearer ${TOKEN}`));
  });
  verdict('R1');

  await guard('R2', async () => {
  say('== R2: the newest five are never picked, however old');
  did('ran the command against a listing of seven build versions 365 to 371 days old (3001 newest ... 3007 oldest)');
  const year = Array.from({ length: 7 }, (_, i) => version(3001 + i, (365 + i) * DAY));
  r2 = await prune(onePage(year));
  saw(`exit ${r2.code}; printed: ${oneLine(printedLine(r2))}`);
  saw(`the stand-in received: ${callsOf(r2)}`);
  check('R2', 'exit 0 and only the two oldest deleted: 3007, 3006', r2.code === 0 && JSON.stringify(r2.deletes) === '[3007,3006]');
  check('R2', 'the newest five (3001-3005), each a year old, are kept', ![3001, 3002, 3003, 3004, 3005].some((v) => r2.deletes.includes(v)));
  check('R2', 'printed: found 7, kept 5, young 0, deleted 2', r2.stdout === 'prune-build-images: build versions found 7, kept 5, young 0, deleted 2\n');
  });
  verdict('R2');

  await guard('R3', async () => {
  say('== R3: version-tagged versions are never picked nor counted, a bad listing or a non-finite run time deletes nothing, the output counts young versions');
  did("R1's run above: 13 versions listed, two of them version-tagged and older than every build version");
  check('R3', 'neither version-tagged version (2001, 2002) is deleted', !r1.deletes.includes(2001) && !r1.deletes.includes(2002));
  check('R3', "R1's line counts 11 build versions (the two version-tagged ones not counted) and young 3 (1006, 1029, 1030)", r1.stdout === 'prune-build-images: build versions found 11, kept 8, young 3, deleted 3\n');
  did("ran the command against a stand-in whose listing answers 200 with a body that is not JSON");
  const bad = await prune({ page: () => ({ status: 200, body: 'not json' }) });
  saw(`exit ${bad.code}; printed: ${oneLine(printedLine(bad))}; the stand-in received: ${callsOf(bad)}`);
  check('R3', 'a bad listing: exit 1, failed: list (body), no DELETE', bad.code === 1 && bad.stderr === 'prune-build-images: failed: list (body); build versions found 0, kept 0, young 0, deleted 0 of 0\n' && bad.deletes.length === 0);
  const clockDir = mkdtempSync(join(tmpdir(), 'pw65-clock-'));
  let nan;
  try {
    const preload = join(clockDir, 'clock.mjs');
    writeFileSync(preload, 'Date.now = () => NaN;\n');
    did("ran the command on R1's listing with a clock that reads NaN (a preload that sets Date.now, as the script's tests do)");
    nan = await prune(onePage(r1Listing()), ['--import', pathToFileURL(preload).href]);
  } finally {
    rmSync(clockDir, { recursive: true, force: true });
  }
  saw(`exit ${nan.code}; printed: ${oneLine(printedLine(nan))}; the stand-in received: ${callsOf(nan)}`);
  check('R3', 'a non-finite run time: exit 1, failed: select, no DELETE', nan.code === 1 && nan.stderr === 'prune-build-images: failed: select; build versions found 11, kept 11, young 0, deleted 0 of 0\n' && nan.deletes.length === 0);
  did("ran the command on R1's listing with the stand-in refusing the second DELETE with 403 (as GitHub refuses a version with over 5,000 downloads)");
  const refused = await prune({ ...onePage(r1Listing()), remove: (_vid, index) => (index === 2 ? 403 : 204) });
  saw(`exit ${refused.code}; printed: ${oneLine(printedLine(refused))}; the stand-in received: ${callsOf(refused)}`);
  check('R3', 'a refused delete still fails the run: exit 1, failed: delete (HTTP 403), deleted 1 of 3, no DELETE after it', refused.code === 1 && refused.stderr === 'prune-build-images: failed: delete (HTTP 403); build versions found 11, kept 8, young 3, deleted 1 of 3\n' && JSON.stringify(refused.deletes) === '[1400,1045]');
  const outputs = [r1, r2, bad, nan, refused].map((o) => o.stdout + o.stderr).join('');
  check('R3', 'no printed line holds the token, the owner or a version id', !outputs.includes(TOKEN) && !outputs.includes(OWNER) && !/\b(1001|1006|1029|1030|1031|1045|1400|2001|2002|300[1-7])\b/.test(outputs));
  });
  verdict('R3');

  // ---------------------------------------------------------------- R4 and M7: the runbook and the comments
  const docTests = await runNode(['--test', '--test-reporter=tap', 'tests/deploy-runbook.test.mjs', 'tests/build-image-retention-comments.test.mjs']);
  const tap = docTests.stdout.split('\n').filter((line) => /^(not )?ok \d+ - /.test(line));
  const testLine = (start) => tap.filter((line) => line.replace(/^(not )?ok \d+ - /, '').startsWith(start));
  const passed = (start) => testLine(start).length > 0 && testLine(start).every((line) => line.startsWith('ok '));
  const runbook = readFileSync(join(ROOT, 'docs', 'DEPLOY.md'), 'utf8');
  const flatRunbook = runbook.replace(/\s+/g, ' ');
  const workflow = readFileSync(join(ROOT, '.github', 'workflows', 'release.yml'), 'utf8');
  const quote = (text, from, to) => {
    const start = text.indexOf(from);
    if (start < 0) return null;
    const end = text.indexOf(to, start + from.length);
    return end < 0 ? null : text.slice(start, end + to.length);
  };

  await guard('R4', async () => {
  say('== R4: the runbook states the 30-day keep, what to do past it and the open-branch check; the comments match the rule');
  did('ran `node --test` on tests/deploy-runbook.test.mjs and tests/build-image-retention-comments.test.mjs (its run serves M7 too)');
  saw(`the test run: exit ${docTests.code}; ${/# pass (\d+)/.exec(docTests.stdout)?.[0] ?? '# pass ?'}, ${/# fail (\d+)/.exec(docTests.stdout)?.[0] ?? '# fail ?'}`);
  for (const start of ['Q6', 'Q5', 'Q7, Q8 (TASK-65.1)', 'Edge case (TASK-65, R4)', 'a broken copy (TASK-65.1 Q8)', 'a broken copy (Edge case, R4)']) {
    for (const line of testLine(start)) saw(line);
  }
  const keep = quote(flatRunbook, 'A `build-<SHA>` image is kept for at least 30 days', 'uses that digest for the connection check.');
  const mark = quote(flatRunbook, "and checks that each one's", 'A branch without the rule is a failing item, for the Manager.');
  const merge = quote(flatRunbook, 'Until `main` has the fix', 'merging `main` is enough');
  const comments = workflow.split('\n').filter((line) => /^\s*#/.test(line)).map((line) => line.replace(/^\s*#\s?/, '')).join(' ').replace(/\s+/g, ' ');
  saw(`docs/DEPLOY.md: ${oneLine(keep)}`);
  saw(`docs/DEPLOY.md: ${oneLine(mark)}`);
  saw(`docs/DEPLOY.md: ${oneLine(merge)}`);
  saw(`release.yml's comments say "beyond the newest five and older than 30 days" ${comments.split('beyond the newest five and older than 30 days').length - 1} times`);
  check('R4', 'the runbook, comment and broken-copy tests named above pass', ['Q6', 'Q5', 'Q7, Q8 (TASK-65.1)', 'Edge case (TASK-65, R4)', 'a broken copy (TASK-65.1 Q8)', 'a broken copy (Edge case, R4)'].every(passed));
  check('R4', 'the runbook text holds the 30-day keep, the re-verify past 30 days, the mark with its age, and never by merging main alone', keep !== null && keep.includes('more than 30 days') && mark !== null && mark.includes('"beyond the newest five and older than 30 days"') && merge !== null && merge.includes('never by merging `main` alone'));
  check('R4', "release.yml's header and prune-step comments state the rule with its age", comments.split('beyond the newest five and older than 30 days').length - 1 >= 2);
  });
  verdict('R4');

  // ---------------------------------------------------------------- M1, M2, M5: the migration user and the grants
  await guard('M1', async () => {
  say('== M1: migrations apply as the migration user; the service user can use every table and read the journal but cannot create');
  m1 = await roleDatabase('m1');
  did(`made database ${m1.name}, owned by ${m1.mig} (LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE), and ${m1.svc} with CONNECT only`);
  did(`ran \`node src/db/migrate.ts\` in shared/ with MIGRATION_DATABASE_URL=${masked(m1.migUrl)} and DATABASE_URL=${masked(m1.svcUrl)}`);
  const m1Run = await migrate({ MIGRATION_DATABASE_URL: m1.migUrl, DATABASE_URL: m1.svcUrl });
  const m1Lines = logLines(m1Run);
  saw(`exit ${m1Run.code}; stderr ${oneLine(m1Run.stderr)}`);
  for (const line of m1Lines) saw(`log: ${shownLine(line)}`);
  m1Tables = await tablesOf(m1);
  const owners = await m1.admin(`select distinct pg_get_userbyid(c.relowner) as owner from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'drizzle')`);
  const m1Journal = await journalCount(m1);
  saw(`tables in public: ${m1Tables.join(', ')}; their owner: ${owners.map((r) => r.owner).join(', ')}; journal rows: ${m1Journal} (the migrations folder holds ${MIGRATIONS})`);
  const privileges = await m1.admin(
    `select c.relname as name, has_table_privilege($1, c.oid, 'SELECT') and has_table_privilege($1, c.oid, 'INSERT') and has_table_privilege($1, c.oid, 'UPDATE') and has_table_privilege($1, c.oid, 'DELETE') as rw,
            has_table_privilege($1, c.oid, 'TRUNCATE') or has_table_privilege($1, c.oid, 'REFERENCES') or has_table_privilege($1, c.oid, 'TRIGGER') as more
     from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r', 'p')`,
    [m1.svc],
  );
  const schemaCreate = await m1.admin(`select has_schema_privilege($1, 'public', 'CREATE') or has_schema_privilege($1, 'drizzle', 'CREATE') as create_any`, [m1.svc]);
  saw(`${m1.svc}: SELECT, INSERT, UPDATE, DELETE on ${privileges.filter((p) => p.rw).length} of ${privileges.length} tables; TRUNCATE, REFERENCES or TRIGGER on ${privileges.filter((p) => p.more).length}; CREATE on public or drizzle: ${schemaCreate[0].create_any}`);
  const service = await asService(m1.svcUrl, [
    `insert into users (label, token_hash) values ('pw65 walk user', 'pw65-synthetic-hash')`,
    `update users set token_hint = 'pw65' where label = 'pw65 walk user'`,
    `select id from users where label = 'pw65 walk user'`,
    `select count(*) from drizzle.__drizzle_migrations`,
    `delete from users where label = 'pw65 walk user'`,
    `create table pw65_not_allowed (a int)`,
  ]);
  saw(`as ${m1.svc}: insert into users ${service[0].ok ? 'ok' : service[0].code}; update ${service[1].ok ? 'ok' : service[1].code}; select ${service[2].ok ? `ok, ${service[2].rows} row` : service[2].code}; read the journal ${service[3].ok ? 'ok' : service[3].code}; delete ${service[4].ok ? 'ok' : service[4].code}; create table ${service[5].ok ? 'ok' : `refused, ${service[5].code}`}`);
  check('M1', 'exit 0, stderr empty, the lines `migrations applied` then `migration grants applied`', m1Run.code === 0 && m1Run.stderr === '' && m1Lines.map((l) => l.msg).join('|') === 'migrations applied|migration grants applied');
  check('M1', 'every migration applied, and the tables are owned by the migration role', m1Journal === MIGRATIONS && m1Tables.length > 0 && owners.length === 1 && owners[0].owner === m1.mig);
  check('M1', 'the service role may SELECT, INSERT, UPDATE, DELETE every table, and nothing more', privileges.length === m1Tables.length && privileges.every((p) => p.rw && !p.more));
  check('M1', 'the service role writes and reads a user, reads the journal, and cannot create a table (42501)', service.slice(0, 5).every((o) => o.ok) && service[2].rows === 1 && !service[5].ok && service[5].code === '42501' && schemaCreate[0].create_any === false);
  check('M1', 'the log names no role and holds no password', ![m1.mig, m1.svc].some((v) => (m1Run.stdout + m1Run.stderr).includes(v)));
  });
  verdict('M1');

  await guard('M2', async () => {
  say('== M2: without MIGRATION_DATABASE_URL the migrator behaves as today and grants nothing');
  const m2 = await roleDatabase('m2');
  did(`made database ${m2.name} the same way; ran the entry with DATABASE_URL=${masked(m2.migUrl)} (the owner) and no MIGRATION_DATABASE_URL`);
  const m2Run = await migrate({ DATABASE_URL: m2.migUrl });
  const m2Lines = logLines(m2Run);
  saw(`exit ${m2Run.code}; stderr ${oneLine(m2Run.stderr)}`);
  for (const line of m2Lines) saw(`log: ${shownLine(line)}`);
  const acls = await m2.admin(`select count(*)::int as n from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'drizzle') and c.relacl is not null`);
  const m2Tables = await tablesOf(m2);
  const m2Journal = await journalCount(m2);
  saw(`tables in public: ${m2Tables.length}; journal rows: ${m2Journal}; relations in public and drizzle with any grant (relacl not null): ${acls[0].n}`);
  check('M2', 'exit 0, exactly one line `migrations applied`, no grant line', m2Run.code === 0 && m2Lines.length === 1 && m2Lines[0].msg === 'migrations applied');
  check('M2', 'every migration applied, and no relation has a grant', m2Journal === MIGRATIONS && m2Tables.length > 0 && acls[0].n === 0);
  });
  verdict('M2');

  await guard('M5', async () => {
  say('== M5: the grants run again and cover a new table; a failed grant exits 1 and the next run repairs it');
  did(`on ${m1.name} (M1's database), as ${m1.mig}, created a table added since: pw65_added`);
  await adminRun(m1.name, [[`set role ${id(m1.mig)}`], ['create table pw65_added (a int)'], ['reset role']]);
  const before = await asService(m1.svcUrl, ['select count(*) from pw65_added']);
  saw(`as ${m1.svc} before the second run: select from pw65_added ${before[0].ok ? 'ok' : `refused, ${before[0].code}`}`);
  did('ran the entry again with the same two variables');
  const again = await migrate({ MIGRATION_DATABASE_URL: m1.migUrl, DATABASE_URL: m1.svcUrl });
  for (const line of logLines(again)) saw(`log: ${shownLine(line)}`);
  const after = await asService(m1.svcUrl, ['select count(*) from pw65_added', 'insert into pw65_added values (1)']);
  saw(`exit ${again.code}; as ${m1.svc} after it: select from pw65_added ${after[0].ok ? 'ok' : after[0].code}, insert ${after[1].ok ? 'ok' : after[1].code}`);
  check('M5', 'the second run exits 0, applies nothing new, grants again, and the new table is covered', before[0].code === '42501' && again.code === 0 && logLines(again).map((l) => l.msg).join('|') === 'migrations applied|migration grants applied' && after.every((o) => o.ok));
  const absent = `pw65_absent_${hex(5)}`;
  const absentUrl = `postgres://${absent}:pw65mark@127.0.0.1:1/pw65_nodb`;
  secrets.add('pw65mark');
  const journalBefore = await journalCount(m1);
  did(`ran the entry with DATABASE_URL naming a role that does not exist, ${masked(absentUrl)} (its password, host and port are never used)`);
  const failed = await migrate({ MIGRATION_DATABASE_URL: m1.migUrl, DATABASE_URL: absentUrl });
  const failedLines = logLines(failed);
  saw(`exit ${failed.code}; stderr ${oneLine(failed.stderr)}`);
  for (const line of failedLines) saw(`log: ${shownLine(line)}`);
  const journalAfter = await journalCount(m1);
  saw(`journal rows before ${journalBefore}, after ${journalAfter}`);
  const failedText = failed.stdout + failed.stderr;
  check('M5', 'a failed grant: exit 1, `migrations applied` then `migration grants failed` (level 60, no other field), the migrations still applied', failed.code === 1 && failedLines.map((l) => l.msg).join('|') === 'migrations applied|migration grants failed' && failedLines[1].level === 60 && Object.keys(failedLines[1]).sort().join(',') === 'level,msg,service,time' && journalAfter === journalBefore);
  check('M5', 'the failure line holds no role name, server message or code', ![absent, m1.mig, 'does not exist', '42704', 'pw65mark'].some((v) => failedText.includes(v)));
  did('ran the entry again with the real service role: the repair');
  const repaired = await migrate({ MIGRATION_DATABASE_URL: m1.migUrl, DATABASE_URL: m1.svcUrl });
  for (const line of logLines(repaired)) saw(`log: ${shownLine(line)}`);
  check('M5', 'the next run exits 0 and grants', repaired.code === 0 && logLines(repaired).map((l) => l.msg).join('|') === 'migrations applied|migration grants applied');
  });
  verdict('M5');

  // ---------------------------------------------------------------- M6: the migration URL validated, never shown
  await guard('M6', async () => {
  say('== M6: MIGRATION_DATABASE_URL is validated as DATABASE_URL is, a doubtful user name is refused before any connection, and its value never appears');
  const connections = [];
  const listener = createTcpServer((socket) => {
    connections.push(Date.now());
    socket.destroy();
  });
  await new Promise((done) => listener.listen(0, '127.0.0.1', done));
  const port = listener.address().port;
  try {
    const at = (user, query = '') => `postgres://${user}:pw65mark@127.0.0.1:${port}/pw65_nodb${query}`;
    const cases = [
      ['--check, DATABASE_URL with a `user` query parameter', { MIGRATION_DATABASE_URL: at('pw65_mig'), DATABASE_URL: at('pw65_svc', '?user=pw65_other') }, ['--check']],
      ['--check, MIGRATION_DATABASE_URL with no user name', { MIGRATION_DATABASE_URL: at(''), DATABASE_URL: at('pw65_svc') }, ['--check']],
      ['--check, MIGRATION_DATABASE_URL with a bad percent sign in the user name', { MIGRATION_DATABASE_URL: at('pw65%zzmig'), DATABASE_URL: at('pw65_svc') }, ['--check']],
      ['--check, MIGRATION_DATABASE_URL that is not a URL', { MIGRATION_DATABASE_URL: 'not a url pw65mark', DATABASE_URL: at('pw65_svc') }, ['--check']],
      ['the migration run, MIGRATION_DATABASE_URL with no user name', { MIGRATION_DATABASE_URL: at(''), DATABASE_URL: at('pw65_svc') }, []],
    ];
    did(`started a TCP stand-in on 127.0.0.1 that counts connections; every URL below points at it, with a marker password (shown as ***)`);
    let allRefused = true;
    for (const [label, env, args] of cases) {
      const shown = Object.entries(env).map(([k, v]) => `${k}=${URL.canParse(v) ? masked(v) : '<not a URL, with the marker>'}`).join(' ');
      const out = await migrate(env, args);
      const text = out.stdout + out.stderr;
      // The run without --check ends on the config error's stack, which holds local paths: only its message is shown.
      const message = /Invalid configuration \((?:[A-Z_]+: [a-z_]+(?:; )?)+\)/.exec(text)?.[0] ?? null;
      saw(`${label} (${shown}): exit ${out.code}; ${args.length ? `stdout ${oneLine(out.stdout)}, stderr ${oneLine(out.stderr)}` : `the error's message ${oneLine(message)}`}`);
      const refused = args.length
        ? out.code === 1 && out.stdout === '' && out.stderr === 'connection check failed: config_invalid\n'
        : out.code === 1 && message !== null && message.includes('MIGRATION_DATABASE_URL') && out.stdout === '';
      allRefused &&= refused && !text.includes('pw65mark') && !text.includes('pw65_other');
    }
    const connectionsBefore = connections.length;
    saw(`connections the stand-in received: ${connectionsBefore}`);
    did('control: --check with certain user names pointed at the same stand-in');
    const control = await migrate({ MIGRATION_DATABASE_URL: at('pw65_mig'), DATABASE_URL: at('pw65_svc') }, ['--check']);
    saw(`exit ${control.code}; stderr ${oneLine(control.stderr)}; connections the stand-in received: ${connections.length}`);
    check('M6', 'each doubtful or malformed value: config_invalid, naming the variable, never the value or its password', allRefused);
    check('M6', 'none of them opened a connection (and the control did, so the stand-in can see one)', connectionsBefore === 0 && connections.length > 0);
  } finally {
    await new Promise((done) => listener.close(done));
  }
  // PostgreSQL reads the role name `public`, even quoted, as PUBLIC: every role. Granting to it would open the
  // tables to every role that can connect, so a DATABASE_URL whose user is `public` is refused like a doubtful one.
  const m6 = await roleDatabase('m6');
  const publicUrl = `postgres://public:pw65mark@127.0.0.1:1/pw65_nodb`;
  did(`made database ${m6.name} the same way; ran the migration (no --check) with MIGRATION_DATABASE_URL=${masked(m6.migUrl)} and DATABASE_URL=${masked(publicUrl)}`);
  const publicRun = await migrate({ MIGRATION_DATABASE_URL: m6.migUrl, DATABASE_URL: publicUrl });
  const publicText = publicRun.stdout + publicRun.stderr;
  const publicMessage = /Invalid configuration \((?:[A-Z_]+: [a-z_]+(?:; )?)+\)/.exec(publicText)?.[0] ?? null;
  const toPublic = await m6.admin(
    `select count(*)::int as n from (
       select a.grantee from pg_class c join pg_namespace n on n.oid = c.relnamespace, aclexplode(c.relacl) a where n.nspname in ('public', 'drizzle')
       union all
       select a.grantee from pg_namespace n, aclexplode(n.nspacl) a where n.nspname in ('public', 'drizzle') and a.grantor <> 'pg_database_owner'::regrole
     ) e where e.grantee = 0`,
  );
  const publicTables = await tablesOf(m6);
  saw(`exit ${publicRun.code}; stdout ${oneLine(publicRun.stdout)}; the error's message ${oneLine(publicMessage)}`);
  saw(`ACL entries for PUBLIC (grantee 0) on the relations of public and drizzle and on drizzle: ${toPublic[0].n}; tables in public: ${publicTables.length}`);
  check('M6', 'a DATABASE_URL whose user is `public`: exit 1, config_invalid naming DATABASE_URL only, nothing applied', publicRun.code === 1 && publicRun.stdout === '' && publicMessage === 'Invalid configuration (DATABASE_URL: custom)' && publicTables.length === 0);
  check('M6', 'and PUBLIC holds no ACL entry (grantee 0), and the output holds no password', toPublic[0].n === 0 && !publicText.includes('pw65mark'));
  });
  verdict('M6');

  // ---------------------------------------------------------------- M3, M4: the connection check
  await guard('M3', async () => {
  say('== M3: on the restricted role alone the migration fails as DRAFT-16 did, and the connection check catches it first, also for a missing DATABASE_URL role');
  const m3 = await roleDatabase('m3');
  did(`made database ${m3.name}; ran \`node src/db/migrate.ts --check\` with only DATABASE_URL=${masked(m3.svcUrl)} (the CONNECT-only role)`);
  const m3Before = await snapshot(m3);
  const m3Check = await migrate({ DATABASE_URL: m3.svcUrl }, ['--check']);
  const m3CheckChanged = (await snapshot(m3)) !== m3Before;
  saw(`exit ${m3Check.code}; stdout ${oneLine(m3Check.stdout)}; stderr ${oneLine(m3Check.stderr)}; the database changed: ${m3CheckChanged}`);
  check('M3', '--check as the restricted role: only `connection check failed: migration_rights`, exit 1', m3Check.code === 1 && m3Check.stdout === '' && m3Check.stderr === 'connection check failed: migration_rights\n');
  did('ran the migration (no --check) as that role alone');
  const m3Run = await migrate({ DATABASE_URL: m3.svcUrl });
  const drizzleMissing = await m3.admin(`select to_regnamespace('drizzle') is null as missing`);
  const m3Tables = await tablesOf(m3);
  saw(`exit ${m3Run.code}; ${logLines(m3Run).map((l) => `log: ${shownLine(l)}`).join(' | ')}; schema drizzle missing: ${drizzleMissing[0].missing}; tables in public: ${m3Tables.length}`);
  check('M3', 'the migration as that role: exit 1, `migration failed`, nothing applied', m3Run.code === 1 && logLines(m3Run).some((l) => l.msg === 'migration failed' && l.level === 60) && drizzleMissing[0].missing === true && m3Tables.length === 0);
  const missingRole = `pw65_absent_${hex(5)}`;
  did(`ran --check with MIGRATION_DATABASE_URL=${masked(m3.migUrl)} (the owner, who may create) and DATABASE_URL naming a role that does not exist`);
  const m3MissingBefore = await snapshot(m3);
  const m3Missing = await migrate({ MIGRATION_DATABASE_URL: m3.migUrl, DATABASE_URL: `postgres://${missingRole}:pw65mark@127.0.0.1:1/pw65_nodb` }, ['--check']);
  const m3MissingChanged = (await snapshot(m3)) !== m3MissingBefore;
  saw(`exit ${m3Missing.code}; stdout ${oneLine(m3Missing.stdout)}; stderr ${oneLine(m3Missing.stderr)}; the database changed: ${m3MissingChanged}`);
  check('M3', 'a missing service role: only `connection check failed: migration_rights`, exit 1', m3Missing.code === 1 && m3Missing.stdout === '' && m3Missing.stderr === 'connection check failed: migration_rights\n');
  const m3Text = m3Check.stdout + m3Check.stderr + m3Missing.stdout + m3Missing.stderr;
  check('M3', 'the check output holds no role or database name, password or server message', ![m3.mig, m3.svc, m3.name, missingRole, 'pw65mark', 'permission denied', '42501'].some((v) => m3Text.includes(v)));
  check('M3', 'the two --check runs changed nothing (schemas, relations, the database and schema acls)', !m3CheckChanged && !m3MissingChanged);
  });
  verdict('M3');

  await guard('M4', async () => {
  say('== M4: the connection check prints connected, the count and migration rights: ok, and changes nothing');
  const m4 = await roleDatabase('m4');
  const m4Before = await snapshot(m4);
  const schemasBefore = JSON.parse(m4Before).schemas.map((s) => s.nspname);
  did(`made database ${m4.name}; schemas before: ${schemasBefore.join(', ')}`);
  did(`ran --check with MIGRATION_DATABASE_URL=${masked(m4.migUrl)} and DATABASE_URL=${masked(m4.svcUrl)}`);
  const m4Check = await migrate({ MIGRATION_DATABASE_URL: m4.migUrl, DATABASE_URL: m4.svcUrl }, ['--check']);
  const m4After = await snapshot(m4);
  saw(`exit ${m4Check.code}; stdout ${oneLine(m4Check.stdout)}; stderr ${oneLine(m4Check.stderr)}`);
  saw(`schemas after: ${JSON.parse(m4After).schemas.map((s) => s.nspname).join(', ')}; schemas, relations and every acl the same: ${m4After === m4Before}`);
  check('M4', 'a fresh database: exactly `connected`, `0 applied`, `migration rights: ok`, exit 0', m4Check.code === 0 && m4Check.stdout === 'connected\n0 applied\nmigration rights: ok\n' && m4Check.stderr === '');
  check('M4', 'the check changed nothing (schemas, relations, the database and schema acls)', m4After === m4Before);
  did(`ran the migration with the same variables, then --check again`);
  await migrate({ MIGRATION_DATABASE_URL: m4.migUrl, DATABASE_URL: m4.svcUrl });
  const migrated = await snapshot(m4);
  const m4Again = await migrate({ MIGRATION_DATABASE_URL: m4.migUrl, DATABASE_URL: m4.svcUrl }, ['--check']);
  saw(`exit ${m4Again.code}; stdout ${oneLine(m4Again.stdout)}; unchanged by the check: ${(await snapshot(m4)) === migrated}`);
  check('M4', 'after the migration: `connected`, the count of every migration, `migration rights: ok`, and nothing changed', m4Again.code === 0 && m4Again.stdout === `connected\n${await journalCount(m4)} applied\nmigration rights: ok\n` && (await snapshot(m4)) === migrated);
  check('M4', 'the check output holds no role or database name', ![m4.mig, m4.svc, m4.name].some((v) => (m4Check.stdout + m4Again.stdout).includes(v)));
  });
  verdict('M4');

  await guard('M7', async () => {
  say('== M7: the runbook names the owner step\'s four facts and the third line');
  const facts = quote(flatRunbook, 'the four facts that must hold are:', 'the job alone.');
  const steps = quote(flatRunbook, '1. **Secret groups:**', 'no name of the string\'s user.');
  const block = /```text\nconnected\n0 applied\nmigration rights: ok\n```/.test(runbook);
  const rightsRow = runbook.split('\n').find((line) => line.startsWith('| `migration_rights` |')) ?? null;
  saw(`docs/DEPLOY.md: ${oneLine(steps)}`);
  saw(`docs/DEPLOY.md: ${oneLine(facts)}`);
  saw(`docs/DEPLOY.md: the three-line block present: ${block}; the class row: ${oneLine(rightsRow)}`);
  for (const start of ['M7 (TASK-65.3)', 'C3:', 'a broken copy (TASK-65.3 K11)']) for (const line of testLine(start)) saw(line);
  check('M7', 'the runbook tests for the owner step, the connection check and their broken copies pass', ['M7 (TASK-65.3)', 'C3:', 'a broken copy (TASK-65.3 K11)'].every(passed));
  check('M7', 'the text names a separate group, only the _ADMIN string, the alias MIGRATION_DATABASE_URL, the job alone, and the three lines', facts === 'the four facts that must hold are: a separate group, only the `_ADMIN` connection string, the alias `MIGRATION_DATABASE_URL`, the job alone.' && steps !== null && steps.includes('Tick only the connection string whose name ends in `_ADMIN`') && steps.includes('Never to the service `media-mcp`') && block && rightsRow !== null);
  });
  verdict('M7');

  say('== M8: live, the migration job applies every migration and the service is ready');
  say('OPEN: live Release evidence (the Pre-launch connection check, the deploy\'s migration run and the smoke checks): not Delivery\'s');
  say();
}

let failedRun = false;
try {
  await walk();
} catch (error) {
  failedRun = true;
  say(`the walk stopped: ${error instanceof Error ? error.message : 'an error'}`);
} finally {
  await dropAll();
}
const leftover = await adminRun(null, [[`select (select count(*)::int from pg_roles where rolname like 'pw65\\_%') + (select count(*)::int from pg_database where datname like 'pw65\\_%') as n`]]);
const text = printed.join('\n');
const leaked = [...secrets].filter((value) => value && text.includes(value));
say('== Summary');
for (const criterion of ['R1', 'R2', 'R3', 'R4', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7']) {
  const mine = results.filter((r) => r.criterion === criterion);
  say(`  ${criterion}: ${mine.length > 0 && mine.every((r) => r.ok) ? 'PASS' : 'FAIL'}`);
}
say('  M8: OPEN (live Release evidence)');
say(`  roles and databases left behind: ${leftover[0].rows[0].n}; a password, the token or a local path in this output: ${leaked.length === 0 ? 'none' : 'FOUND'}`);
const ok = !failedRun && results.length > 0 && results.every((r) => r.ok) && leftover[0].rows[0].n === 0 && leaked.length === 0;
say(ok ? '  All proofs PASS.' : '  A proof FAILED.');
process.exitCode = ok ? 0 : 1;
