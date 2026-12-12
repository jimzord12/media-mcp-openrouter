// The Proof Walk of Repair Milestone 2 of Pit Stop 5 (TASK-93, "the mutation runner runs one project, named test
// files and root code, and cleans up when stopped"). It runs the real runner, shared/scripts/mutate.mjs, on this
// repository, once or more for each acceptance criterion of TASK-93.1, TASK-93.2 and TASK-93.3, checks each result
// itself (exit code and lines), and prints, per criterion, what it did, what it saw and PASS or FAIL. Run it from the
// repository root:
//
//   TEST_DATABASE_URL=postgres://<user>:<password>@<host>:<port>/<database> \
//     node docs/specs/v1-video-submissions/repair-5/proof-walk-milestone-2/walk.mjs \
//     > docs/specs/v1-video-submissions/repair-5/proof-walk-milestone-2/output.txt
//
// It exits 0 only when every proof passes, and takes about 30 to 70 seconds. It needs:
// - Linux (it reads /proc to find processes left in a scratch copy), Node 26, the root's `npm ci` and `pnpm install`
//   in shared/: the runner starts Vitest from shared/node_modules, and links the root node_modules in root mode;
// - TEST_DATABASE_URL, as for `pnpm run test:integration`: two runs name one integration spec,
//   tests/integration/users.spec.ts, whose tests make and drop their own scratch database. No run that the walk
//   stops reaches the integration project, so no stop leaves a scratch database behind.
//
// Its mutations are of real files (shared/src/auth/secrets.ts, scripts/check-links.mjs), made by the runner in its own
// scratch copy, never in the checkout: the walk checks that the checkout's `git status --short --ignored`, its
// node_modules folders and the mutated files are the same after each run, that no .review-mutate-* folder is left,
// that no process is left running in a scratch copy, and that no mutate-fixture-* folder of the runner's own tests is
// left in the temp directory. Four runs are stopped by a signal: three unit runs, one of them by a Ctrl+C to the whole
// process group, and one root run. The two stopped runs of the whole unit project skip the runner's own tests
// (--skip-test '^mutate\.mjs '): killed mid-test, those leave their fixture folders behind, as their cleanup never
// runs. The runner now leaves those tests out of a whole-unit run itself, so the option is kept as a second guard.
// It calls no outside service, and prints no password and no local path (the repository's path is <repo>).
//
// Each proof was shown able to fail: able-to-fail.txt beside this file lists each break made in a scratch copy of the
// repository, and the criteria this walk marked FAIL there.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url)).replace(/\/$/, '');
const SHARED = path.join(ROOT, 'shared');
const RUNNER = path.join(SHARED, 'scripts', 'mutate.mjs');
const DATABASE_URL = process.env.TEST_DATABASE_URL;
if (!DATABASE_URL) {
  console.error('TEST_DATABASE_URL is not set: see the header of this file.');
  process.exit(2);
}

// ------------------------------------------------------------------ output and results
const printed = [];
const results = [];
const secrets = [DATABASE_URL, decodeURIComponent(new URL(DATABASE_URL).password)].filter(Boolean);
const masked = (text) => {
  let out = String(text).replaceAll(ROOT, '<repo>');
  for (const secret of secrets) out = out.replaceAll(secret, '***');
  return out;
};
const say = (line = '') => {
  const text = masked(line);
  printed.push(text);
  console.log(text);
};
const did = (text) => say(`  did:  ${text}`);
const saw = (text) => say(`  saw:  ${text}`);
function check(criteria, label, ok) {
  for (const criterion of [criteria].flat()) results.push({ criterion, ok });
  say(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}`);
}
const oneLine = (text) => JSON.stringify(text);
const lines = (text) => {
  const all = text.split('\n');
  if (all.at(-1) === '') all.pop();
  return all;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ------------------------------------------------------------------ the mutation lists, in a temp folder of the walk
const lists = fs.mkdtempSync(path.join(os.tmpdir(), 'pw93-'));
let listCount = 0;
function listFile(mutations) {
  listCount += 1;
  const file = path.join(lists, `list-${listCount}.json`);
  fs.writeFileSync(file, JSON.stringify(mutations, null, 2));
  return file;
}

// shared/ mutations, relative to shared/.
const hintOfFive = {
  file: 'src/auth/secrets.ts',
  find: 'hint: token.slice(-4)',
  replace: 'hint: token.slice(-5)',
  note: 'a hint of five characters',
};
const shortPattern = {
  file: 'src/auth/secrets.ts',
  find: '[A-Za-z0-9_-]{43}$/',
  replace: '[A-Za-z0-9_-]{42}$/',
  note: 'a token pattern one character short',
};
const shortSecret = {
  file: 'src/auth/secrets.ts',
  find: 'randomBytes(32)',
  replace: 'randomBytes(31)',
  note: 'a secret of 31 bytes',
};
const alwaysMatch = {
  file: 'src/auth/secrets.ts',
  find: 'return timingSafeEqual(left, right);',
  replace: 'return left.length === right.length;',
  note: 'any two secrets match',
};
const findsNothing = { file: 'src/auth/secrets.ts', find: 'not in the file', replace: 'x', note: 'finds nothing' };
// Root mutations, relative to the repository root.
const slugUnderscore = {
  file: 'scripts/check-links.mjs',
  find: ".replaceAll(' ', '-')",
  replace: ".replaceAll(' ', '_')",
  note: 'slugs join words with _',
};
const usageChanged = {
  file: 'scripts/check-links.mjs',
  find: "console.error('usage: node scripts/check-links.mjs [root]');",
  replace: "console.error('usage: check-links');",
  note: 'the usage text changed',
};
const rootInvalid = [
  { file: 'shared/src/auth/secrets.ts', find: 'randomBytes(32)', replace: 'randomBytes(31)', note: 'a file in shared/' },
  { file: 'scripts/no-such-script.mjs', find: 'a', replace: 'b', note: 'a missing file' },
  { file: 'dist/server/index.js', find: 'export', replace: 'x', note: 'the built Worker' },
];

// ------------------------------------------------------------------ the checkout's state, and processes left behind
const hashOf = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function checkoutState() {
  const git = spawnSync('git', ['status', '--short', '--ignored'], { cwd: ROOT, encoding: 'utf8' });
  const listing = (folder) => (fs.existsSync(folder) ? fs.readdirSync(folder).sort() : null);
  return {
    gitStatus: git.status === 0 ? git.stdout : `git status failed: ${git.stderr}`,
    copies: copiesNow(),
    rootNodeModules: listing(path.join(ROOT, 'node_modules')),
    sharedNodeModules: listing(path.join(SHARED, 'node_modules')),
    sharedVitest: fs.existsSync(path.join(SHARED, 'node_modules', 'vitest', 'vitest.mjs')),
    mutatedFiles: [path.join(SHARED, 'src/auth/secrets.ts'), path.join(ROOT, 'scripts/check-links.mjs')].map(hashOf),
  };
}
// Every process whose working folder is in a scratch copy of this repository: Vitest, its workers and node --test's
// file processes all run there.
function processesInCopies() {
  const found = [];
  for (const name of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(name)) continue;
    let cwd;
    try {
      cwd = fs.readlinkSync(`/proc/${name}/cwd`);
    } catch {
      continue;
    }
    if (cwd.startsWith(path.join(ROOT, '.review-mutate-'))) found.push(Number(name));
  }
  return found;
}
// The fixture folders the runner's own tests make in the temp directory, and remove when they finish.
const fixtureFolders = () => fs.readdirSync(os.tmpdir()).filter((name) => name.startsWith('mutate-fixture-'));
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function processesAfter(limit = 10_000) {
  for (const start = Date.now(); Date.now() - start < limit; await pause(100)) {
    if (processesInCopies().length === 0) return [];
  }
  return processesInCopies();
}

// ------------------------------------------------------------------ the runner
const usageInHeader = fs
  .readFileSync(RUNNER, 'utf8')
  .split('\n')
  .find((line) => line.startsWith('//   node scripts/mutate.mjs '));
const usage = `Usage: ${usageInHeader?.slice('//   '.length)}`;
const header = (() => {
  const all = fs.readFileSync(RUNNER, 'utf8').split('\n');
  const end = all.findIndex((line) => !line.startsWith('//'));
  return all
    .slice(0, end)
    .map((line) => line.replace(/^\/\/ ?/, '').trim())
    .join(' ');
})();

const copiesNow = () => fs.readdirSync(ROOT).filter((name) => name.startsWith('.review-mutate-'));

// Starts the runner with Node, as an agent does. `stop` sends a signal to the runner's pid, or with `group` to its
// whole process group (as Ctrl+C in a terminal does): after `afterMs`, once its first stdout line is printed, or
// with `whileCopying` as soon as a new scratch copy folder exists (the runner listens from just before it makes it).
function runRunner(args, { cwd = SHARED, stop } = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(process.execPath, [RUNNER, ...args], { cwd, env: process.env, detached: stop?.group === true });
    let stdout = '';
    let stderr = '';
    let sentAt;
    const send = () => {
      if (sentAt !== undefined) return;
      sentAt = Date.now();
      process.kill(stop.group ? -child.pid : child.pid, stop.signal);
    };
    child.stdout.setEncoding('utf8').on('data', (chunk) => {
      stdout += chunk;
      if (stop?.afterFirstLine && stdout.includes('\n')) send();
    });
    child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
    const timer = stop?.afterMs === undefined ? undefined : setTimeout(send, stop.afterMs);
    const copiesBefore = copiesNow();
    const poll = stop?.whileCopying
      ? setInterval(() => {
          if (copiesNow().some((name) => !copiesBefore.includes(name))) send();
        }, 5)
      : undefined;
    const limit = setTimeout(() => child.kill('SIGKILL'), 600_000);
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      clearInterval(poll);
      clearTimeout(limit);
      const ended = Date.now();
      resolve({
        code,
        signal,
        stdout,
        stderr,
        out: lines(stdout),
        err: lines(stderr),
        seconds: ((ended - started) / 1000).toFixed(1),
        stopSeconds: sentAt === undefined ? undefined : ((ended - sentAt) / 1000).toFixed(1),
      });
    });
  });
}
const command = (args, cwd) =>
  `${cwd === ROOT ? '' : '(from shared/) '}node ${cwd === ROOT ? 'shared/' : ''}scripts/mutate.mjs ${args
    .map((arg) => (arg.startsWith(lists) ? '<list>' : /\s/.test(arg) ? `'${arg}'` : arg))
    .join(' ')}`;
function show(run) {
  saw(`exit ${run.code}${run.signal ? ` signal ${run.signal}` : ''} after ${run.seconds} s`);
  for (const line of run.out) saw(`stdout: ${line}`);
  for (const line of run.err) saw(`stderr: ${line}`);
}

// Runs the runner and checks the checkout is the same afterwards and nothing is left running in a copy.
async function walkRun(criteria, mutations, args, options = {}) {
  const cwd = options.cwd ?? SHARED;
  const full = mutations === null ? args : [listFile(mutations), ...args];
  const fixturesBefore = fixtureFolders();
  const before = checkoutState();
  did(`ran ${command(full, cwd)}${options.what ? `: ${options.what}` : ''}`);
  const run = await runRunner(full, { cwd, stop: options.stop });
  if (options.stop) {
    const to = options.stop.group ? 'its process group (as Ctrl+C does)' : 'its pid alone';
    const when = options.stop.afterFirstLine
      ? 'once its first result line was printed'
      : options.stop.whileCopying
        ? 'as soon as its new scratch copy folder existed'
        : `${options.stop.afterMs} ms after its start`;
    did(`sent ${options.stop.signal} to ${to}, ${when}; it ended ${run.stopSeconds} s later`);
  }
  show(run);
  if (options.stop) {
    check(criteria, 'it ended within 1 s of the signal: it stopped its test process rather than wait for it', Number(run.stopSeconds) < 1);
  }
  const left = await processesAfter();
  const after = checkoutState();
  const changed = Object.keys(before).filter((key) => !same(before[key], after[key]));
  check(
    criteria,
    'the checkout is as it was: git status --short --ignored, both node_modules, the mutated files; no .review-mutate-* folder',
    changed.length === 0 && after.copies.length === 0 && after.sharedVitest,
  );
  if (changed.length) saw(`changed: ${changed.join(', ')}`);
  check(criteria, 'no process is left running in a scratch copy', left.length === 0);
  for (const pid of left) process.kill(pid, 'SIGKILL');
  const newFixtures = fixtureFolders().filter((name) => !fixturesBefore.includes(name));
  if (newFixtures.length) {
    saw(`new in the temp directory: ${newFixtures.join(', ')}`);
    check(criteria, 'no fixture folder of the runner\'s own tests is left in the temp directory', false);
  }
  return run;
}

// ------------------------------------------------------------------ the walk
async function walk() {
  say('Proof Walk, Repair Milestone 2 of Pit Stop 5 (TASK-93): the mutation runner runs one project, named test files and');
  say('root code, and cleans up when stopped. The real runner on this repository; its mutations stay in its scratch copies.');
  say(`Node ${process.version}. The integration runs use the TEST_DATABASE_URL server, shown as ***.`);
  say();

  // TASK-93.1 #1: --integration-only, --unit-only, and the two together.
  say('== TASK-93.1 #1: --integration-only runs the integration project only, --unit-only the unit one, both are refused');
  const both = await walkRun('93.1 #1', [hintOfFive], ['--unit-only', '--integration-only']);
  check('93.1 #1', 'both together: exit 2, the message, then the usage line, nothing on stdout', both.code === 2 && both.stdout === '' && same(both.err, ['--unit-only and --integration-only cannot be used together.', usage]));
  const integrationOnly = await walkRun('93.1 #1', [hintOfFive], ['--integration-only', '--tests', 'tests/integration/users.spec.ts']);
  check('93.1 #1', 'with --integration-only the mutation is killed by the integration project, which the unit project would have killed first', integrationOnly.code === 0 && integrationOnly.out[0]?.startsWith('killed   src/auth/secrets.ts: a hint of five characters (integration: ') === true && !integrationOnly.stdout.includes('(unit'));
  const unitOnly = await walkRun('93.1 #1', [hintOfFive], ['--unit-only', '--tests', 'tests/unit/secrets.spec.ts', '--tests', 'tests/integration/users.spec.ts'], { what: '--unit-only with an integration file named too' });
  check('93.1 #1', 'with --unit-only an integration path is refused: it is no test file of the unit project', unitOnly.code === 2 && unitOnly.stdout === '' && same(unitOnly.err, ['No test file of the unit project matches --tests tests/integration/users.spec.ts.']));
  say();

  // TASK-93.1 #2: --tests names the files each project runs.
  say('== TASK-93.1 #2: with --tests, the baseline and every mutation run only the named test files, in each project');
  const narrowed = await walkRun('93.1 #2', [hintOfFive, alwaysMatch], ['--unit-only', '--tests', 'tests/unit/secrets.spec.ts']);
  check('93.1 #2', 'the hint mutation is killed by the named file', narrowed.out[0] === 'killed   src/auth/secrets.ts: a hint of five characters (unit: issueToken issues a well-formed user token with its hash and a four-character hint)');
  check('93.1 #2', 'the secretsMatch mutation survives: no test of secrets.spec.ts reaches it', narrowed.out[1] === 'SURVIVED src/auth/secrets.ts: any two secrets match (unit)' && narrowed.code === 1);
  const other = await walkRun('93.1 #2', [alwaysMatch], ['--unit-only', '--tests', 'tests/unit/playback-links.spec.ts'], { what: 'the same survivor against another unit file' });
  check('93.1 #2', 'another unit file kills it, so the survivor above is the narrowing, not a weak project', other.code === 0 && other.out[0]?.startsWith('killed   src/auth/secrets.ts: any two secrets match (unit: ') === true);
  const twoProjects = await walkRun('93.1 #2', [hintOfFive], ['--tests', 'tests/unit/secrets.spec.ts', '--tests', 'tests/integration/users.spec.ts'], { what: 'no project option, one file of each project' });
  check('93.1 #2', 'both projects run their own named file; the unit kill ends the mutation before the integration project', twoProjects.code === 0 && twoProjects.out[0] === 'killed   src/auth/secrets.ts: a hint of five characters (unit: issueToken issues a well-formed user token with its hash and a four-character hint)');
  say();

  // TASK-93.1 #3: a --tests path that matches no test file.
  say('== TASK-93.1 #3: named test files that match no test are refused before any mutation, with exit code 2');
  const unmatched = await walkRun('93.1 #3', [hintOfFive], ['--tests', 'tests/unit/no-such.spec.ts', '--tests', 'tests/unit/secrets.spec.ts']);
  check('93.1 #3', 'exit 2, one line for the unmatched path, nothing on stdout: no mutation reported', unmatched.code === 2 && unmatched.stdout === '' && same(unmatched.err, ['No test file of the unit or integration project matches --tests tests/unit/no-such.spec.ts.']));
  const folder = await walkRun('93.1 #3', [hintOfFive], ['--unit-only', '--tests', 'tests/unit']);
  check('93.1 #3', 'a folder of test files is refused too', folder.code === 2 && folder.stdout === '' && same(folder.err, ['No test file of the unit project matches --tests tests/unit.']));
  say();

  // TASK-93.1 #4: without the new options.
  say('== TASK-93.1 #4: without the new options the runner reports and exits as before');
  const plain = await walkRun('93.1 #4', [hintOfFive, findsNothing], ['--unit-only'], { what: 'the whole unit project, an option older than this Milestone' });
  check('93.1 #4', 'a killed line naming the unit test, and an invalid line', plain.out[0]?.startsWith('killed   src/auth/secrets.ts: a hint of five characters (unit: ') === true && plain.out[0].includes('issueToken issues a well-formed user token with its hash and a four-character hint') && plain.out[1] === 'invalid  src/auth/secrets.ts: finds nothing (find occurs 0 times)');
  check('93.1 #4', 'the summary, and exit 1 for the invalid entry', same(plain.out.slice(2), ['', '2 mutations: 1 killed, 0 survived, 1 invalid, 0 errors.']) && plain.code === 1 && plain.stderr === '');
  say();

  // TASK-93.1 #5: the header.
  say('== TASK-93.1 #5: the header gives the new options, and says a unit kill says nothing about the integration tests');
  saw(`the printed usage line: ${oneLine(both.err.at(-1))}`);
  check('93.1 #5', 'the printed usage line is the header\'s line', usageInHeader !== undefined && both.err.at(-1) === usage);
  check('93.1 #5', 'the header gives --integration-only and --tests', header.includes('--integration-only: the baseline and every mutation run the integration project only.') && header.includes('--tests <path>, repeatable: a test file, relative to shared/.'));
  check('93.1 #5', 'the header says a kill by the unit project says nothing about the integration tests', header.includes('The integration project runs only for a mutation the unit project did not kill, so a kill by the unit project says nothing about the integration tests.'));
  check('93.1 #5', 'and the runs above show it: the same mutation, killed by unit in the run of both projects, is also killed by integration alone', twoProjects.out[0]?.includes('(unit: ') === true && integrationOnly.out[0]?.includes('(integration: ') === true);
  say();

  // TASK-93.2 #1 to #4: root mode.
  say('== TASK-93.2 #1, #3: with --root, root files are mutated in the copy; a file in shared/, missing or not copied is invalid');
  saw(`in the checkout, dist/server/index.js exists: ${fs.existsSync(path.join(ROOT, 'dist/server/index.js'))}`);
  const root = await walkRun(['93.2 #1', '93.2 #3', '93.2 #4'], [slugUnderscore, usageChanged, ...rootInvalid], ['--root', '--tests', 'tests/check-links-edges.test.mjs'], { cwd: ROOT });
  check('93.2 #3', 'a root mutation killed, with the names of the failed tests', root.out[0] === 'killed   scripts/check-links.mjs: slugs join words with _ (root: a heading slug keeps combining marks, a repeated heading slug skips a numbered suffix already taken)');
  check('93.2 #3', 'a root mutation the named file does not reach: SURVIVED (root)', root.out[1] === 'SURVIVED scripts/check-links.mjs: the usage text changed (root)');
  check('93.2 #1', 'a file in shared/, a missing file and the built Worker (not copied) are invalid', same(root.out.slice(2, 5), [
    'invalid  shared/src/auth/secrets.ts: a file in shared/ (file is in shared/: mutate it without --root)',
    'invalid  scripts/no-such-script.mjs: a missing file (file is missing or outside the copy)',
    'invalid  dist/server/index.js: the built Worker (file is missing or outside the copy)',
  ]));
  check('93.2 #3', 'the summary and its survivor, exit 1', same(root.out.slice(5), ['', '5 mutations: 1 killed, 1 survived, 3 invalid, 0 errors.', 'Survivor: scripts/check-links.mjs: the usage text changed']) && root.code === 1 && root.stderr === '');
  say();

  say('== TASK-93.2 #2: with --root, only the --tests files run, with node --test; the refusals');
  const unnamed = await walkRun(['93.2 #2', '93.2 #4'], [slugUnderscore], ['--root', '--tests', 'tests/guard-main-edges.test.mjs'], { cwd: ROOT, what: 'the mutation killed above, against another root test file only' });
  check('93.2 #2', 'it survives: tests/check-links-edges.test.mjs, which killed it above, is not named and does not run', unnamed.code === 1 && unnamed.stderr === '' && unnamed.out[0] === 'SURVIVED scripts/check-links.mjs: slugs join words with _ (root)');
  const refusals = [
    [[], '--root needs at least one --tests path.'],
    [['--unit-only', '--tests', 'tests/check-links-edges.test.mjs'], '--root cannot be used with --unit-only or --integration-only.'],
    [['--integration-only', '--tests', 'tests/check-links-edges.test.mjs'], '--root cannot be used with --unit-only or --integration-only.'],
    [['--tests', 'tests/check-links-edges.test.mjs', '--skip-test', 'slug'], '--skip-test cannot be used with --root.'],
  ];
  for (const [options, message] of refusals) {
    const refused = await walkRun(['93.2 #2', '93.2 #4'], [slugUnderscore], ['--root', ...options], { cwd: ROOT });
    check('93.2 #2', `refused: exit 2, ${oneLine(message)} and the usage line`, refused.code === 2 && refused.stdout === '' && same(refused.err, [message, usage]));
  }
  for (const given of ['tests', 'shared/tests/unit/secrets.spec.ts']) {
    const refused = await walkRun(['93.2 #2', '93.2 #4'], [slugUnderscore], ['--root', '--tests', given], { cwd: ROOT });
    check('93.2 #2', `--tests ${given} refused before any mutation: exit 2, one line`, refused.code === 2 && refused.stdout === '' && same(refused.err, [`No test file of the root project matches --tests ${given}.`]));
  }
  say();


  say('== TASK-93.2 #5: the header says how root mode is called, and that it does not build the Worker');
  check('93.2 #5', 'the header gives --root and its needs', header.includes('--root: mutates root code, such as src/ and scripts/, against root test files run with node --test. It needs --tests'));
  check('93.2 #5', 'the header says a test that reads dist/ is not for it', header.includes('--root does not build the Worker, so a test that reads dist/ (such as tests/t01.test.mjs) is not for it and fails the baseline'));
  const dist = await walkRun(['93.2 #5', '93.2 #4'], [slugUnderscore], ['--root', '--tests', 'tests/t01.test.mjs'], { cwd: ROOT, what: 'tests/t01.test.mjs reads dist/, which the checkout holds' });
  check('93.2 #5', 'and it is so: the baseline fails, exit 2, nothing on stdout', dist.code === 2 && dist.stdout === '' && dist.err[0] === 'Baseline failed: the root project does not pass without mutations.');
  say();

  say('== TASK-93.2 #4: the runner removes its root copy and leaves the checkout\'s node_modules untouched');
  const rootRuns = results.filter((r) => r.criterion === '93.2 #4');
  check('93.2 #4', `every root run of #1 to #3 and #5 left the checkout as it was, its node_modules included, and nothing running (${rootRuns.length} checks)`, rootRuns.length > 0 && rootRuns.every((r) => r.ok));
  say();

  // TASK-93.3: stopped runs. A stop kills the tests in progress, and the runner's own tests (mutate-*.spec.ts) killed
  // mid-test leave their fixture folders in the temp directory, as their cleanup never runs: the whole-unit runs below
  // skip them by name. The baseline of the rest takes about 4 s and the one mutation as long, so a signal at 2 s lands
  // before any result line.
  const wholeUnit = ['--unit-only', '--skip-test', '^mutate\\.mjs '];
  say('== TASK-93.3 #1, #2, #3: a stopped run stops its tests, removes its copy, prints one stop line and exits 130 or 143');
  const sigint = await walkRun(['93.3 #1', '93.3 #3'], [hintOfFive], wholeUnit, { what: 'the whole unit project but the runner\'s own tests', stop: { signal: 'SIGINT', afterMs: 2000 } });
  check(['93.3 #1', '93.3 #2'], 'SIGINT during the baseline: exit 130, the stop line, no baseline line, nothing on stdout', sigint.code === 130 && sigint.signal === null && sigint.stdout === '' && same(sigint.err, ['Stopped by SIGINT after 0 of 1 mutations.']));
  const sigterm = await walkRun(['93.3 #1', '93.3 #3'], [hintOfFive, shortPattern, shortSecret], ['--unit-only', '--tests', 'tests/unit/secrets.spec.ts'], { stop: { signal: 'SIGTERM', afterFirstLine: true } });
  check(['93.3 #1', '93.3 #2'], 'SIGTERM during a mutation: exit 143, the one finished line, the stop line with its count, no summary', sigterm.code === 143 && sigterm.signal === null && same(sigterm.out, ['killed   src/auth/secrets.ts: a hint of five characters (unit: issueToken issues a well-formed user token with its hash and a four-character hint)']) && same(sigterm.err, ['Stopped by SIGTERM after 1 of 3 mutations.']));
  const rootStop = await walkRun(['93.3 #1', '93.3 #3'], [slugUnderscore], ['--root', '--tests', 'tests/check-links-edges.test.mjs'], { cwd: ROOT, what: 'root mode', stop: { signal: 'SIGTERM', whileCopying: true } });
  check(['93.3 #1', '93.3 #2'], 'SIGTERM to a root run while it copies: exit 143, the stop line, nothing on stdout', rootStop.code === 143 && rootStop.signal === null && rootStop.stdout === '' && same(rootStop.err, ['Stopped by SIGTERM after 0 of 1 mutations.']));
  const group = await walkRun(['93.3 #1', '93.3 #3'], [hintOfFive], wholeUnit, { what: 'as above, the runner a process group leader', stop: { signal: 'SIGINT', afterMs: 2000, group: true } });
  check(['93.3 #1', '93.3 #2'], 'Ctrl+C to the group during the baseline: exit 130, the stop line, nothing on stdout', group.code === 130 && group.signal === null && group.stdout === '' && same(group.err, ['Stopped by SIGINT after 0 of 1 mutations.']));
  say();

  say('== TASK-93.3 #4: the header says a stopped integration run can leave a scratch database and roles');
  check('93.3 #4', 'the header names the stop, its line and its codes', header.includes('A stop: on SIGINT (Ctrl+C) or SIGTERM the script stops the test run it started') && header.includes('prints "Stopped by <signal> after <k> of <n> mutations." on stderr and no summary, and exits with 130 after SIGINT or 143 after SIGTERM.'));
  check('93.3 #4', 'the header says what a stopped integration run leaves, and that the runner does not remove it', header.includes('a stopped integration run can leave on the TEST_DATABASE_URL server what its tests had created and not yet dropped: scratch databases (media_test_<hex>') && header.includes('login roles (media_migrator_<hex>, and media_service_<hex> or the prefix a test gives). The script does not remove them; drop them by hand.'));
  say();
}

const criteria = ['93.1 #1', '93.1 #2', '93.1 #3', '93.1 #4', '93.1 #5', '93.2 #1', '93.2 #2', '93.2 #3', '93.2 #4', '93.2 #5', '93.3 #1', '93.3 #2', '93.3 #3', '93.3 #4'];
let failedRun = false;
try {
  await walk();
} catch (error) {
  failedRun = true;
  say(`the walk stopped: ${error instanceof Error ? error.message : 'an error'}`);
} finally {
  fs.rmSync(lists, { recursive: true, force: true });
}
const copiesLeft = fs.readdirSync(ROOT).filter((name) => name.startsWith('.review-mutate-')).length;
const processesLeft = processesInCopies().length;
const text = printed.join('\n');
const leaked = [ROOT, ...secrets].some((value) => value && text.includes(value));
say('== Summary');
for (const criterion of criteria) {
  const mine = results.filter((r) => r.criterion === criterion);
  say(`  TASK-${criterion}: ${mine.length > 0 && mine.every((r) => r.ok) ? 'PASS' : 'FAIL'}`);
}
say(`  scratch copies left: ${copiesLeft}; processes left in a copy: ${processesLeft}; a password or a local path in this output: ${leaked ? 'FOUND' : 'none'}`);
const ok =
  !failedRun &&
  criteria.every((criterion) => {
    const mine = results.filter((r) => r.criterion === criterion);
    return mine.length > 0 && mine.every((r) => r.ok);
  }) &&
  copiesLeft === 0 &&
  processesLeft === 0 &&
  !leaked;
say(ok ? '  All proofs PASS.' : '  A proof FAILED.');
process.exitCode = ok ? 0 : 1;
