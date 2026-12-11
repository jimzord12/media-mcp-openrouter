import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readConnectionCheck, runConnectionCheck } from '../../src/db/check.ts';
import { expectedMigrationCount } from '../../src/db/client.ts';
import { catalogSnapshot, collectingOutput } from '../support/catalog.ts';
import { createRoleDatabase, type RoleDatabase } from '../support/database-roles.ts';
import { type Env, type RunResult, runMigrateEntry as run } from '../support/migrate.ts';
import { normalized, statementText } from '../support/query-spy.ts';
import { testConnectionConfig } from './helpers.ts';

// `--check` proves the migration user's rights (TASK-65.3): besides connecting and reading the applied count, it
// reads whether the user it logs in as may create on the database and on `public`, and whether the service's user
// exists, and changes nothing. Each case has its own scratch database with its two roles (database-roles.ts),
// dropped after the case.

const threeLines = (applied: number) => `connected\n${applied} applied\nmigration rights: ok\n`;
const rightsFailure = 'connection check failed: migration_rights\n';

/** A password that marks a URL the check must never use, and a database name no output may hold. */
const marker = 'mkpass_65k5';
const markerDatabase = 'mkdb_4b2d';

/** A URL naming `role`, whose password, host and port are never used. */
const markerUrl = (role: string) => `postgres://${encodeURIComponent(role)}:${marker}@127.0.0.1:1/${markerDatabase}`;

const created: RoleDatabase[] = [];

/** A fresh scratch database with its two roles, dropped after the case. */
async function freshDatabase(options?: { servicePrefix?: string }): Promise<RoleDatabase> {
  const database = await createRoleDatabase(options);
  created.push(database);
  return database;
}

afterEach(async () => {
  for (const database of created.splice(0)) await database.drop();
});

/** TEST_DATABASE_URL's user on the scratch database, to read its catalog. */
function adminUrlOf(database: RoleDatabase): string {
  const url = new URL(process.env.TEST_DATABASE_URL as string);
  url.pathname = `/${database.name}`;
  return url.toString();
}

/** The database's `datacl`, the `nspacl` of `public` and `drizzle`, and every `relacl` in them. */
async function aclSnapshot(database: RoleDatabase) {
  const { rows } = await database.adminQuery(
    `select 'database' as kind, datname as name, datacl::text as acl from pg_database where datname = current_database()
     union all
     select 'schema', nspname, nspacl::text from pg_namespace where nspname in ('public', 'drizzle')
     union all
     select 'relation', n.nspname || '.' || c.relname, c.relacl::text
     from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'drizzle')
     order by 1, 2`,
  );
  return rows;
}

/** The catalog and the rights, read as TEST_DATABASE_URL's user. */
async function stateOf(database: RoleDatabase) {
  return { catalog: await catalogSnapshot(adminUrlOf(database)), acl: await aclSnapshot(database) };
}

/** K7: what no output of `--check` may hold. */
function readValues(database: RoleDatabase, extra: readonly string[] = []): string[] {
  return [
    database.migrationRole,
    database.serviceRole,
    decodeURIComponent(new URL(database.migrationUrl).password),
    decodeURIComponent(new URL(database.serviceUrl).password),
    database.name,
    marker,
    markerDatabase,
    '127.0.0.1',
    'permission denied',
    '42501',
    ...extra,
  ];
}

function expectNothingRead(written: { stdout: string; stderr: string }, values: readonly string[]): void {
  for (const value of values) {
    expect(written.stdout).not.toContain(value);
    expect(written.stderr).not.toContain(value);
  }
}

/** A `--check` Run that failed on the rights: nothing on stdout, exactly the class on stderr, exit 1. */
function expectRightsFailure(result: RunResult): void {
  expect(result).toEqual({ code: 1, stdout: '', stderr: rightsFailure });
}

describe('K5 (M3): the restricted role is caught', () => {
  it('K5 (a), K7: --check on the restricted role alone fails on migration_rights and changes nothing', async () => {
    const database = await freshDatabase();
    const before = await stateOf(database);
    const result = await run({ NODE_ENV: 'test', DATABASE_URL: database.serviceUrl });
    expectRightsFailure(result);
    expectNothingRead(result, readValues(database));
    expect((await stateOf(database)).catalog).toEqual(before.catalog);
  });

  it('K5 (b): the migration run on the restricted role alone fails and applies nothing (DRAFT-16; holds today)', async () => {
    const database = await freshDatabase();
    const result = await run({ NODE_ENV: 'test', DATABASE_URL: database.serviceUrl }, []);
    expect(result.code).toBe(1);
    const lines = result.stdout
      .split('\n')
      .filter((line) => line.startsWith('{'))
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(lines).toContainEqual(expect.objectContaining({ msg: 'migration failed', level: 60 }));
    const drizzle = await database.adminQuery<{ missing: boolean }>(
      `select to_regnamespace('drizzle') is null as missing`,
    );
    expect(drizzle.rows).toEqual([{ missing: true }]);
    const relations = await database.adminQuery<{ count: number }>(
      `select count(*)::int as count from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public'`,
    );
    expect(relations.rows).toEqual([{ count: 0 }]);
  });

  it('K5 (c), K7: a DATABASE_URL naming a role that does not exist fails on migration_rights', async () => {
    const database = await freshDatabase();
    const absent = `media_absent_${randomBytes(6).toString('hex')}`;
    const result = await run({
      NODE_ENV: 'test',
      MIGRATION_DATABASE_URL: database.migrationUrl,
      DATABASE_URL: markerUrl(absent),
    });
    expectRightsFailure(result);
    expectNothingRead(result, readValues(database, [absent]));
  });

  it('K5 (d), K7: rights first: on a database migrated without grants, the restricted role fails on migration_rights', async () => {
    const database = await freshDatabase();
    const migrated = await run({ NODE_ENV: 'test', DATABASE_URL: database.migrationUrl }, []);
    expect(migrated.code).toBe(0);
    const result = await run({ NODE_ENV: 'test', DATABASE_URL: database.serviceUrl });
    expectRightsFailure(result);
    expectNothingRead(result, readValues(database));
  });

  it('K5 (h), K7: runConnectionCheck on the restricted role writes only the class, resolves 1, and closes its pool', async () => {
    const database = await freshDatabase();
    const end = vi.spyOn(pg.Pool.prototype, 'end');
    try {
      const { written, output } = collectingOutput();
      const code = await runConnectionCheck({ NODE_ENV: 'test', DATABASE_URL: database.serviceUrl }, output);
      expect(code).toBe(1);
      expect(written).toEqual({ stdout: '', stderr: rightsFailure });
      expectNothingRead(written, readValues(database));
      expect(end).toHaveBeenCalled();
    } finally {
      end.mockRestore();
    }
  });
});

describe('K6 (M4): three lines, nothing changed', () => {
  /** The migration role as the migrator, the service role as the service. */
  const bothRoles = (database: RoleDatabase): Env => ({
    NODE_ENV: 'test',
    MIGRATION_DATABASE_URL: database.migrationUrl,
    DATABASE_URL: database.serviceUrl,
  });

  it('K6 (e), K7: on a fresh database, the migration and service roles print three lines, and nothing is created or granted', async () => {
    const database = await freshDatabase();
    const before = await stateOf(database);
    const result = await run(bothRoles(database));
    expect(result).toEqual({ code: 0, stdout: threeLines(0), stderr: '' });
    expectNothingRead(result, readValues(database));
    const after = await stateOf(database);
    expect(after).toEqual(before);
    expect(after.catalog.schemas).not.toContain('drizzle');
  });

  it('K6 (f), K7: after a migration run, the count is every migration, and the catalog and every acl stay as they were', async () => {
    const database = await freshDatabase();
    const migrated = await run(bothRoles(database), []);
    expect(migrated.code).toBe(0);
    const before = await stateOf(database);
    const result = await run(bothRoles(database));
    expect(result).toEqual({ code: 0, stdout: threeLines(await expectedMigrationCount()), stderr: '' });
    expectNothingRead(result, readValues(database));
    expect(await stateOf(database)).toEqual(before);
  });

  it('K6 (g), K7: with no MIGRATION_DATABASE_URL and no user name in DATABASE_URL, the user it logs in as is checked', async () => {
    const database = await freshDatabase();
    const url = new URL(database.migrationUrl);
    url.username = '';
    const result = await run({ NODE_ENV: 'test', DATABASE_URL: url.toString(), PGUSER: database.migrationRole });
    expect(result).toEqual({ code: 0, stdout: threeLines(0), stderr: '' });
    expectNothingRead(result, readValues(database));
  });
});

describe('Edge-case Search (TASK-65): each migration right is required on its own', () => {
  // The restricted role of K5 lacks both CREATE rights at once, so it cannot tell whether each is read. Here a role
  // holds exactly one of them, and the check must still fail on migration_rights and change nothing.

  it('CREATE on the database without CREATE on public fails on migration_rights', async () => {
    const database = await freshDatabase();
    await database.adminQuery(
      `grant create on database ${pg.escapeIdentifier(database.name)} to ${pg.escapeIdentifier(database.serviceRole)}`,
    );
    const before = await stateOf(database);
    const result = await run({ NODE_ENV: 'test', DATABASE_URL: database.serviceUrl });
    expectRightsFailure(result);
    expectNothingRead(result, readValues(database));
    expect(await stateOf(database)).toEqual(before);
  });

  it('CREATE on public without CREATE on the database fails on migration_rights', async () => {
    const database = await freshDatabase();
    await database.adminQuery(`grant create on schema public to ${pg.escapeIdentifier(database.serviceRole)}`);
    const before = await stateOf(database);
    const result = await run({ NODE_ENV: 'test', DATABASE_URL: database.serviceUrl });
    expectRightsFailure(result);
    expectNothingRead(result, readValues(database));
    expect(await stateOf(database)).toEqual(before);
  });

  it('a database without the schema public fails on migration_rights, not unexpected_error, for its owner', async () => {
    const database = await freshDatabase();
    await database.adminQuery('drop schema public');
    const result = await run({ NODE_ENV: 'test', DATABASE_URL: database.migrationUrl });
    expectRightsFailure(result);
    expectNothingRead(result, readValues(database));
  });
});

/** The bound values of a `Client.query` call: its second argument when an array, else its first argument's `values`. */
function boundValues(call: readonly unknown[]): unknown {
  if (Array.isArray(call[1])) return call[1];
  const first = call[0];
  return typeof first === 'object' && first !== null && 'values' in first ? first.values : undefined;
}

/** Runs `action` with `Client.query` and `Pool.end` spied on; both are restored after. */
async function recordQueries<Result>(action: () => Promise<Result>) {
  const query = vi.spyOn(pg.Client.prototype, 'query');
  const end = vi.spyOn(pg.Pool.prototype, 'end');
  try {
    const result = await action();
    const calls = query.mock.calls as unknown as unknown[][];
    return {
      result,
      clients: [...query.mock.contexts],
      texts: calls.map((call) => statementText(call[0])),
      values: calls.map(boundValues),
      ended: end.mock.calls.length > 0,
    };
  } finally {
    query.mockRestore();
    end.mockRestore();
  }
}

describe('K2: the reads of readConnectionCheck', () => {
  it('K2 (b): the service role name is a bound value, never text of a statement', async () => {
    const database = await freshDatabase({ servicePrefix: 'Media_Svc"Q_' });
    const recorded = await recordQueries(() =>
      readConnectionCheck(testConnectionConfig(database.migrationUrl, 1), database.serviceRole),
    );
    expect(recorded.result).toEqual({ migrationRights: true, applied: 0 });
    const rightsRead = recorded.texts.findIndex((text) => normalized(text).includes('has_database_privilege'));
    expect(rightsRead).toBeGreaterThanOrEqual(0);
    expect(recorded.values[rightsRead]).toEqual([database.serviceRole]);
    for (const text of recorded.texts) {
      expect(text).not.toContain(database.serviceRole);
      expect(text).not.toContain('Media_Svc');
      expect(normalized(text)).not.toContain('media_svc');
    }
  });

  it('K2 (c): when the rights are missing, the count is not read: begin, the rights read, commit', async () => {
    const database = await freshDatabase();
    const recorded = await recordQueries(() => readConnectionCheck(testConnectionConfig(database.serviceUrl, 1), null));
    expect(recorded.result).toEqual({ migrationRights: false });
    const statements = recorded.texts.map(normalized);
    expect(statements).toHaveLength(3);
    for (const client of recorded.clients) expect(client).toBe(recorded.clients[0]);
    expect(statements[0]).toMatch(/^(begin|start transaction)\b.*\bread only$/);
    expect(statements[1]).toContain('has_database_privilege');
    expect(statements[1]).toContain('has_schema_privilege');
    expect(statements[1]).toContain('pg_roles');
    expect(recorded.values[1]).toEqual([null]);
    expect(['commit', 'rollback']).toContain(statements[2]);
    expect(recorded.ended).toBe(true);
  });
});
