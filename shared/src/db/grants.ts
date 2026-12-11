import { sql } from 'drizzle-orm';
import { databaseUserName, type MigrationConfig } from '../config.ts';
import { AppError } from '../errors.ts';
import type { Database } from './client.ts';

/**
 * The service's user, when the migrator runs as a different user and so must grant it access.
 * Reads only the two user names, and never returns a name read with doubt.
 */
export function serviceGrantee(config: Pick<MigrationConfig, 'databaseUrl' | 'migrationDatabaseUrl'>): string | null {
  if (config.migrationDatabaseUrl === null) return null;
  const migrator = databaseUserName(config.migrationDatabaseUrl);
  const service = databaseUserName(config.databaseUrl);
  // `loadMigrationConfig` refuses both cases, so only a config built elsewhere reaches this.
  const doubtful = [
    ...(migrator === null ? ['MIGRATION_DATABASE_URL: custom'] : []),
    ...(service === null ? ['DATABASE_URL: custom'] : []),
  ];
  if (migrator === null || service === null) {
    throw new AppError('config_invalid', `Invalid configuration (${doubtful.join('; ')})`, { status: 500 });
  }
  return migrator === service ? null : service;
}

/**
 * Grants the service's role what it needs on the schema the migrator owns, and nothing more: no `CREATE`,
 * no ownership, no grant option. Runs on every migration so that tables added since are covered.
 * One transaction: on failure it is rolled back and the error is thrown as the database layer gave it.
 */
export async function grantServiceAccess(db: Database, role: string): Promise<void> {
  const grantee = sql.identifier(role);
  const publicSchema = sql.identifier('public');
  const drizzleSchema = sql.identifier('drizzle');
  const journal = sql`${drizzleSchema}.${sql.identifier('__drizzle_migrations')}`;
  await db.transaction(async (tx) => {
    await tx.execute(sql`grant usage on schema ${publicSchema}, ${drizzleSchema} to ${grantee}`);
    await tx.execute(sql`grant select, insert, update, delete on all tables in schema ${publicSchema} to ${grantee}`);
    await tx.execute(sql`grant usage, select on all sequences in schema ${publicSchema} to ${grantee}`);
    await tx.execute(sql`grant select on table ${journal} to ${grantee}`);
  });
}
