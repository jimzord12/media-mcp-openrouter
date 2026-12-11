import { sql } from 'drizzle-orm';
import { loadMigrationConfig } from '../config.ts';
import { AppError } from '../errors.ts';
import {
  appliedMigrationCount,
  connectDatabase,
  type DatabaseConnectionConfig,
  migratorConnectionConfig,
} from './client.ts';
import { serviceGrantee } from './grants.ts';

export type ConnectionCheckFailure =
  | 'config_invalid'
  | 'tls_certificate'
  | 'tls_not_supported'
  | 'tls_failed'
  | 'authentication_failed'
  | 'database_not_found'
  | 'host_not_found'
  | 'connection_refused'
  | 'timeout'
  | 'migration_rights'
  | 'unexpected_error';

/** What one connection check read. The count is read only when the rights hold. */
export type ConnectionCheckReading = { migrationRights: true; applied: number } | { migrationRights: false };

interface RightsRow extends Record<string, unknown> {
  database_create: boolean;
  public_create: boolean;
  service_user_exists: boolean;
}

/**
 * Connects with the given config (the migrator's) and, in one read-only transaction, reads the migration rights and,
 * when they hold, the applied count. Always closes its pool. `serviceUser` is the service's role name, or null when
 * the service's user is the user this connection logs in as.
 */
export async function readConnectionCheck(
  config: DatabaseConnectionConfig,
  serviceUser: string | null,
): Promise<ConnectionCheckReading> {
  const handle = connectDatabase(config);
  let reading: ConnectionCheckReading;
  try {
    reading = await handle.db.transaction(
      async (tx): Promise<ConnectionCheckReading> => {
        // The rights come first: without them the count's read can itself be refused. The role name is a bound value.
        const rights = await tx.execute<RightsRow>(
          sql`select
            has_database_privilege(current_user, current_database(), 'CREATE') as database_create,
            coalesce((select has_schema_privilege(current_user, n.oid, 'CREATE')
                      from pg_namespace n where n.nspname = 'public'), false) as public_create,
            exists (select 1 from pg_roles where rolname = coalesce(${serviceUser}::text, current_user)) as service_user_exists`,
        );
        const row = rights.rows[0];
        const holds = row?.database_create === true && row.public_create === true && row.service_user_exists === true;
        if (!holds) return { migrationRights: false };
        return { migrationRights: true, applied: await appliedMigrationCount(tx) };
      },
      { accessMode: 'read only' },
    );
  } catch (error) {
    // The first failure is the one to report, not a failure to close after it.
    await handle.close().catch(() => undefined);
    throw error;
  }
  await handle.close();
  return reading;
}

const maxChainLinks = 10;

interface Link {
  code: string | null;
  message: string | null;
  value: unknown;
}

function toLink(value: unknown): Link {
  const code = typeof value === 'object' && value !== null && 'code' in value ? value.code : undefined;
  return {
    code: typeof code === 'string' ? code : null,
    message: value instanceof Error ? value.message : null,
    value,
  };
}

/** The error and its causes, at most `maxChainLinks` of them, with each AggregateError's entries one level deep. */
function collectLinks(error: unknown): Link[] {
  const links: Link[] = [];
  let current: unknown = error;
  for (let index = 0; index < maxChainLinks && current !== undefined; index += 1) {
    links.push(toLink(current));
    if (current instanceof AggregateError && Array.isArray(current.errors)) {
      for (const entry of current.errors) links.push(toLink(entry));
    }
    current = typeof current === 'object' && current !== null && 'cause' in current ? current.cause : undefined;
  }
  return links;
}

const classRules: ReadonlyArray<
  readonly [Exclude<ConnectionCheckFailure, 'unexpected_error'>, (link: Link) => boolean]
> = [
  ['config_invalid', (link) => link.value instanceof AppError && link.value.code === 'config_invalid'],
  [
    'tls_certificate',
    (link) => link.code !== null && (link.code.includes('CERT') || link.code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE'),
  ],
  ['tls_not_supported', (link) => link.message === 'The server does not support SSL connections'],
  [
    'tls_failed',
    (link) => link.code !== null && (link.code.startsWith('ERR_SSL_') || link.code.startsWith('ERR_TLS_')),
  ],
  ['authentication_failed', (link) => link.code !== null && /^28[0-9A-Z]{3}$/.test(link.code)],
  ['database_not_found', (link) => link.code === '3D000'],
  ['host_not_found', (link) => link.code === 'ENOTFOUND' || link.code === 'EAI_AGAIN'],
  ['connection_refused', (link) => link.code === 'ECONNREFUSED'],
  [
    'timeout',
    (link) =>
      link.code === 'ETIMEDOUT' ||
      link.message === 'Connection terminated due to connection timeout' ||
      link.message === 'timeout exceeded when trying to connect',
  ],
];

/** The class of a connection check's failure, read from codes and known messages only. Pure, never throws. */
export function classifyConnectionError(error: unknown): ConnectionCheckFailure {
  try {
    const links = collectLinks(error);
    for (const [failure, matches] of classRules) {
      if (links.some(matches)) return failure;
    }
  } catch {
    // A getter that throws (a proxy, for example) leaves the error unclassified.
  }
  return 'unexpected_error';
}

export interface ConnectionCheckOutput {
  stdout(text: string): void;
  stderr(text: string): void;
}

/**
 * Reports whether the migrator can reach the database and migrate as configured. Writes only the result and the
 * failure's class.
 */
export async function runConnectionCheck(
  env: Record<string, string | undefined>,
  output: ConnectionCheckOutput,
): Promise<0 | 1> {
  let reading: ConnectionCheckReading;
  try {
    const config = loadMigrationConfig(env);
    // Null when the service's user is the user the check logs in as.
    const serviceUser = serviceGrantee(config);
    reading = await readConnectionCheck(migratorConnectionConfig(config), serviceUser);
  } catch (error) {
    output.stderr(`connection check failed: ${classifyConnectionError(error)}\n`);
    return 1;
  }
  if (!reading.migrationRights) {
    output.stderr('connection check failed: migration_rights\n');
    return 1;
  }
  output.stdout(`connected\n${reading.applied} applied\nmigration rights: ok\n`);
  return 0;
}
