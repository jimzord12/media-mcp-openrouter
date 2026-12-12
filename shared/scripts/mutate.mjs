// Mutation check: applies exact-string mutations one at a time and reports which ones the tests do not catch.
//
//   node scripts/mutate.mjs <mutations.json> [--unit-only | --integration-only | --root] [--tests <path>]... [--skip-test <pattern>]
//
// Write the list as a .json file, using a PowerShell single-quoted here-string to keep dollar signs literal.
// The JSON file is an array of { "file": "src/...", "find": "<exact text>", "replace": "<exact text>", "note": "..." },
// with file relative to shared/, or, with --root, relative to the repository root and outside shared/. find must occur
// exactly once in the file: to make a repeated text unique, widen find over several lines to take in surrounding text
// that is not repeated, such as the variable's name, with JSON \n for the line breaks and the file's own indentation.
//
// The script never edits this checkout. Without --root it copies only shared/, to
// <repo root>/.review-mutate-<random>/shared (git-ignored), links node_modules into it with a junction, runs the unit
// and then the integration project once without mutations and then once per mutation, and removes the copy at the
// end. So a test that reads a file outside shared/ fails the baseline in the copy: do not write such a test, or leave
// it out with --skip-test.
// Without --tests, the unit project's runs leave out the runner's own tests,
// tests/unit/mutate-{narrowing,root,stop}.spec.ts, unless a mutation in the list is of scripts/mutate.mjs: they run the
// runner on fixtures, so they cannot kill a mutation of anything else and only slow each run. A run that mutates the
// runner itself should name those three specs with --tests.
// The integration project runs only for a mutation the unit project did not kill, so a kill by the unit project says
// nothing about the integration tests. To learn whether the integration tests kill a mutation, run it with
// --integration-only (with --tests to keep it short). The integration project needs TEST_DATABASE_URL, as for
// test:integration.
// --unit-only: the baseline and every mutation run the unit project only.
// --integration-only: the baseline and every mutation run the integration project only.
// --tests <path>, repeatable: a test file, relative to shared/. Each project runs only the named files that are its
// test files, and a project with no named file is not run. A path that is no test file of an allowed project refuses
// the run with exit code 2 before any mutation.
// --skip-test excludes full Vitest test names matching the regex from both baseline and mutation runs.
//
// --root: mutates root code, such as src/ and scripts/, against root test files run with node --test. It needs
// --tests, each a root test file relative to the repository root, and refuses --unit-only, --integration-only and
// --skip-test. A --tests path that is no file in the copy, or is in shared/, refuses the run with exit code 2 before
// any mutation; so does one that holds no test, with the same line, once the baseline has passed (node --test runs
// such a file as a passing test of its own). It copies the repository to <repo root>/.review-mutate-<random>, less
// .git and every node_modules, dist and .review-* entry, links the root node_modules into it when there is one, and
// removes the copy at the end.
// --root does not build the Worker, so a test that reads dist/ (such as tests/t01.test.mjs) is not for it and fails
// the baseline; nor does a test that needs .git. Name only test files that need neither.
//
// A stop: on SIGINT (Ctrl+C) or SIGTERM the script stops the test run it started (SIGTERM to it, SIGKILL after
// 10 seconds), removes its copy as at a normal end, prints "Stopped by <signal> after <k> of <n> mutations." on stderr
// and no summary, and exits with 130 after SIGINT or 143 after SIGTERM.
// What a stop leaves: a stopped integration run can leave on the TEST_DATABASE_URL server what its tests had created
// and not yet dropped: scratch databases (media_test_<hex>, made by createTestDatabase in
// tests/integration/helpers.ts, and media_roles_<hex>, made by createRoleDatabase in tests/support/database-roles.ts)
// and that helper's login roles (media_migrator_<hex>, and media_service_<hex> or the prefix a test gives). The script
// does not remove them; drop them by hand. Stopping a run whose tests include the runner's own (a mutation of
// scripts/mutate.mjs, or those specs named with --tests) can leave mutate-fixture-* folders in the temp directory, each
// with a node_modules link to remove first, never what it points to.
// Windows: only Ctrl+C is handled there. A SIGTERM or a kill from another process ends the script at once and leaves
// the copy, to be removed by hand: remove its node_modules junction first, never what it points to.
//
// Exit code: 0 when every mutation was killed, 1 when one survived, was invalid or could not be tested, 2 on a failed
// baseline, invalid command-line arguments (--root with --unit-only, --integration-only or --skip-test, or without
// --tests, among them) or a --tests path that matches no test file, and 2 also when the copy is left in place because
// its node_modules link could not be removed safely, a stopped run included. 130 after a stop by SIGINT, 143 after a
// stop by SIGTERM.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const shared = path.resolve(import.meta.dirname, '..');
const repoRoot = path.resolve(shared, '..');
const usage =
  'node scripts/mutate.mjs <mutations.json> [--unit-only | --integration-only | --root] [--tests <path>]... [--skip-test <pattern>]';
function commandLine() {
  try {
    const { values, positionals } = parseArgs({
      options: {
        'unit-only': { type: 'boolean' },
        'integration-only': { type: 'boolean' },
        root: { type: 'boolean' },
        tests: { type: 'string', multiple: true },
        'skip-test': { type: 'string' },
      },
      allowPositionals: true,
    });
    const problems = [];
    const [listFile] = positionals;
    if (!listFile || positionals.length !== 1) problems.push('Provide exactly one mutations file.');
    if (values['unit-only'] && values['integration-only']) {
      problems.push('--unit-only and --integration-only cannot be used together.');
    }
    if (values.tests?.includes('')) problems.push('--tests needs a non-empty path.');
    const pattern = values['skip-test'];
    if (pattern === '') problems.push('--skip-test needs a non-empty regular expression.');
    const root = values.root === true;
    if (root && (values['unit-only'] || values['integration-only'])) {
      problems.push('--root cannot be used with --unit-only or --integration-only.');
    }
    if (root && !values.tests) problems.push('--root needs at least one --tests path.');
    if (root && pattern !== undefined) problems.push('--skip-test cannot be used with --root.');
    if (problems.length) throw new Error(problems.join('\n'));
    // Search the entire name inside the lookahead, retaining any anchors in the supplied pattern.
    const skipPattern = pattern === undefined ? undefined : `^(?![\\s\\S]*(?:${new RegExp(pattern).source}))`;
    // With --root the root test files run as one "project" named root, in place of the Vitest projects.
    const allowed = root
      ? ['root']
      : values['unit-only']
        ? ['unit']
        : values['integration-only']
          ? ['integration']
          : ['unit', 'integration'];
    return { listFile, root, allowed, tests: values.tests, skipPattern };
  } catch (error) {
    console.error(error.message);
    console.error(`Usage: ${usage}`);
    process.exit(2);
  }
}
const { listFile, root, allowed, tests, skipPattern } = commandLine();
const mutations = JSON.parse(fs.readFileSync(path.resolve(listFile), 'utf8'));
if (!Array.isArray(mutations)) throw new Error('The mutations file must hold a JSON array.');

// From here to the exit a stop signal never ends the script by Node's default. The first one, while a test process
// runs or is still to start, stops the run: its test process is stopped, and the wait for it throws `stopped`. Once
// the last test process has ended (`over`), a stop signal changes nothing.
const stopped = new Error('Stopped by a signal.');
let stopSignal;
let over = false;
let running; // The test process being waited for, and how to end its wait.
function onStop(signal) {
  if (stopSignal || over) return;
  stopSignal = signal;
  running?.stop();
}
process.on('SIGINT', onStop);
process.on('SIGTERM', onStop);
// The projects the baseline and each mutation run, in order, and, with --tests, the test files each runs.
let projects = allowed;
const filesOf = new Map();

// With --root the copy is of the whole repository, and its tests run in its root; otherwise it is of shared/ alone.
const scratchRoot = path.join(repoRoot, `.review-mutate-${randomBytes(6).toString('hex')}`);
const scratch = root ? scratchRoot : path.join(scratchRoot, 'shared');
const junction = path.join(scratch, 'node_modules');
const linkedFrom = path.join(root ? repoRoot : shared, 'node_modules');
const notCopied = (name) =>
  (root && name === '.git') || name === 'node_modules' || name === 'dist' || name.startsWith('.review-');
let linked = false;
let realScratch;

function makeCopy() {
  const filter = (source) => !notCopied(path.basename(source));
  if (root) {
    // One cpSync of the repository cannot work: it refuses a target inside its source, even one the filter leaves out.
    fs.mkdirSync(scratch);
    for (const name of fs.readdirSync(repoRoot)) {
      if (!notCopied(name)) fs.cpSync(path.join(repoRoot, name), path.join(scratch, name), { recursive: true, filter });
    }
  } else {
    fs.cpSync(shared, scratch, { recursive: true, filter });
  }
  if (!root || fs.existsSync(linkedFrom)) {
    fs.symlinkSync(linkedFrom, junction, 'junction');
    linked = true;
  }
  realScratch = fs.realpathSync(scratch);
}

// Every test process starts here: Node with the copy as its working directory. It resolves with what spawnSync with
// utf8 encoding gives (error, stdout, stderr, status) once the process has ended and its output is read, or, in a
// stopped run, rejects with `stopped` once the process has exited, its output unread.
function nodeIn(args, env) {
  if (stopSignal) return Promise.reject(stopped);
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd: scratch, env });
    let stdout = '';
    let stderr = '';
    let error;
    let killer;
    let ended = false;
    const exited = () => child.exitCode !== null || child.signalCode !== null;
    const end = (status) => {
      if (ended) return;
      ended = true;
      running = undefined;
      clearTimeout(killer);
      if (stopSignal) {
        child.stdout.destroy();
        child.stderr.destroy();
        reject(stopped);
      } else {
        resolve({ error, stdout, stderr, status });
      }
    };
    child.stdout.setEncoding('utf8').on('data', (chunk) => (stdout += chunk));
    child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
    child.on('error', (failure) => {
      error = failure;
      if (child.pid === undefined) end(null);
    });
    child.on('exit', () => {
      if (stopSignal) end(null);
    });
    child.on('close', (code) => end(code));
    // The SIGTERM goes to the test process alone; it ends its own workers. SIGKILL only if it has not exited in 10 s.
    const stop = () => {
      if (exited() || child.pid === undefined) return end(null);
      child.kill('SIGTERM');
      killer = setTimeout(() => child.kill('SIGKILL'), 10_000);
    };
    running = { stop };
  });
}
const outputOf = (run) => `${run.error ?? ''}${run.stdout ?? ''}${run.stderr ?? ''}`.trim();
const tail = (text) => text.split('\n').slice(-5).join(' | ');

// Runs one project in the copy. The JSON report tells a test failure apart from a command that never ran.
// node_modules in the copy is the real one, so nothing may write there: Vitest runs through Node, not pnpm, whose
// dependency check reinstalls into it, and its caches and config bundling, which live there, are off.
const reportFile = path.join(scratch, '.mutate-report.json');
const caches = ['--no-cache', '--no-fsModuleCache', '--fsModuleCachePath=.mutate-cache', '--configLoader=native'];
const vitestIn = (vitestArgs) => nodeIn([path.join(junction, 'vitest', 'vitest.mjs'), ...vitestArgs]);
// The runner's own tests, which the unit project leaves out unless --tests is given or a mutation is of the runner.
// Vitest adds an --exclude glob, relative to the copy, to each project's own exclude list. The glob names the three
// files, so a later unit spec whose name starts with mutate- still runs.
const ownTests = 'tests/unit/mutate-{narrowing,root,stop}.spec.ts';
const mutatesRunner = (mutation) =>
  typeof mutation?.file === 'string' && normalised(mutation.file) === 'scripts/mutate.mjs';
async function runProject(project) {
  if (root) return runRootTests();
  fs.rmSync(reportFile, { force: true });
  // The --tests files go first, as positional file filters, so no option can take one as its value.
  const options = [...caches, '--reporter=json', '--outputFile=.mutate-report.json'];
  const vitestArgs = ['run', ...(filesOf.get(project) ?? []), '--project', project, ...options];
  if (project === 'unit' && !tests && !mutations.some(mutatesRunner)) vitestArgs.push('--exclude', ownTests);
  if (skipPattern) vitestArgs.push('-t', skipPattern);
  const run = await vitestIn(vitestArgs);
  let report;
  try {
    report = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
  } catch {
    report = undefined;
  }
  const failures = report ? report.numFailedTestSuites + report.numFailedTests : 0;
  if (run.status === 0 && report?.success === true) return { outcome: 'passed' };
  if (!run.error && run.status > 0 && failures > 0) {
    const failed = report.testResults?.filter((file) => file.status === 'failed') ?? [];
    const details = failed.flatMap((file) => {
      const tests = file.assertionResults.filter((test) => test.status === 'failed');
      return tests.length
        ? tests.map((test) => test.fullName)
        : [`${path.relative(scratch, file.name)} (suite failure)`];
    });
    return { outcome: 'failed', output: details.join(', ') };
  }
  return { outcome: 'error', output: outputOf(run) };
}

// The reporter of a root run: one JSON line per finished test and one for the final summary, to the report file and
// never to stdout. A failing todo test fails nothing, so it is written as passed. A file that fails outside any test is
// a failure at nesting 0 whose error carries the exit code of the file's process. A test or suite a file declares,
// also through a helper it imports, carries that file as its entryFile; the test node --test makes of a file that
// declares none, named by its path, carries no entryFile.
const rootReporter = `export default async function* (source) {
  for await (const { type, data } of source) {
    if (type === 'test:pass' || type === 'test:fail') {
      const error = data.details?.error;
      const failed = type === 'test:fail' && (data.todo === undefined || data.todo === false);
      yield JSON.stringify({
        failed,
        name: data.name,
        id: data.testId,
        parent: data.parentId,
        file: data.file,
        entryFile: data.entryFile,
        cause: error?.failureType,
        fileFailure: failed && data.nesting === 0 && typeof error === 'object' && error !== null && 'exitCode' in error,
      }) + '\\n';
    } else if (type === 'test:summary' && data.file === undefined) {
      yield JSON.stringify({ summary: true }) + '\\n';
    }
  }
}
`;
const rootReportFile = path.join(scratch, '.mutate-report.jsonl');
async function runRootTests() {
  fs.rmSync(rootReportFile, { force: true });
  // A test process started by node --test carries NODE_TEST_CONTEXT, and with it node --test runs no file and passes.
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const reporter = `--test-reporter=data:text/javascript,${encodeURIComponent(rootReporter)}`;
  const run = await nodeIn(
    ['--test', reporter, `--test-reporter-destination=${rootReportFile}`, ...(filesOf.get('root') ?? [])],
    env,
  );
  let entries;
  try {
    entries = fs
      .readFileSync(rootReportFile, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  } catch {
    entries = undefined;
  }
  const finished = entries?.some((entry) => entry.summary) === true;
  const failed = entries?.filter((entry) => entry.failed) ?? [];
  if (run.status === 0 && finished && !failed.length) {
    // The files that declared a test or suite, by their real paths, for the baseline's check of the --tests files.
    const ran = new Set(entries.filter((entry) => entry.entryFile).map((entry) => realOf(entry.entryFile)));
    return { outcome: 'passed', ran };
  }
  if (!run.error && run.status === 1 && finished && failed.length) {
    return { outcome: 'failed', output: failureNames(entries, failed).join(', ') };
  }
  return { outcome: 'error', output: outputOf(run) };
}

// A failure is named by its full name, its enclosing suites' names first, like Vitest's fullName. A failure whose only
// cause is a failed subtest or a cancelled parent is left out, unless that leaves none.
function failureNames(entries, failed) {
  // testId restarts in each file, so a test is found by its file and its id.
  const byId = new Map();
  for (const entry of entries) if (!entry.summary && !entry.fileFailure) byId.set(`${entry.file}\0${entry.id}`, entry);
  const fullName = (entry) => {
    const names = [entry.name];
    for (let up = byId.get(`${entry.file}\0${entry.parent}`); up && names.length < 1000; ) {
      names.unshift(up.name);
      up = byId.get(`${up.file}\0${up.parent}`);
    }
    return names.join(' ');
  };
  const causes = failed.filter((entry) => entry.cause !== 'subtestsFailed' && entry.cause !== 'cancelledByParent');
  return (causes.length ? causes : failed).map((entry) =>
    entry.fileFailure ? `${entry.file ? relative(entry.file) : entry.name} (suite failure)` : fullName(entry),
  );
}

// A path in the copy, relative to it with / as separator, also when the tool reports it through the copy's real path.
const relative = (file) => {
  const fromCopy = path.relative(scratch, file);
  const name = fromCopy.startsWith('..') ? path.relative(realScratch, file) : fromCopy;
  return name.split(path.sep).join('/');
};
const normalised = (given) => given.replace(/\\/g, '/').replace(/^\.\//, '');
const escapes = (file) => typeof file !== 'string' || path.isAbsolute(file) || file.split(/[\\/]/).includes('..');
const inShared = (name) => name === 'shared' || name.startsWith('shared/');
const realOf = (file) => {
  try {
    return fs.realpathSync(file);
  } catch {
    return undefined;
  }
};

// The file must resolve, through any link, to a file inside the copy, so a write can never reach this checkout.
function targetOf(file) {
  if (escapes(file)) return undefined;
  const target = path.resolve(scratch, file);
  if (!fs.existsSync(target)) return undefined;
  const real = fs.realpathSync(target);
  return real.startsWith(realScratch + path.sep) && fs.statSync(real).isFile() ? real : undefined;
}

// Narrows the run to the --tests files, by the test files Vitest lists for each allowed project in the copy. Returns
// the lines that refuse the run, or none. A named path must equal a listed file, so a mistyped one cannot narrow the
// run silently and turn a kill by the intended file into a survivor.
const testListFile = path.join(scratch, '.mutate-list.json');
async function narrowToTests() {
  if (!tests) return [];
  if (root) return narrowToRootTests();
  fs.rmSync(testListFile, { force: true });
  const projectArgs = allowed.flatMap((project) => ['--project', project]);
  // --json takes an optional value, so it must be joined with "=": with a space it takes the next argument instead.
  const run = await vitestIn(['list', '--filesOnly', ...projectArgs, ...caches, '--json=.mutate-list.json']);
  let listed;
  try {
    listed = JSON.parse(fs.readFileSync(testListFile, 'utf8'));
  } catch {
    listed = undefined;
  }
  if (run.status !== 0 || !Array.isArray(listed)) {
    return [`Could not list the test files: ${tail(outputOf(run))}`];
  }
  const byProject = new Map(allowed.map((project) => [project, new Set()]));
  for (const { file, projectName } of listed) byProject.get(projectName)?.add(relative(file));
  const unmatched = new Set();
  for (const given of tests) {
    const name = normalised(given);
    const named = !path.isAbsolute(given) && !path.isAbsolute(name) && !name.split('/').includes('..');
    const owners = named ? allowed.filter((project) => byProject.get(project).has(name)) : [];
    if (!owners.length) unmatched.add(given);
    for (const project of owners) filesOf.set(project, [...new Set([...(filesOf.get(project) ?? []), name])]);
  }
  projects = allowed.filter((project) => filesOf.has(project));
  return [...unmatched].map((given) => `No test file of the ${allowed.join(' or ')} project matches --tests ${given}.`);
}

// With --root each --tests path must name a root test file in the copy: node --test passes over a missing file
// silently, which would narrow the run as a mistyped Vitest filter would.
const noRootTestFile = (given) => `No test file of the root project matches --tests ${given}.`;
// Each accepted --tests path and the real path it names, which the check after the baseline compares, never a spelling.
const realOfGiven = new Map();
function narrowToRootTests() {
  const refused = new Set();
  const files = new Set();
  for (const given of tests) {
    const name = normalised(given);
    const real = escapes(given) || inShared(name) ? undefined : targetOf(name);
    if (!real) refused.add(given);
    else {
      files.add(name);
      realOfGiven.set(given, real);
    }
  }
  filesOf.set('root', [...files]);
  return [...refused].map(noRootTestFile);
}

// After a root baseline that passed: the lines that refuse each --tests file that declared no test, as node --test
// passes such a file, so every mutation would survive. `ran` holds the real paths of the files that declared one.
function withoutTests(ran) {
  const refused = new Set(tests.filter((given) => !ran.has(realOfGiven.get(given))));
  return [...refused].map(noRootTestFile);
}

async function check(mutation) {
  const file = root && typeof mutation?.file === 'string' ? normalised(mutation.file) : mutation?.file;
  const outside = { result: 'invalid', detail: 'file is missing or outside the copy' };
  if (escapes(file)) return outside;
  if (root && inShared(file)) return { result: 'invalid', detail: 'file is in shared/: mutate it without --root' };
  const target = targetOf(file);
  if (!target) return outside;
  if (typeof mutation.find !== 'string' || mutation.find === '' || typeof mutation.replace !== 'string') {
    return { result: 'invalid', detail: 'find and replace must be strings, and find must not be empty' };
  }
  const original = fs.readFileSync(target, 'utf8');
  const count = original.split(mutation.find).length - 1;
  if (count !== 1) return { result: 'invalid', detail: `find occurs ${count} times` };
  // A replacer function, so a "$" in replace is taken literally.
  fs.writeFileSync(
    target,
    original.replace(mutation.find, () => mutation.replace),
  );
  let outcome;
  try {
    outcome = await runMutated();
  } finally {
    fs.writeFileSync(target, original);
  }
  if (fs.readFileSync(target, 'utf8') !== original) throw new Error(`Could not restore ${mutation.file}.`);
  return outcome;
}

// Stops at the first project that fails. A project that could not run is an error, never a kill.
async function runMutated() {
  for (const project of projects) {
    const run = await runProject(project);
    if (run.outcome === 'failed') return { result: 'killed', detail: `${project}: ${run.output}` };
    if (run.outcome === 'error') return { result: 'error', detail: `${project} did not run: ${tail(run.output)}` };
  }
  return { result: 'SURVIVED', detail: projects.join(' and ') };
}

const label = (mutation) => mutation?.note ?? JSON.stringify(String(mutation?.find ?? '').slice(0, 50));
let exitCode = 0;
const results = [];
try {
  makeCopy();
  const refusal = await narrowToTests();
  for (const line of refusal) console.error(line);
  if (refusal.length) exitCode = 2;
  for (const project of exitCode === 0 ? projects : []) {
    const run = await runProject(project);
    if (run.outcome !== 'passed') {
      console.error(`Baseline failed: the ${project} project does not pass without mutations.`);
      console.error(run.output);
      exitCode = 2;
      break;
    }
    const empty = root ? withoutTests(run.ran) : [];
    for (const line of empty) console.error(line);
    if (empty.length) exitCode = 2;
  }
  if (exitCode === 0) {
    for (const mutation of mutations) {
      const { result, detail } = await check(mutation);
      const line = `${result.padEnd(8)} ${mutation?.file}: ${label(mutation)} (${detail})`;
      console.log(line.replace(/\r?\n/g, '\\n'));
      results.push({ mutation, result });
    }
    const count = (name) => results.filter((entry) => entry.result === name).length;
    console.log(
      `\n${results.length} mutations: ${count('killed')} killed, ${count('SURVIVED')} survived, ${count('invalid')} invalid, ${count('error')} errors.`,
    );
    for (const { mutation } of results.filter((entry) => entry.result === 'SURVIVED')) {
      console.log(`Survivor: ${mutation.file}: ${label(mutation)}`);
    }
    exitCode = count('killed') === results.length ? 0 : 1;
  }
} catch (error) {
  if (error !== stopped) throw error;
  // The stopped test process has exited: no line about it, no summary, only the stop line, before the removal.
  console.error(`Stopped by ${stopSignal} after ${results.length} of ${mutations.length} mutations.`);
  exitCode = stopSignal === 'SIGINT' ? 130 : 143;
} finally {
  over = true;
  // Remove the junction itself first, never what it points to, then the copy. Stop if the junction is still there.
  if (linked && fs.lstatSync(junction, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(junction);
  if (fs.lstatSync(junction, { throwIfNoEntry: false }) || (linked && !fs.existsSync(linkedFrom))) {
    console.error(`Left ${scratchRoot} in place: its node_modules link could not be removed safely.`);
    process.exitCode = 2;
  } else if (path.dirname(scratchRoot) === repoRoot && path.basename(scratchRoot).startsWith('.review-mutate-')) {
    fs.rmSync(scratchRoot, { recursive: true, force: true });
  }
}
process.exitCode ||= exitCode;
