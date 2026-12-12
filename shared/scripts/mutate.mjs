// Mutation check: applies exact-string mutations one at a time and reports which ones the tests do not catch.
//
//   node scripts/mutate.mjs <mutations.json> [--unit-only | --integration-only] [--tests <path>]... [--skip-test <pattern>]
//
// Write the list as a .json file, using a PowerShell single-quoted here-string to keep dollar signs literal.
// The JSON file is an array of { "file": "src/...", "find": "<exact text>", "replace": "<exact text>", "note": "..." },
// with file relative to shared/. find must occur exactly once in the file: to make a repeated text unique, widen find
// over several lines to take in surrounding text that is not repeated, such as the variable's name, with JSON \n for
// the line breaks and the file's own indentation. The script never edits this checkout: it copies shared/ to
// <repo root>/.review-mutate-<random>/shared (git-ignored), links node_modules into it with a junction, runs the unit
// and then the integration project once without mutations and then once per mutation, and removes the copy at the
// end. It copies only shared/, so a test that reads a file outside shared/ fails the baseline in the copy: do not write
// such a test, or leave it out with --skip-test.
// The integration project runs only for a mutation the unit project did not kill, so a kill by the unit project says
// nothing about the integration tests. To learn whether the integration tests kill a mutation, run it with
// --integration-only (with --tests to keep it short).
// The integration project needs TEST_DATABASE_URL, as for test:integration.
// --unit-only: the baseline and every mutation run the unit project only.
// --integration-only: the baseline and every mutation run the integration project only.
// --tests <path>, repeatable: a test file, relative to shared/. Each project runs only the named files that are its
// test files, and a project with no named file is not run. A path that is no test file of an allowed project refuses
// the run with exit code 2 before any mutation.
// --skip-test excludes full Vitest test names matching the regex from both baseline and mutation runs.
// Exit code: 0 when every mutation was killed, 1 when one survived, was invalid or could not be tested, 2 on a failed
// baseline, invalid command-line arguments or a --tests path that matches no test file.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const shared = path.resolve(import.meta.dirname, '..');
const repoRoot = path.resolve(shared, '..');
const usage =
  'node scripts/mutate.mjs <mutations.json> [--unit-only | --integration-only] [--tests <path>]... [--skip-test <pattern>]';
function commandLine() {
  try {
    const { values, positionals } = parseArgs({
      options: {
        'unit-only': { type: 'boolean' },
        'integration-only': { type: 'boolean' },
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
    if (problems.length) throw new Error(problems.join('\n'));
    // Search the entire name inside the lookahead, retaining any anchors in the supplied pattern.
    const skipPattern = pattern === undefined ? undefined : `^(?![\\s\\S]*(?:${new RegExp(pattern).source}))`;
    const allowed = values['unit-only']
      ? ['unit']
      : values['integration-only']
        ? ['integration']
        : ['unit', 'integration'];
    return { listFile, allowed, tests: values.tests, skipPattern };
  } catch (error) {
    console.error(error.message);
    console.error(`Usage: ${usage}`);
    process.exit(2);
  }
}
const { listFile, allowed, tests, skipPattern } = commandLine();
const mutations = JSON.parse(fs.readFileSync(path.resolve(listFile), 'utf8'));
if (!Array.isArray(mutations)) throw new Error('The mutations file must hold a JSON array.');
// The projects the baseline and each mutation run, in order, and, with --tests, the test files each runs.
let projects = allowed;
const filesOf = new Map();

const scratchRoot = path.join(repoRoot, `.review-mutate-${randomBytes(6).toString('hex')}`);
const scratch = path.join(scratchRoot, 'shared');
const junction = path.join(scratch, 'node_modules');
const skipped = (name) => name === 'node_modules' || name === 'dist' || name.startsWith('.review-');
let realScratch;

// Runs one project in the copy. The JSON report tells a test failure apart from a command that never ran.
// node_modules in the copy is the real one, so nothing may write there: Vitest runs through Node, not pnpm, whose
// dependency check reinstalls into it, and its caches and config bundling, which live there, are off.
const reportFile = path.join(scratch, '.mutate-report.json');
const caches = ['--no-cache', '--no-fsModuleCache', '--fsModuleCachePath=.mutate-cache', '--configLoader=native'];
const vitestIn = (vitestArgs) =>
  spawnSync(process.execPath, [path.join(junction, 'vitest', 'vitest.mjs'), ...vitestArgs], {
    cwd: scratch,
    encoding: 'utf8',
  });
function runProject(project) {
  fs.rmSync(reportFile, { force: true });
  // The --tests files go first, as positional file filters, so no option can take one as its value.
  const options = [...caches, '--reporter=json', '--outputFile=.mutate-report.json'];
  const vitestArgs = ['run', ...(filesOf.get(project) ?? []), '--project', project, ...options];
  if (skipPattern) vitestArgs.push('-t', skipPattern);
  const run = vitestIn(vitestArgs);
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
  return { outcome: 'error', output: `${run.error ?? ''}${run.stdout ?? ''}${run.stderr ?? ''}`.trim() };
}

// The file must resolve, through any link, to a file inside the copy, so a write can never reach this checkout.
function targetOf(file) {
  if (typeof file !== 'string' || path.isAbsolute(file) || file.split(/[\\/]/).includes('..')) return undefined;
  const target = path.resolve(scratch, file);
  if (!fs.existsSync(target)) return undefined;
  const real = fs.realpathSync(target);
  return real.startsWith(realScratch + path.sep) && fs.statSync(real).isFile() ? real : undefined;
}

// Narrows the run to the --tests files, by the test files Vitest lists for each allowed project in the copy. Returns
// the lines that refuse the run, or none. A named path must equal a listed file, so a mistyped one cannot narrow the
// run silently and turn a kill by the intended file into a survivor.
const testListFile = path.join(scratch, '.mutate-list.json');
function narrowToTests() {
  if (!tests) return [];
  fs.rmSync(testListFile, { force: true });
  const projectArgs = allowed.flatMap((project) => ['--project', project]);
  // --json takes an optional value, so it must be joined with "=": with a space it takes the next argument instead.
  const run = vitestIn(['list', '--filesOnly', ...projectArgs, ...caches, '--json=.mutate-list.json']);
  let listed;
  try {
    listed = JSON.parse(fs.readFileSync(testListFile, 'utf8'));
  } catch {
    listed = undefined;
  }
  if (run.status !== 0 || !Array.isArray(listed)) {
    const output = `${run.error ?? ''}${run.stdout ?? ''}${run.stderr ?? ''}`.trim();
    return [`Could not list the test files: ${tail(output)}`];
  }
  const relative = (file) => {
    const fromCopy = path.relative(scratch, file);
    const name = fromCopy.startsWith('..') ? path.relative(realScratch, file) : fromCopy;
    return name.split(path.sep).join('/');
  };
  const byProject = new Map(allowed.map((project) => [project, new Set()]));
  for (const { file, projectName } of listed) byProject.get(projectName)?.add(relative(file));
  const unmatched = new Set();
  for (const given of tests) {
    const name = given.replace(/\\/g, '/').replace(/^\.\//, '');
    const named = !path.isAbsolute(given) && !path.isAbsolute(name) && !name.split('/').includes('..');
    const owners = named ? allowed.filter((project) => byProject.get(project).has(name)) : [];
    if (!owners.length) unmatched.add(given);
    for (const project of owners) filesOf.set(project, [...new Set([...(filesOf.get(project) ?? []), name])]);
  }
  projects = allowed.filter((project) => filesOf.has(project));
  return [...unmatched].map((given) => `No test file of the ${allowed.join(' or ')} project matches --tests ${given}.`);
}

function check(mutation) {
  const target = targetOf(mutation?.file);
  if (!target) return { result: 'invalid', detail: 'file is missing or outside the copy' };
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
    outcome = runMutated();
  } finally {
    fs.writeFileSync(target, original);
  }
  if (fs.readFileSync(target, 'utf8') !== original) throw new Error(`Could not restore ${mutation.file}.`);
  return outcome;
}

// Stops at the first project that fails. A project that could not run is an error, never a kill.
function runMutated() {
  for (const project of projects) {
    const run = runProject(project);
    if (run.outcome === 'failed') return { result: 'killed', detail: `${project}: ${run.output}` };
    if (run.outcome === 'error') return { result: 'error', detail: `${project} did not run: ${tail(run.output)}` };
  }
  return { result: 'SURVIVED', detail: projects.join(' and ') };
}

const tail = (text) => text.split('\n').slice(-5).join(' | ');
const label = (mutation) => mutation?.note ?? JSON.stringify(String(mutation?.find ?? '').slice(0, 50));
let exitCode = 0;
try {
  fs.cpSync(shared, scratch, { recursive: true, filter: (source) => !skipped(path.basename(source)) });
  fs.symlinkSync(path.join(shared, 'node_modules'), junction, 'junction');
  realScratch = fs.realpathSync(scratch);
  const refusal = narrowToTests();
  for (const line of refusal) console.error(line);
  if (refusal.length) exitCode = 2;
  for (const project of exitCode === 0 ? projects : []) {
    const run = runProject(project);
    if (run.outcome !== 'passed') {
      console.error(`Baseline failed: the ${project} project does not pass without mutations.`);
      console.error(run.output);
      exitCode = 2;
      break;
    }
  }
  if (exitCode === 0) {
    const results = mutations.map((mutation) => {
      const { result, detail } = check(mutation);
      const line = `${result.padEnd(8)} ${mutation?.file}: ${label(mutation)} (${detail})`;
      console.log(line.replace(/\r?\n/g, '\\n'));
      return { mutation, result };
    });
    const count = (name) => results.filter((entry) => entry.result === name).length;
    console.log(
      `\n${results.length} mutations: ${count('killed')} killed, ${count('SURVIVED')} survived, ${count('invalid')} invalid, ${count('error')} errors.`,
    );
    for (const { mutation } of results.filter((entry) => entry.result === 'SURVIVED')) {
      console.log(`Survivor: ${mutation.file}: ${label(mutation)}`);
    }
    exitCode = count('killed') === results.length ? 0 : 1;
  }
} finally {
  // Remove the junction itself first, never what it points to, then the copy. Stop if the junction is still there.
  if (fs.lstatSync(junction, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(junction);
  if (fs.lstatSync(junction, { throwIfNoEntry: false }) || !fs.existsSync(path.join(shared, 'node_modules'))) {
    console.error(`Left ${scratchRoot} in place: its node_modules link could not be removed safely.`);
    process.exitCode = 2;
  } else if (path.dirname(scratchRoot) === repoRoot && path.basename(scratchRoot).startsWith('.review-mutate-')) {
    fs.rmSync(scratchRoot, { recursive: true, force: true });
  }
}
process.exitCode ||= exitCode;
