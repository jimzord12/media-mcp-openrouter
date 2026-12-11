import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { sql } from 'drizzle-orm';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { z } from 'zod';
import type { MigrationConfig } from '../config.ts';
import { AppError } from '../errors.ts';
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

/** The variable a connection's URL came from, so an error can name it. */
export type DatabaseUrlVariable = 'DATABASE_URL' | 'MIGRATION_DATABASE_URL';

export type DatabaseConnectionConfig = Pick<
  MigrationConfig,
  'nodeEnv' | 'databaseUrl' | 'databasePoolMax' | 'databaseAllowPlaintext' | 'databaseCaCert'
> & {
  /** Absent means `DATABASE_URL`. */
  databaseUrlVariable?: DatabaseUrlVariable;
};

/** The migrator connects with `MIGRATION_DATABASE_URL` when it is set, under every rule `DATABASE_URL` follows. */
export function migratorConnectionConfig(config: MigrationConfig): DatabaseConnectionConfig {
  const shared = {
    nodeEnv: config.nodeEnv,
    databasePoolMax: config.databasePoolMax,
    databaseAllowPlaintext: config.databaseAllowPlaintext,
    databaseCaCert: config.databaseCaCert,
  };
  if (config.migrationDatabaseUrl !== null) {
    return { ...shared, databaseUrl: config.migrationDatabaseUrl, databaseUrlVariable: 'MIGRATION_DATABASE_URL' };
  }
  return { ...shared, databaseUrl: config.databaseUrl, databaseUrlVariable: 'DATABASE_URL' };
}

/** A query parameter pg reads to set up or negotiate TLS. Any other `ssl*` name is removed too. */
function isTlsParameter(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.startsWith('ssl') || lower === 'uselibpqcompat';
}

/** The URL with every TLS parameter removed. Every other part is kept as written. */
function withoutTlsParameters(url: string): string {
  const hashIndex = url.indexOf('#');
  const end = hashIndex === -1 ? url.length : hashIndex;
  const queryIndex = url.indexOf('?');
  if (queryIndex === -1 || queryIndex > end) return url;
  const parameters = [...new URLSearchParams(url.slice(queryIndex + 1, end))];
  const kept = parameters.filter(([name]) => !isTlsParameter(name));
  if (kept.length === parameters.length) return url;
  const query = kept.length === 0 ? '' : `?${new URLSearchParams(kept).toString()}`;
  return `${url.slice(0, queryIndex)}${query}${url.slice(end)}`;
}

/**
 * In production, unless plaintext is allowed, the connection must verify the server's certificate.
 * pg lets TLS parameters in the URL override the `ssl` option, so they are removed.
 */
export function databasePoolOptions(config: DatabaseConnectionConfig): pg.PoolConfig {
  const options = { max: config.databasePoolMax, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000 };
  if (config.nodeEnv !== 'production' || config.databaseAllowPlaintext) {
    return { connectionString: config.databaseUrl, ...options };
  }
  // `new URL` would carry the input, password included, on its error.
  if (!URL.canParse(config.databaseUrl)) {
    const variable = config.databaseUrlVariable ?? 'DATABASE_URL';
    throw new AppError('config_invalid', `Invalid configuration (${variable}: invalid_url)`, { status: 500 });
  }
  const ssl =
    config.databaseCaCert === null
      ? { rejectUnauthorized: true }
      : { rejectUnauthorized: true, ca: config.databaseCaCert };
  return { connectionString: withoutTlsParameters(config.databaseUrl), ssl, ...options };
}

export function connectDatabase(config: DatabaseConnectionConfig): DatabaseHandle {
  const pool = new pg.Pool(databasePoolOptions(config));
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

/** A transaction opened with `Database.transaction`. */
export type DatabaseTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];

export async function appliedMigrationCount(db: Database | DatabaseTransaction): Promise<number> {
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
