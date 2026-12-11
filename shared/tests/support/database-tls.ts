import type { DatabaseConnectionConfig } from '../../src/db/client.ts';

// Database TLS fixtures shared by the database connection specs (TASK-25.3, TASK-65.2). Every certificate here is
// synthetic: a made-up base64 body that is never decoded or parsed.

const begin = '-----BEGIN CERTIFICATE-----';
const end = '-----END CERTIFICATE-----';
const certA = [
  begin,
  'U3ludGhldGljQ2VydGlmaWNhdGVBRml4dHVyZU5vdEFSZWFsQ2VydA==',
  'QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVo+/w==',
  end,
].join('\n');
const certB = [begin, 'U3ludGhldGljQ2VydGlmaWNhdGVCRml4dHVyZU5vdEFSZWFsQ2VydA==', end].join('\n');
const bundle = `${certA}\n${certB}`;

const host = 'postgres://u:p@db.example.test:5432/media';
/** A connection config where the TLS rule applies: production and plaintext not allowed. */
const ruled: DatabaseConnectionConfig = {
  nodeEnv: 'production',
  databaseUrl: host,
  databasePoolMax: 7,
  databaseAllowPlaintext: false,
  databaseCaCert: null,
};

const strictOptions = (connectionString: string, databaseCaCert: string | null, max = ruled.databasePoolMax) => ({
  connectionString,
  ssl: databaseCaCert === null ? { rejectUnauthorized: true } : { rejectUnauthorized: true, ca: databaseCaCert },
  max,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
});

const plainOptions = (connectionString: string, max = ruled.databasePoolMax) => ({
  connectionString,
  max,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
});

export { begin, bundle, certA, certB, end, host, plainOptions, ruled, strictOptions };
