import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { loadConfig, loadMigrationConfig } from '../../src/config.ts';
import { AppError } from '../../src/errors.ts';

const databaseUrl = 'postgres://media:placeholder@localhost:5432/media';
const adminToken = 'a'.repeat(64);
const encryptionSecret = randomBytes(32).toString('base64');
const publicOrigin = 'https://media.example.test';
const required = {
  ADMIN_BEARER_TOKEN: adminToken,
  DATABASE_URL: databaseUrl,
  OPENROUTER_KEY_ENCRYPTION_SECRET: encryptionSecret,
  PUBLIC_ORIGIN: publicOrigin,
};

/** The message of the configuration error `attempt` throws. */
function failureOf(attempt: () => unknown): string {
  try {
    attempt();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    return (error as Error).message;
  }
  throw new Error('Expected the configuration to be refused');
}

describe('loadConfig', () => {
  it('applies fixture-safe defaults', () => {
    expect(loadConfig(required)).toEqual({
      adminBearerToken: adminToken,
      openrouterKeyEncryptionSecret: encryptionSecret,
      publicOrigin,
      nodeEnv: 'production',
      host: '0.0.0.0',
      port: 8080,
      logLevel: 'info',
      databaseUrl,
      databasePoolMax: 5,
      mediaProvider: 'fake',
    });
  });

  it('returns configuration that cannot be changed afterwards', () => {
    expect(Object.isFrozen(loadConfig(required))).toBe(true);
    expect(Object.isFrozen(loadMigrationConfig({ DATABASE_URL: databaseUrl }))).toBe(true);
  });

  it('coerces numeric settings', () => {
    const config = loadConfig({ ...required, PORT: '9090', DATABASE_POOL_MAX: '2' });
    expect([config.port, config.databasePoolMax]).toEqual([9090, 2]);
  });

  it('names invalid variables without echoing their values', () => {
    const message = failureOf(() => loadConfig({ DATABASE_URL: 'https://user:hunter2@example.test/db', PORT: '0' }));
    expect(message).toContain('DATABASE_URL');
    expect(message).toContain('PORT');
    expect(message).not.toContain('hunter2');
  });

  it('requires a 256-bit admin token and keeps it out of the migration job', () => {
    expect(() => loadConfig({ ...required, ADMIN_BEARER_TOKEN: undefined })).toThrow(/ADMIN_BEARER_TOKEN/);
    expect(() => loadConfig({ ...required, ADMIN_BEARER_TOKEN: 'a'.repeat(42) })).toThrow(/ADMIN_BEARER_TOKEN/);
    expect(loadMigrationConfig({ DATABASE_URL: databaseUrl })).not.toHaveProperty('adminBearerToken');
  });

  it.each(['0', '21', '2.5'])('rejects a database pool size of %s', (size) => {
    expect(() => loadConfig({ ...required, DATABASE_POOL_MAX: size })).toThrow(/DATABASE_POOL_MAX/);
  });

  it('rejects an unknown provider', () => {
    expect(() => loadConfig({ ...required, MEDIA_PROVIDER: 'live' })).toThrow(/MEDIA_PROVIDER/);
  });
});

describe('OPENROUTER_KEY_ENCRYPTION_SECRET', () => {
  it('is required by the service and never reaches the migration job', () => {
    expect(() => loadConfig({ ...required, OPENROUTER_KEY_ENCRYPTION_SECRET: undefined })).toThrow(
      /OPENROUTER_KEY_ENCRYPTION_SECRET/,
    );
    const migration = loadMigrationConfig({ ...required });
    expect(migration).not.toHaveProperty('openrouterKeyEncryptionSecret');
    expect(JSON.stringify(migration)).not.toContain(encryptionSecret);
  });

  it.each([
    ['31 bytes', randomBytes(31).toString('base64')],
    ['33 bytes', randomBytes(33).toString('base64')],
    ['base64url', `${'-_'.repeat(21)}A=`],
    ['unpadded base64', randomBytes(32).toString('base64').slice(0, 43)],
    ['hex', randomBytes(32).toString('hex')],
    ['a non-canonical final character', `${'A'.repeat(42)}B=`],
  ])('refuses %s without echoing the value', (_name, value) => {
    const message = failureOf(() => loadConfig({ ...required, OPENROUTER_KEY_ENCRYPTION_SECRET: value }));
    expect(message).toContain('OPENROUTER_KEY_ENCRYPTION_SECRET');
    expect(message).not.toContain(value);
  });

  it.each([
    ['base64url', (bytes: Buffer) => bytes.toString('base64url')],
    ['hex', (bytes: Buffer) => bytes.toString('hex')],
  ])('refuses the same 256 bits as a %s admin token', (_name, encode) => {
    const bytes = randomBytes(32);
    const secret = bytes.toString('base64');
    const message = failureOf(() =>
      loadConfig({ ...required, ADMIN_BEARER_TOKEN: encode(bytes), OPENROUTER_KEY_ENCRYPTION_SECRET: secret }),
    );
    expect(message).toContain('OPENROUTER_KEY_ENCRYPTION_SECRET');
    expect(message).not.toContain(secret);
  });
});

describe('PUBLIC_ORIGIN', () => {
  it('is required', () => {
    expect(() => loadConfig({ ...required, PUBLIC_ORIGIN: undefined })).toThrow(/PUBLIC_ORIGIN/);
  });

  it.each([
    ['https://media.example.test', 'https://media.example.test'],
    ['https://media.example.test/', 'https://media.example.test'],
    ['https://media.example.test:8443', 'https://media.example.test:8443'],
    ['http://localhost:8080', 'http://localhost:8080'],
    ['http://127.0.0.1:18080/', 'http://127.0.0.1:18080'],
    ['http://[::1]:8080', 'http://[::1]:8080'],
  ])('accepts %s as the origin %s', (value, origin) => {
    expect(loadConfig({ ...required, PUBLIC_ORIGIN: value }).publicOrigin).toBe(origin);
  });

  it.each([
    'http://media.example.test',
    'https://media.example.test/settings',
    'https://media.example.test/?next=1',
    'https://media.example.test/?',
    'https://media.example.test/#top',
    'https://owner:hunter2@media.example.test',
    'ftp://media.example.test',
    'media.example.test',
    '',
  ])('refuses %j', (value) => {
    const message = failureOf(() => loadConfig({ ...required, PUBLIC_ORIGIN: value }));
    expect(message).toContain('PUBLIC_ORIGIN');
    expect(message).not.toContain('hunter2');
  });
});
