import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  appliedMigrationCount,
  createReadinessCheck,
  type DatabaseHandle,
  expectedMigrationCount,
  migrationsFolder,
  runMigrations,
} from '../../src/db/client.ts';
import {
  type NewVideoJob,
  type VideoJob,
  type VideoJobProvider,
  type VideoJobRejectionReason,
  type VideoJobStatus,
  videoJobProviders,
  videoJobRejectionReasons,
  videoJobStatuses,
  videoJobs,
} from '../../src/db/schema.ts';
import { createUserService } from '../../src/users/service.ts';
import { createTestDatabase } from './helpers.ts';

/** The migrations applied before `video_jobs` exists: 0000 to 0005. */
const migrationsBefore = 6;

interface ColumnRow {
  table_schema: string;
  table_name: string;
  column_name: string;
  data_type: string;
  is_nullable: string;
  column_default: string | null;
}

/** What the upgrade compares for every table other than `video_jobs`: its columns and its constraint names. */
async function otherTables(pool: pg.Pool): Promise<{ columns: ColumnRow[]; constraints: unknown[] }> {
  const columns = await pool.query<ColumnRow>(
    `select table_schema, table_name, column_name, data_type, is_nullable, column_default
     from information_schema.columns
     where table_schema not in ('pg_catalog', 'information_schema') and table_name <> 'video_jobs'
     order by 1, 2, 3`,
  );
  const constraints = await pool.query(
    `select n.nspname as schema, c.relname as table_name, k.conname as name
     from pg_constraint k
     join pg_class c on c.oid = k.conrelid
     join pg_namespace n on n.oid = c.relnamespace
     where n.nspname not in ('pg_catalog', 'information_schema') and c.relname <> 'video_jobs'
     order by 1, 2, 3`,
  );
  return { columns: columns.rows, constraints: constraints.rows };
}

/** The values the CHECKs list, written out here rather than read from the exports they must match. */
const checkedValues = {
  statuses: ['reserved', 'submitted', 'submit_unknown', 'rejected', 'completed'],
  providers: ['fake', 'openrouter'],
  reasons: ['input_unavailable', 'key_changed', 'interrupted'],
};

const fixedTime = new Date('2026-12-01T10:00:00.000Z');
const later = new Date('2026-12-01T10:00:05.000Z');
const latest = new Date('2026-12-01T10:02:00.000Z');

function fingerprintOf(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

describe('video_jobs table', () => {
  let handle: DatabaseHandle;
  let drop: () => Promise<void>;
  let before: Awaited<ReturnType<typeof otherTables>>;
  let existedBefore: boolean;
  let userId: string;
  let otherUserId: string;

  beforeAll(async () => {
    ({ handle, drop } = await createTestDatabase());
    const { pool, db } = handle;
    // A database migrated through 0005, applied and recorded the way the migrator records it.
    await pool.query('create schema drizzle');
    await pool.query(
      'create table drizzle.__drizzle_migrations (id serial primary key, hash text not null, created_at bigint)',
    );
    for (const migration of readMigrationFiles({ migrationsFolder }).slice(0, migrationsBefore)) {
      for (const statement of migration.sql) await pool.query(statement);
      await pool.query('insert into drizzle.__drizzle_migrations(hash, created_at) values ($1, $2)', [
        migration.hash,
        migration.folderMillis,
      ]);
    }
    before = await otherTables(pool);
    existedBefore = (await pool.query("select to_regclass('public.video_jobs') is not null as present")).rows[0]
      .present;
    await runMigrations(db);

    const users = createUserService(db);
    userId = (await users.create('Video job owner')).user.id;
    otherUserId = (await users.create('Second video job owner')).user.id;
  });
  afterAll(() => drop?.());

  describe('migration', () => {
    it('is the seventh migration, 0006_video_jobs, in the journal', async () => {
      expect(await expectedMigrationCount()).toBe(7);
      const journal = JSON.parse(await readFile(path.join(migrationsFolder, 'meta', '_journal.json'), 'utf8'));
      expect(journal.entries[6]).toMatchObject({ idx: 6, tag: '0006_video_jobs' });
    });

    it('holds only the table, its foreign key and its status index, with no type', async () => {
      const text = await readFile(path.join(migrationsFolder, '0006_video_jobs.sql'), 'utf8');
      const statements = readMigrationFiles({ migrationsFolder })[6]?.sql.map((statement) => statement.trim()) ?? [];
      expect(statements).toHaveLength(3);
      expect(statements[0]).toMatch(/^CREATE TABLE "video_jobs" \(/);
      expect(statements[1]).toMatch(
        /^ALTER TABLE "video_jobs" ADD CONSTRAINT "video_jobs_user_id_users_id_fk" FOREIGN KEY \("user_id"\) REFERENCES "public"\."users"\("id"\) ON DELETE restrict/,
      );
      expect(statements[2]).toMatch(/^CREATE INDEX "video_jobs_status_idx" ON "video_jobs"/);
      expect(text).not.toMatch(/CREATE TYPE/i);
      expect(text).not.toMatch(/DROP /i);
    });

    it('writes the values of each CHECK as literals', async () => {
      const [table] = readMigrationFiles({ migrationsFolder })[6]?.sql ?? [];
      for (const value of [...checkedValues.statuses, ...checkedValues.providers, ...checkedValues.reasons]) {
        expect(table).toContain(`'${value}'`);
      }
      expect(table).toContain('^[0-9a-f]{64}$');
      expect(table).toContain('^4[0-9]{2}$');
    });
  });

  describe('upgrade from 0005', () => {
    it('leaves the columns and constraint names of every other table as they were', async () => {
      expect(existedBefore).toBe(false);
      expect(before.columns.length).toBeGreaterThan(0);
      expect(before.constraints.length).toBeGreaterThan(0);
      expect(await otherTables(handle.pool)).toEqual(before);
      const after = await handle.pool.query("select to_regclass('public.video_jobs') is not null as present");
      expect(after.rows[0].present).toBe(true);
    });

    it('creates exactly the columns of video_jobs, with their types and nullability and no default', async () => {
      const { rows } = await handle.pool.query(
        `select column_name, data_type, is_nullable, column_default from information_schema.columns
         where table_schema = 'public' and table_name = 'video_jobs' order by column_name`,
      );
      const expected = [
        ['id', 'uuid', 'NO'],
        ['user_id', 'uuid', 'NO'],
        ['request_id', 'text', 'NO'],
        ['fingerprint', 'text', 'NO'],
        ['provider', 'text', 'NO'],
        ['status', 'text', 'NO'],
        ['key_revision', 'uuid', 'NO'],
        ['prompt', 'text', 'NO'],
        ['model', 'text', 'NO'],
        ['settings', 'jsonb', 'NO'],
        ['provider_job_id', 'text', 'YES'],
        ['rejection', 'text', 'YES'],
        ['created_at', 'timestamp with time zone', 'NO'],
        ['submitted_at', 'timestamp with time zone', 'YES'],
        ['finished_at', 'timestamp with time zone', 'YES'],
      ]
        .map(([column_name, data_type, is_nullable]) => ({ column_name, data_type, is_nullable, column_default: null }))
        .sort((a, b) => ((a.column_name ?? '') < (b.column_name ?? '') ? -1 : 1));
      expect(rows).toEqual(expected);
    });

    it('names exactly the constraints of video_jobs, and its foreign key restricts deletes', async () => {
      // PostgreSQL 18 records each NOT NULL as a constraint of type 'n'; the column case's nullability covers those.
      const { rows } = await handle.pool.query<{ name: string; type: string; on_delete: string }>(
        `select conname as name, contype as type, confdeltype as on_delete from pg_constraint
         where conrelid = 'public.video_jobs'::regclass and contype <> 'n' order by conname`,
      );
      expect(rows.map((row) => row.name)).toEqual(
        [
          'video_jobs_pkey',
          'video_jobs_user_request_unique',
          'video_jobs_user_id_users_id_fk',
          'video_jobs_status_known',
          'video_jobs_provider_known',
          'video_jobs_fingerprint_hex',
          'video_jobs_accepted_has_provider_job',
          'video_jobs_accepted_has_submitted_at',
          'video_jobs_rejected_has_rejection',
          'video_jobs_rejection_known',
          'video_jobs_finished_has_time',
        ].sort(),
      );
      expect(rows.find((row) => row.name === 'video_jobs_user_id_users_id_fk')).toMatchObject({
        type: 'f',
        on_delete: 'r',
      });
    });

    it('indexes video_jobs by its key, its unique pair and its status only', async () => {
      const { rows } = await handle.pool.query<{ name: string; columns: string }>(
        `select i.relname as name,
                string_agg(a.attname, ',' order by array_position(x.indkey, a.attnum)) as columns
         from pg_index x
         join pg_class i on i.oid = x.indexrelid
         join pg_attribute a on a.attrelid = x.indrelid and a.attnum = any(x.indkey)
         where x.indrelid = 'public.video_jobs'::regclass
         group by i.relname order by i.relname`,
      );
      expect(rows).toEqual([
        { name: 'video_jobs_pkey', columns: 'id' },
        { name: 'video_jobs_status_idx', columns: 'status' },
        { name: 'video_jobs_user_request_unique', columns: 'user_id,request_id' },
      ]);
    });

    it('is ready, with seven migrations applied', async () => {
      expect(await createReadinessCheck(handle.db, await expectedMigrationCount())()).toEqual({ ready: true });
      expect(await appliedMigrationCount(handle.db)).toBe(7);
    });
  });

  describe('exported names', () => {
    it('lists the statuses, providers and rejection reasons', () => {
      expect(videoJobStatuses).toEqual(checkedValues.statuses);
      expect(videoJobProviders).toEqual(checkedValues.providers);
      expect(videoJobRejectionReasons).toEqual(checkedValues.reasons);
      const status: VideoJobStatus = 'submit_unknown';
      const provider: VideoJobProvider = 'openrouter';
      const reason: VideoJobRejectionReason = 'key_changed';
      expect([status, provider, reason]).toEqual(['submit_unknown', 'openrouter', 'key_changed']);
    });
  });

  describe('valid rows through Drizzle', () => {
    function job(fields: Partial<NewVideoJob> & Pick<NewVideoJob, 'status'>): NewVideoJob {
      return {
        id: randomUUID(),
        userId,
        requestId: `req_${randomUUID()}`,
        fingerprint: fingerprintOf(randomUUID()),
        provider: 'fake',
        keyRevision: randomUUID(),
        prompt: 'A red ball rolls across a table',
        model: 'fake/video-1',
        settings: { duration: 4, resolution: '720p', audio: false },
        providerJobId: null,
        rejection: null,
        createdAt: fixedTime,
        submittedAt: null,
        finishedAt: null,
        ...fields,
      };
    }

    it.each([
      { name: 'reserved', row: () => job({ status: 'reserved' }) },
      {
        name: 'submitted',
        row: () => job({ status: 'submitted', provider: 'openrouter', providerJobId: 'gen-1', submittedAt: later }),
      },
      { name: 'submit_unknown', row: () => job({ status: 'submit_unknown', provider: 'openrouter' }) },
      { name: "rejected with '402'", row: () => job({ status: 'rejected', rejection: '402', finishedAt: later }) },
      {
        name: "rejected with 'interrupted'",
        row: () => job({ status: 'rejected', rejection: 'interrupted', finishedAt: later }),
      },
      {
        name: 'completed',
        row: () =>
          job({ status: 'completed', providerJobId: 'gen-2', submittedAt: later, finishedAt: latest, settings: {} }),
      },
    ])('stores and reads back a $name job', async ({ row }) => {
      const values = row();
      await handle.db.insert(videoJobs).values(values);
      const [stored]: VideoJob[] = await handle.db.select().from(videoJobs).where(eq(videoJobs.id, values.id));
      expect(stored).toEqual(values);
    });

    it('accepts the same request_id under two different users', async () => {
      const requestId = `shared_${randomUUID()}`;
      await handle.db.insert(videoJobs).values(job({ status: 'reserved', requestId }));
      await handle.db.insert(videoJobs).values(job({ status: 'reserved', requestId, userId: otherUserId }));
      const rows = await handle.db.select().from(videoJobs).where(eq(videoJobs.requestId, requestId));
      expect(rows).toHaveLength(2);
      expect(rows.map((row) => row.userId)).toEqual(expect.arrayContaining([userId, otherUserId]));
    });
  });

  describe('refusals', () => {
    type RawRow = Record<string, unknown>;

    /** A valid `reserved` row, in SQL column names, with `fields` laid over it. */
    function rawRow(fields: RawRow = {}): RawRow {
      return {
        id: randomUUID(),
        user_id: userId,
        request_id: `req_${randomUUID()}`,
        fingerprint: fingerprintOf(randomUUID()),
        provider: 'fake',
        status: 'reserved',
        key_revision: randomUUID(),
        prompt: 'A red ball rolls across a table',
        model: 'fake/video-1',
        settings: JSON.stringify({ duration: 4 }),
        provider_job_id: null,
        rejection: null,
        created_at: fixedTime,
        submitted_at: null,
        finished_at: null,
        ...fields,
      };
    }

    function insertRaw(row: RawRow) {
      const columns = Object.keys(row);
      const placeholders = columns.map((_, index) => `$${index + 1}`);
      return handle.pool.query(
        `insert into video_jobs (${columns.join(', ')}) values (${placeholders.join(', ')})`,
        Object.values(row),
      );
    }

    const submitted = { status: 'submitted', provider_job_id: 'gen-9', submitted_at: later };
    const completed = { status: 'completed', provider_job_id: 'gen-9', submitted_at: later, finished_at: latest };
    const rejected = { status: 'rejected', rejection: '402', finished_at: later };

    it('accepts each valid base shape it builds on', async () => {
      for (const fields of [{}, submitted, completed, rejected]) await insertRaw(rawRow(fields));
    });

    it('refuses a second job with the same id', async () => {
      const row = rawRow();
      await insertRaw(row);
      await expect(insertRaw(rawRow({ id: row.id }))).rejects.toMatchObject({
        code: '23505',
        constraint: 'video_jobs_pkey',
      });
    });

    it('refuses a second job with the same user_id and request_id', async () => {
      const row = rawRow();
      await insertRaw(row);
      await expect(insertRaw(rawRow({ request_id: row.request_id }))).rejects.toMatchObject({
        code: '23505',
        constraint: 'video_jobs_user_request_unique',
      });
    });

    it('refuses a job for an unknown user', async () => {
      await expect(insertRaw(rawRow({ user_id: randomUUID() }))).rejects.toMatchObject({
        code: '23503',
        constraint: 'video_jobs_user_id_users_id_fk',
      });
    });

    it('refuses to delete a user who has a job', async () => {
      const owner = (await createUserService(handle.db).create(`Owner ${randomUUID()}`)).user.id;
      await insertRaw(rawRow({ user_id: owner }));
      // PostgreSQL raises restrict_violation (23001), not 23503, for a foreign key declared ON DELETE RESTRICT.
      await expect(handle.pool.query('delete from users where id = $1', [owner])).rejects.toMatchObject({
        code: '23001',
        constraint: 'video_jobs_user_id_users_id_fk',
      });
      expect((await handle.pool.query('select 1 from users where id = $1', [owner])).rowCount).toBe(1);
    });

    it.each([
      { rule: 'an unknown status', fields: { status: 'done' }, constraint: 'video_jobs_status_known' },
      { rule: 'an unknown provider', fields: { provider: 'runway' }, constraint: 'video_jobs_provider_known' },
      {
        rule: 'an uppercase fingerprint',
        fields: { fingerprint: fingerprintOf('upper').toUpperCase() },
        constraint: 'video_jobs_fingerprint_hex',
      },
      {
        rule: 'a reserved job with a provider_job_id',
        fields: { provider_job_id: 'gen-9' },
        constraint: 'video_jobs_accepted_has_provider_job',
      },
      {
        rule: 'a submitted job without a provider_job_id',
        fields: { ...submitted, provider_job_id: null },
        constraint: 'video_jobs_accepted_has_provider_job',
      },
      {
        rule: 'a reserved job with a submitted_at',
        fields: { submitted_at: later },
        constraint: 'video_jobs_accepted_has_submitted_at',
      },
      {
        rule: 'a submitted job without a submitted_at',
        fields: { ...submitted, submitted_at: null },
        constraint: 'video_jobs_accepted_has_submitted_at',
      },
      {
        rule: 'a rejected job without a rejection',
        fields: { ...rejected, rejection: null },
        constraint: 'video_jobs_rejected_has_rejection',
      },
      {
        rule: 'a submit_unknown job with a rejection',
        fields: { status: 'submit_unknown', rejection: 'interrupted' },
        constraint: 'video_jobs_rejected_has_rejection',
      },
      {
        rule: 'a completed job without a finished_at',
        fields: { ...completed, finished_at: null },
        constraint: 'video_jobs_finished_has_time',
      },
      {
        rule: 'a submitted job with a finished_at',
        fields: { ...submitted, finished_at: latest },
        constraint: 'video_jobs_finished_has_time',
      },
      {
        rule: "a rejected job with rejection '500'",
        fields: { ...rejected, rejection: '500' },
        constraint: 'video_jobs_rejection_known',
      },
      {
        rule: "a rejected job with rejection 'timeout'",
        fields: { ...rejected, rejection: 'timeout' },
        constraint: 'video_jobs_rejection_known',
      },
    ])('refuses $rule', async ({ fields, constraint }) => {
      await expect(insertRaw(rawRow(fields))).rejects.toMatchObject({ code: '23514', constraint });
    });
  });
});
