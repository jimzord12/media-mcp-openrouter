import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  copiesIn,
  fixturePackageName,
  fixtureVitestConfig,
  hasEnded,
  type MutateMarker,
  markerAndWait,
  realNodeModules,
  specText,
  useMutateStopFixture,
  waitForMarker,
  waitUntilEnded,
} from '../support/mutate-fixture.ts';

// The mutation runner stopped by SIGINT or SIGTERM (TASK-93.3): it stops its test process, prints the stop line,
// removes its scratch copy and exits with its own code. A fixture test file writes a marker and waits, so the signal
// arrives at a known point; every run is in a fixture repository in a temp folder. Not on Windows, where
// process.kill(pid, 'SIGINT') ends the runner without its listener.

/** Each test starts Vitest or node --test two or three times and waits for the stop. */
const timeout = 90_000;
const stopTest = it.skipIf(process.platform === 'win32');

const importAdd = "import { add } from '../../src/add.ts';";
/** The shared/ sources and specs: add with its spec, and the switch the waiting spec reads. */
const sources = {
  'src/add.ts': 'export const add = (a: number, b: number): number => a + b;\n',
  'src/hang.ts': 'export const hang = false;\n',
  'tests/unit/add.spec.ts': specText(importAdd, { 'add adds': { actual: 'add(2, 3)', expected: '5' } }),
};

/** Killed by the test of add. */
const addSubtracts = { file: 'src/add.ts', find: 'a + b', replace: 'a - b', note: 'add subtracts' };
/** Killed by the test of add: 2 * 3 is not 5. */
const addMultiplies = { file: 'src/add.ts', find: 'a + b', replace: 'a * b', note: 'add multiplies' };
/** Makes the waiting spec write the marker and wait. */
const hangs = { file: 'src/hang.ts', find: 'false', replace: 'true', note: 'hangs' };

/** A unit spec whose one test, only when src/hang.ts says so, runs `before`, writes `marker` and waits. */
const hangSpec = (marker: string, before = ''): string =>
  [
    "import { it } from 'vitest';",
    "import { hang } from '../../src/hang.ts';",
    '',
    "it('waits for the stop when told to', async () => {",
    '  if (!hang) return;',
    before,
    markerAndWait(marker),
    '}, 600_000);',
    '',
  ].join('\n');

/**
 * Statements that replace the `node_modules` link in the test's own working folder, the scratch copy of shared/, by
 * an empty folder: only inside a `.review-mutate-*` folder under `tmp`, and only after lstat shows a link, so the
 * unlink never touches what it points to.
 */
const replaceLink = (tmp: string): string =>
  [
    "const { default: linkFs } = await import('node:fs');",
    "const { default: linkPath } = await import('node:path');",
    'const copy = process.cwd();',
    `const inFixture = copy.startsWith(${JSON.stringify(fs.realpathSync(tmp) + path.sep)});`,
    "if (!inFixture || !linkPath.basename(linkPath.dirname(copy)).startsWith('.review-mutate-')) {",
    '  throw new Error(`Not in a scratch copy: ${copy}`);',
    '}',
    "const link = linkPath.join(copy, 'node_modules');",
    'if (!linkFs.lstatSync(link).isSymbolicLink()) throw new Error(`Not a link: ${link}`);',
    'linkFs.unlinkSync(link);',
    'linkFs.mkdirSync(link);',
  ].join('\n');

/** The marker's test process has ended with the runner, and the process running the test file within 10 s. */
const expectEnded = async (found: MutateMarker): Promise<void> => {
  expect(hasEnded(found.ppid), `test process ${found.ppid} ended`).toBe(true);
  expect(await waitUntilEnded(found.pid), `test file process ${found.pid} ended`).toBe(true);
};

describe('mutate.mjs stopped by a signal', () => {
  stopTest(
    'stops a run on SIGINT during a mutation, after the finished one, and leaves the checkout as it was',
    async () => {
      const fixture = useMutateStopFixture(sources);
      fixture.write('tests/unit/hang.spec.ts', hangSpec(fixture.marker));
      const before = fixture.snapshot();
      const running = fixture.start([fixture.writeMutations([addSubtracts, hangs, addMultiplies]), '--unit-only']);
      const found = await waitForMarker(fixture.marker, running);
      running.kill('SIGINT');
      const end = await running.end;
      expect({ status: end.status, signal: end.signal }).toEqual({ status: 130, signal: null });
      expect(end.stdoutLines).toEqual(['killed   src/add.ts: add subtracts (unit: add adds)']);
      expect(end.stderrLines).toEqual(['Stopped by SIGINT after 1 of 3 mutations.']);
      expect(fixture.snapshot()).toEqual(before);
      expect(copiesIn(fixture)).toEqual([]);
      await expectEnded(found);
    },
    timeout,
  );

  stopTest(
    'stops a --root run on SIGTERM during the baseline, with no baseline line, and leaves the checkout as it was',
    async () => {
      const fixture = useMutateStopFixture({});
      fixture.writeRoot('package.json', `${JSON.stringify({ name: 'root-fixture', private: true, type: 'module' })}\n`);
      fixture.writeRoot('src/add.js', 'export const add = (a, b) => a + b;\n');
      fixture.writeRoot(
        'tests/hang.test.mjs',
        [
          "import { test } from 'node:test';",
          '',
          "test('waits for the stop', async () => {",
          markerAndWait(fixture.marker),
          '});',
          '',
        ].join('\n'),
      );
      fixture.writeRootPackage();
      const before = fixture.snapshot();
      expect(before).toContain(`node_modules/${fixturePackageName}/`);
      const mutations = fixture.writeMutations([{ file: 'src/add.js', find: 'a + b', replace: 'a - b' }]);
      const running = fixture.start([mutations, '--root', '--tests', 'tests/hang.test.mjs']);
      const found = await waitForMarker(fixture.marker, running);
      running.kill('SIGTERM');
      const end = await running.end;
      expect({ status: end.status, signal: end.signal }).toEqual({ status: 143, signal: null });
      expect(end.stdout).toBe('');
      expect(end.stderrLines).toEqual(['Stopped by SIGTERM after 0 of 1 mutations.']);
      expect(fixture.snapshot()).toEqual(before);
      expect(copiesIn(fixture)).toEqual([]);
      await expectEnded(found);
    },
    timeout,
  );

  stopTest(
    'leaves the scratch copy in place with exit code 2 when a stopped run finds its node_modules link replaced',
    async () => {
      const fixture = useMutateStopFixture(sources);
      fixture.write('tests/unit/hang.spec.ts', hangSpec(fixture.marker, replaceLink(fixture.tmp)));
      const running = fixture.start([fixture.writeMutations([hangs]), '--unit-only']);
      const found = await waitForMarker(fixture.marker, running);
      running.kill('SIGTERM');
      const end = await running.end;
      expect({ status: end.status, signal: end.signal }).toEqual({ status: 2, signal: null });
      expect(end.stdout).toBe('');
      const copies = copiesIn(fixture);
      expect(copies).toHaveLength(1);
      const scratchRoot = path.join(fs.realpathSync(fixture.repo), copies[0] ?? '');
      expect(end.stderrLines).toEqual([
        'Stopped by SIGTERM after 0 of 1 mutations.',
        `Left ${scratchRoot} in place: its node_modules link could not be removed safely.`,
      ]);
      expect(fs.existsSync(path.join(realNodeModules, 'vitest', 'vitest.mjs'))).toBe(true);
      await expectEnded(found);
    },
    timeout,
  );

  stopTest(
    'stops a run on SIGTERM during the --tests listing, with no listing line, and leaves the checkout as it was',
    async () => {
      // The listing is the first process to load the config, which writes the marker and waits: in the marker, pid is
      // the listing's Vitest process and ppid the runner.
      const fixture = useMutateStopFixture(sources);
      fixture.write('vitest.config.ts', `${markerAndWait(fixture.marker)}\n${fixtureVitestConfig}`);
      const before = fixture.snapshot();
      const mutations = fixture.writeMutations([addSubtracts]);
      const running = fixture.start([mutations, '--unit-only', '--tests', 'tests/unit/add.spec.ts']);
      const found = await waitForMarker(fixture.marker, running);
      running.kill('SIGTERM');
      const end = await running.end;
      expect({ status: end.status, signal: end.signal }).toEqual({ status: 143, signal: null });
      expect(end.stdout).toBe('');
      expect(end.stderrLines).toEqual(['Stopped by SIGTERM after 0 of 1 mutations.']);
      expect(fixture.snapshot()).toEqual(before);
      expect(copiesIn(fixture)).toEqual([]);
      await expectEnded(found);
    },
    timeout,
  );

  stopTest(
    'keeps the first stop signal when a second one arrives while it stops',
    async () => {
      // The baseline's Vitest process loads the config, which writes the marker and waits. On the runner's SIGTERM it
      // writes a second marker and exits a second later: the second signal is sent once the runner has acted on the
      // first, while it waits for that exit. Two signals sent at once may reach the runner in either order.
      const fixture = useMutateStopFixture(sources);
      const stopping = `${fixture.marker}.stopping`;
      const slowToStop = [
        "const { default: stopFs } = await import('node:fs');",
        "process.on('SIGTERM', () => {",
        `  stopFs.writeFileSync(${JSON.stringify(`${stopping}.tmp`)}, JSON.stringify({ pid: process.pid, ppid: process.ppid }));`,
        `  stopFs.renameSync(${JSON.stringify(`${stopping}.tmp`)}, ${JSON.stringify(stopping)});`,
        '  setTimeout(() => process.exit(1), 1_000);',
        '});',
      ].join('\n');
      fixture.write('vitest.config.ts', `${slowToStop}\n${markerAndWait(fixture.marker)}\n${fixtureVitestConfig}`);
      const running = fixture.start([fixture.writeMutations([addSubtracts]), '--unit-only']);
      const found = await waitForMarker(fixture.marker, running);
      running.kill('SIGINT');
      await waitForMarker(stopping, running);
      running.kill('SIGTERM');
      const end = await running.end;
      expect({ status: end.status, signal: end.signal }).toEqual({ status: 130, signal: null });
      expect(end.stdout).toBe('');
      expect(end.stderrLines).toEqual(['Stopped by SIGINT after 0 of 1 mutations.']);
      expect(copiesIn(fixture)).toEqual([]);
      await expectEnded(found);
    },
    timeout,
  );

  stopTest(
    'exits once its stopped test process has ended, without waiting out the 10-second SIGKILL delay',
    async () => {
      const fixture = useMutateStopFixture(sources);
      fixture.write('tests/unit/hang.spec.ts', hangSpec(fixture.marker));
      const running = fixture.start([fixture.writeMutations([hangs]), '--unit-only']);
      const found = await waitForMarker(fixture.marker, running);
      const sent = Date.now();
      running.kill('SIGTERM');
      const end = await running.end;
      expect(Date.now() - sent).toBeLessThan(5_000);
      expect(end.status).toBe(143);
      await expectEnded(found);
    },
    timeout,
  );

  stopTest(
    'counts an invalid mutation before the stop among the finished ones',
    async () => {
      const fixture = useMutateStopFixture(sources);
      fixture.write('tests/unit/hang.spec.ts', hangSpec(fixture.marker));
      const findsNothing = { file: 'src/add.ts', find: 'nothere', replace: 'x', note: 'finds nothing' };
      const running = fixture.start([fixture.writeMutations([findsNothing, hangs]), '--unit-only']);
      const found = await waitForMarker(fixture.marker, running);
      running.kill('SIGTERM');
      const end = await running.end;
      expect({ status: end.status, signal: end.signal }).toEqual({ status: 143, signal: null });
      expect(end.stdoutLines).toEqual(['invalid  src/add.ts: finds nothing (find occurs 0 times)']);
      expect(end.stderrLines).toEqual(['Stopped by SIGTERM after 1 of 2 mutations.']);
      expect(copiesIn(fixture)).toEqual([]);
      await expectEnded(found);
    },
    timeout,
  );
});
