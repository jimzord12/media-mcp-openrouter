import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { sql } from 'drizzle-orm';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { z } from 'zod';
import type { Config } from '../config.ts';
import * as schema from './schema.ts';

export type Database = NodePgDatabase<typeof schema>;

export interface DatabaseHandle {
  db: Database;
  pool: pg.Pool;
  close(): Promise<void>;
}

/** `src/db` and `dist/db` sit at the same depth, so this resolves in both layouts. */
export const migrationsFolder = path.resolve(import.meta.dirname, '../../migrations');

const migrationsSchema = 'drizzle';
const migrationsTable = '__drizzle_migrations';

export function connectDatabase(config: Pick<Config, 'databaseUrl' | 'databasePoolMax'>): DatabaseHandle {
  const pool = new pg.Pool({
    connectionString: config.databaseUrl,
    max: config.databasePoolMax,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
  });
  return { db: drizzle(pool, { schema }), pool, close: () => pool.end() };
}

export async function runMigrations(db: Database): Promise<void> {
  await migrate(db, { migrationsFolder, migrationsSchema, migrationsTable });
}

const journalSchema = z.object({ entries: z.array(z.object({ tag: z.string() })) });

/** The number of migrations this build expects the database to have applied. */
export async function expectedMigrationCount(): Promise<number> {
  const journal = await readFile(path.join(migrationsFolder, 'meta', '_journal.json'), 'utf8');
  return journalSchema.parse(JSON.parse(journal)).entries.length;
}

export async function appliedMigrationCount(db: Database): Promise<number> {
  const exists = await db.execute<{ present: boolean }>(
    sql`select to_regclass(${`${migrationsSchema}.${migrationsTable}`}) is not null as present`,
  );
  if (!exists.rows[0]?.present) return 0;
  const count = await db.execute<{ applied: number }>(
    sql`select count(*)::int as applied from ${sql.identifier(migrationsSchema)}.${sql.identifier(migrationsTable)}`,
  );
  return count.rows[0]?.applied ?? 0;
}

export type Readiness = { ready: true } | { ready: false; reason: 'database_unreachable' | 'migrations_pending' };

/** Ready means the database answers and holds every migration this build ships. */
export function createReadinessCheck(db: Database, expected: number): () => Promise<Readiness> {
  return async () => {
    let applied: number;
    try {
      applied = await appliedMigrationCount(db);
    } catch {
      return { ready: false, reason: 'database_unreachable' };
    }
    return applied >= expected ? { ready: true } : { ready: false, reason: 'migrations_pending' };
  };
}
