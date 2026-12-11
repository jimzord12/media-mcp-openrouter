import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { hashToken } from '../../src/auth/secrets.ts';
import {
  connectDatabase,
  createReadinessCheck,
  type DatabaseHandle,
  expectedMigrationCount,
  migrationsFolder,
  runMigrations,
} from '../../src/db/client.ts';
import { grantServiceAccess } from '../../src/db/grants.ts';
import { validateUploadImage } from '../../src/uploads/image.ts';
import { createFakeUploadObjectStore } from '../../src/uploads/objects.ts';
import { createUploadService } from '../../src/uploads/service.ts';
import { createUserService } from '../../src/users/service.ts';
import { createRoleDatabase, type RoleDatabase } from '../support/database-roles.ts';
import { type Env, type RunResult, runMigrateEntry as run } from '../support/migrate.ts';
import { statementText } from '../support/query-spy.ts';
import { testConnectionConfig } from './helpers.ts';

// The migration job with its own database user (TASK-65.2): it migrates as the migration role, then grants the
// service's role exactly what the service needs, on every run. Each scratch database here has its own two roles
// (database-roles.ts), dropped again after the suite.

/** A password no output may hold. */
const marker = 'mkpass_65g2';

/** A URL for `role` with the marker password, on a port nothing answers on: the job must never connect with it. */
const refusedAs = (role: string) => `postgres://${encodeURIComponent(role)}:${marker}@127.0.0.1:1/media`;

/** The variables of a migration run as the migration role, with `serviceUrl` as DATABASE_URL. */
const migratorEnv = (database: RoleDatabase, serviceUrl = refusedAs(database.serviceRole)): Env => ({
  NODE_ENV: 'test',
  MIGRATION_DATABASE_URL: database.migrationUrl,
  DATABASE_URL: serviceUrl,
});

type LogLine = Record<string, unknown>;

/** stdout's lines, each parsed as JSON: stdout must hold nothing but whole JSON lines. */
function logLines(stdout: string): LogLine[] {
  expect(stdout.endsWith('\n')).toBe(true);
  return stdout
    .slice(0, -1)
    .split('\n')
    .map((line) => JSON.parse(line) as LogLine);
}

function expectAppliedLine(line: LogLine | undefined, applied: number): void {
  expect(line).toMatchObject({ level: 30, msg: 'migrations applied', applied, service: 'media-mcp-shared' });
}

/** A line with no field of its own: exactly the logger's `level`, `time`, `service` and `msg`. */
function expectBareLine(line: LogLine | undefined, level: number, msg: string): void {
  expect(Object.keys(line ?? {}).sort()).toEqual(['level', 'msg', 'service', 'time']);
  expect(line).toMatchObject({ level, msg, service: 'media-mcp-shared' });
}

/** G6, grants applied: exit 0, nothing on stderr, `migrations applied` then `migration grants applied`. */
function expectGrantsApplied(result: RunResult, applied: number): void {
  expect(result.stderr).toBe('');
  const lines = logLines(result.stdout);
  expect(lines).toHaveLength(2);
  expectAppliedLine(lines[0], applied);
  expectBareLine(lines[1], 30, 'migration grants applied');
  expect(result.code).toBe(0);
}

/** G6, grant failed: exit 1, nothing on stderr, `migrations applied` then `migration grants failed`. */
function expectGrantsFailed(result: RunResult, applied: number): void {
  expect(result.stderr).toBe('');
  const lines = logLines(result.stdout);
  expect(lines).toHaveLength(2);
  expectAppliedLine(lines[0], applied);
  expectBareLine(lines[1], 60, 'migration grants failed');
  expect(result.code).toBe(1);
}

/** G6, no grantee: exit 0, exactly one line, `migrations applied`. */
function expectNoGrantRun(result: RunResult, applied: number): void {
  const lines = logLines(result.stdout);
  expect(lines).toHaveLength(1);
  expectAppliedLine(lines[0], applied);
  expect(result.code).toBe(0);
}

/** What no output may hold: either URL's password, either role's name, the marker. */
function secretsOf(database: RoleDatabase): string[] {
  return [
    marker,
    database.migrationRole,
    database.serviceRole,
    encodeURIComponent(database.serviceRole),
    decodeURIComponent(new URL(database.migrationUrl).password),
    decodeURIComponent(new URL(database.serviceUrl).password),
  ];
}

function expectNoneOf(result: RunResult, secrets: readonly string[]): void {
  for (const secret of secrets) {
    expect(result.stdout).not.toContain(secret);
    expect(result.stderr).not.toContain(secret);
  }
}

/** `role` quoted as an identifier: `"`, the name with each `"` doubled, `"`. */
const quoted = (role: string) => `"${role.replaceAll('"', '""')}"`;

/** The four grant statements of G5, in order. */
const grantStatements = (role: string) => [
  `grant usage on schema "public", "drizzle" to ${quoted(role)}`,
  `grant select, insert, update, delete on all tables in schema "public" to ${quoted(role)}`,
  `grant usage, select on all sequences in schema "public" to ${quoted(role)}`,
  `grant select on table "drizzle"."__drizzle_migrations" to ${quoted(role)}`,
];

/** Whitespace collapsed to one space, trimmed, a trailing `;` removed. Case is kept. */
const collapsed = (statement: string) => statement.replace(/\s+/g, ' ').trim().replace(/;$/, '').trim();

/** The SQLSTATE of a database error, on the error or on its `cause`, as drizzle wraps it. */
function sqlState(error: unknown): unknown {
  const own = (error as { code?: unknown } | null)?.code;
  if (typeof own === 'string' && /^[0-9A-Z]{5}$/.test(own)) return own;
  return ((error as { cause?: { code?: unknown } } | null)?.cause ?? {}).code;
}

/** Each table in `public`: the role's own ACL entries (`*` marks a grantable one) and its effective rights. */
async function publicTableRights(database: RoleDatabase, role: string) {
  const { rows } = await database.adminQuery<{
    table: string;
    entries: string[];
    rights: boolean[];
  }>(
    `select c.relname as table,
       array(select a.privilege_type || case when a.is_grantable then '*' else '' end
             from aclexplode(c.relacl) a where a.grantee = r.oid order by 1) as entries,
       array[has_table_privilege(r.oid, c.oid, 'SELECT'), has_table_privilege(r.oid, c.oid, 'INSERT'),
             has_table_privilege(r.oid, c.oid, 'UPDATE'), has_table_privilege(r.oid, c.oid, 'DELETE')] as rights
     from pg_class c join pg_namespace n on n.oid = c.relnamespace, pg_roles r
     where n.nspname = 'public' and c.relkind in ('r', 'p') and r.rolname = $1
     order by 1`,
    [role],
  );
  return rows;
}

/** The role's own ACL entries on the journal, and on the schemas `drizzle` and `public` with its CREATE right. */
async function journalAndSchemaRights(database: RoleDatabase, role: string) {
  const journal = await database.adminQuery<{ entries: string[] }>(
    `select array(select a.privilege_type || case when a.is_grantable then '*' else '' end
                  from aclexplode(c.relacl) a where a.grantee = r.oid order by 1) as entries
     from pg_class c join pg_namespace n on n.oid = c.relnamespace, pg_roles r
     where n.nspname = 'drizzle' and c.relname = '__drizzle_migrations' and r.rolname = $1`,
    [role],
  );
  const schemas = await database.adminQuery<{ schema: string; entries: string[]; can_create: boolean }>(
    `select n.nspname as schema,
       array(select a.privilege_type || case when a.is_grantable then '*' else '' end
             from aclexplode(n.nspacl) a where a.grantee = r.oid order by 1) as entries,
       has_schema_privilege(r.oid, n.oid, 'CREATE') as can_create
     from pg_namespace n, pg_roles r
     where n.nspname in ('drizzle', 'public') and r.rolname = $1
     order by 1`,
    [role],
  );
  return { journal: journal.rows, schemas: schemas.rows };
}

/** G9(b): exactly SELECT, INSERT, UPDATE, DELETE on every table in public, SELECT on the journal, USAGE on both schemas. */
async function expectServiceRights(database: RoleDatabase, role: string): Promise<void> {
  const tables = await publicTableRights(database, role);
  expect(tables.length).toBeGreaterThan(0);
  for (const table of tables) {
    expect({ table: table.table, entries: table.entries, rights: table.rights }).toEqual({
      table: table.table,
      entries: ['DELETE', 'INSERT', 'SELECT', 'UPDATE'],
      rights: [true, true, true, true],
    });
  }
  const { journal, schemas } = await journalAndSchemaRights(database, role);
  expect(journal).toEqual([{ entries: ['SELECT'] }]);
  expect(schemas).toEqual([
    { schema: 'drizzle', entries: ['USAGE'], can_create: false },
    { schema: 'public', entries: ['USAGE'], can_create: false },
  ]);
}

/** G10: no grant in the catalog. Every relation's ACL and drizzle's are null; public's holds only its defaults. */
async function expectNoGrantInCatalog(database: RoleDatabase): Promise<void> {
  const relations = await database.adminQuery<{ total: number; granted: number }>(
    `select count(*)::int as total, count(c.relacl)::int as granted
     from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'drizzle')`,
  );
  expect(relations.rows[0]?.total).toBeGreaterThan(0);
  expect(relations.rows[0]?.granted).toBe(0);
  const drizzle = await database.adminQuery<{ bare: boolean }>(
    `select nspacl is null as bare from pg_namespace where nspname = 'drizzle'`,
  );
  expect(drizzle.rows).toEqual([{ bare: true }]);
  const others = await database.adminQuery<{ others: number }>(
    `select count(*)::int as others from pg_namespace n, aclexplode(n.nspacl) a
     where n.nspname = 'public' and a.grantee <> 0 and a.grantee <> 'pg_database_owner'::regrole`,
  );
  expect(others.rows).toEqual([{ others: 0 }]);
}

/** Every ACL in `public` and `drizzle`, the schemas' own among them, as text. */
async function aclSnapshot(database: RoleDatabase) {
  const { rows } = await database.adminQuery(
    `select n.nspname || '.' || c.relname as name, c.relacl::text as acl
     from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'drizzle')
     union all
     select nspname, nspacl::text from pg_namespace where nspname in ('public', 'drizzle')
     order by 1`,
  );
  return rows;
}

async function journalRows(database: RoleDatabase): Promise<number | undefined> {
  const { rows } = await database.adminQuery<{ count: number }>(
    'select count(*)::int as count from drizzle.__drizzle_migrations',
  );
  return rows[0]?.count;
}

/** The role's effective SELECT, INSERT, UPDATE and DELETE on one table in `public`. */
async function tableRights(database: RoleDatabase, role: string, table: string): Promise<boolean[] | undefined> {
  const { rows } = await database.adminQuery<{ rights: boolean[] }>(
    `select array[has_table_privilege(r.oid, c.oid, 'SELECT'), has_table_privilege(r.oid, c.oid, 'INSERT'),
                  has_table_privilege(r.oid, c.oid, 'UPDATE'), has_table_privilege(r.oid, c.oid, 'DELETE')] as rights
     from pg_class c join pg_namespace n on n.oid = c.relnamespace, pg_roles r
     where n.nspname = 'public' and c.relname = $2 and r.rolname = $1`,
    [role, table],
  );
  return rows[0]?.rights;
}

/** Runs `use` on a handle of its own, closed after. */
async function withHandle<Result>(url: string, use: (handle: DatabaseHandle) => Promise<Result>): Promise<Result> {
  const handle = connectDatabase(testConnectionConfig(url, 2));
  try {
    return await use(handle);
  } finally {
    await handle.close();
  }
}

/** Applies every migration in-process, as the migration role. */
const migrateAsMigrator = (database: RoleDatabase) =>
  withHandle(database.migrationUrl, (handle) => runMigrations(handle.db));

/** Records what `pg.Client.prototype.query` runs while `action` runs: each call's client and statement text. */
async function recordQueries(action: () => Promise<unknown>) {
  const query = vi.spyOn(pg.Client.prototype, 'query');
  let outcome: { error: unknown } | undefined;
  try {
    await action();
  } catch (error) {
    outcome = { error };
  }
  const clients = [...query.mock.contexts];
  const statements = query.mock.calls.map((call) => collapsed(statementText(call[0])));
  query.mockRestore();
  return { clients, statements, outcome };
}

describe('G5: the grant statements', () => {
  let database: RoleDatabase | undefined;
  let handle: DatabaseHandle | undefined;

  beforeAll(async () => {
    database = await createRoleDatabase({ servicePrefix: 'Media_Svc"Q_' });
    handle = connectDatabase(testConnectionConfig(database.migrationUrl, 2));
    await runMigrations(handle.db);
  });
  afterAll(async () => {
    await handle?.close();
    await database?.drop();
  });

  const setup = () => {
    if (!database || !handle) throw new Error('the role database was not created');
    return { database, handle };
  };

  it('runs begin, exactly the four grants with the role quoted as an identifier, and commit, on one client', async () => {
    const { database, handle } = setup();
    const role = database.serviceRole;
    expect(role).toMatch(/^Media_Svc"Q_[0-9a-f]{12}$/);
    expect(quoted(role)).toBe(`"Media_Svc""Q_${role.slice('Media_Svc"Q_'.length)}"`);

    const { clients, statements, outcome } = await recordQueries(() => grantServiceAccess(handle.db, role));
    expect(outcome).toBeUndefined();
    expect(clients.length).toBeGreaterThan(0);
    for (const client of clients) expect(client).toBe(clients[0]);
    expect(statements).toHaveLength(6);
    expect(statements[0]?.toLowerCase()).toBe('begin');
    expect(statements.slice(1, 5)).toEqual(grantStatements(role));
    expect(statements[5]?.toLowerCase()).toBe('commit');

    await expectServiceRights(database, role);
  });

  it('running it again is harmless: each privilege is held once, and no more', async () => {
    const { database, handle } = setup();
    await grantServiceAccess(handle.db, database.serviceRole);
    await grantServiceAccess(handle.db, database.serviceRole);
    await expectServiceRights(database, database.serviceRole);
  });
});

describe('G5: a failed grant', () => {
  let database: RoleDatabase | undefined;

  beforeAll(async () => {
    database = await createRoleDatabase();
  });
  afterAll(() => database?.drop());

  it('rolls back what it granted, throws the database error unchanged, and logs nothing', async () => {
    if (!database) throw new Error('the role database was not created');
    const role = database.serviceRole;
    // The schema `drizzle` without its journal: the first three grants succeed, the fourth fails.
    await withHandle(database.migrationUrl, async (handle) => {
      await handle.pool.query('create schema drizzle');
      await handle.pool.query('create table rollback_probe (a int)');
    });
    const writes = [
      vi.spyOn(process.stdout, 'write'),
      vi.spyOn(process.stderr, 'write'),
      ...(['log', 'info', 'warn', 'error', 'debug'] as const).map((method) => vi.spyOn(console, method)),
    ];
    let recorded: Awaited<ReturnType<typeof recordQueries>>;
    try {
      recorded = await withHandle(database.migrationUrl, (handle) =>
        recordQueries(() => grantServiceAccess(handle.db, role)),
      );
      for (const write of writes) expect(write).not.toHaveBeenCalled();
    } finally {
      for (const write of writes) write.mockRestore();
    }

    expect(recorded.outcome).toBeDefined();
    expect(sqlState(recorded.outcome?.error)).toBe('42P01');
    for (const client of recorded.clients) expect(client).toBe(recorded.clients[0]);
    expect(recorded.statements[0]?.toLowerCase()).toBe('begin');
    expect(recorded.statements.slice(1, -1)).toEqual(grantStatements(role));
    expect(recorded.statements.at(-1)?.toLowerCase()).toBe('rollback');

    expect(await tableRights(database, role, 'rollback_probe')).toEqual([false, false, false, false]);
    const schemas = await database.adminQuery<{ entries: number }>(
      `select count(*)::int as entries from pg_namespace n, aclexplode(n.nspacl) a, pg_roles r
       where n.nspname in ('public', 'drizzle') and r.rolname = $1 and a.grantee = r.oid`,
      [role],
    );
    expect(schemas.rows).toEqual([{ entries: 0 }]);
  });
});

describe('G6: the migration run', () => {
  it('runs no grant when the migrations fail', async () => {
    const result = await run(
      {
        NODE_ENV: 'test',
        MIGRATION_DATABASE_URL: `postgres://mkuser_7f3a:${marker}@127.0.0.1:1/mkdb_4b2d`,
        DATABASE_URL: refusedAs('media_service_65g2'),
      },
      [],
    );
    expect(result.code).toBe(1);
    const lines = logLines(result.stdout);
    expect(lines).toContainEqual(expect.objectContaining({ msg: 'migration failed', level: 60 }));
    for (const line of lines) expect(String(line.msg)).not.toMatch(/^migration grants/);
    expect(result.stdout).not.toContain(marker);
  });
});

describe('G7: --check connects as the migrator', () => {
  let database: RoleDatabase | undefined;

  beforeAll(async () => {
    database = await createRoleDatabase();
    await migrateAsMigrator(database);
  });
  afterAll(() => database?.drop());

  const setup = () => {
    if (!database) throw new Error('the role database was not created');
    return database;
  };

  it('(a) connects with MIGRATION_DATABASE_URL, never DATABASE_URL, and grants nothing', async () => {
    const database = setup();
    const before = await aclSnapshot(database);
    const result = await run(migratorEnv(database), ['--check']);
    expect(result).toEqual({
      code: 0,
      stdout: `connected\n${await expectedMigrationCount()} applied\nmigration rights: ok\n`,
      stderr: '',
    });
    expectNoneOf(result, secretsOf(database));
    expect(await aclSnapshot(database)).toEqual(before);
  });

  it('(b) a refused MIGRATION_DATABASE_URL fails, even with a DATABASE_URL that would connect', async () => {
    const database = setup();
    const result = await run(
      {
        NODE_ENV: 'test',
        MIGRATION_DATABASE_URL: `postgres://mkuser_7f3a:${marker}@127.0.0.1:1/mkdb_4b2d`,
        DATABASE_URL: database.migrationUrl,
      },
      ['--check'],
    );
    expect(result).toEqual({ code: 1, stdout: '', stderr: 'connection check failed: connection_refused\n' });
    expectNoneOf(result, [marker, 'mkuser_7f3a', 'mkdb_4b2d']);
  });
});

describe('G9: the service on a restricted role', () => {
  let database: RoleDatabase | undefined;
  let result: RunResult | undefined;

  beforeAll(async () => {
    database = await createRoleDatabase();
    result = await run(migratorEnv(database), []);
  });
  afterAll(() => database?.drop());

  const setup = () => {
    if (!database || !result) throw new Error('the role database was not created');
    return { database, result };
  };

  it('the run migrates as the migration role and grants, never connecting with DATABASE_URL', async () => {
    const { database, result } = setup();
    expectGrantsApplied(result, await expectedMigrationCount());
    expectNoneOf(result, secretsOf(database));
  });

  it('(a) the service role finds the database ready', async () => {
    const { database } = setup();
    const expected = await expectedMigrationCount();
    const readiness = await withHandle(database.serviceUrl, (handle) => createReadinessCheck(handle.db, expected)());
    expect(readiness).toEqual({ ready: true });
  });

  it('(b) the service role holds exactly what it needs, and owns nothing', async () => {
    const { database } = setup();
    await expectServiceRights(database, database.serviceRole);
    const owned = await database.adminQuery<{ owned: number }>(
      `select ((select count(*) from pg_class where relowner = r.oid)
             + (select count(*) from pg_namespace where nspowner = r.oid))::int as owned
       from pg_roles r where r.rolname = $1`,
      [database.serviceRole],
    );
    expect(owned.rows).toEqual([{ owned: 0 }]);
  });

  it('(c) the service writes and reads a user and an upload as the service role', async () => {
    const { database } = setup();
    const bytes = await sharp({ create: { width: 7, height: 5, channels: 3, background: '#2a6b9c' } })
      .png()
      .toBuffer();
    const image = await validateUploadImage(bytes, 'image/png');
    await withHandle(database.serviceUrl, async (handle) => {
      const users = createUserService(handle.db);
      const { user, token } = await users.create('Restricted role');
      expect(await users.authenticate(token)).toMatchObject({ userId: user.id });

      const uploads = createUploadService(handle.db, createFakeUploadObjectStore(), { now: () => new Date() });
      const { grant } = await uploads.issueGrant(user.id, hashToken(token));
      const saved = await uploads.saveUpload(grant, 'reference', image);
      expect(await uploads.inspect(user.id, saved.reference)).toEqual(saved);
    });
  });

  it('(d) the service role cannot create a table', async () => {
    const { database } = setup();
    const error = await withHandle(database.serviceUrl, (handle) =>
      handle.db.execute(sql`create table g9_forbidden (a int)`).then(
        () => undefined,
        (rejection: unknown) => rejection,
      ),
    );
    expect(error).toBeDefined();
    expect(sqlState(error)).toBe('42501');
  });
});

describe('G9(e): a service role whose name needs quoting', () => {
  let database: RoleDatabase | undefined;

  beforeAll(async () => {
    database = await createRoleDatabase({ servicePrefix: 'Media_Svc"Q_' });
  });
  afterAll(() => database?.drop());

  it('the run grants it SELECT on every table in public', async () => {
    if (!database) throw new Error('the role database was not created');
    const result = await run(migratorEnv(database), []);
    expectGrantsApplied(result, await expectedMigrationCount());
    expectNoneOf(result, secretsOf(database));
    const tables = await publicTableRights(database, database.serviceRole);
    expect(tables.length).toBeGreaterThan(0);
    for (const table of tables)
      expect({ table: table.table, select: table.rights[0] }).toEqual({ table: table.table, select: true });
  });
});

describe('G10: no grant runs without a separate migration user', () => {
  let database: RoleDatabase | undefined;

  beforeAll(async () => {
    database = await createRoleDatabase();
  });
  afterAll(() => database?.drop());

  const setup = () => {
    if (!database) throw new Error('the role database was not created');
    return database;
  };

  it('(a) without MIGRATION_DATABASE_URL: one line, and no grant in the catalog', async () => {
    const database = setup();
    const result = await run({ NODE_ENV: 'test', DATABASE_URL: database.migrationUrl }, []);
    expectNoGrantRun(result, await expectedMigrationCount());
    expectNoneOf(result, secretsOf(database));
    await expectNoGrantInCatalog(database);
  });

  it('(b) the same user in both URLs: one line, and no grant in the catalog', async () => {
    const database = setup();
    const result = await run(
      {
        NODE_ENV: 'test',
        MIGRATION_DATABASE_URL: database.migrationUrl,
        DATABASE_URL: refusedAs(database.migrationRole),
      },
      [],
    );
    expectNoGrantRun(result, await expectedMigrationCount());
    expectNoneOf(result, secretsOf(database));
    await expectNoGrantInCatalog(database);
  });
});

describe('Edge-case Search (TASK-65): the grants never reach PUBLIC', () => {
  // PostgreSQL reads the role name `public`, quoted or not, as PUBLIC: every role that can connect. No login role can
  // have that name (42939, "role name "public" is reserved"), so a DATABASE_URL whose user is `public` names no
  // service user. Whatever the run does with it, it must not grant the service's rights to every role.
  // DEFECT FOUND in Edge-case Search (TASK-65): this test fails on 02d94a2. The run exits 0 with `migration grants
  // applied`, and every table, sequence, the journal and the schema drizzle hold an entry for PUBLIC. Left failing
  // for the Team lead; not fixed here.
  let database: RoleDatabase | undefined;

  beforeAll(async () => {
    database = await createRoleDatabase();
  });
  afterAll(() => database?.drop());

  it('a DATABASE_URL whose user is `public` fails the run and grants PUBLIC nothing', async () => {
    if (!database) throw new Error('the role database was not created');
    const result = await run(migratorEnv(database, refusedAs('public')), []);
    expectNoneOf(result, secretsOf(database));
    const granted = await database.adminQuery<{ entries: number }>(
      `select count(*)::int as entries from (
         select a.grantee from pg_class c join pg_namespace n on n.oid = c.relnamespace, aclexplode(c.relacl) a
         where n.nspname in ('public', 'drizzle')
         union all
         select a.grantee from pg_namespace n, aclexplode(n.nspacl) a
         where n.nspname in ('public', 'drizzle') and a.grantor <> 'pg_database_owner'::regrole
       ) e where e.grantee = 0`,
    );
    expect(granted.rows).toEqual([{ entries: 0 }]);
    expect(result.code).toBe(1);
  });
});

/** Applies, as the migration role, a copy of the migrations with one more that creates `table` in public. */
async function applyMigrationAddingTable(database: RoleDatabase, table: string): Promise<void> {
  const copy = await mkdtemp(path.join(tmpdir(), 'media-migration-grants-'));
  try {
    await cp(migrationsFolder, copy, { recursive: true });
    const journalPath = path.join(copy, 'meta', '_journal.json');
    const journal = JSON.parse(await readFile(journalPath, 'utf8')) as {
      entries: { idx: number; version: string; when: number; tag: string; breakpoints: boolean }[];
    };
    const last = journal.entries.at(-1);
    if (!last) throw new Error('the journal has no entry');
    const tag = '9999_grant_probe';
    journal.entries.push({
      idx: journal.entries.length,
      version: last.version,
      when: Math.max(...journal.entries.map((entry) => entry.when)) + 1000,
      tag,
      breakpoints: true,
    });
    await writeFile(journalPath, JSON.stringify(journal));
    await writeFile(path.join(copy, `${tag}.sql`), `CREATE TABLE "${table}" ("id" integer);\n`);
    await withHandle(database.migrationUrl, (handle) =>
      migrate(handle.db, {
        migrationsFolder: copy,
        migrationsSchema: 'drizzle',
        migrationsTable: '__drizzle_migrations',
      }),
    );
  } finally {
    await rm(copy, { recursive: true, force: true });
  }
}

describe('G11: the grants again on every run; a failed grant, then the repair', () => {
  const added = 'grant_probe_added';
  let database: RoleDatabase | undefined;
  let expected = 0;

  beforeAll(async () => {
    database = await createRoleDatabase();
    expected = await expectedMigrationCount();
  });
  afterAll(() => database?.drop());

  const setup = () => {
    if (!database) throw new Error('the role database was not created');
    return database;
  };

  it('(a) the first run grants', async () => {
    const database = setup();
    const result = await run(migratorEnv(database, database.serviceUrl), []);
    expectGrantsApplied(result, expected);
    expectNoneOf(result, secretsOf(database));
  });

  it('(b) a table added since is not readable by the service role', async () => {
    const database = setup();
    await applyMigrationAddingTable(database, added);
    expect(await journalRows(database)).toBe(expected + 1);
    expect(await tableRights(database, database.serviceRole, added)).toEqual([false, false, false, false]);
  });

  it('(c) the next run applies nothing new and grants on the new table too', async () => {
    const database = setup();
    const result = await run(migratorEnv(database, database.serviceUrl), []);
    expectGrantsApplied(result, expected + 1);
    expectNoneOf(result, secretsOf(database));
    expect(await journalRows(database)).toBe(expected + 1);
    expect(await tableRights(database, database.serviceRole, added)).toEqual([true, true, true, true]);
    const count = await withHandle(database.serviceUrl, (handle) =>
      handle.pool.query(`select count(*)::int as count from ${pg.escapeIdentifier(added)}`),
    );
    expect(count.rows).toEqual([{ count: 0 }]);
  });

  it('(d) a grant to a role that is gone fails the run with only `migration grants failed`', async () => {
    const database = setup();
    await database.dropServiceRole();
    const result = await run(migratorEnv(database, database.serviceUrl), []);
    expectGrantsFailed(result, expected + 1);
    expectNoneOf(result, [...secretsOf(database), 'does not exist', '42704']);
    expect(await journalRows(database)).toBe(expected + 1);
  });

  it('(e) once the role is back, the next run repairs the grants', async () => {
    const database = setup();
    await database.createServiceRole();
    const result = await run(migratorEnv(database, database.serviceUrl), []);
    expectGrantsApplied(result, expected + 1);
    expectNoneOf(result, secretsOf(database));
    const counts = await withHandle(database.serviceUrl, async (handle) => [
      (await handle.pool.query('select count(*)::int as count from drizzle.__drizzle_migrations')).rows,
      (await handle.pool.query(`select count(*)::int as count from ${pg.escapeIdentifier(added)}`)).rows,
    ]);
    expect(counts).toEqual([[{ count: expected + 1 }], [{ count: 0 }]]);
  });
});
