import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { onTestFinished } from 'vitest';

// Fixture repositories for the mutation runner, shared/scripts/mutate.mjs (TASK-93). A spec never runs the runner on
// this repository, which would start its own tests again: it builds a tiny repository in a temp folder, copies the
// runner into it byte for byte, links the real shared/node_modules (read only: only the runner starts Vitest there,
// with its cache flags off), and starts the runner with Node.

/** The runner under test, in this checkout. */
export const mutateScriptFile = fileURLToPath(new URL('../../scripts/mutate.mjs', import.meta.url));
/** The real shared/node_modules, which a fixture links and never writes into. */
const realNodeModules = fileURLToPath(new URL('../../node_modules', import.meta.url));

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

export interface MutateFixture {
  /** The temp folder: it holds `repo/` and the mutations files, and is the runner's current directory. */
  tmp: string;
  /** `<tmp>/repo`, the fixture repository. */
  repo: string;
  /** `<tmp>/repo/shared`, where the runner copy, the config, the sources and the specs stand. */
  shared: string;
  /** `<tmp>/repo/shared/scripts/mutate.mjs`, the byte copy of the runner. */
  runner: string;
  /** Writes `text` to `file`, relative to `shared`, creating its folders. */
  write(file: string, text: string): void;
  /** Writes a mutations file as JSON to `<tmp>/<name>`, outside the repository, and returns its absolute path. */
  writeMutations(mutations: readonly unknown[], name?: string): string;
  /** Starts the runner with these arguments, from `tmp`, and waits for it. */
  run(args: readonly string[]): MutateRun;
  /** Every entry under `repo`, sorted, with each file's hash and each link's target; a link is not followed. */
  snapshot(): string[];
  /** Removes the temp folder; the link is removed as a link, never what it points to. */
  remove(): void;
}

const lines = (text: string): string[] => {
  const all = text.split('\n');
  if (all.at(-1) === '') all.pop();
  return all;
};

/**
 * Builds a fixture repository: the runner copy, a `node_modules` link, `package.json` with `"type": "module"`,
 * `vitest.config.ts` ({@link fixtureVitestConfig} unless `files` gives one), and `files`, keyed by their path
 * relative to `shared/`. The caller removes it; {@link useMutateFixture} does that after the test.
 */
export function createMutateFixture(files: Record<string, string>): MutateFixture {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mutate-fixture-'));
  const repo = path.join(tmp, 'repo');
  const shared = path.join(repo, 'shared');
  const runner = path.join(shared, 'scripts', 'mutate.mjs');
  const link = path.join(shared, 'node_modules');
  const write = (file: string, text: string): void => {
    const target = path.join(shared, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  };
  fs.mkdirSync(path.dirname(runner), { recursive: true });
  fs.copyFileSync(mutateScriptFile, runner);
  fs.symlinkSync(realNodeModules, link, 'junction');
  write('package.json', `${JSON.stringify({ name: 'mutate-fixture', private: true, type: 'module' })}\n`);
  write('vitest.config.ts', fixtureVitestConfig);
  for (const [file, text] of Object.entries(files)) write(file, text);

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
    shared,
    runner,
    write,
    writeMutations(mutations, name = 'mutations.json') {
      const file = path.join(tmp, name);
      fs.writeFileSync(file, JSON.stringify(mutations, null, 2));
      return file;
    },
    run(args) {
      const child = spawnSync(process.execPath, [runner, ...args], { cwd: tmp, encoding: 'utf8', timeout: 110_000 });
      if (child.error) throw child.error;
      return {
        status: child.status,
        stdout: child.stdout,
        stderr: child.stderr,
        stdoutLines: lines(child.stdout),
        stderrLines: lines(child.stderr),
      };
    },
    snapshot,
    remove() {
      // Remove the link first, as a link, so the recursive removal can never reach the real node_modules.
      if (fs.lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(link);
      fs.rmSync(tmp, { recursive: true, force: true });
    },
  };
}

/** {@link createMutateFixture}, removed when the current test finishes. Call it inside a test. */
export function useMutateFixture(files: Record<string, string>): MutateFixture {
  const fixture = createMutateFixture(files);
  onTestFinished(() => fixture.remove());
  return fixture;
}
