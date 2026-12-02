import { describe, expect, it } from 'vitest';
import { loadConfig, loadMigrationConfig } from '../../src/config.ts';
import { AppError } from '../../src/errors.ts';

const databaseUrl = 'postgres://media:placeholder@localhost:5432/media';
const adminToken = 'a'.repeat(64);

describe('loadConfig', () => {
  it('applies fixture-safe defaults', () => {
    expect(loadConfig({ ADMIN_BEARER_TOKEN: adminToken, DATABASE_URL: databaseUrl })).toEqual({
      adminBearerToken: adminToken,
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
    expect(Object.isFrozen(loadConfig({ ADMIN_BEARER_TOKEN: adminToken, DATABASE_URL: databaseUrl }))).toBe(true);
    expect(Object.isFrozen(loadMigrationConfig({ DATABASE_URL: databaseUrl }))).toBe(true);
  });

  it('coerces numeric settings', () => {
    const config = loadConfig({
      ADMIN_BEARER_TOKEN: adminToken,
      DATABASE_URL: databaseUrl,
      PORT: '9090',
      DATABASE_POOL_MAX: '2',
    });
    expect([config.port, config.databasePoolMax]).toEqual([9090, 2]);
  });

  it('names invalid variables without echoing their values', () => {
    const attempt = () => loadConfig({ DATABASE_URL: 'https://user:hunter2@example.test/db', PORT: '0' });
    expect(attempt).toThrow(AppError);
    try {
      attempt();
    } catch (error) {
      const message = (error as Error).message;
      expect(message).toContain('DATABASE_URL');
      expect(message).toContain('PORT');
      expect(message).not.toContain('hunter2');
    }
  });

  it('requires a 256-bit admin token and keeps it out of the migration job', () => {
    expect(() => loadConfig({ DATABASE_URL: databaseUrl })).toThrow(/ADMIN_BEARER_TOKEN/);
    expect(() => loadConfig({ DATABASE_URL: databaseUrl, ADMIN_BEARER_TOKEN: 'a'.repeat(42) })).toThrow(
      /ADMIN_BEARER_TOKEN/,
    );
    expect(loadMigrationConfig({ DATABASE_URL: databaseUrl })).not.toHaveProperty('adminBearerToken');
  });

  it.each(['0', '21', '2.5'])('rejects a database pool size of %s', (size) => {
    expect(() =>
      loadConfig({ ADMIN_BEARER_TOKEN: adminToken, DATABASE_URL: databaseUrl, DATABASE_POOL_MAX: size }),
    ).toThrow(/DATABASE_POOL_MAX/);
  });

  it('rejects an unknown provider', () => {
    expect(() =>
      loadConfig({ ADMIN_BEARER_TOKEN: adminToken, DATABASE_URL: databaseUrl, MEDIA_PROVIDER: 'live' }),
    ).toThrow(/MEDIA_PROVIDER/);
  });
});
