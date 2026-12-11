import { execFile } from 'node:child_process';
import path from 'node:path';
import { expect } from 'vitest';

// The migration entry point, `src/db/migrate.ts`, started as a child process the way a release job starts it.

const sharedFolder = path.resolve(import.meta.dirname, '../..');

export type Env = Record<string, string | undefined>;

export interface RunResult {
  /** The exit code, or null when the child was killed (for example by the timeout). */
  code: number | null;
  stdout: string;
  stderr: string;
}

/** Starts `src/db/migrate.ts` with `variables` only, not the parent's environment. */
export function runMigrateEntry(variables: Env, args: readonly string[] = ['--check']): Promise<RunResult> {
  const env: Record<string, string> = {};
  const all: Env = { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, ...variables };
  for (const [name, value] of Object.entries(all)) {
    if (value !== undefined) env[name] = value;
  }
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      ['src/db/migrate.ts', ...args],
      { cwd: sharedFolder, env, timeout: 20_000, encoding: 'utf8' },
      (error, stdout, stderr) => {
        const code = error === null ? 0 : typeof error.code === 'number' ? error.code : null;
        resolve({ code, stdout, stderr });
      },
    );
  });
}

/** Asserts that none of `values` appears on stdout or stderr, of a Run or of what runConnectionCheck wrote. */
export function expectNoneOf(written: Pick<RunResult, 'stdout' | 'stderr'>, values: readonly string[]): void {
  for (const value of values) {
    expect(written.stdout).not.toContain(value);
    expect(written.stderr).not.toContain(value);
  }
}
