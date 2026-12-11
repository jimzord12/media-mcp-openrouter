import { inspect } from 'node:util';
import { describe, expect, it } from 'vitest';
import { databaseUserName, loadConfig, loadMigrationConfig } from '../../src/config.ts';
import { databasePoolOptions, migratorConnectionConfig } from '../../src/db/client.ts';
import { serviceGrantee } from '../../src/db/grants.ts';
import { AppError } from '../../src/errors.ts';
import { refusalOf, required } from '../support/config.ts';
import { certA, plainOptions, ruled, strictOptions } from '../support/database-tls.ts';

// The migration job's own database URL (TASK-65.2): `MIGRATION_DATABASE_URL` in the migration config, the user
// name read from a URL, which URL the migrator connects with, and whom it grants the service's access to. Every
// URL here is synthetic and nothing opens a connection.

/** A string no error about a refused value may hold. */
const marker = 'mkpass_65u2';

/** The migration job's variables, outside production. */
const migrationEnv = { NODE_ENV: 'test', DATABASE_URL: 'postgres://svc:svcpass@svc.example.test:5432/media' };

const migrationUrl = 'postgres://mig:pw@db.example.test:5432/media';

/** Asserts the marker appears in none of the error's message, stack and inspection. */
function expectNoMarker(error: AppError, secret = marker): void {
  expect(error.message).not.toContain(secret);
  expect(error.stack ?? '').not.toContain(secret);
  expect(inspect(error, { depth: 5 })).not.toContain(secret);
}

/** The configuration error `attempt` throws, after checking its code, status and that it holds no marker. */
function configRefusal(attempt: () => unknown, secret = marker): AppError {
  const error = refusalOf(attempt);
  expect(error.code).toBe('config_invalid');
  expect(error.status).toBe(500);
  expectNoMarker(error, secret);
  return error;
}

/** `DATABASE_URL` named on its own in a configuration message, not as part of `MIGRATION_DATABASE_URL`. */
const namesDatabaseUrl = /(^|[^_])DATABASE_URL:/;

describe('G1: MIGRATION_DATABASE_URL in the migration config', () => {
  it('(a) unset or empty gives null', () => {
    expect(loadMigrationConfig(migrationEnv).migrationDatabaseUrl).toBeNull();
    expect(loadMigrationConfig({ ...migrationEnv, MIGRATION_DATABASE_URL: '' }).migrationDatabaseUrl).toBeNull();
  });

  it('(a) a postgres or postgresql URL is returned as given', () => {
    expect(loadMigrationConfig({ ...migrationEnv, MIGRATION_DATABASE_URL: migrationUrl }).migrationDatabaseUrl).toBe(
      migrationUrl,
    );
    const postgresql = 'postgresql://mig:pw@db.example.test:5432/media';
    expect(loadMigrationConfig({ ...migrationEnv, MIGRATION_DATABASE_URL: postgresql }).migrationDatabaseUrl).toBe(
      postgresql,
    );
  });

  it.each([
    ['not a URL', `not a url ${marker}`],
    ['the wrong protocol', `https://mig:${marker}@db.example.test/media`],
  ])('(b) %s is refused with exactly the invalid_format message, and no part of the value', (_case, value) => {
    const error = configRefusal(() => loadMigrationConfig({ ...migrationEnv, MIGRATION_DATABASE_URL: value }));
    expect(error.message).toBe('Invalid configuration (MIGRATION_DATABASE_URL: invalid_format)');
    expect(error.message).not.toContain('not a url');
    expect(error.message).not.toContain('db.example.test');
  });

  it('(b) whitespace only is not unset: it is refused with the same message', () => {
    const error = configRefusal(() => loadMigrationConfig({ ...migrationEnv, MIGRATION_DATABASE_URL: '  ' }));
    expect(error.message).toBe('Invalid configuration (MIGRATION_DATABASE_URL: invalid_format)');
  });

  it('(c) beside another invalid variable, one config_invalid names both', () => {
    const error = configRefusal(() =>
      loadMigrationConfig({ ...migrationEnv, MIGRATION_DATABASE_URL: `not a url ${marker}`, DATABASE_POOL_MAX: '0' }),
    );
    expect(error.message).toMatch(/^Invalid configuration \(/);
    expect(error.message).toContain('MIGRATION_DATABASE_URL: invalid_format');
    expect(error.message).toContain('DATABASE_POOL_MAX');
  });

  it('beside an invalid DATABASE_URL, one config_invalid names both, and neither gets a second issue', () => {
    const error = configRefusal(() =>
      loadMigrationConfig({
        NODE_ENV: 'test',
        DATABASE_URL: `not a url ${marker}`,
        MIGRATION_DATABASE_URL: `not a url ${marker}`,
      }),
    );
    expect(error.message).toContain('MIGRATION_DATABASE_URL: invalid_format');
    expect(error.message).toMatch(namesDatabaseUrl);
    expect(error.message).not.toContain('custom');
  });

  it('(d) loadConfig ignores a malformed MIGRATION_DATABASE_URL and returns no migrationDatabaseUrl', () => {
    const config = loadConfig({ ...required, MIGRATION_DATABASE_URL: `not a url ${marker}` });
    expect(config).not.toHaveProperty('migrationDatabaseUrl');
    expect(JSON.stringify(config)).not.toContain(marker);
  });

  it('(e) DATABASE_URL stays required when MIGRATION_DATABASE_URL is set', () => {
    const error = configRefusal(() =>
      loadMigrationConfig({ NODE_ENV: 'test', MIGRATION_DATABASE_URL: `postgres://mig:${marker}@db.example.test/m` }),
    );
    expect(error.message).toMatch(namesDatabaseUrl);
  });

  it('the config stays frozen with MIGRATION_DATABASE_URL set', () => {
    expect(Object.isFrozen(loadMigrationConfig({ ...migrationEnv, MIGRATION_DATABASE_URL: migrationUrl }))).toBe(true);
  });
});

describe('G2: the user name of a URL', () => {
  it.each([
    ['postgres://svc:pw@db.example.test/media', 'svc'],
    ['postgres://Svc%22Q:pw@db.example.test/media', 'Svc"Q'],
    ['postgres://svc@db.example.test/media', 'svc'],
  ])('(a) %s logs in as %s', (url, user) => {
    expect(databaseUserName(url)).toBe(user);
  });

  it.each([
    ['no user name', 'postgres://db.example.test/media'],
    ['an empty user name', 'postgres://:pw@db.example.test/media'],
    ['a user query parameter', 'postgres://svc:pw@db.example.test/media?user=other'],
    ['a space', 'postgres://svc:p w@db.example.test/media'],
    ['a % not followed by two hex digits', 'postgres://sv%zz:pw@db.example.test/media'],
    ['a name that is not UTF-8', 'postgres://%C3%28:pw@db.example.test/media'],
    ['no URL', 'not a url'],
  ])('(b) %s gives null, without throwing', (_case, url) => {
    expect(databaseUserName(url)).toBeNull();
  });

  it('(c) with MIGRATION_DATABASE_URL set, a migration URL with no user name is refused, naming only it', () => {
    const error = configRefusal(() =>
      loadMigrationConfig({ ...migrationEnv, MIGRATION_DATABASE_URL: `postgres://:${marker}@db.example.test/media` }),
    );
    expect(error.message).toBe('Invalid configuration (MIGRATION_DATABASE_URL: custom)');
  });

  it('(c) with MIGRATION_DATABASE_URL set, a DATABASE_URL with ?user= is refused, naming only it', () => {
    const error = configRefusal(() =>
      loadMigrationConfig({
        NODE_ENV: 'test',
        DATABASE_URL: `postgres://svc:${marker}@db.example.test/media?user=other`,
        MIGRATION_DATABASE_URL: migrationUrl,
      }),
    );
    expect(error.message).toBe('Invalid configuration (DATABASE_URL: custom)');
  });

  it('(c) both URLs with no certain user name are named in one message', () => {
    const error = configRefusal(() =>
      loadMigrationConfig({
        NODE_ENV: 'test',
        DATABASE_URL: `postgres://:${marker}@db.example.test/media`,
        MIGRATION_DATABASE_URL: `postgres://:${marker}@db.example.test/media`,
      }),
    );
    expect(error.message).toContain('MIGRATION_DATABASE_URL: custom');
    expect(error.message).toMatch(/(^|[^_])DATABASE_URL: custom/);
  });

  // PostgreSQL reads the role name `public`, even quoted, as PUBLIC: every role. Quoted, `Public` or `PUBLIC` is an
  // ordinary role name.
  it.each(['MIGRATION_DATABASE_URL', 'DATABASE_URL'] as const)(
    '(c) with MIGRATION_DATABASE_URL set, a %s whose user is public is refused, naming only it',
    (variable) => {
      const error = configRefusal(() =>
        loadMigrationConfig({
          ...migrationEnv,
          MIGRATION_DATABASE_URL: migrationUrl,
          [variable]: `postgres://public:${marker}@db.example.test/media`,
        }),
      );
      expect(error.message).toBe(`Invalid configuration (${variable}: custom)`);
    },
  );

  it('(c) with MIGRATION_DATABASE_URL set, a user Public is an ordinary name and loads', () => {
    const config = loadMigrationConfig({
      NODE_ENV: 'test',
      DATABASE_URL: 'postgres://Public:pw@db.example.test/media',
      MIGRATION_DATABASE_URL: 'postgres://PUBLIC:pw@db.example.test/media',
    });
    expect(serviceGrantee(config)).toBe('Public');
  });

  it('(d) without MIGRATION_DATABASE_URL, a DATABASE_URL whose user is public loads as today', () => {
    const config = loadMigrationConfig({
      NODE_ENV: 'test',
      DATABASE_URL: 'postgres://public:pw@db.example.test/media',
    });
    expect(config.databaseUrl).toBe('postgres://public:pw@db.example.test/media');
    expect(serviceGrantee(config)).toBeNull();
  });

  it('(d) without MIGRATION_DATABASE_URL, a DATABASE_URL with no user name loads as today', () => {
    const config = loadMigrationConfig({ NODE_ENV: 'test', DATABASE_URL: 'postgres://db.example.test/media' });
    expect(config.databaseUrl).toBe('postgres://db.example.test/media');
    expect(config.migrationDatabaseUrl).toBeNull();
  });
});

describe('G3: which URL the migrator connects with', () => {
  const serviceUrl = `postgres://svc:${marker}@svc.example.test:5432/media`;
  const settings = {
    NODE_ENV: 'production',
    DATABASE_URL: serviceUrl,
    DATABASE_POOL_MAX: '3',
    DATABASE_ALLOW_PLAINTEXT: 'true',
    DATABASE_CA_CERT: certA,
  };

  it('(a) with MIGRATION_DATABASE_URL set: exactly the settings and the migration URL, never the service URL', () => {
    const result = migratorConnectionConfig(loadMigrationConfig({ ...settings, MIGRATION_DATABASE_URL: migrationUrl }));
    expect(result).toStrictEqual({
      nodeEnv: 'production',
      databaseUrl: migrationUrl,
      databaseUrlVariable: 'MIGRATION_DATABASE_URL',
      databasePoolMax: 3,
      databaseAllowPlaintext: true,
      databaseCaCert: certA,
    });
    expect(inspect(result, { depth: 5 })).not.toContain(marker);
    expect(inspect(result, { depth: 5 })).not.toContain('svc.example.test');
  });

  it('(a) without MIGRATION_DATABASE_URL: exactly the settings and DATABASE_URL', () => {
    const result = migratorConnectionConfig(loadMigrationConfig(settings));
    expect(result).toStrictEqual({
      nodeEnv: 'production',
      databaseUrl: serviceUrl,
      databaseUrlVariable: 'DATABASE_URL',
      databasePoolMax: 3,
      databaseAllowPlaintext: true,
      databaseCaCert: certA,
    });
  });

  describe('(b) the TLS rule reaches the migration URL', () => {
    const migrationHost = 'postgres://mig:pw@mig.example.test:5432/media';
    const production = { NODE_ENV: 'production', DATABASE_URL: `${serviceUrl}?sslmode=require` };
    const options = (env: Record<string, string>) =>
      databasePoolOptions(migratorConnectionConfig(loadMigrationConfig(env)));

    it('production with a CA: the migration URL without sslmode, verified against the CA', () => {
      const env = {
        ...production,
        DATABASE_CA_CERT: certA,
        MIGRATION_DATABASE_URL: `${migrationHost}?sslmode=disable`,
      };
      expect(options(env)).toStrictEqual(strictOptions(migrationHost, certA, 5));
    });

    it('production with DATABASE_ALLOW_PLAINTEXT=true: the migration URL unchanged, no ssl', () => {
      const migration = `${migrationHost}?sslmode=disable`;
      const env = { ...production, DATABASE_ALLOW_PLAINTEXT: 'true', MIGRATION_DATABASE_URL: migration };
      expect(options(env)).toStrictEqual(plainOptions(migration, 5));
    });

    it('MIGRATION_DATABASE_URL unset: the options are built from DATABASE_URL, as today', () => {
      expect(options(production)).toStrictEqual(strictOptions(serviceUrl, null, 5));
    });
  });

  it('(c) an unparsable migration URL under the TLS rule names MIGRATION_DATABASE_URL, never the URL', () => {
    let thrown: unknown;
    try {
      databasePoolOptions({
        ...ruled,
        databaseUrl: `not a url ${marker}`,
        databaseUrlVariable: 'MIGRATION_DATABASE_URL',
      });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(AppError);
    expect(thrown).not.toBeInstanceOf(TypeError);
    const error = thrown as AppError;
    expect(error.code).toBe('config_invalid');
    expect(error.status).toBe(500);
    expect(error.message).toBe('Invalid configuration (MIGRATION_DATABASE_URL: invalid_url)');
    expectNoMarker(error);
    expect(inspect(error.cause, { depth: 5 })).not.toContain(marker);
  });
});

describe('G4: who is granted', () => {
  const grantee = (migration: string | undefined, service: string) =>
    serviceGrantee(loadMigrationConfig({ NODE_ENV: 'test', DATABASE_URL: service, MIGRATION_DATABASE_URL: migration }));

  it('(a) MIGRATION_DATABASE_URL unset: nobody', () => {
    expect(grantee(undefined, 'postgres://svc:pw@db.example.test/media')).toBeNull();
  });

  it('(b) the same user in both, with different passwords and hosts: nobody', () => {
    expect(grantee('postgres://mig:one@a.example.test/media', 'postgres://mig:two@b.example.test/other')).toBeNull();
  });

  it.each([
    ['postgres://mig:pw@db.example.test/media', 'postgres://svc:pw@db.example.test/media', 'svc'],
    ['postgres://mig:pw@db.example.test/media', 'postgres://Svc%22Q:pw@db.example.test/media', 'Svc"Q'],
    ['postgres://svc:pw@db.example.test/media', 'postgres://Svc:pw@db.example.test/media', 'Svc'],
  ])('(c) migrator %s and service %s: the service user %s', (migration, service, user) => {
    expect(grantee(migration, service)).toBe(user);
  });

  it('(d) a service URL with no user name, on a config not made by the loader: config_invalid naming DATABASE_URL', () => {
    const databaseUrl = 'postgres://h/db';
    const error = configRefusal(
      () => serviceGrantee({ migrationDatabaseUrl: 'postgres://mig:pw@h/db', databaseUrl }),
      databaseUrl,
    );
    expect(error.message).toMatch(/(^|[^_])DATABASE_URL/);
  });

  it('a migration URL with no user name, on a config not made by the loader: config_invalid naming it', () => {
    const migrationDatabaseUrl = `postgres://:${marker}@h/db`;
    const error = configRefusal(() => serviceGrantee({ migrationDatabaseUrl, databaseUrl: 'postgres://svc:pw@h/db' }));
    expect(error.message).toContain('MIGRATION_DATABASE_URL');
  });

  it('a service user public, on a config not made by the loader: config_invalid naming DATABASE_URL', () => {
    const error = configRefusal(() =>
      serviceGrantee({
        migrationDatabaseUrl: 'postgres://mig:pw@h/db',
        databaseUrl: `postgres://public:${marker}@h/db`,
      }),
    );
    expect(error.message).toBe('Invalid configuration (DATABASE_URL: custom)');
  });

  it('a migration user public, on a config not made by the loader: config_invalid naming MIGRATION_DATABASE_URL', () => {
    const error = configRefusal(() =>
      serviceGrantee({
        migrationDatabaseUrl: `postgres://public:${marker}@h/db`,
        databaseUrl: 'postgres://svc:pw@h/db',
      }),
    );
    expect(error.message).toBe('Invalid configuration (MIGRATION_DATABASE_URL: custom)');
  });
});
