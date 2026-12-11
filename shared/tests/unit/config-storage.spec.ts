import { readFileSync } from 'node:fs';
import { inspect } from 'node:util';
import { describe, expect, it } from 'vitest';
import { loadConfig, loadMigrationConfig } from '../../src/config.ts';
import { databaseUrl, failureOf, refusalOf, required, storage } from '../support/config.ts';

// Upload storage settings and the production refusal to run without them (TASK-25.1).

const production = { ...required, NODE_ENV: 'production' };
/** NODE_ENV unset: the service defaults to production. */
const unsetNodeEnv = { ...required, NODE_ENV: undefined };
const refusal = 'Invalid configuration (UPLOAD_STORAGE: required)';
const ambientAws = {
  AWS_REGION: storage.AWS_REGION,
  AWS_ACCESS_KEY_ID: storage.AWS_ACCESS_KEY_ID,
  AWS_SECRET_ACCESS_KEY: storage.AWS_SECRET_ACCESS_KEY,
};
const expectedStorage = {
  bucket: storage.S3_BUCKET,
  endpoint: 'https://storage.example.test',
  region: storage.AWS_REGION,
  accessKeyId: storage.AWS_ACCESS_KEY_ID,
  secretAccessKey: storage.AWS_SECRET_ACCESS_KEY,
};

// MEDIA_PROVIDER unset means fake.
const providerModes = [
  ['fake', { MEDIA_PROVIDER: 'fake' }],
  ['unset (fake)', { MEDIA_PROVIDER: undefined }],
  ['openrouter', { MEDIA_PROVIDER: 'openrouter' }],
] as const;

describe('C1: storage settings are built in either provider mode', () => {
  it.each(providerModes)('builds and freezes uploadStorage with MEDIA_PROVIDER %s', (_name, mode) => {
    for (const env of [required, production]) {
      const config = loadConfig({ ...env, ...mode, ...storage });
      expect(config.uploadStorage).toEqual(expectedStorage);
      expect(Object.isFrozen(config.uploadStorage)).toBe(true);
    }
  });

  it.each([
    ['S3_BUCKET', { S3_ENDPOINT: undefined }],
    ['S3_ENDPOINT', { S3_BUCKET: undefined }],
  ])('is triggered by %s alone in fixture mode, then validates all five variables', (_name, without) => {
    const message = failureOf(() => loadConfig({ ...required, MEDIA_PROVIDER: 'fake', ...storage, ...without }));
    const missing = Object.keys(without)[0] ?? '';
    expect(message).toContain(missing);
  });
});

describe('C2: storage validation errors in fixture mode', () => {
  it('refuses an invalid S3_ENDPOINT with config_invalid, naming it', () => {
    const error = refusalOf(() =>
      loadConfig({ ...required, MEDIA_PROVIDER: 'fake', ...storage, S3_ENDPOINT: 'invalid' }),
    );
    expect(error.code).toBe('config_invalid');
    expect(error.status).toBe(500);
    expect(error.message).toContain('S3_ENDPOINT');
    expect(error.message).not.toContain(storage.AWS_SECRET_ACCESS_KEY);
  });

  it('refuses an invalid AWS_SECRET_ACCESS_KEY without echoing any part of it', () => {
    const secret = 'Qx7v Wm9k Pj3z';
    const error = refusalOf(() =>
      loadConfig({ ...required, MEDIA_PROVIDER: 'fake', ...storage, AWS_SECRET_ACCESS_KEY: secret }),
    );
    expect(error.code).toBe('config_invalid');
    expect(error.status).toBe(500);
    expect(error.message).toContain('AWS_SECRET_ACCESS_KEY');
    // Everything the error carries: message, stack, own properties and cause.
    const rendered = [error.message, String(error.stack), JSON.stringify(error), inspect(error, { depth: 5 })];
    for (let start = 0; start < secret.length; start += 1) {
      for (let end = start + 3; end <= secret.length; end += 1) {
        const part = secret.slice(start, end);
        if (part.trim().length < 3) continue;
        for (const text of rendered) expect(text).not.toContain(part);
      }
    }
  });

  it.each([
    ['NODE_ENV=production with UPLOAD_STORAGE_ALLOW_MEMORY=true', { NODE_ENV: 'production' }],
    ['NODE_ENV=test with UPLOAD_STORAGE_ALLOW_MEMORY=true', { NODE_ENV: 'test' }],
    ['NODE_ENV=development with UPLOAD_STORAGE_ALLOW_MEMORY=true', { NODE_ENV: 'development' }],
  ])('is not suppressed under %s', (_name, nodeEnv) => {
    const message = failureOf(() =>
      loadConfig({
        ...required,
        ...nodeEnv,
        MEDIA_PROVIDER: 'fake',
        UPLOAD_STORAGE_ALLOW_MEMORY: 'true',
        ...storage,
        AWS_REGION: undefined,
      }),
    );
    expect(message).toContain('AWS_REGION');
    expect(message).not.toContain('UPLOAD_STORAGE: required');
  });
});

describe('C3: without the trigger, ambient AWS variables are ignored', () => {
  const noTrigger = [
    ['ambient AWS variables', ambientAws],
    ['ambient AWS variables and empty S3_BUCKET and S3_ENDPOINT', { ...ambientAws, S3_BUCKET: '', S3_ENDPOINT: '' }],
  ] as const;

  it.each(noTrigger)('builds no storage outside production from %s, in both provider modes', (_name, env) => {
    for (const provider of ['fake', 'openrouter']) {
      expect(loadConfig({ ...required, MEDIA_PROVIDER: provider, ...env }).uploadStorage).toBeNull();
    }
  });

  it.each(noTrigger)('refuses production from %s alone, in both provider modes', (_name, env) => {
    for (const provider of ['fake', 'openrouter']) {
      expect(failureOf(() => loadConfig({ ...production, MEDIA_PROVIDER: provider, ...env }))).toBe(refusal);
    }
  });

  it.each(noTrigger)('allows production from %s with memory storage allowed', (_name, env) => {
    for (const provider of ['fake', 'openrouter']) {
      const config = loadConfig({
        ...production,
        MEDIA_PROVIDER: provider,
        UPLOAD_STORAGE_ALLOW_MEMORY: 'true',
        ...env,
      });
      expect(config.uploadStorage).toBeNull();
    }
  });
});

describe('C4: production refuses to start without storage settings', () => {
  it.each([
    ['MEDIA_PROVIDER=fake', { ...production, MEDIA_PROVIDER: 'fake' }],
    ['MEDIA_PROVIDER=openrouter', { ...production, MEDIA_PROVIDER: 'openrouter' }],
    ['NODE_ENV unset', unsetNodeEnv],
    ['UPLOAD_STORAGE_ALLOW_MEMORY=false', { ...production, UPLOAD_STORAGE_ALLOW_MEMORY: 'false' }],
  ])('throws config_invalid naming UPLOAD_STORAGE with %s', (_name, env) => {
    const error = refusalOf(() => loadConfig(env));
    expect(error.code).toBe('config_invalid');
    expect(error.status).toBe(500);
    expect(error.message).toBe(refusal);
  });

  it('reports invalid service variables instead, when there are any', () => {
    const message = failureOf(() => loadConfig({ ...production, PORT: '0' }));
    expect(message).toContain('PORT');
    expect(message).not.toContain('UPLOAD_STORAGE');
  });
});

describe('C5: running without storage is allowed', () => {
  it.each(['development', 'test'])('with NODE_ENV=%s, whatever UPLOAD_STORAGE_ALLOW_MEMORY is', (nodeEnv) => {
    for (const provider of ['fake', 'openrouter']) {
      for (const allow of [undefined, '', 'true', 'false']) {
        const config = loadConfig({
          ...required,
          NODE_ENV: nodeEnv,
          MEDIA_PROVIDER: provider,
          UPLOAD_STORAGE_ALLOW_MEMORY: allow,
        });
        expect(config.uploadStorage).toBeNull();
      }
    }
  });

  it.each([
    ['MEDIA_PROVIDER=fake', { ...production, MEDIA_PROVIDER: 'fake' }],
    ['MEDIA_PROVIDER=openrouter', { ...production, MEDIA_PROVIDER: 'openrouter' }],
    ['NODE_ENV unset', unsetNodeEnv],
  ])('in production with UPLOAD_STORAGE_ALLOW_MEMORY=true and %s', (_name, env) => {
    const config = loadConfig({ ...env, UPLOAD_STORAGE_ALLOW_MEMORY: 'true' });
    expect(config.nodeEnv).toBe('production');
    expect(config.uploadStorage).toBeNull();
  });

  it('still builds storage settings when they are given with UPLOAD_STORAGE_ALLOW_MEMORY=true', () => {
    for (const provider of ['fake', 'openrouter']) {
      const config = loadConfig({
        ...production,
        MEDIA_PROVIDER: provider,
        UPLOAD_STORAGE_ALLOW_MEMORY: 'true',
        ...storage,
      });
      expect(config.uploadStorage).toEqual(expectedStorage);
    }
  });
});

describe('C6: values of UPLOAD_STORAGE_ALLOW_MEMORY', () => {
  it('reads the empty string as false, so production without storage is refused', () => {
    expect(failureOf(() => loadConfig({ ...production, UPLOAD_STORAGE_ALLOW_MEMORY: '' }))).toBe(refusal);
  });

  it.each(['TRUE', '1', 'yes', ' true', 'true ', 'False'])('refuses %j without echoing it', (value) => {
    const error = refusalOf(() => loadConfig({ ...required, UPLOAD_STORAGE_ALLOW_MEMORY: value }));
    expect(error.code).toBe('config_invalid');
    expect(error.message).toContain('UPLOAD_STORAGE_ALLOW_MEMORY');
    expect(error.message).not.toContain(value);
  });

  it.each([
    ['NODE_ENV=development, fake', { NODE_ENV: 'development', MEDIA_PROVIDER: 'fake' }],
    [
      'NODE_ENV=production, openrouter, with storage',
      { NODE_ENV: 'production', MEDIA_PROVIDER: 'openrouter', ...storage },
    ],
    ['NODE_ENV unset, fake, with storage', { NODE_ENV: undefined, MEDIA_PROVIDER: 'fake', ...storage }],
  ])('validates the value with %s', (_name, env) => {
    const message = failureOf(() => loadConfig({ ...required, ...env, UPLOAD_STORAGE_ALLOW_MEMORY: 'yes' }));
    expect(message).toContain('UPLOAD_STORAGE_ALLOW_MEMORY');
  });

  it('reports an invalid value together with other invalid service variables', () => {
    const message = failureOf(() => loadConfig({ ...required, PORT: '0', UPLOAD_STORAGE_ALLOW_MEMORY: 'yes' }));
    expect(message).toContain('PORT');
    expect(message).toContain('UPLOAD_STORAGE_ALLOW_MEMORY');
  });

  it('reports an invalid value before the production refusal', () => {
    const message = failureOf(() => loadConfig({ ...production, UPLOAD_STORAGE_ALLOW_MEMORY: '1' }));
    expect(message).toContain('UPLOAD_STORAGE_ALLOW_MEMORY');
    expect(message).not.toContain('UPLOAD_STORAGE: required');
  });
});

describe('C7: the migration config is unchanged', () => {
  it.each([
    ['unset', undefined],
    ['invalid', 'yes'],
  ])('loads in production with no storage and UPLOAD_STORAGE_ALLOW_MEMORY %s', (_name, allow) => {
    const config = loadMigrationConfig({
      NODE_ENV: 'production',
      DATABASE_URL: databaseUrl,
      UPLOAD_STORAGE_ALLOW_MEMORY: allow,
    });
    expect(config.nodeEnv).toBe('production');
    expect(config).not.toHaveProperty('uploadStorage');
  });
});

describe('C8: compose.yaml allows memory storage on the app service only', () => {
  const lines = readFileSync(new URL('../../compose.yaml', import.meta.url), 'utf8').split(/\r?\n/);

  it('sets UPLOAD_STORAGE_ALLOW_MEMORY: "true" once, in the app service after <<: *app-env', () => {
    const name = 'UPLOAD_STORAGE_ALLOW_MEMORY';
    expect(lines.filter((line) => line.includes(name))).toHaveLength(1);
    const setting = lines.findIndex((line) => line.trim() === `${name}: "true"`);
    expect(setting).toBeGreaterThan(-1);

    const app = lines.indexOf('  app:');
    expect(app).toBeGreaterThan(-1);
    expect(setting).toBeGreaterThan(app);
    // Still inside the app service: no other top-level key or service starts between them.
    const between = lines.slice(app + 1, setting);
    expect(between.some((line) => /^ {0,2}[A-Za-z0-9_-]/.test(line))).toBe(false);
    // In the environment block, after the merge of the shared app environment.
    const merge = between.findIndex((line) => line.trim() === '<<: *app-env');
    expect(merge).toBeGreaterThan(-1);
    expect(between.slice(0, merge).some((line) => line.trim() === 'environment:')).toBe(true);
  });
});
