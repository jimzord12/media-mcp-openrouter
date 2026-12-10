import { readFileSync } from 'node:fs';
import { inspect } from 'node:util';
import { describe, expect, it } from 'vitest';
import { loadConfig, loadMigrationConfig } from '../../src/config.ts';
import { connectDatabase, type DatabaseConnectionConfig, databasePoolOptions } from '../../src/db/client.ts';
import { AppError } from '../../src/errors.ts';
import { failureOf, refusalOf, required } from '../support/config.ts';

// TLS for the database connection in production (TASK-25.3). Every certificate here is synthetic: a made-up
// base64 body that is never decoded or parsed.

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
const plainHost = 'postgres://u:p@db.example.test/media';
const nodeEnvs = ['development', 'test', 'production'] as const;

/** A connection config where the TLS rule applies: production and plaintext not allowed. */
const ruled: DatabaseConnectionConfig = {
  nodeEnv: 'production',
  databaseUrl: host,
  databasePoolMax: 7,
  databaseAllowPlaintext: false,
  databaseCaCert: null,
};

/** Production service variables that pass without object storage. */
const productionService = { ...required, NODE_ENV: 'production', UPLOAD_STORAGE_ALLOW_MEMORY: 'true' };
/** The service variables for a NODE_ENV, valid in production too. */
const serviceEnv = (nodeEnv: string | undefined) => ({ ...productionService, NODE_ENV: nodeEnv });
/** The migration variables for a NODE_ENV. */
const migrationEnv = (nodeEnv: string | undefined) => ({ NODE_ENV: nodeEnv, DATABASE_URL: required.DATABASE_URL });

const loaders = [
  ['loadConfig', (env: Record<string, string | undefined>) => loadConfig({ ...serviceEnv(env.NODE_ENV), ...env })],
  [
    'loadMigrationConfig',
    (env: Record<string, string | undefined>) => loadMigrationConfig({ ...migrationEnv(env.NODE_ENV), ...env }),
  ],
] as const;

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

/** URLs with TLS parameters, and the connection string once they are removed. */
const stripped = [
  [`${host}?sslmode=disable`, host],
  [
    `${plainHost}?application_name=mcp&sslmode=no-verify&sslrootcert=/x.pem&uselibpqcompat=true&SSL=0`,
    `${plainHost}?application_name=mcp`,
  ],
  [`${host}?sslmode=verify-full`, host],
  [`${host}?ssl=true`, host],
  [`${host}?sslnegotiation=direct`, host],
  [`${host}?sslcert=/c.pem`, host],
  [`${host}?sslkey=/k.pem`, host],
  [`${host}?sslpassword=hunter`, host],
  [`${host}?sslcrl=/crl.pem&sslfuture=1`, host],
  [`${host}?a=1&sslcert=/c.pem&b=2&sslkey=/k.pem&c=3`, `${host}?a=1&b=2&c=3`],
  // Names are compared without regard to case, after decoding.
  [`${host}?SslMode=disable&UseLibPqCompat=true&SSLROOTCERT=/x.pem`, host],
  [`${host}?%73slmode=disable&application_name=mcp`, `${host}?application_name=mcp`],
  // Every occurrence of a repeated name is removed.
  [`${host}?sslmode=disable&application_name=mcp&sslmode=require&sslmode=no-verify`, `${host}?application_name=mcp`],
  // Only names are matched: a value or a name that merely contains ssl stays.
  [`${host}?application_name=sslmode&nossl=1&sslmode=disable`, `${host}?application_name=sslmode&nossl=1`],
  [`${host}?sslmode=disable#fragment`, `${host}#fragment`],
] as const;

describe('C1: pool options when the TLS rule applies', () => {
  it.each(stripped)('removes every TLS parameter from %s', (databaseUrl, expected) => {
    expect(databasePoolOptions({ ...ruled, databaseUrl }).connectionString).toBe(expected);
  });

  it('keeps every other part of the URL, and keeps a URL with no TLS parameter identical', () => {
    const kept =
      'postgres://us%20er:p%40ss%2Fword@db.example.test:6543/media?options=-c%20search_path%3Dapp&x=a%2Bb#frag';
    expect(databasePoolOptions({ ...ruled, databaseUrl: kept }).connectionString).toBe(kept);

    const original = new URL(
      'postgres://us%20er:p%40ss%2Fword@db.example.test:6543/media?options=-c%20search_path%3Dapp&sslmode=require&x=a%2Bb#frag',
    );
    const result = new URL(databasePoolOptions({ ...ruled, databaseUrl: original.href }).connectionString ?? '');
    for (const part of ['protocol', 'username', 'password', 'host', 'port', 'pathname', 'hash'] as const) {
      expect(result[part]).toBe(original[part]);
    }
    expect([...result.searchParams]).toEqual([
      ['options', '-c search_path=app'],
      ['x', 'a+b'],
    ]);
  });

  it('returns exactly the TLS options with no CA, whatever the URL said about TLS', () => {
    for (const [databaseUrl, expected] of stripped) {
      const options = databasePoolOptions({ ...ruled, databaseUrl });
      expect(options).toStrictEqual(strictOptions(expected, null));
      expect(Object.keys(options.ssl as object)).toEqual(['rejectUnauthorized']);
    }
  });

  it('adds the CA when one is set, and no other ssl key', () => {
    for (const ca of [certA, bundle]) {
      for (const [databaseUrl, expected] of stripped) {
        const options = databasePoolOptions({ ...ruled, databaseUrl, databaseCaCert: ca });
        expect(options).toStrictEqual(strictOptions(expected, ca));
        expect(Object.keys(options.ssl as object).sort()).toEqual(['ca', 'rejectUnauthorized']);
      }
    }
  });

  it('takes max from databasePoolMax', () => {
    expect(databasePoolOptions({ ...ruled, databasePoolMax: 1 }).max).toBe(1);
    expect(databasePoolOptions({ ...ruled, databasePoolMax: 20 }).max).toBe(20);
  });
});

describe('C2: when the TLS rule does not apply, options are as today', () => {
  const url = `${plainHost}?application_name=mcp&sslmode=disable&sslrootcert=/x.pem`;

  it.each([
    ['development', false],
    ['development', true],
    ['test', false],
    ['test', true],
    ['production', true],
  ] as const)('keeps the URL and adds no ssl key with NODE_ENV %s and plaintext allowed %s', (nodeEnv, allow) => {
    for (const databaseCaCert of [null, certA]) {
      const options = databasePoolOptions({
        ...ruled,
        nodeEnv,
        databaseUrl: url,
        databaseAllowPlaintext: allow,
        databaseCaCert,
      });
      expect(options).toStrictEqual(plainOptions(url));
      expect(options).not.toHaveProperty('ssl');
    }
  });

  it.each(loaders)('reads DATABASE_ALLOW_PLAINTEXT as true or false in every NODE_ENV, from %s', (_name, load) => {
    for (const nodeEnv of [...nodeEnvs, undefined]) {
      expect(load({ NODE_ENV: nodeEnv }).databaseAllowPlaintext).toBe(false);
      expect(load({ NODE_ENV: nodeEnv, DATABASE_ALLOW_PLAINTEXT: '' }).databaseAllowPlaintext).toBe(false);
      expect(load({ NODE_ENV: nodeEnv, DATABASE_ALLOW_PLAINTEXT: 'false' }).databaseAllowPlaintext).toBe(false);
      expect(load({ NODE_ENV: nodeEnv, DATABASE_ALLOW_PLAINTEXT: 'true' }).databaseAllowPlaintext).toBe(true);
    }
  });

  it.each(loaders)('refuses any other DATABASE_ALLOW_PLAINTEXT in every NODE_ENV, from %s', (_name, load) => {
    for (const nodeEnv of [...nodeEnvs, undefined]) {
      for (const value of ['TRUE', '1', 'yes', ' true', 'false ']) {
        const error = refusalOf(() => load({ NODE_ENV: nodeEnv, DATABASE_ALLOW_PLAINTEXT: value }));
        expect(error.code).toBe('config_invalid');
        expect(error.status).toBe(500);
        expect(error.message).toContain('DATABASE_ALLOW_PLAINTEXT');
        expect(error.message).not.toContain(value);
      }
    }
  });

  it('gives a production config with plaintext allowed the options of today', () => {
    const databaseUrl = `${required.DATABASE_URL}?sslmode=disable`;
    for (const [, load] of loaders) {
      const config = load({ NODE_ENV: 'production', DATABASE_URL: databaseUrl, DATABASE_ALLOW_PLAINTEXT: 'true' });
      expect(databasePoolOptions(config)).toStrictEqual(plainOptions(databaseUrl, 5));
    }
  });
});

describe('C3: DATABASE_CA_CERT', () => {
  it.each(loaders)('gives null when unset or empty, in every NODE_ENV, from %s', (_name, load) => {
    for (const nodeEnv of [...nodeEnvs, undefined]) {
      expect(load({ NODE_ENV: nodeEnv }).databaseCaCert).toBeNull();
      expect(load({ NODE_ENV: nodeEnv, DATABASE_CA_CERT: '' }).databaseCaCert).toBeNull();
    }
  });

  it.each(loaders)('accepts a PEM in every NODE_ENV, from %s', (_name, load) => {
    for (const nodeEnv of [...nodeEnvs, undefined]) {
      expect(load({ NODE_ENV: nodeEnv, DATABASE_CA_CERT: certA }).databaseCaCert).toBe(certA);
    }
  });

  it.each([
    ['real newlines', certA],
    ['\\n escapes on one line', certA.replaceAll('\n', '\\n')],
    ['CRLF line ends', certA.replaceAll('\n', '\r\n')],
    ['surrounding whitespace', `  \n${certA}\n\t `],
    ['\\n escapes and surrounding whitespace', ` \\n${certA.replaceAll('\n', '\\n')}\\n  `],
    ['CRLF and a trailing CRLF', `${certA.replaceAll('\n', '\r\n')}\r\n`],
  ])('normalizes a PEM given with %s to the same string', (_name, value) => {
    expect(loadMigrationConfig({ ...migrationEnv('production'), DATABASE_CA_CERT: value }).databaseCaCert).toBe(certA);
  });

  it('accepts a two-certificate bundle as one string, in each form', () => {
    for (const value of [bundle, bundle.replaceAll('\n', '\\n'), bundle.replaceAll('\n', '\r\n')]) {
      expect(loadMigrationConfig({ ...migrationEnv('production'), DATABASE_CA_CERT: value }).databaseCaCert).toBe(
        bundle,
      );
    }
    const spaced = `${certA}\n\n${certB}`;
    expect(loadMigrationConfig({ ...migrationEnv('production'), DATABASE_CA_CERT: spaced }).databaseCaCert).toBe(
      spaced,
    );
  });

  const body = 'U3ludGhldGljQ2VydGlmaWNhdGVBRml4dHVyZU5vdEFSZWFsQ2VydA==';
  it.each([
    ['no BEGIN line', [body, end].join('\n')],
    ['no END line', [begin, body].join('\n')],
    ['a PRIVATE KEY block', ['-----BEGIN PRIVATE KEY-----', body, '-----END PRIVATE KEY-----'].join('\n')],
    [
      'a PRIVATE KEY block after a certificate',
      `${certA}\n-----BEGIN PRIVATE KEY-----\n${body}\n-----END PRIVATE KEY-----`,
    ],
    ['text before the blocks', `subject=CN fixture\n${certA}`],
    ['text after the blocks', `${certA}\ntrailing`],
    ['text between the blocks', `${certA}\nbetween\n${certB}`],
    ['a body line with !', [begin, `${body.slice(0, 10)}!${body.slice(10)}`, end].join('\n')],
    ['a block with no body line', [begin, end].join('\n')],
    ['whitespace only', ' \n\t '],
    ['plain text', 'not a certificate'],
  ])('refuses %s with config_invalid naming DATABASE_CA_CERT', (_name, value) => {
    for (const [, load] of loaders) {
      const error = refusalOf(() => load({ NODE_ENV: 'production', DATABASE_CA_CERT: value }));
      expect(error.code).toBe('config_invalid');
      expect(error.status).toBe(500);
      expect(error.message).toContain('DATABASE_CA_CERT');
    }
  });

  it.each(loaders)('refuses an invalid CA in every NODE_ENV, from %s', (_name, load) => {
    for (const nodeEnv of [...nodeEnvs, undefined]) {
      expect(failureOf(() => load({ NODE_ENV: nodeEnv, DATABASE_CA_CERT: 'not a certificate' }))).toContain(
        'DATABASE_CA_CERT',
      );
    }
  });
});

describe('C4: both loaders carry the settings', () => {
  const fields = ['nodeEnv', 'databaseUrl', 'databasePoolMax', 'databaseAllowPlaintext', 'databaseCaCert'] as const;
  const pick = (config: DatabaseConnectionConfig) => Object.fromEntries(fields.map((field) => [field, config[field]]));

  const settings = [
    ['production, nothing new set', { NODE_ENV: 'production' }],
    [
      'NODE_ENV unset, a CA and sslmode',
      { NODE_ENV: undefined, DATABASE_CA_CERT: certA, DATABASE_URL: `${required.DATABASE_URL}?sslmode=disable` },
    ],
    [
      'production with plaintext allowed',
      { NODE_ENV: 'production', DATABASE_ALLOW_PLAINTEXT: 'true', DATABASE_POOL_MAX: '3' },
    ],
    ['test with a CA bundle', { NODE_ENV: 'test', DATABASE_CA_CERT: bundle.replaceAll('\n', '\\n') }],
    ['development', { NODE_ENV: 'development', DATABASE_ALLOW_PLAINTEXT: 'false' }],
  ] as const;

  it.each(settings)('gives equal database settings and pool options from either loader: %s', (_name, env) => {
    const service = loadConfig({ ...serviceEnv(env.NODE_ENV), ...env });
    const migration = loadMigrationConfig({ ...migrationEnv(env.NODE_ENV), ...env });
    expect(pick(service)).toEqual(pick(migration));
    expect(databasePoolOptions(service)).toStrictEqual(databasePoolOptions(migration));
    expect(Object.isFrozen(service)).toBe(true);
    expect(Object.isFrozen(migration)).toBe(true);
  });

  it('gives the TLS options with NODE_ENV unset and sslmode=disable in the URL', () => {
    const env = { NODE_ENV: undefined, DATABASE_URL: `${required.DATABASE_URL}?sslmode=disable` };
    const expected = strictOptions(required.DATABASE_URL, null, 5);
    expect(databasePoolOptions(loadMigrationConfig(env))).toStrictEqual(expected);
    expect(databasePoolOptions(loadConfig({ ...serviceEnv(undefined), ...env }))).toStrictEqual(expected);
  });

  it('accepts production with neither new variable set, from both loaders', () => {
    for (const config of [loadMigrationConfig(migrationEnv('production')), loadConfig(serviceEnv('production'))]) {
      expect(config.nodeEnv).toBe('production');
      expect(config.databaseAllowPlaintext).toBe(false);
      expect(config.databaseCaCert).toBeNull();
    }
  });

  it('keeps databaseUrl exactly as DATABASE_URL gave it', () => {
    const databaseUrl = `${required.DATABASE_URL}?application_name=mcp&sslmode=disable&SSL=0`;
    for (const [, load] of loaders) {
      expect(load({ NODE_ENV: 'production', DATABASE_URL: databaseUrl }).databaseUrl).toBe(databaseUrl);
    }
  });
});

describe('C5: connectDatabase builds its pool from the builder', () => {
  const configs: [string, DatabaseConnectionConfig][] = [
    ['TLS rule, no CA, sslmode in the URL', { ...ruled, databaseUrl: `${host}?sslmode=disable&application_name=mcp` }],
    ['TLS rule with a CA', { ...ruled, databaseCaCert: bundle }],
    ['test', { ...ruled, nodeEnv: 'test', databaseUrl: `${host}?sslmode=disable` }],
    ['development with a CA', { ...ruled, nodeEnv: 'development', databaseCaCert: certA }],
    [
      'production with plaintext allowed',
      { ...ruled, databaseAllowPlaintext: true, databaseCaCert: certA, databaseUrl: `${host}?sslmode=disable` },
    ],
  ];

  it.each(configs)('creates the pool with the builder options: %s', async (_name, config) => {
    const expected = databasePoolOptions(config);
    const handle = connectDatabase(config);
    try {
      expect(handle.pool.options).toMatchObject(expected);
      if (expected.ssl === undefined) expect(handle.pool.options).not.toHaveProperty('ssl');
      else expect(handle.pool.options.ssl).toStrictEqual(expected.ssl);
    } finally {
      await handle.close();
    }
  });
});

describe('C6: nothing echoes the URL or the CA', () => {
  const passwordMarker = 'PwMarker7f3aQz';
  const caMarker = 'CaMarker9b2eXy';
  const markerUrl = `postgres://media:${passwordMarker}@db.example.test:5432/media?sslmode=disable`;
  const invalidCa = [begin, 'U3ludGhldGljQ2VydGlmaWNhdGVBRml4dHVyZU5vdEFSZWFsQ2VydA==', `${caMarker}!`, end].join('\n');
  const caLines = invalidCa.split('\n').filter((line) => line.trim() !== '');

  /** Everything the error carries: message, stack, own properties and cause. */
  const rendered = (error: AppError) => [error.message, String(error.stack), inspect(error, { depth: 5 })];

  const cases = [
    [
      'loadConfig',
      'PORT',
      () => loadConfig({ ...productionService, DATABASE_URL: markerUrl, DATABASE_CA_CERT: invalidCa, PORT: '0' }),
    ],
    [
      'loadMigrationConfig',
      'DATABASE_POOL_MAX',
      () =>
        loadMigrationConfig({
          NODE_ENV: 'production',
          DATABASE_URL: markerUrl,
          DATABASE_CA_CERT: invalidCa,
          DATABASE_POOL_MAX: '0',
        }),
    ],
  ] as const;

  it.each(cases)('%s reports an invalid CA beside %s in one message without a marker', (_name, other, attempt) => {
    const error = refusalOf(attempt);
    expect(error.code).toBe('config_invalid');
    expect(error.status).toBe(500);
    expect(error.message).toContain('DATABASE_CA_CERT');
    expect(error.message).toContain(other);
    for (const text of rendered(error)) {
      expect(text).not.toContain(passwordMarker);
      expect(text).not.toContain(caMarker);
    }
    for (const line of caLines) expect(error.message).not.toContain(line);
  });

  it.each([
    [
      'loadConfig',
      'PORT',
      () => loadConfig({ ...productionService, DATABASE_URL: markerUrl, DATABASE_ALLOW_PLAINTEXT: 'yes', PORT: '0' }),
    ],
    [
      'loadMigrationConfig',
      'DATABASE_POOL_MAX',
      () =>
        loadMigrationConfig({
          NODE_ENV: 'production',
          DATABASE_URL: markerUrl,
          DATABASE_ALLOW_PLAINTEXT: 'yes',
          DATABASE_POOL_MAX: '0',
        }),
    ],
  ] as const)('%s reports an invalid DATABASE_ALLOW_PLAINTEXT beside %s without the URL', (_name, other, attempt) => {
    const error = refusalOf(attempt);
    expect(error.code).toBe('config_invalid');
    expect(error.message).toContain('DATABASE_ALLOW_PLAINTEXT');
    expect(error.message).toContain(other);
    for (const text of rendered(error)) expect(text).not.toContain(passwordMarker);
  });

  it.each([
    'not a url PwMarker7f3aQz',
    'postgres://media:PwMarker7f3aQz@db example test:5432/media?sslmode=disable',
    'postgres://media:PwMarker7f3aQz@[db.example.test/media',
  ])('databasePoolOptions refuses an unparsable URL under the TLS rule without echoing it: %s', (databaseUrl) => {
    let thrown: unknown;
    try {
      databasePoolOptions({ ...ruled, databaseUrl, databaseCaCert: certA });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(AppError);
    expect(thrown).not.toBeInstanceOf(TypeError);
    const error = thrown as AppError;
    expect(error.code).toBe('config_invalid');
    expect(error.status).toBe(500);
    expect(error.message).toBe('Invalid configuration (DATABASE_URL: invalid_url)');
    expect(String(inspect(error.cause, { depth: 5 }))).not.toContain(passwordMarker);
    for (const text of rendered(error)) expect(text).not.toContain(passwordMarker);
  });

  it('does not parse the URL outside the TLS rule', () => {
    const databaseUrl = 'not a url PwMarker7f3aQz';
    for (const config of [
      { ...ruled, databaseUrl, nodeEnv: 'test' as const },
      { ...ruled, databaseUrl, nodeEnv: 'development' as const },
      { ...ruled, databaseUrl, databaseAllowPlaintext: true },
    ]) {
      expect(databasePoolOptions(config)).toStrictEqual(plainOptions(databaseUrl));
    }
  });
});

describe('C7: compose.yaml allows a plaintext database for the local stack', () => {
  const name = 'DATABASE_ALLOW_PLAINTEXT';
  const lines = readFileSync(new URL('../../compose.yaml', import.meta.url), 'utf8').split(/\r?\n/);

  it('sets DATABASE_ALLOW_PLAINTEXT: "true" once, in the &app-env mapping right after DATABASE_URL', () => {
    expect(lines.filter((line) => line.includes(name))).toHaveLength(1);
    const setting = lines.findIndex((line) => line.includes(name));
    expect(lines[setting]?.trim()).toBe(`${name}: "true"`);

    const anchor = lines.findIndex((line) => line.trim() === 'environment: &app-env');
    const services = lines.indexOf('services:');
    expect(anchor).toBeGreaterThan(-1);
    expect(setting).toBeGreaterThan(anchor);
    expect(setting).toBeLessThan(services);

    const databaseUrlLine = lines.findIndex((line) => line.trim().startsWith('DATABASE_URL:'));
    expect(databaseUrlLine).toBeGreaterThan(anchor);
    // Right after DATABASE_URL, with at most a one-line comment between them.
    const between = lines.slice(databaseUrlLine + 1, setting);
    expect(between.length).toBeLessThanOrEqual(1);
    for (const line of between) expect(line).toMatch(/^ {4}# /);
    // Indented as the DATABASE_URL line is.
    expect(lines[setting]).toMatch(/^ {4}\S/);
    expect(lines[databaseUrlLine]).toMatch(/^ {4}\S/);

    // The rest of the shared mapping is as it was.
    const mapping = lines
      .slice(anchor + 1, lines.indexOf('', anchor))
      .filter((line) => !line.trim().startsWith('#'))
      .map((line) => line.trim());
    expect(mapping).toEqual([
      'DATABASE_URL: postgres://media:media-local-dev@postgres:5432/media',
      `${name}: "true"`,
      'MEDIA_PROVIDER: fake',
      'LOG_LEVEL: ${LOG_LEVEL:-info}',
    ]);
  });

  it('lets migrate and app inherit it, with no line of their own', () => {
    const migrate = lines.indexOf('  migrate:');
    const app = lines.indexOf('  app:');
    expect(migrate).toBeGreaterThan(-1);
    expect(app).toBeGreaterThan(migrate);
    const migrateBlock = lines.slice(migrate, app);
    expect(migrateBlock.some((line) => line.trim() === '<<: *app')).toBe(true);
    expect(migrateBlock.some((line) => line.trim().startsWith('environment:'))).toBe(false);

    const next = lines.findIndex((line, index) => index > app && /^ {0,2}[A-Za-z0-9_-]/.test(line));
    const appBlock = lines.slice(app, next === -1 ? undefined : next);
    expect(appBlock.some((line) => line.trim() === '<<: *app-env')).toBe(true);
  });
});
