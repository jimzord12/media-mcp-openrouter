import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readConnectionCheck, runConnectionCheck } from '../../src/db/check.ts';
import { expectedMigrationCount, migrationsFolder } from '../../src/db/client.ts';
import { catalogSnapshot, collectingOutput } from '../support/catalog.ts';
import { type Env, type RunResult, runMigrateEntry as run } from '../support/migrate.ts';
import { normalized, statementText } from '../support/query-spy.ts';
import { createTestDatabase, testConnectionConfig } from './helpers.ts';

// The migration entry point's `--check` mode (TASK-25.4, TASK-65.3): it connects as the migrator would, reads how
// many migrations are applied and the migration user's rights, and changes nothing. Most cases start the entry
// point as a child process (a Run).

const adminUrl = process.env.TEST_DATABASE_URL as string;

/** A URL nothing answers on, whose parts are markers no output may hold. */
const refusedUrl = 'postgres://mkuser_7f3a:mkpass_9c1e@127.0.0.1:1/mkdb_4b2d';

/** The success env for a database URL: NODE_ENV=test, so the URL is used as it is. */
const successEnv = (databaseUrl: string): Env => ({ NODE_ENV: 'test', DATABASE_URL: databaseUrl });

/** A scratch database with every migration but the last applied, and how many are applied. */
async function createPendingDatabase(): Promise<{
  url: string;
  applied: number;
  drop: () => Promise<void>;
}> {
  const copy = await mkdtemp(path.join(tmpdir(), 'media-migrate-check-'));
  const database = await createTestDatabase();
  try {
    await cp(migrationsFolder, copy, { recursive: true });
    const journalPath = path.join(copy, 'meta', '_journal.json');
    const journal = JSON.parse(await readFile(journalPath, 'utf8')) as { entries: unknown[] };
    const applied = journal.entries.length - 1;
    expect(applied).toBeGreaterThanOrEqual(1);
    journal.entries = journal.entries.slice(0, applied);
    await writeFile(journalPath, JSON.stringify(journal));
    await migrate(database.handle.db, {
      migrationsFolder: copy,
      migrationsSchema: 'drizzle',
      migrationsTable: '__drizzle_migrations',
    });
    return { url: database.url, applied, drop: database.drop };
  } catch (error) {
    await database.drop();
    throw error;
  } finally {
    await rm(copy, { recursive: true, force: true });
  }
}

/** A normalized statement with each single-quoted literal replaced by `''` (K2). */
const stripped = (statement: string) => statement.replace(/'[^']*'/g, "''");

/** Asserts a failed Run: nothing on stdout, exactly `line` on stderr, exit 1, and no marker in either stream. */
function expectFailedRun(result: RunResult, line: string, markers: readonly string[]): void {
  expect(result.stdout).toBe('');
  expect(result.stderr).toBe(line);
  expect(result.code).toBe(1);
  for (const marker of markers) {
    expect(result.stdout).not.toContain(marker);
    expect(result.stderr).not.toContain(marker);
  }
}

describe('migrate --check on an empty database', () => {
  let url: string;
  let drop: (() => Promise<void>) | undefined;

  beforeAll(async () => {
    ({ url, drop } = await createTestDatabase());
  });
  afterAll(() => drop?.());

  it('C1(a): exits 0 and leaves the database as it was', async () => {
    const before = await catalogSnapshot(url);
    const result = await run(successEnv(url));
    expect(result.code).toBe(0);
    const after = await catalogSnapshot(url);
    expect(after).toEqual(before);
    expect(after.schemas).not.toContain('drizzle');
    expect(after.migrations).toBeNull();
    const client = new pg.Client({ connectionString: url });
    await client.connect();
    try {
      const drizzleSchema = await client.query<{ missing: boolean }>(
        `select to_regnamespace('drizzle') is null as missing`,
      );
      expect(drizzleSchema.rows[0]?.missing).toBe(true);
    } finally {
      await client.end();
    }
  });

  it('C2, K8: a Run writes `connected`, `0 applied` and `migration rights: ok` to stdout and nothing to stderr', async () => {
    const result = await run(successEnv(url));
    expect(result).toEqual({ code: 0, stdout: 'connected\n0 applied\nmigration rights: ok\n', stderr: '' });
  });
});

describe('migrate --check on a database with a pending migration', () => {
  let pending: Awaited<ReturnType<typeof createPendingDatabase>> | undefined;

  beforeAll(async () => {
    pending = await createPendingDatabase();
  });
  afterAll(() => pending?.drop());

  const database = () => {
    if (!pending) throw new Error('the pending database was not created');
    return pending;
  };

  it('C1(b), K8: exits 0, reports the applied count and the rights, and applies nothing', async () => {
    const { url, applied } = database();
    const before = await catalogSnapshot(url);
    expect(before.migrations).toHaveLength(applied);
    const result = await run(successEnv(url));
    expect(result.code).toBe(0);
    expect(result.stdout).toBe(`connected\n${applied} applied\nmigration rights: ok\n`);
    const after = await catalogSnapshot(url);
    expect(after).toEqual(before);
    expect(after.migrations).toHaveLength(applied);
  });

  it('K2(a), C1(c): reads the rights, then the count, in one read-only transaction on one client, and closes its pool', async () => {
    const { url, applied } = database();
    const query = vi.spyOn(pg.Client.prototype, 'query');
    const end = vi.spyOn(pg.Pool.prototype, 'end');
    try {
      const reading = await readConnectionCheck(testConnectionConfig(url, 1), null);
      expect(reading).toEqual({ migrationRights: true, applied });

      const clients = query.mock.contexts;
      const statements = query.mock.calls.map((call) => normalized(statementText(call[0])));
      expect(statements.length).toBeGreaterThanOrEqual(3);
      for (const client of clients) expect(client).toBe(clients[0]);
      expect(statements[0]).toMatch(/^(begin|start transaction)\b.*\bread only$/);
      expect(statements[1]).toContain('has_database_privilege');
      expect(statements[1]).toContain('has_schema_privilege');
      expect(statements[1]).toContain('pg_roles');
      expect(['commit', 'rollback']).toContain(statements.at(-1));
      // The rights read names the privilege `'CREATE'` as a literal, so literals are blanked before the write check.
      for (const statement of statements) {
        expect(stripped(statement)).not.toMatch(/\b(create|insert|update|delete|alter|drop|truncate)\b/i);
      }
      expect(end).toHaveBeenCalled();
    } finally {
      query.mockRestore();
      end.mockRestore();
    }
  });

  it('C2, K8: runConnectionCheck writes `connected`, the count and the rights, nothing to stderr, and resolves 0', async () => {
    const { url, applied } = database();
    const { written, output } = collectingOutput();
    const code = await runConnectionCheck(successEnv(url), output);
    expect(code).toBe(0);
    expect(written).toEqual({ stdout: `connected\n${applied} applied\nmigration rights: ok\n`, stderr: '' });
  });
});

describe('migrate --check failures', () => {
  const refusedMarkers = [refusedUrl, 'mkuser_7f3a', 'mkpass_9c1e', 'mkdb_4b2d', '127.0.0.1'];

  /** TEST_DATABASE_URL naming a database that does not exist, and what of it must not be written. */
  const missing = () => {
    const url = new URL(adminUrl);
    url.pathname = '/mkdb_missing_4b2d';
    const markers = [
      url.toString(),
      'mkdb_missing_4b2d',
      'does not exist',
      decodeURIComponent(url.username),
      decodeURIComponent(url.password),
      url.hostname,
      url.port,
    ].filter((marker) => marker.length > 0);
    return { url: url.toString(), markers };
  };

  it('C3(a): a refused connection writes only its class', async () => {
    const result = await run(successEnv(refusedUrl));
    expectFailedRun(result, 'connection check failed: connection_refused\n', refusedMarkers);
  });

  it('C3(b): a missing database writes only its class, not the server message', async () => {
    const { url, markers } = missing();
    const result = await run(successEnv(url));
    expectFailedRun(result, 'connection check failed: database_not_found\n', markers);
  });

  it('a wrong password writes only authentication_failed: not the password, the user or the server message', async () => {
    const url = new URL(adminUrl);
    url.password = 'mkpass_wrong_5e8a';
    const markers = [
      url.toString(),
      'mkpass_wrong_5e8a',
      decodeURIComponent(url.username),
      'password authentication failed',
      url.hostname,
      url.port,
    ].filter((marker) => marker.length > 0);
    const result = await run(successEnv(url.toString()));
    expectFailedRun(result, 'connection check failed: authentication_failed\n', markers);
  });

  it('C3(c): an invalid DATABASE_URL writes only config_invalid', async () => {
    const result = await run({ NODE_ENV: 'test', DATABASE_URL: 'not a url mkpass_9c1e' });
    expectFailedRun(result, 'connection check failed: config_invalid\n', ['mkpass_9c1e', 'not a url']);
  });

  it('C3(c): an absent DATABASE_URL writes only config_invalid', async () => {
    const result = await run({ NODE_ENV: 'test' });
    expectFailedRun(result, 'connection check failed: config_invalid\n', []);
  });

  it('C3: runConnectionCheck writes only the class to stderr, resolves 1, and closes the pool it opened', async () => {
    const { url, markers } = missing();
    const end = vi.spyOn(pg.Pool.prototype, 'end');
    try {
      const { written, output } = collectingOutput();
      const code = await runConnectionCheck(successEnv(url), output);
      expect(code).toBe(1);
      expect(written).toEqual({ stdout: '', stderr: 'connection check failed: database_not_found\n' });
      for (const marker of markers) expect(written.stderr).not.toContain(marker);
      expect(end).toHaveBeenCalled();
    } finally {
      end.mockRestore();
    }
  });
});

describe('migrate --check uses the service pool options', () => {
  let url: string;
  let drop: (() => Promise<void>) | undefined;

  beforeAll(async () => {
    ({ url, drop } = await createTestDatabase());
  });
  afterAll(() => drop?.());

  /** The scratch database's URL asking for no TLS, which the TLS rule must override in production. */
  const withSslmodeDisable = () => {
    const plain = new URL(url);
    plain.searchParams.set('sslmode', 'disable');
    return plain.toString();
  };

  it('C4(a): in production without DATABASE_ALLOW_PLAINTEXT it requires TLS, despite sslmode=disable', async () => {
    const result = await run({ NODE_ENV: 'production', DATABASE_URL: withSslmodeDisable() });
    expect(result.code).toBe(1);
    expect(result.stdout).toBe('');
    expect(['connection check failed: tls_not_supported\n', 'connection check failed: tls_certificate\n']).toContain(
      result.stderr,
    );
  });

  it('C4(b), K8: in production with DATABASE_ALLOW_PLAINTEXT=true it connects in plaintext', async () => {
    const result = await run({
      NODE_ENV: 'production',
      DATABASE_URL: withSslmodeDisable(),
      DATABASE_ALLOW_PLAINTEXT: 'true',
    });
    expect(result.code).toBe(0);
    expect(result.stdout).toBe('connected\n0 applied\nmigration rights: ok\n');
  });
});

describe('migrate without --check', () => {
  /** The pino JSON lines of a stream; other lines are skipped. */
  const jsonLines = (text: string) =>
    text
      .split('\n')
      .filter((line) => line.startsWith('{'))
      .map((line) => JSON.parse(line) as Record<string, unknown>);

  let url: string;
  let drop: (() => Promise<void>) | undefined;

  beforeAll(async () => {
    ({ url, drop } = await createTestDatabase());
  });
  afterAll(() => drop?.());

  it('C5: applies every migration and logs `migrations applied`, as today', async () => {
    const expected = await expectedMigrationCount();
    const result = await run(successEnv(url), []);
    expect(result.code).toBe(0);
    const after = await catalogSnapshot(url);
    expect(after.migrations).toHaveLength(expected);
    expect(jsonLines(result.stdout)).toContainEqual(
      expect.objectContaining({ msg: 'migrations applied', applied: expected }),
    );
  });

  it('C5: a refused connection exits 1 and logs `migration failed` at level 60, as today', async () => {
    const result = await run(successEnv(refusedUrl), []);
    expect(result.code).toBe(1);
    expect(jsonLines(result.stdout)).toContainEqual(expect.objectContaining({ msg: 'migration failed', level: 60 }));
  });
});
