// Runs oxlint once over the whole package with the project configuration, then checks three things:
//   1. the configuration still has the settings this project relies on,
//   2. every violation planted in tests/lint-canary/violations.ts was reported, and
//   3. nothing else was reported, and every source file was looked at.
// Before that run it checks that the Dockerfile pins every image it pulls by digest (scripts/dockerfile-pins.ts).
// The canary goes through the same command and configuration as the real files, so a linter
// that has been switched off, in whole or in part, fails here instead of passing silently.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { checkDockerfilePins, formatDockerfilePinProblem } from './dockerfile-pins.ts';

const cwd = path.resolve(import.meta.dirname, '..');
const canary = 'tests/lint-canary/violations.ts';
// Each planted violation is found by its source text, so editing the fixture's comments cannot break this.
const canaryLines = readFileSync(path.join(cwd, canary), 'utf8').split('\n');
const lineOf = (text) => canaryLines.findIndex((line) => line.includes(text)) + 1;
const planted = [
  { text: 'db.update(users)', rule: 'typescript(no-floating-promises)', what: 'unawaited Drizzle query' },
  { text: '  service.revoke(id);', rule: 'typescript(no-floating-promises)', what: 'unawaited promise' },
  { text: 'ids.forEach(async', rule: 'typescript(no-misused-promises)', what: 'async callback where void is expected' },
  { text: 'return await 5;', rule: 'typescript(await-thenable)', what: 'await of a plain value' },
  { text: '  debugger;', rule: 'eslint(no-debugger)', what: 'debugger statement (correctness category)' },
].map((entry) => ({ ...entry, line: lineOf(entry.text) }));
const lintedFolders = ['src', 'tests', 'scripts'];
const problems = [];

// 1. Configuration. Change these expectations in the same commit as a deliberate configuration change.
const config = JSON.parse(readFileSync(path.join(cwd, '.oxlintrc.json'), 'utf8'));
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
if (config.options?.typeAware !== true) problems.push('.oxlintrc.json: options.typeAware must be true');
if (config.options?.denyWarnings !== true) problems.push('.oxlintrc.json: options.denyWarnings must be true');
if (config.categories?.correctness !== 'error') problems.push('.oxlintrc.json: categories.correctness must be "error"');
if (!same(config.ignorePatterns, ['dist', 'migrations'])) {
  problems.push('.oxlintrc.json: ignorePatterns must be exactly ["dist", "migrations"]');
}
// Keys such as overrides, extends, plugins and env can switch rules off for some files, so only these are allowed.
const allowedKeys = ['$schema', 'options', 'categories', 'rules', 'ignorePatterns'];
for (const key of Object.keys(config).filter((name) => !allowedKeys.includes(name))) {
  problems.push(`.oxlintrc.json: "${key}" is not allowed, because it can switch rules off for some files`);
}

// Every image the Dockerfile pulls must be pinned by digest. An unreadable Dockerfile throws here.
const dockerfile = readFileSync(path.join(cwd, 'Dockerfile'), 'utf8');
for (const problem of checkDockerfilePins(dockerfile)) {
  problems.push(formatDockerfilePinProblem('Dockerfile', problem));
}

// 2 and 3. One real run. The planted violations make oxlint exit non-zero, so its exit code is not used.
// One command string for the shell, because pnpm is a script shim on Windows. Every part is fixed text.
// Nested configuration files are disabled, so a second .oxlintrc.json in a subfolder cannot relax the rules.
const run = spawnSync('pnpm exec oxlint --format=json --disable-nested-config', { cwd, encoding: 'utf8', shell: true });
let report;
try {
  report = JSON.parse(run.stdout.slice(run.stdout.indexOf('{')));
} catch {
  console.error('Lint failed: oxlint did not produce a report.');
  console.error(`${run.stdout ?? ''}${run.stderr ?? ''}`.trim().split('\n').slice(-10).join('\n'));
  process.exit(1);
}

const normalize = (file) => file.replaceAll('\\', '/');
const reported = report.diagnostics.map((diagnostic) => ({
  file: normalize(diagnostic.filename),
  line: diagnostic.labels?.[0]?.span?.line,
  rule: diagnostic.code,
  message: diagnostic.message,
}));

for (const want of planted) {
  if (want.line === 0) {
    problems.push(`canary: the planted "${want.text.trim()}" is missing from ${canary}`);
    continue;
  }
  const found = reported.some((got) => got.file === canary && got.line === want.line && got.rule === want.rule);
  if (!found) problems.push(`canary: ${want.rule} was not reported at ${canary}:${want.line} (${want.what})`);
}
for (const got of reported.filter((entry) => entry.file !== canary)) {
  problems.push(`${got.file}:${got.line} ${got.rule} ${got.message}`);
}

// Coverage: oxlint must have looked at exactly the package's own source files.
const isSource = (name) => /\.(ts|mjs|js)$/.test(String(name));
const inFolders = lintedFolders.reduce(
  (total, folder) => total + readdirSync(path.join(cwd, folder), { recursive: true }).filter(isSource).length,
  0,
);
const expectedFiles = inFolders + readdirSync(cwd).filter(isSource).length;
if (!Number.isInteger(report.number_of_files) || report.number_of_files !== expectedFiles) {
  problems.push(
    `coverage: oxlint looked at ${report.number_of_files} files, but the package holds ${expectedFiles} (${lintedFolders.join(', ')} and the root)`,
  );
}
if (!Number.isInteger(report.number_of_rules) || report.number_of_rules < 100) {
  problems.push(`coverage: oxlint ran ${report.number_of_rules} rules, expected at least 100`);
}

if (problems.length > 0) {
  console.error(`Lint failed with ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(
  `Lint passed: ${report.number_of_files} files, ${report.number_of_rules} rules, ${planted.length} planted violations reported.`,
);
