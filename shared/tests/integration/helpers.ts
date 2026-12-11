import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { connectDatabase, type DatabaseConnectionConfig, type DatabaseHandle } from '../../src/db/client.ts';

// TEST_DATABASE_URL names a disposable PostgreSQL 18 server; require-database.ts fails the run
// without it. Each suite creates and drops its own database there.
const adminUrl = process.env.TEST_DATABASE_URL as string;

/** Connection settings outside production, so `databaseUrl` is used as it is, with no TLS rule. */
export function testConnectionConfig(databaseUrl: string, databasePoolMax: number): DatabaseConnectionConfig {
  return { nodeEnv: 'test', databaseUrl, databasePoolMax, databaseAllowPlaintext: false, databaseCaCert: null };
}

async function admin(statement: string): Promise<void> {
  const client = new pg.Client({ connectionString: adminUrl });
  await client.connect();
  try {
    await client.query(statement);
  } finally {
    await client.end();
  }
}

export async function createTestDatabase(): Promise<{
  handle: DatabaseHandle;
  /** The scratch database's URL, on the same server and credentials as TEST_DATABASE_URL. */
  url: string;
  drop: () => Promise<void>;
}> {
  const name = `media_test_${randomBytes(6).toString('hex')}`;
  await admin(`create database ${name}`);
  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  const handle = connectDatabase(testConnectionConfig(url.toString(), 4));
  return {
    handle,
    url: url.toString(),
    // An arrow function, so callers can destructure it safely.
    drop: async () => {
      await handle.close();
      await admin(`drop database if exists ${name} with (force)`);
    },
  };
}
