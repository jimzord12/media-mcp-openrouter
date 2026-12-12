import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, onTestFinished } from 'vitest';

// Fixture repositories for the mutation runner, shared/scripts/mutate.mjs (TASK-93). A spec never runs the runner on
// this repository, which would start its own tests again: it builds a tiny repository in a temp folder, copies the
// runner into it byte for byte, links the real shared/node_modules (read only: only the runner starts Vitest there,
// with its cache flags off), and starts the runner with Node.

/** The runner under test, in this checkout. */
const mutateScriptFile = fileURLToPath(new URL('../../scripts/mutate.mjs', import.meta.url));
/** The real shared/node_modules, which a fixture links and never writes into. */
export const realNodeModules = fileURLToPath(new URL('../../node_modules', import.meta.url));

/**
 * A Vitest config with the two projects the runner knows, `unit` and `integration`, loadable by Node's own
 * TypeScript stripping. The integration project needs no database.
 */
export const fixtureVitestConfig = `import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['tests/unit/**/*.spec.ts'], environment: 'node' } },
      { test: { name: 'integration', include: ['tests/integration/**/*.spec.ts'], environment: 'node' } },
    ],
  },
});
`;

/** A spec file's text: one `it` per entry, each expecting `actual` to be `expected`, after the given imports. */
export const specText = (imports: string, tests: Record<string, { actual: string; expected: string }>): string =>
  [
    "import { expect, it } from 'vitest';",
    imports,
    '',
    ...Object.entries(tests).map(
      ([name, { actual, expected }]) =>
        `it(${JSON.stringify(name)}, () => {\n  expect(${actual}).toBe(${expected});\n});`,
    ),
    '',
  ].join('\n');

/** `src/add.ts` in a fixture's `shared/`: add, which {@link addSpec} tests and {@link addSubtracts} mutates. */
export const addSource = 'export const add = (a: number, b: number): number => a + b;\n';
/** The import of {@link addSource} in a spec under `tests/unit/` or `tests/integration/`. */
export const importAdd = "import { add } from '../../src/add.ts';";
/** A spec whose one test, named `name`, checks add. */
export const addSpec = (name: string): string =>
  specText(importAdd, { [name]: { actual: 'add(2, 3)', expected: '5' } });
/** Killed by any test of add. */
export const addSubtracts = { file: 'src/add.ts', find: 'a + b', replace: 'a - b', note: 'add subtracts' };

/** The `package.json` of a fixture's root, outside `shared/`: an ES module package. */
export const rootPackageJson = `${JSON.stringify({ name: 'root-fixture', private: true, type: 'module' })}\n`;
/** `src/add.js` in a fixture's root, outside `shared/`: add, for a root test run with node --test. */
export const rootAddSource = 'export const add = (a, b) => a + b;\n';

export interface MutateRun {
  /** The exit code, or null when the process ended by a signal. */
  status: number | null;
  stdout: string;
  stderr: string;
  /** stdout split into lines, without the empty string after a final line break. */
  stdoutLines: string[];
  /** stderr split into lines, without the empty string after a final line break. */
  stderrLines: string[];
}

/** The end of a runner started with {@link MutateFixture.start}: {@link MutateRun}, and the signal that ended it. */
export interface MutateEnd extends MutateRun {
  /** The signal that ended the process, or null when it exited with a code. */
  signal: NodeJS.Signals | null;
}

/** A runner started with {@link MutateFixture.start}, still running or ended. */
export interface MutateRunning {
  /** The runner's process id. */
  pid: number;
  /** Sends `signal` to the runner's process alone, never to its group. */
  kill(signal: NodeJS.Signals): void;
  /** Settles when the runner has ended and its output is closed. */
  end: Promise<MutateEnd>;
}

/** What a waiting fixture test writes to the marker file: its own process and that process's parent. */
export interface MutateMarker {
  /** The process running the test file: Vitest's worker, or the file process of node --test. */
  pid: number;
  /** The test process the runner started: Vitest, or node --test. */
  ppid: number;
}

export interface MutateFixture {
  /** The temp folder: it holds `repo/` and the mutations files, and is the runner's current directory. */
  tmp: string;
  /** `<tmp>/repo`, the fixture repository: its `shared/` holds the runner copy, the config, the sources, the specs. */
  repo: string;
  /** Writes `text` to `file`, relative to `<repo>/shared`, creating its folders. */
  write(file: string, text: string): void;
  /** Writes `text` to `file`, relative to `repo`, creating its folders: for the root's files, outside `shared/`. */
  writeRoot(file: string, text: string): void;
  /**
   * Makes `<repo>/node_modules` a real folder, never a link, holding {@link fixturePackageName}, which a root test
   * imports. `snapshot()` covers it and `remove()` removes it with the rest.
   */
  writeRootPackage(): void;
  /** Writes a mutations file as JSON to `<tmp>/<name>`, outside the repository, and returns its absolute path. */
  writeMutations(mutations: readonly unknown[], name?: string): string;
  /** Starts the runner with these arguments, from `tmp`, with `env` added to this process's environment, and waits. */
  run(args: readonly string[], env?: Readonly<Record<string, string>>): MutateRun;
  /** `<tmp>/marker.json`, outside the repository: the file {@link markerAndWait} writes. */
  marker: string;
  /** Starts the runner as {@link MutateFixture.run} does, without waiting for it: the spec signals it mid-run. */
  start(args: readonly string[], env?: Readonly<Record<string, string>>): MutateRunning;
  /**
   * Sends SIGKILL to each runner {@link MutateFixture.start} started that has not exited, and to the marker's `pid`
   * and `ppid` that have not ended: what a failed stop test would otherwise leave running.
   */
  stopLeftovers(): void;
  /** Every entry under `repo`, sorted, with each file's hash and each link's target; a link is not followed. */
  snapshot(): string[];
  /** Removes the temp folder; the link is removed as a link, never what it points to. */
  remove(): void;
}

/** The runner's usage line, the last stderr line of each refusal of its command line. */
export const mutateUsage =
  'Usage: node scripts/mutate.mjs <mutations.json> [--unit-only | --integration-only | --root] [--tests <path>]... [--skip-test <pattern>]';
/** The line of the runner's header that gives {@link mutateUsage}: `//   ` and the text after `Usage: `. */
export const mutateUsageHeaderLine = `//   ${mutateUsage.slice('Usage: '.length)}`;
/** The runner's source in this checkout, line by line. */
export const mutateScriptLines = (): string[] => fs.readFileSync(mutateScriptFile, 'utf8').split(/\r?\n/);

/** The package {@link MutateFixture.writeRootPackage} puts in the fixture's root `node_modules`. */
export const fixturePackageName = 'fixture-pkg';
/** What the default export of {@link fixturePackageName} is. */
export const fixturePackageValue = 'from fixture-pkg';

const lines = (text: string): string[] => {
  const all = text.split('\n');
  if (all.at(-1) === '') all.pop();
  return all;
};

const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Statements for an async test body, in a Vitest spec or a node --test file alike: they write `marker` (to a
 * temporary name, then renamed, so it is never read half written) with {@link MutateMarker}, and then wait forever,
 * a timer keeping the process alive. The test that holds them needs a timeout far above the spec's.
 */
export const markerAndWait = (marker: string): string =>
  [
    "const { default: markerFs } = await import('node:fs');",
    `const marker = ${JSON.stringify(marker)};`,
    'markerFs.writeFileSync(`${marker}.tmp`, JSON.stringify({ pid: process.pid, ppid: process.ppid }));',
    'markerFs.renameSync(`${marker}.tmp`, marker);',
    'await new Promise(() => {',
    '  setInterval(() => {}, 60_000);',
    '});',
  ].join('\n');

/** Reads the marker file, or undefined while there is none. */
const readMarker = (marker: string): MutateMarker | undefined =>
  fs.existsSync(marker) ? (JSON.parse(fs.readFileSync(marker, 'utf8')) as MutateMarker) : undefined;

/**
 * Waits for `marker` to exist, polling every 50 ms, and returns it. Fails when the runner ends first, with its output,
 * or when no marker exists after `limit` ms.
 */
export async function waitForMarker(marker: string, running: MutateRunning, limit = 40_000): Promise<MutateMarker> {
  let ended: MutateEnd | undefined;
  running.end.then(
    (end) => {
      ended = end;
    },
    () => {},
  );
  for (const start = Date.now(); Date.now() - start < limit; await pause(50)) {
    const found = readMarker(marker);
    if (found) return found;
    if (ended) {
      throw new Error(
        `The runner ended before the marker existed (status ${ended.status}):\n${ended.stdout}${ended.stderr}`,
      );
    }
  }
  throw new Error(`No marker at ${marker} after ${limit} ms.`);
}

/**
 * Whether the process has ended: `process.kill(pid, 0)` throws ESRCH, or `/proc/<pid>/stat` shows state Z, as an
 * orphaned process stays a zombie until the system reaps it.
 */
export function hasEnded(pid: number): boolean {
  try {
    process.kill(pid, 0);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ESRCH') return true;
    throw error;
  }
  let stat: string;
  try {
    stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
  } catch {
    // Gone since the check above, where /proc exists; without /proc only the check above tells.
    return fs.existsSync('/proc/self/stat');
  }
  // The state follows the command name, which is in parentheses and may hold any character.
  return stat.slice(stat.lastIndexOf(') ') + 2).startsWith('Z');
}

/** Waits until {@link hasEnded} holds for `pid`, polling every 50 ms, up to `limit` ms; returns whether it did. */
export async function waitUntilEnded(pid: number, limit = 10_000): Promise<boolean> {
  for (const start = Date.now(); Date.now() - start < limit; await pause(50)) if (hasEnded(pid)) return true;
  return hasEnded(pid);
}

/** Sends SIGKILL to `pid` unless it has ended. */
const killIfAlive = (pid: number): void => {
  if (hasEnded(pid)) return;
  try {
    process.kill(pid, 'SIGKILL');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error;
  }
};

/**
 * Builds a fixture repository: the runner copy, a `node_modules` link, `package.json` with `"type": "module"`,
 * `vitest.config.ts` ({@link fixtureVitestConfig} unless `files` gives one), and `files`, keyed by their path
 * relative to `shared/`. The caller removes it, as {@link useMutateFixture} and {@link useMutateStopFixture} do after
 * the test.
 */
function createMutateFixture(files: Record<string, string>): MutateFixture {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mutate-fixture-'));
  const repo = path.join(tmp, 'repo');
  const shared = path.join(repo, 'shared');
  const runner = path.join(shared, 'scripts', 'mutate.mjs');
  const link = path.join(shared, 'node_modules');
  const writeUnder = (base: string, file: string, text: string): void => {
    const target = path.join(base, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  };
  const write = (file: string, text: string): void => writeUnder(shared, file, text);
  const writeRoot = (file: string, text: string): void => writeUnder(repo, file, text);
  fs.mkdirSync(path.dirname(runner), { recursive: true });
  fs.copyFileSync(mutateScriptFile, runner);
  fs.symlinkSync(realNodeModules, link, 'junction');
  write('package.json', `${JSON.stringify({ name: 'mutate-fixture', private: true, type: 'module' })}\n`);
  write('vitest.config.ts', fixtureVitestConfig);
  for (const [file, text] of Object.entries(files)) write(file, text);
  const marker = path.join(tmp, 'marker.json');
  /** The runners `start` started, and whether each has exited. */
  const started: { pid: number; exited: boolean }[] = [];

  const start = (args: readonly string[], env: Readonly<Record<string, string>> = {}): MutateRunning => {
    const child = spawn(process.execPath, [runner, ...args], { cwd: tmp, env: { ...process.env, ...env } });
    const { pid } = child;
    if (pid === undefined) throw new Error('The runner did not start.');
    const entry = { pid, exited: false };
    started.push(entry);
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.setEncoding('utf8').on('data', (chunk: string) => {
      stderr += chunk;
    });
    child.on('exit', () => {
      entry.exited = true;
    });
    const end = new Promise<MutateEnd>((resolve, reject) => {
      child.on('error', reject);
      child.on('close', (status, signal) =>
        resolve({ status, signal, stdout, stderr, stdoutLines: lines(stdout), stderrLines: lines(stderr) }),
      );
    });
    return {
      pid,
      kill(signal) {
        process.kill(pid, signal);
      },
      end,
    };
  };

  const stopLeftovers = (): void => {
    const found = readMarker(marker);
    // The file process first: after a SIGKILL of node --test, its file process keeps running.
    if (found) for (const pid of [found.pid, found.ppid]) killIfAlive(pid);
    for (const entry of started) if (!entry.exited) killIfAlive(entry.pid);
  };

  const snapshot = (): string[] => {
    const entries: string[] = [];
    const walk = (folder: string): void => {
      for (const name of fs.readdirSync(folder)) {
        const full = path.join(folder, name);
        const relative = path.relative(repo, full).split(path.sep).join('/');
        const stat = fs.lstatSync(full);
        if (stat.isSymbolicLink()) entries.push(`${relative} -> ${fs.readlinkSync(full)}`);
        else if (stat.isDirectory()) {
          entries.push(`${relative}/`);
          walk(full);
        } else entries.push(`${relative} ${createHash('sha256').update(fs.readFileSync(full)).digest('hex')}`);
      }
    };
    walk(repo);
    return entries.sort();
  };

  return {
    tmp,
    repo,
    write,
    writeRoot,
    writeRootPackage() {
      const folder = `node_modules/${fixturePackageName}`;
      const manifest = { name: fixturePackageName, private: true, type: 'module', exports: './index.js' };
      writeRoot(`${folder}/package.json`, `${JSON.stringify(manifest)}\n`);
      writeRoot(`${folder}/index.js`, `export default ${JSON.stringify(fixturePackageValue)};\n`);
    },
    writeMutations(mutations, name = 'mutations.json') {
      const file = path.join(tmp, name);
      fs.writeFileSync(file, JSON.stringify(mutations, null, 2));
      return file;
    },
    run(args, env = {}) {
      const child = spawnSync(process.execPath, [runner, ...args], {
        cwd: tmp,
        encoding: 'utf8',
        env: { ...process.env, ...env },
        timeout: 110_000,
      });
      if (child.error) throw child.error;
      return {
        status: child.status,
        stdout: child.stdout,
        stderr: child.stderr,
        stdoutLines: lines(child.stdout),
        stderrLines: lines(child.stderr),
      };
    },
    marker,
    start,
    stopLeftovers,
    snapshot,
    remove() {
      // Remove the link first, as a link, so the recursive removal can never reach the real node_modules.
      if (fs.lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(link);
      fs.rmSync(tmp, { recursive: true, force: true });
    },
  };
}

/** The entries of the fixture repository that are the runner's scratch copies. */
export const copiesIn = (fixture: MutateFixture): string[] =>
  fs.readdirSync(fixture.repo).filter((name) => name.startsWith('.review-mutate-'));

/**
 * Runs the runner as {@link MutateFixture.run} does, and expects the fixture repository to hold afterwards exactly
 * what it held before.
 */
export const runUnchanged = (
  fixture: MutateFixture,
  args: readonly string[],
  env?: Readonly<Record<string, string>>,
): MutateRun => {
  const before = fixture.snapshot();
  const run = fixture.run(args, env);
  expect(fixture.snapshot()).toEqual(before);
  return run;
};

/** {@link createMutateFixture}, removed when the current test finishes. Call it inside a test. */
export function useMutateFixture(files: Record<string, string>): MutateFixture {
  const fixture = createMutateFixture(files);
  onTestFinished(() => fixture.remove());
  return fixture;
}

/**
 * {@link createMutateFixture} for a stop test: when the current test finishes, passed, failed or timed out, it stops
 * what the test left running ({@link MutateFixture.stopLeftovers}) and then removes the fixture.
 */
export function useMutateStopFixture(files: Record<string, string>): MutateFixture {
  const fixture = createMutateFixture(files);
  onTestFinished(() => {
    try {
      fixture.stopLeftovers();
    } finally {
      fixture.remove();
    }
  });
  return fixture;
}
