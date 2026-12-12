import { describe, expect, it } from 'vitest';
import {
  addSource,
  addSpec,
  addSubtracts,
  importAdd,
  type MutateFixture,
  mutateScriptLines,
  mutateUsage,
  mutateUsageHeaderLine,
  runUnchanged,
  specText,
  useMutateFixture,
} from '../support/mutate-fixture.ts';

// The mutation runner narrowed to the tests that reach its mutations (TASK-93.1): --integration-only, --tests, their
// refusals, and the output that stays as it was. Every run is in a fixture repository in a temp folder.

/** Each test starts Vitest several times inside the fixture. */
const timeout = 120_000;

const importMul = "import { mul } from '../../src/mul.ts';";
const sources = {
  'src/add.ts': addSource,
  'src/mul.ts': 'export const mul = (a: number, b: number): number => a * b;\n',
};
/** A spec whose one test checks mul. */
const mulSpec = (name: string): string => specText(importMul, { [name]: { actual: 'mul(2, 3)', expected: '6' } });
/** A spec whose one test fails without any mutation. */
const failingSpec = specText('', { 'always fails': { actual: '1', expected: '2' } });

/** Killed by any test of mul. */
const mulAdds = { file: 'src/mul.ts', find: 'a * b', replace: 'a + b', note: 'mul adds' };
/** Killed by no test: the product is the same. */
const mulNoOp = { file: 'src/mul.ts', find: 'a * b', replace: 'b * a', note: 'mul no-op' };

/** Runs the runner on these mutations with these options, and checks the fixture holds afterwards what it held. */
const runOn = (fixture: MutateFixture, mutations: readonly unknown[], options: readonly string[]) =>
  runUnchanged(fixture, [fixture.writeMutations(mutations), ...options]);

describe('mutate.mjs command line', () => {
  it('prints the usage line on a refusal, and its header holds the same text', () => {
    const fixture = useMutateFixture(sources);
    const run = runOn(fixture, [], ['--bogus']);
    expect(run.status).toBe(2);
    expect(run.stderrLines.at(-1)).toBe(mutateUsage);
    expect(mutateScriptLines()).toContain(mutateUsageHeaderLine);
  });

  it.each([
    [['--unit-only', '--integration-only'], '--unit-only and --integration-only cannot be used together.'],
    [['--integration-only', '--unit-only'], '--unit-only and --integration-only cannot be used together.'],
    [['--tests', ''], '--tests needs a non-empty path.'],
    [['--tests', 'tests/unit/add.spec.ts', '--tests', ''], '--tests needs a non-empty path.'],
  ])('refuses %j with its message and the usage line, before anything runs', (options, message) => {
    const fixture = useMutateFixture({ ...sources, 'tests/unit/add.spec.ts': addSpec('add adds') });
    const run = runOn(fixture, [addSubtracts], options);
    expect(run.status).toBe(2);
    expect(run.stdout).toBe('');
    expect(run.stderrLines.slice(0, -1)).toContain(message);
    expect(run.stderrLines.at(-1)).toBe(mutateUsage);
  });

  it.each<[string, (mutationsFile: string) => string[]]>([
    ['no mutations file', () => ['--unit-only']],
    ['two mutations files', (file) => [file, file]],
    ['an empty --skip-test', (file) => [file, '--skip-test', '']],
    ['an unknown option', (file) => [file, '--bogus']],
    ['--tests with no value', (file) => [file, '--tests']],
  ])('refuses %s with exit code 2 and the usage line last', (_case, args) => {
    const fixture = useMutateFixture(sources);
    const run = runUnchanged(fixture, args(fixture.writeMutations([addSubtracts])));
    expect(run.status).toBe(2);
    expect(run.stdout).toBe('');
    expect(run.stderrLines.at(-1)).toBe(mutateUsage);
  });
});

describe('mutate.mjs projects run', () => {
  it(
    'runs only the integration project, for the baseline and each mutation, with --integration-only',
    () => {
      // The unit project fails without mutations and would kill both mutations, so a run that reached it shows.
      const fixture = useMutateFixture({
        ...sources,
        'tests/unit/add.spec.ts': addSpec('unit add'),
        'tests/unit/broken.spec.ts': failingSpec,
        'tests/integration/add.spec.ts': addSpec('integration add'),
      });
      const run = runOn(fixture, [addSubtracts, mulNoOp], ['--integration-only']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines.slice(0, 2)).toEqual([
        'killed   src/add.ts: add subtracts (integration: integration add)',
        'SURVIVED src/mul.ts: mul no-op (integration)',
      ]);
      expect(run.status).toBe(1);
    },
    timeout,
  );

  it(
    'never reaches the integration project with --unit-only',
    () => {
      // The integration project fails without mutations, so a baseline that reached it would fail.
      const fixture = useMutateFixture({
        ...sources,
        'tests/unit/add.spec.ts': addSpec('unit add'),
        'tests/integration/broken.spec.ts': failingSpec,
      });
      const run = runOn(fixture, [mulNoOp], ['--unit-only']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('SURVIVED src/mul.ts: mul no-op (unit)');
      expect(run.status).toBe(1);
    },
    timeout,
  );
});

describe('mutate.mjs --tests', () => {
  it(
    'runs only the named test file, and not a project with no named file',
    () => {
      // Only the unnamed unit file tests add, and the integration project would both fail its baseline and kill.
      const fixture = useMutateFixture({
        ...sources,
        'tests/unit/named.spec.ts': mulSpec('unit mul'),
        'tests/unit/other.spec.ts': addSpec('unit add'),
        'tests/integration/add.spec.ts': addSpec('integration add'),
        'tests/integration/broken.spec.ts': failingSpec,
      });
      const run = runOn(fixture, [addSubtracts], ['--tests', 'tests/unit/named.spec.ts']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('SURVIVED src/add.ts: add subtracts (unit)');
      expect(run.status).toBe(1);
    },
    timeout,
  );

  it(
    'reads a backslash as a slash, drops a leading ./, and runs a file named twice',
    () => {
      const fixture = useMutateFixture({
        ...sources,
        'tests/unit/named.spec.ts': addSpec('unit add'),
        'tests/unit/other.spec.ts': failingSpec,
      });
      const options = ['--tests', './tests/unit/named.spec.ts', '--tests', 'tests\\unit\\named.spec.ts'];
      const run = runOn(fixture, [addSubtracts], options);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('killed   src/add.ts: add subtracts (unit: unit add)');
      expect(run.status).toBe(0);
    },
    timeout,
  );

  it(
    'runs each project with its own named files when both are named',
    () => {
      // Unnamed: a unit file that would kill the mutation, and an integration file that fails without mutations.
      const fixture = useMutateFixture({
        ...sources,
        'tests/unit/named.spec.ts': addSpec('unit add'),
        'tests/unit/other.spec.ts': mulSpec('unit mul'),
        'tests/integration/named.spec.ts': mulSpec('integration mul'),
        'tests/integration/broken.spec.ts': failingSpec,
      });
      const options = ['--tests', 'tests/unit/named.spec.ts', '--tests', 'tests/integration/named.spec.ts'];
      const run = runOn(fixture, [mulAdds], options);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('killed   src/mul.ts: mul adds (integration: integration mul)');
      expect(run.status).toBe(0);
    },
    timeout,
  );
});

// The runner's own tests, tests/unit/mutate-{narrowing,root,stop}.spec.ts, never reach shared/src, so a unit run leaves
// them out unless --tests names them or a mutation is of the runner itself. Here the only test of add is one of them.
describe('mutate.mjs and the runner own tests', () => {
  const files = {
    ...sources,
    'tests/unit/mul.spec.ts': mulSpec('unit mul'),
    'tests/unit/mutate-stop.spec.ts': addSpec('own add'),
  };

  it(
    'leaves them out of the unit project without --tests, so a mutation only they kill survives',
    () => {
      const fixture = useMutateFixture(files);
      const run = runOn(fixture, [addSubtracts], ['--unit-only']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('SURVIVED src/add.ts: add subtracts (unit)');
      expect(run.status).toBe(1);
    },
    timeout,
  );

  it(
    'runs one when --tests names it',
    () => {
      const fixture = useMutateFixture(files);
      const run = runOn(fixture, [addSubtracts], ['--unit-only', '--tests', 'tests/unit/mutate-stop.spec.ts']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('killed   src/add.ts: add subtracts (unit: own add)');
      expect(run.status).toBe(0);
    },
    timeout,
  );

  it(
    'runs them when a mutation in the list is of scripts/mutate.mjs, even an invalid one',
    () => {
      const fixture = useMutateFixture(files);
      const ofRunner = { file: './scripts/mutate.mjs', find: 'text the runner does not hold', replace: 'x' };
      const run = runOn(fixture, [addSubtracts, ofRunner], ['--unit-only']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines.slice(0, 2)).toEqual([
        'killed   src/add.ts: add subtracts (unit: own add)',
        'invalid  ./scripts/mutate.mjs: "text the runner does not hold" (find occurs 0 times)',
      ]);
      expect(run.status).toBe(1);
    },
    timeout,
  );

  it(
    'does not leave out another unit spec whose name starts with mutate-',
    () => {
      const fixture = useMutateFixture({
        ...sources,
        'tests/unit/mul.spec.ts': mulSpec('unit mul'),
        'tests/unit/mutate-other.spec.ts': addSpec('other add'),
      });
      const run = runOn(fixture, [addSubtracts], ['--unit-only']);
      expect(run.stderr).toBe('');
      expect(run.stdoutLines[0]).toBe('killed   src/add.ts: add subtracts (unit: other add)');
      expect(run.status).toBe(0);
    },
    timeout,
  );
});

describe('mutate.mjs refusal of a --tests path that names no test file', () => {
  const files = {
    ...sources,
    'tests/unit/add.spec.ts': addSpec('unit add'),
    'tests/integration/add.spec.ts': addSpec('integration add'),
  };

  it(
    'refuses a single unmatched path before the baseline',
    () => {
      const fixture = useMutateFixture(files);
      const run = runOn(fixture, [addSubtracts], ['--tests', 'tests/unit/missing.spec.ts']);
      expect(run.status).toBe(2);
      expect(run.stdout).toBe('');
      expect(run.stderrLines).toEqual([
        'No test file of the unit or integration project matches --tests tests/unit/missing.spec.ts.',
      ]);
    },
    timeout,
  );

  it(
    'refuses the whole run when one path among matched ones names no test file, one line per such path in order',
    () => {
      const fixture = useMutateFixture(files);
      const options = [
        '--tests',
        'src/add.ts',
        '--tests',
        'tests/unit/add.spec.ts',
        '--tests',
        '../shared/tests/unit/add.spec.ts',
      ];
      const run = runOn(fixture, [addSubtracts], options);
      expect(run.status).toBe(2);
      expect(run.stdout).toBe('');
      expect(run.stderrLines).toEqual([
        'No test file of the unit or integration project matches --tests src/add.ts.',
        'No test file of the unit or integration project matches --tests ../shared/tests/unit/add.spec.ts.',
      ]);
    },
    timeout,
  );

  it(
    'refuses a folder of test files and the end of a test file path, as neither equals a test file',
    () => {
      const fixture = useMutateFixture(files);
      const run = runOn(fixture, [addSubtracts], ['--tests', 'tests/unit', '--tests', 'add.spec.ts']);
      expect(run.status).toBe(2);
      expect(run.stdout).toBe('');
      expect(run.stderrLines).toEqual([
        'No test file of the unit or integration project matches --tests tests/unit.',
        'No test file of the unit or integration project matches --tests add.spec.ts.',
      ]);
    },
    timeout,
  );

  it(
    'refuses an integration test file with --unit-only, naming the unit project',
    () => {
      const fixture = useMutateFixture(files);
      const run = runOn(fixture, [addSubtracts], ['--unit-only', '--tests', 'tests/integration/add.spec.ts']);
      expect(run.status).toBe(2);
      expect(run.stdout).toBe('');
      expect(run.stderrLines).toEqual([
        'No test file of the unit project matches --tests tests/integration/add.spec.ts.',
      ]);
    },
    timeout,
  );
});

// Without --integration-only and --tests, the runner prints and exits as it did before TASK-93.1.
describe('mutate.mjs results and exit codes with no options', () => {
  it(
    'prints a result line per mutation, then the summary and the survivors, and exits 1',
    () => {
      const fixture = useMutateFixture({
        ...sources,
        'tests/unit/add.spec.ts': `import { describe, expect, it } from 'vitest';\n${importAdd}\n\ndescribe('add', () => {\n  it('adds', () => {\n    expect(add(2, 3)).toBe(5);\n  });\n});\n`,
        'tests/integration/mul.spec.ts': mulSpec('integration mul'),
      });
      const breaksIntegration = {
        file: 'vitest.config.ts',
        find: "include: ['tests/integration/**/*.spec.ts']",
        replace: "include: ['tests/none/**/*.spec.ts']",
        note: 'breaks integration',
      };
      const mutations = [
        addSubtracts,
        mulAdds,
        mulNoOp,
        { file: 'src/add.ts', find: 'nothere', replace: 'x' },
        { file: 'src/none.ts', find: 'a', replace: 'b', note: 'no such file' },
        { file: 'src/add.ts', find: 7, replace: 'b', note: 'two\nlines' },
        breaksIntegration,
      ];
      const run = runOn(fixture, mutations, []);
      expect(run.stderr).toBe('');
      const [errorLine, ...rest] = run.stdoutLines.slice(6);
      expect(run.stdoutLines.slice(0, 6)).toEqual([
        'killed   src/add.ts: add subtracts (unit: add adds)',
        'killed   src/mul.ts: mul adds (integration: integration mul)',
        'SURVIVED src/mul.ts: mul no-op (unit and integration)',
        'invalid  src/add.ts: "nothere" (find occurs 0 times)',
        'invalid  src/none.ts: no such file (file is missing or outside the copy)',
        'invalid  src/add.ts: two\\nlines (find and replace must be strings, and find must not be empty)',
      ]);
      expect(errorLine).toMatch(/^error {4}vitest\.config\.ts: breaks integration \(integration did not run: .+\)$/);
      expect(rest).toEqual([
        '',
        '7 mutations: 2 killed, 1 survived, 3 invalid, 1 errors.',
        'Survivor: src/mul.ts: mul no-op',
      ]);
      expect(run.status).toBe(1);
    },
    timeout,
  );

  it(
    'stops at a project that fails without mutations, prints why on stderr, and exits 2',
    () => {
      const fixture = useMutateFixture({
        ...sources,
        'tests/unit/add.spec.ts': addSpec('unit add'),
        'tests/integration/add.spec.ts': specText(importAdd, {
          'integration add': { actual: 'add(2, 3)', expected: '6' },
        }),
      });
      const run = runOn(fixture, [addSubtracts], []);
      expect(run.stdout).toBe('');
      expect(run.stderrLines).toEqual([
        'Baseline failed: the integration project does not pass without mutations.',
        'integration add',
      ]);
      expect(run.status).toBe(2);
    },
    timeout,
  );

  it(
    'stops the baseline at a unit project that fails, and never runs the integration project',
    () => {
      // Both projects fail without mutations: a baseline that went on would print the integration failure too.
      const wrongAdd = (name: string) => specText(importAdd, { [name]: { actual: 'add(2, 3)', expected: '6' } });
      const fixture = useMutateFixture({
        ...sources,
        'tests/unit/add.spec.ts': wrongAdd('unit add'),
        'tests/integration/add.spec.ts': wrongAdd('integration add'),
      });
      const run = runOn(fixture, [addSubtracts], []);
      expect(run.stdout).toBe('');
      expect(run.stderrLines).toEqual([
        'Baseline failed: the unit project does not pass without mutations.',
        'unit add',
      ]);
      expect(run.status).toBe(2);
    },
    timeout,
  );

  it(
    'exits 0 when every mutation was killed, and for an empty list',
    () => {
      const fixture = useMutateFixture({
        ...sources,
        'tests/unit/add.spec.ts': addSpec('unit add'),
        'tests/integration/add.spec.ts': addSpec('integration add'),
      });
      const killed = runOn(fixture, [addSubtracts], []);
      expect(killed.stdoutLines).toEqual([
        'killed   src/add.ts: add subtracts (unit: unit add)',
        '',
        '1 mutations: 1 killed, 0 survived, 0 invalid, 0 errors.',
      ]);
      expect(killed.status).toBe(0);
      const empty = runOn(fixture, [], []);
      expect(empty.stdoutLines).toEqual(['', '0 mutations: 0 killed, 0 survived, 0 invalid, 0 errors.']);
      expect(empty.status).toBe(0);
    },
    timeout,
  );
});
