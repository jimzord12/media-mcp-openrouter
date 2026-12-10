import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { sql } from 'drizzle-orm';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  appliedMigrationCount,
  connectDatabase,
  createReadinessCheck,
  type DatabaseHandle,
  expectedMigrationCount,
  migrationsFolder,
  runMigrations,
} from '../../src/db/client.ts';
import { fixtureJobInsertSchema } from '../../src/db/schema.ts';
import { createFakeUploadObjectStore } from '../../src/uploads/objects.ts';
import { createUploadService } from '../../src/uploads/service.ts';
import { createUserService } from '../../src/users/service.ts';
import { createTestDatabase } from './helpers.ts';

describe('PostgreSQL migrations', () => {
  let handle: DatabaseHandle;
  let drop: () => Promise<void>;

  beforeAll(async () => {
    ({ handle, drop } = await createTestDatabase());
  });
  afterAll(() => drop?.());

  it('runs on PostgreSQL 18', async () => {
    const version = await handle.db.execute<{ major: number }>(
      sql`select current_setting('server_version_num')::int / 10000 as major`,
    );
    expect(version.rows[0]?.major).toBe(18);
  });

  it('is not ready before migrations and ready after', async () => {
    const expected = await expectedMigrationCount();
    expect(expected).toBeGreaterThan(0);
    const check = createReadinessCheck(handle.db, expected);
    expect(await check()).toEqual({ ready: false, reason: 'migrations_pending' });
    await runMigrations(handle.db);
    expect(await appliedMigrationCount(handle.db)).toBe(expected);
    expect(await check()).toEqual({ ready: true });
    // A newer build that ships one more migration must not call this database ready.
    expect(await createReadinessCheck(handle.db, expected + 1)()).toEqual({
      ready: false,
      reason: 'migrations_pending',
    });
  });

  it('reapplies migrations without change', async () => {
    const before = await appliedMigrationCount(handle.db);
    await runMigrations(handle.db);
    expect(await appliedMigrationCount(handle.db)).toBe(before);
  });

  it('rejects invalid fixture input before it reaches the database', () => {
    const owner = { userId: '6f1c2f0e-9a53-4b0b-8d0e-0c7a5b1e2d3f', representation: 'none' };
    expect(fixtureJobInsertSchema.safeParse({ ...owner, requestId: 'bad id', prompt: 'x' }).success).toBe(false);
    expect(fixtureJobInsertSchema.safeParse({ ...owner, requestId: 'ok', prompt: '' }).success).toBe(false);
    expect(fixtureJobInsertSchema.safeParse({ ...owner, requestId: 'ok', prompt: 'x' }).success).toBe(true);
  });

  it('reports an unreachable database as not ready', async () => {
    const dead = connectDatabase({
      nodeEnv: 'test',
      databaseUrl: 'postgres://nobody:none@127.0.0.1:1/none',
      databasePoolMax: 1,
      databaseAllowPlaintext: false,
      databaseCaCert: null,
    });
    try {
      expect(await createReadinessCheck(dead.db, 1)()).toEqual({ ready: false, reason: 'database_unreachable' });
    } finally {
      await dead.close();
    }
  });
});

describe('migrating a populated database', () => {
  let handle: DatabaseHandle;
  let drop: () => Promise<void>;

  beforeAll(async () => {
    ({ handle, drop } = await createTestDatabase());
  });
  afterAll(() => drop?.());

  it('upgrades a database that holds ownerless fixture rows from the first migration', async () => {
    const first = await readFile(path.join(migrationsFolder, '0000_fixture_jobs.sql'), 'utf8');
    await handle.pool.query(first);
    await handle.pool.query(
      "insert into fixture_jobs(request_id, prompt, representation) values ('legacy_1', 'bars', 'none')",
    );
    // Recreate the bookkeeping the migrator would have written for the first migration.
    const journal = JSON.parse(await readFile(path.join(migrationsFolder, 'meta', '_journal.json'), 'utf8'));
    await handle.pool.query('create schema drizzle');
    await handle.pool.query(
      'create table drizzle.__drizzle_migrations (id serial primary key, hash text not null, created_at bigint)',
    );
    await handle.pool.query('insert into drizzle.__drizzle_migrations(hash, created_at) values ($1, $2)', [
      'first',
      journal.entries[0].when,
    ]);

    // With only the first migration applied, the database is behind this build and not ready.
    const expected = await expectedMigrationCount();
    expect(await appliedMigrationCount(handle.db)).toBe(1);
    expect(expected).toBeGreaterThan(1);
    expect(await createReadinessCheck(handle.db, expected)()).toEqual({ ready: false, reason: 'migrations_pending' });

    await runMigrations(handle.db);

    expect(await createReadinessCheck(handle.db, expected)()).toEqual({ ready: true });
    expect(await appliedMigrationCount(handle.db)).toBe(await expectedMigrationCount());
    const key = await handle.pool.query(
      "select string_agg(a.attname, ',' order by array_position(i.indkey, a.attnum)) as columns from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = 'fixture_jobs'::regclass and i.indisprimary",
    );
    expect(key.rows[0].columns).toBe('user_id,request_id');
    expect((await handle.pool.query('select count(*)::int as n from fixture_jobs')).rows[0].n).toBe(0);
  });

  it.each([
    { baseline: 'TASK-7', count: 4 },
    { baseline: 'early TASK-8', count: 5 },
  ])('upgrades a populated $baseline database without assigning existing uploads to any target', async ({ count }) => {
    const isolated = await createTestDatabase();
    const { db, pool } = isolated.handle;
    try {
      await pool.query('create schema drizzle');
      await pool.query(
        'create table drizzle.__drizzle_migrations (id serial primary key, hash text not null, created_at bigint)',
      );
      for (const migration of readMigrationFiles({ migrationsFolder }).slice(0, count)) {
        for (const statement of migration.sql) await pool.query(statement);
        await pool.query('insert into drizzle.__drizzle_migrations(hash, created_at) values ($1, $2)', [
          migration.hash,
          migration.folderMillis,
        ]);
      }

      const { user } = await createUserService(db).create('Pre-upgrade upload user');
      const id = 'a9089789-0c55-456c-9f4d-8b5a1578afe3';
      if (count === 5) {
        await pool.query(
          `insert into uploads (id, user_id, object_key, role, content_type, byte_length, width, height, cleanup_after)
           values ($1, $2, $3, 'reference', 'image/png', 123, 1, 1, now())`,
          [id, user.id, `uploads/${id}`],
        );
      }

      await runMigrations(db);
      expect(await appliedMigrationCount(db)).toBe(await expectedMigrationCount());
      const { rows } = await pool.query('select user_id, byte_length, storage_namespace from uploads');
      expect(rows).toEqual(count === 5 ? [{ user_id: user.id, byte_length: 123, storage_namespace: null }] : []);
      expect((await createUserService(db).list()).some((account) => account.id === user.id)).toBe(true);

      const objects = createFakeUploadObjectStore();
      const service = createUploadService(db, objects);
      await expect(service.cleanup()).resolves.toEqual({ reclaimed: 0, failed: 0 });
      expect((await pool.query('select user_id, byte_length, storage_namespace from uploads')).rows).toEqual(rows);
    } finally {
      await isolated.drop();
    }
  });
});
