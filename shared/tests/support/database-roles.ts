import { randomBytes } from 'node:crypto';
import pg from 'pg';

// A scratch database with its own two login roles on the TEST_DATABASE_URL server (TASK-65.2): the migration role,
// which owns the database, and the service role, which may only connect until the migrator grants it more. Roles
// are cluster-wide and the integration files share one server, so every name is random per call.

export interface RoleDatabase {
  /** The scratch database's name, unique per call. */
  name: string;
  /** Owns the database. LOGIN, NOSUPERUSER, NOCREATEDB, NOCREATEROLE. */
  migrationRole: string;
  /** LOGIN; CONNECT on this database only. */
  serviceRole: string;
  /** TEST_DATABASE_URL's host and port, this database, the role's percent-encoded name and its password. */
  migrationUrl: string;
  serviceUrl: string;
  /** TEST_DATABASE_URL with this database: its own user and password. */
  adminUrl: string;
  /** One statement as TEST_DATABASE_URL's user, connected to this database. */
  adminQuery<Row extends pg.QueryResultRow = pg.QueryResultRow>(
    text: string,
    values?: unknown[],
  ): Promise<pg.QueryResult<Row>>;
  /** `drop owned by` the service role in this database, then `drop role`. */
  dropServiceRole(): Promise<void>;
  /** The service role again: same name and password, LOGIN, CONNECT on this database. */
  createServiceRole(): Promise<void>;
  /** Drops the database (with force), then both roles if they exist. Safe after a failed test. */
  drop(): Promise<void>;
}

function adminUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL is not set');
  return url;
}

/** TEST_DATABASE_URL with another database, and another user and password when given. */
function urlFor(database: string | null, login?: { role: string; password: string }): string {
  const url = new URL(adminUrl());
  if (database !== null) url.pathname = `/${database}`;
  if (login) {
    url.username = encodeURIComponent(login.role);
    url.password = login.password;
  }
  return url.toString();
}

/** A client as TEST_DATABASE_URL's user, on `database` or on TEST_DATABASE_URL's own database, closed after `use`. */
async function withAdmin<Result>(
  database: string | null,
  use: (client: pg.Client) => Promise<Result>,
): Promise<Result> {
  const client = new pg.Client({ connectionString: urlFor(database) });
  await client.connect();
  try {
    return await use(client);
  } finally {
    await client.end();
  }
}

/** Runs statements in order, as TEST_DATABASE_URL's user. */
function asAdmin(database: string | null, statements: readonly string[]): Promise<void> {
  return withAdmin(database, async (client) => {
    for (const statement of statements) await client.query(statement);
  });
}

const hex = (bytes: number) => randomBytes(bytes).toString('hex');

export async function createRoleDatabase(options: { servicePrefix?: string } = {}): Promise<RoleDatabase> {
  const name = `media_roles_${hex(6)}`;
  const migrationRole = `media_migrator_${hex(6)}`;
  const serviceRole = `${options.servicePrefix ?? 'media_service_'}${hex(6)}`;
  const migrationPassword = hex(16);
  const servicePassword = hex(16);
  // Every role name goes into SQL quoted as an identifier; passwords are hex, quoted as literals all the same.
  const id = pg.escapeIdentifier;
  const serviceLogin = `create role ${id(serviceRole)} login password ${pg.escapeLiteral(servicePassword)}`;
  const serviceConnect = `grant connect on database ${id(name)} to ${id(serviceRole)}`;

  // The database goes first: a role that still holds privileges in it cannot be dropped (2BP01).
  const drop = () =>
    asAdmin(null, [
      `drop database if exists ${id(name)} with (force)`,
      `drop role if exists ${id(migrationRole)}`,
      `drop role if exists ${id(serviceRole)}`,
    ]);

  try {
    await asAdmin(null, [
      `create role ${id(migrationRole)} login nosuperuser nocreatedb nocreaterole password ${pg.escapeLiteral(migrationPassword)}`,
      serviceLogin,
      `create database ${id(name)} owner ${id(migrationRole)}`,
      `revoke all on database ${id(name)} from public`,
      serviceConnect,
    ]);
  } catch (error) {
    await drop().catch(() => undefined);
    throw error;
  }

  return {
    name,
    migrationRole,
    serviceRole,
    migrationUrl: urlFor(name, { role: migrationRole, password: migrationPassword }),
    serviceUrl: urlFor(name, { role: serviceRole, password: servicePassword }),
    adminUrl: urlFor(name),
    adminQuery: <Row extends pg.QueryResultRow = pg.QueryResultRow>(text: string, values?: unknown[]) =>
      withAdmin(name, (client) => client.query<Row>(text, values)),
    dropServiceRole: () => asAdmin(name, [`drop owned by ${id(serviceRole)}`, `drop role ${id(serviceRole)}`]),
    createServiceRole: () => asAdmin(null, [serviceLogin, serviceConnect]),
    drop,
  };
}
