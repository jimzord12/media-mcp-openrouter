import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  addSource,
  copiesIn,
  fixturePackageName,
  fixturePackageValue,
  type MutateFixture,
  mutateScriptLines,
  mutateUsage,
  mutateUsageHeaderLine,
  rootAddSource,
  rootPackageJson,
  runUnchanged,
  useMutateFixture,
} from '../support/mutate-fixture.ts';

// The mutation runner's root mode, --root (TASK-93.2): root code mutated in a copy of the whole repository and checked
// against the named root test files with node --test. Every run is in a fixture repository in a temp folder.

/** Each test starts node --test a few times inside the fixture. */
const timeout = 60_000;

/** The shared/ part of the fixture: a source a root test reads, and a shared spec a --tests path can name. */
const sharedFiles = {
  'src/add.ts': addSource,
  'tests/unit/a.spec.ts': "import { expect, it } from 'vitest';\n\nit('a', () => {\n  expect(1).toBe(1);\n});\n",
};

/** A root test file's text, for node --test: node:test and node:assert, then the given imports and body. */
const nodeTest = (imports: string, body: string): string =>
  [
    "import { describe, it, test } from 'node:test';",
    "import assert from 'node:assert/strict';",
    imports,
    '',
    body,
    '',
  ].join('\n');

const importAdd = "import { add } from '../src/add.js';";
const importMul = "import { mul } from '../src/mul.js';";
/** The root files every fixture holds, keyed by their path relative to the repository. */
const rootSources = {
  'package.json': rootPackageJson,
  'src/add.js': rootAddSource,
  'src/mul.js': 'export const mul = (a, b) => a * b;\n',
};
/** A top-level test of add, named `add adds`. */
const addTest = nodeTest(importAdd, "test('add adds', () => {\n  assert.equal(add(2, 3), 5);\n});");
/** A top-level test of mul, named `mul multiplies`. */
const mulTest = nodeTest(importMul, "test('mul multiplies', () => {\n  assert.equal(mul(2, 3), 6);\n});");

/** Killed by any test of add. */
const addSubtracts = { file: 'src/add.js', find: 'a + b', replace: 'a - b', note: 'add subtracts' };

/** A fixture with the shared part, {@link rootSources} and these root files, removed when the test finishes. */
const useRootFixture = (files: Record<string, string>, { rootPackage = false } = {}): MutateFixture => {
  const fixture = useMutateFixture(sharedFiles);
  for (const [file, text] of Object.entries({ ...rootSources, ...files })) fixture.writeRoot(file, text);
  if (rootPackage) fixture.writeRootPackage();
  return fixture;
};

/**
 * Runs the runner with --root, these mutations and these options, and checks that the fixture repository holds
 * afterwards exactly what it held before: no scratch copy, no link left.
 */
const runRoot = (
  fixture: MutateFixture,
  mutations: readonly unknown[],
  options: readonly string[],
  env?: Record<string, string>,
) => {
  const run = runUnchanged(fixture, [fixture.writeMutations(mutations), '--root', ...options], env);
  expect(copiesIn(fixture)).toEqual([]);
  return run;
};

describe('mutate.mjs --root command line', () => {
  it('prints the usage line with --root on a refusal, and its header holds the same text', () => {
    const fixture = useRootFixture({ 'tests/add.test.mjs': addTest });
    const run = runRoot(fixture, [addSubtracts], []);
    expect(run.stderrLines.at(-1)).toBe(mutateUsage);
    expect(mutateScriptLines()).toContain(mutateUsageHeaderLine);
  });

  it.each([
    [['--unit-only', '--tests', 'tests/add.test.mjs'], '--root cannot be used with --unit-only or --integration-only.'],
    [
      ['--integration-only', '--tests', 'tests/add.test.mjs'],
      '--root cannot be used with --unit-only or --integration-only.',
    ],
    [[], '--root needs at least one --tests path.'],
    [['--tests', 'tests/add.test.mjs', '--skip-test', 'adds'], '--skip-test cannot be used with --root.'],
  ])('refuses --root with %j by its message and the usage line, before anything runs', (options, message) => {
    const fixture = useRootFixture({ 'tests/add.test.mjs': addTest });
    const run = runRoot(fixture, [addSubtracts], options);
    expect(run.stdout).toBe('');
    expect(run.stderrLines).toEqual([message, mutateUsage]);
    expect(run.status).toBe(2);
  });
});

describe('mutate.mjs --root mutations', () => {
  it(
    'gives each mutation of a file in shared/, missing, or outside the copy its invalid line, and runs none',
    () => {
      const fixture = useRootFixture({ 'tests/add.test.mjs': addTest }, { rootPackage: true });
      const mutations = [
        { file: 'shared/src/add.ts', find: 'a + b', replace: 'a - b' },
        { file: 'src/missing.js', find: 'a', replace: 'b', note: 'no such file' },
        { file: `node_modules/${fixturePackageName}/index.js`, find: 'export', replace: '', note: 'through the link' },
      ];
      const run = runRoot(fixture, mutations, ['--tests', 'tests/add.test.mjs']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines.slice(0, 3)).toEqual([
        'invalid  shared/src/add.ts: "a + b" (file is in shared/: mutate it without --root)',
        'invalid  src/missing.js: no such file (file is missing or outside the copy)',
        `invalid  node_modules/${fixturePackageName}/index.js: through the link (file is missing or outside the copy)`,
      ]);
      expect(run.status).toBe(1);
    },
    timeout,
  );

  it(
    'gives each mutation of a folder, a file under .git, a ./shared/ path or a file that is no string its invalid line',
    () => {
      const fixture = useRootFixture({ '.git/HEAD': 'ref: refs/heads/main\n', 'tests/add.test.mjs': addTest });
      const mutations = [
        { file: 'src', find: 'a', replace: 'b', note: 'a folder' },
        { file: '.git/HEAD', find: 'main', replace: 'other', note: 'not copied' },
        { file: './shared/src/add.ts', find: 'a + b', replace: 'a - b', note: 'in shared' },
        { file: 7, find: 'a', replace: 'b', note: 'no string' },
      ];
      const run = runRoot(fixture, mutations, ['--tests', 'tests/add.test.mjs']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines.slice(0, 4)).toEqual([
        'invalid  src: a folder (file is missing or outside the copy)',
        'invalid  .git/HEAD: not copied (file is missing or outside the copy)',
        'invalid  ./shared/src/add.ts: in shared (file is in shared/: mutate it without --root)',
        'invalid  7: no string (file is missing or outside the copy)',
      ]);
      expect(run.status).toBe(1);
    },
    timeout,
  );
});

describe('mutate.mjs --root refusal of a --tests path', () => {
  it.each([
    ['a missing file', ['tests/missing.test.mjs'], ['tests/missing.test.mjs']],
    ['a folder', ['tests'], ['tests']],
    ['a file in shared/', ['shared/tests/unit/a.spec.ts'], ['shared/tests/unit/a.spec.ts']],
    [
      'one refused path among accepted ones',
      ['tests/add.test.mjs', 'dist/x.test.mjs', 'tests/mul.test.mjs'],
      ['dist/x.test.mjs'],
    ],
  ])(
    'refuses %s with one line per refused path, before the baseline',
    (_case, paths, refused) => {
      const fixture = useRootFixture({
        'tests/add.test.mjs': addTest,
        'tests/mul.test.mjs': mulTest,
        'dist/x.test.mjs': addTest,
      });
      const run = runRoot(
        fixture,
        [addSubtracts],
        paths.flatMap((given) => ['--tests', given]),
      );
      expect(run.stdout).toBe('');
      expect(run.stderrLines).toEqual(
        refused.map((given) => `No test file of the root project matches --tests ${given}.`),
      );
      expect(run.status).toBe(2);
    },
    timeout,
  );

  // node --test runs a file with no test as one passing test of its own, so the baseline would pass and every mutation
  // survive: the runner refuses such a file after the baseline.
  it.each([
    ['a file that holds no test', ['src/add.js']],
    ['one such file among test files', ['tests/add.test.mjs', 'src/add.js', 'tests/mul.test.mjs']],
  ])(
    'refuses %s after the baseline, with one line per such path and no mutation run',
    (_case, paths) => {
      const fixture = useRootFixture({ 'tests/add.test.mjs': addTest, 'tests/mul.test.mjs': mulTest });
      const run = runRoot(
        fixture,
        [addSubtracts],
        paths.flatMap((given) => ['--tests', given]),
      );
      expect(run.stdout).toBe('');
      expect(run.stderrLines).toEqual(['No test file of the root project matches --tests src/add.js.']);
      expect(run.status).toBe(2);
    },
    timeout,
  );

  it(
    'accepts a test file whose tests are all skipped, one whose only suite is empty, and one whose test a helper defines',
    () => {
      const fixture = useRootFixture({
        'tests/add.test.mjs': addTest,
        'tests/skipped.test.mjs': nodeTest('', "test('later', { skip: true }, () => {});"),
        'tests/suite.test.mjs': nodeTest('', "describe('nothing yet', () => {});"),
        'tests/cases.mjs': nodeTest('', "export const defineCase = () => test('from a helper', () => {});"),
        'tests/helped.test.mjs': "import { defineCase } from './cases.mjs';\n\ndefineCase();\n",
      });
      const named = ['tests/skipped.test.mjs', 'tests/suite.test.mjs', 'tests/helped.test.mjs', 'tests/add.test.mjs'];
      const run = runRoot(
        fixture,
        [addSubtracts],
        named.flatMap((given) => ['--tests', given]),
      );
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('killed   src/add.js: add subtracts (root: add adds)');
      expect(run.status).toBe(0);
    },
    timeout,
  );

  // node --test reports the file by its resolved path, so the check after the baseline must not compare spellings.
  it.each(['tests/./add.test.mjs', 'tests//add.test.mjs'])(
    'accepts %s, another spelling of a test file, after the baseline, and kills by it',
    (given) => {
      const fixture = useRootFixture({ 'tests/add.test.mjs': addTest });
      const run = runRoot(fixture, [addSubtracts], ['--tests', given]);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('killed   src/add.js: add subtracts (root: add adds)');
      expect(run.status).toBe(0);
    },
    timeout,
  );

  // fs.cpSync copies a relative link as an absolute one to its target in this checkout, so in the copy a linked test
  // file points outside it. Windows makes no file link without a privilege the test cannot count on.
  it.skipIf(process.platform === 'win32')(
    'refuses a link to a test file before the baseline, as the copy of the link points outside the copy',
    () => {
      const fixture = useRootFixture({ 'tests/add.test.mjs': addTest });
      fs.symlinkSync('add.test.mjs', path.join(fixture.repo, 'tests', 'link.test.mjs'));
      const run = runRoot(fixture, [addSubtracts], ['--tests', 'tests/link.test.mjs']);
      expect(run.stdout).toBe('');
      expect(run.stderrLines).toEqual(['No test file of the root project matches --tests tests/link.test.mjs.']);
      expect(run.status).toBe(2);
    },
    timeout,
  );
});

describe('mutate.mjs --root copy of the repository', () => {
  it(
    'copies the root files and shared/, so a root test that reads them passes the baseline',
    () => {
      const reads = nodeTest(
        "import { readFileSync } from 'node:fs';",
        [
          "test('reads the docs and shared', () => {",
          "  assert.equal(readFileSync(new URL('../docs/x.md', import.meta.url), 'utf8'), '# x\\n');",
          "  assert.match(readFileSync(new URL('../shared/src/add.ts', import.meta.url), 'utf8'), /a \\+ b/);",
          '});',
        ].join('\n'),
      );
      const fixture = useRootFixture({
        'docs/x.md': '# x\n',
        'tests/reads.test.mjs': reads,
        'tests/add.test.mjs': addTest,
      });
      const run = runRoot(
        fixture,
        [addSubtracts],
        ['--tests', 'tests/reads.test.mjs', '--tests', 'tests/add.test.mjs'],
      );
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('killed   src/add.js: add subtracts (root: add adds)');
      expect(run.status).toBe(0);
    },
    timeout,
  );

  it(
    'does not copy dist/, so a root test that reads it fails the baseline, which prints why and exits 2',
    () => {
      const readsDist = nodeTest(
        "import { readFileSync } from 'node:fs';",
        "test('reads the built worker', () => {\n  readFileSync(new URL('../dist/app.js', import.meta.url), 'utf8');\n});",
      );
      const fixture = useRootFixture({ 'dist/app.js': 'export {};\n', 'tests/dist.test.mjs': readsDist });
      const run = runRoot(fixture, [addSubtracts], ['--tests', 'tests/dist.test.mjs']);
      expect(run.stdout).toBe('');
      expect(run.stderrLines).toEqual([
        'Baseline failed: the root project does not pass without mutations.',
        'reads the built worker',
      ]);
      expect(run.status).toBe(2);
    },
    timeout,
  );
});

describe('mutate.mjs --root removal of the copy', () => {
  /** A root test that imports the package through the copy's node_modules link, and finds that link there. */
  const linked = nodeTest(
    `import { lstatSync } from 'node:fs';\nimport value from '${fixturePackageName}';`,
    [
      "test('imports the package through the link', () => {",
      `  assert.equal(value, ${JSON.stringify(fixturePackageValue)});`,
      "  assert.ok(lstatSync(new URL('../node_modules', import.meta.url)).isSymbolicLink());",
      '});',
    ].join('\n'),
  );
  /** A root test that finds no node_modules in the copy. */
  const unlinked = nodeTest(
    "import { existsSync } from 'node:fs';",
    "test('finds no node_modules', () => {\n  assert.equal(existsSync(new URL('../node_modules', import.meta.url)), false);\n});",
  );

  it.each([
    ['links the root node_modules', true, linked],
    ['makes no link without a root node_modules', false, unlinked],
  ])(
    '%s, and leaves the repository as it was',
    (_case, rootPackage, linkTest) => {
      const fixture = useRootFixture(
        { 'tests/link.test.mjs': linkTest, 'tests/add.test.mjs': addTest },
        { rootPackage },
      );
      const run = runRoot(fixture, [addSubtracts], ['--tests', 'tests/link.test.mjs', '--tests', 'tests/add.test.mjs']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('killed   src/add.js: add subtracts (root: add adds)');
      expect(run.status).toBe(0);
    },
    timeout,
  );

  it(
    'leaves the copy in place with exit code 2 when the root node_modules it linked is gone at the end',
    () => {
      // The test moves the fixture's own root node_modules away through the copy's link, after checking that the
      // link points into the fixture, so it never touches a real node_modules.
      const fixture = useRootFixture({}, { rootPackage: true });
      const ownNodeModules = path.join(fs.realpathSync(fixture.repo), 'node_modules');
      const movesIt = nodeTest(
        "import fs from 'node:fs';",
        [
          "test('moves the root node_modules away', () => {",
          "  const link = 'node_modules';",
          "  if (!fs.lstatSync(link).isSymbolicLink()) throw new Error('Not a link');",
          `  const target = ${JSON.stringify(ownNodeModules)};`,
          "  if (fs.realpathSync(link) !== target) throw new Error('Not the fixture\\'s node_modules');",
          '  fs.renameSync(target, `${target}-moved`);',
          '});',
        ].join('\n'),
      );
      fixture.writeRoot('tests/moves.test.mjs', movesIt);
      const run = fixture.run([fixture.writeMutations([]), '--root', '--tests', 'tests/moves.test.mjs']);
      const copies = copiesIn(fixture);
      expect(copies).toHaveLength(1);
      const scratchRoot = path.join(fs.realpathSync(fixture.repo), copies[0] ?? '');
      expect(run.stderrLines).toEqual([
        `Left ${scratchRoot} in place: its node_modules link could not be removed safely.`,
      ]);
      expect(run.status).toBe(2);
    },
    timeout,
  );
});

describe('mutate.mjs --root test runs', () => {
  it(
    'prints a top-level kill and the summary, and exits 0 when every mutation was killed',
    () => {
      const fixture = useRootFixture({ 'tests/add.test.mjs': addTest });
      const run = runRoot(fixture, [addSubtracts], ['--tests', 'tests/add.test.mjs']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines).toEqual([
        'killed   src/add.js: add subtracts (root: add adds)',
        '',
        '1 mutations: 1 killed, 0 survived, 0 invalid, 0 errors.',
      ]);
      expect(run.status).toBe(0);
    },
    timeout,
  );

  it(
    'runs a test file named twice, in two spellings, once',
    () => {
      const fixture = useRootFixture({ 'tests/add.test.mjs': addTest });
      const run = runRoot(
        fixture,
        [addSubtracts],
        ['--tests', 'tests/add.test.mjs', '--tests', './tests\\add.test.mjs'],
      );
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('killed   src/add.js: add subtracts (root: add adds)');
      expect(run.status).toBe(0);
    },
    timeout,
  );

  it(
    'runs no unnamed test file, so a mutation only it kills survives, and exits 1',
    () => {
      const fixture = useRootFixture({ 'tests/add.test.mjs': addTest, 'tests/mul.test.mjs': mulTest });
      const run = runRoot(fixture, [addSubtracts], ['--tests', 'tests/mul.test.mjs']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines).toEqual([
        'SURVIVED src/add.js: add subtracts (root)',
        '',
        '1 mutations: 0 killed, 1 survived, 0 invalid, 0 errors.',
        'Survivor: src/add.js: add subtracts',
      ]);
      expect(run.status).toBe(1);
    },
    timeout,
  );

  it(
    'still runs the tests when NODE_TEST_CONTEXT is set in its own environment',
    () => {
      const fixture = useRootFixture({ 'tests/add.test.mjs': addTest });
      const run = runRoot(fixture, [addSubtracts], ['--tests', 'tests/add.test.mjs'], {
        NODE_TEST_CONTEXT: 'child-v8',
      });
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('killed   src/add.js: add subtracts (root: add adds)');
      expect(run.status).toBe(0);
    },
    timeout,
  );

  it(
    'names a nested test by its full name, and a test file that fails to load as a suite failure',
    () => {
      const nested = nodeTest(
        importAdd,
        "describe('outer', () => {\n  describe('inner', () => {\n    it('adds', () => {\n      assert.equal(add(2, 3), 5);\n    });\n  });\n});",
      );
      const fixture = useRootFixture({ 'tests/nested.test.mjs': nested });
      const breaksSyntax = { file: 'src/add.js', find: 'a + b;', replace: 'a +;', note: 'breaks the syntax' };
      const run = runRoot(fixture, [addSubtracts, breaksSyntax], ['--tests', 'tests/nested.test.mjs']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines.slice(0, 2)).toEqual([
        'killed   src/add.js: add subtracts (root: outer inner adds)',
        'killed   src/add.js: breaks the syntax (root: tests/nested.test.mjs (suite failure))',
      ]);
      expect(run.status).toBe(0);
    },
    timeout,
  );

  it(
    'gives an error line, not a kill, when the test process ends by a signal',
    () => {
      // Under node --test each test file runs in a child process that has NODE_TEST_CONTEXT set and whose parent is the
      // node --test process the runner started: the mutated file kills that process only, never the runner or Vitest.
      const kills = nodeTest(
        "import { kill } from '../src/kill.js';",
        [
          "test('kill stays off', () => {",
          "  if (kill && process.env.NODE_TEST_CONTEXT) process.kill(process.ppid, 'SIGKILL');",
          '});',
        ].join('\n'),
      );
      const fixture = useRootFixture({ 'src/kill.js': 'export const kill = false;\n', 'tests/kill.test.mjs': kills });
      const killsRunner = { file: 'src/kill.js', find: 'false', replace: 'true', note: 'kills the test runner' };
      const run = runRoot(fixture, [killsRunner], ['--tests', 'tests/kill.test.mjs']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toMatch(/^error {4}src\/kill\.js: kills the test runner \(root did not run: /);
      expect(run.status).toBe(1);
    },
    timeout,
  );

  it(
    'names a failed before hook by its suite, not by the tests it cancelled',
    () => {
      const hooked = nodeTest(
        `import { before } from 'node:test';\n${importAdd}`,
        "describe('hooked', () => {\n  before(() => {\n    assert.equal(add(2, 3), 5);\n  });\n  it('runs', () => {});\n});",
      );
      const fixture = useRootFixture({ 'tests/hooked.test.mjs': hooked });
      const run = runRoot(fixture, [addSubtracts], ['--tests', 'tests/hooked.test.mjs']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('killed   src/add.js: add subtracts (root: hooked)');
      expect(run.status).toBe(0);
    },
    timeout,
  );

  it(
    'does not count a failing todo test as a failure, in the baseline or in a kill',
    () => {
      const withTodo = nodeTest(
        importAdd,
        "test('add adds', () => {\n  assert.equal(add(2, 3), 5);\n});\n\ntest('add overflows', { todo: true }, () => {\n  assert.fail('not yet');\n});",
      );
      const fixture = useRootFixture({ 'tests/todo.test.mjs': withTodo });
      const run = runRoot(fixture, [addSubtracts], ['--tests', 'tests/todo.test.mjs']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('killed   src/add.js: add subtracts (root: add adds)');
      expect(run.status).toBe(0);
    },
    timeout,
  );

  // The test reads the report file's path from its parent's command line, node --test's
  // --test-reporter-destination, through /proc.
  it.skipIf(process.platform !== 'linux')(
    'gives an error line, not a survivor, when a test run that exits 0 leaves no report',
    () => {
      const losesReport = nodeTest(
        "import fs from 'node:fs';\nimport { lose } from '../src/lose.js';",
        [
          "test('keeps the report', () => {",
          '  if (!lose) return;',
          "  const args = fs.readFileSync(`/proc/${process.ppid}/cmdline`, 'utf8').split('\\0');",
          "  const option = '--test-reporter-destination=';",
          '  const destination = args.find((arg) => arg.startsWith(option));',
          "  if (!destination) throw new Error('No report destination');",
          '  fs.rmSync(destination.slice(option.length));',
          '});',
        ].join('\n'),
      );
      const fixture = useRootFixture({
        'src/lose.js': 'export const lose = false;\n',
        'tests/lose.test.mjs': losesReport,
      });
      const losesIt = { file: 'src/lose.js', find: 'false', replace: 'true', note: 'loses the report' };
      const run = runRoot(fixture, [losesIt], ['--tests', 'tests/lose.test.mjs']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toMatch(/^error {4}src\/lose\.js: loses the report \(root did not run: /);
      expect(run.status).toBe(1);
    },
    timeout,
  );
});
