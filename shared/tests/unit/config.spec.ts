import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { loadConfig, loadMigrationConfig } from '../../src/config.ts';
import { AppError } from '../../src/errors.ts';

const databaseUrl = 'postgres://media:placeholder@localhost:5432/media';
const adminToken = 'a'.repeat(64);
const encryptionSecret = randomBytes(32).toString('base64');
const playbackSecret = randomBytes(32).toString('base64url');
const publicOrigin = 'https://media.example.test';
const required = {
  ADMIN_BEARER_TOKEN: adminToken,
  DATABASE_URL: databaseUrl,
  OPENROUTER_KEY_ENCRYPTION_SECRET: encryptionSecret,
  PLAYBACK_SIGNING_SECRET: playbackSecret,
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
    const {
      adminBearerToken,
      openrouterKeyEncryptionSecret,
      playbackSigningSecret,
      databaseUrl: configuredDatabaseUrl,
      ...defaults
    } = loadConfig(required);
    expect(adminBearerToken === adminToken).toBe(true);
    expect(openrouterKeyEncryptionSecret === encryptionSecret).toBe(true);
    expect(playbackSigningSecret === playbackSecret).toBe(true);
    expect(configuredDatabaseUrl === databaseUrl).toBe(true);
    expect(defaults).toEqual({
      publicOrigin,
      nodeEnv: 'production',
      host: '0.0.0.0',
      port: 8080,
      logLevel: 'info',
      databasePoolMax: 5,
      mediaProvider: 'fake',
      uploadStorage: null,
      uploadUnclaimedTtlMs: 3_600_000,
      uploadCleanupIntervalMs: 30_000,
      uploadTempByteLimit: 67_108_864,
      modelCatalogTtlSeconds: 3600,
      modelCatalogMaxStaleSeconds: 86400,
      videoDefaultModels: { text: null, image: null, reference: null },
      videoReferenceModels: [],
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

describe('private upload storage', () => {
  const live = { ...required, MEDIA_PROVIDER: 'openrouter' };
  const storage = {
    S3_BUCKET: 'private-media-fixture',
    S3_ENDPOINT: 'https://storage.example.test/',
    AWS_REGION: 'test-region-1',
    AWS_ACCESS_KEY_ID: 'fixture-access-id',
    AWS_SECRET_ACCESS_KEY: 'fixture-secret-key',
  };

  it('accepts operator overrides to the upload lifetime, cleanup interval and reserved bytes', () => {
    const config = loadConfig({
      ...required,
      UPLOAD_UNCLAIMED_TTL_SECONDS: '900',
      UPLOAD_CLEANUP_INTERVAL_SECONDS: '15',
      UPLOAD_TEMP_BYTE_LIMIT: '4194304',
    });
    expect(config.uploadUnclaimedTtlMs).toBe(900_000);
    expect(config.uploadCleanupIntervalMs).toBe(15_000);
    expect(config.uploadTempByteLimit).toBe(4_194_304);
  });

  it.each(['UPLOAD_UNCLAIMED_TTL_SECONDS', 'UPLOAD_CLEANUP_INTERVAL_SECONDS', 'UPLOAD_TEMP_BYTE_LIMIT'])(
    'rejects a zero value for %s',
    (name) => {
      expect(() => loadConfig({ ...required, [name]: '0' })).toThrow(new RegExp(name));
    },
  );

  it('only enables explicitly configured storage in live mode and leaves migrations independent', () => {
    const config = loadConfig({ ...live, ...storage });
    expect(config.uploadStorage).toEqual({
      bucket: storage.S3_BUCKET,
      endpoint: 'https://storage.example.test',
      region: storage.AWS_REGION,
      accessKeyId: storage.AWS_ACCESS_KEY_ID,
      secretAccessKey: storage.AWS_SECRET_ACCESS_KEY,
    });
    expect(Object.isFrozen(config.uploadStorage)).toBe(true);
    expect(loadMigrationConfig({ ...live, ...storage })).not.toHaveProperty('uploadStorage');
  });

  it('keeps already working installs without storage bootable, even with ambient AWS variables', () => {
    const { AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY } = storage;
    expect(loadConfig({ ...live, AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY }).uploadStorage).toBeNull();
    expect(loadConfig({ ...live, S3_BUCKET: '', S3_ENDPOINT: '' }).uploadStorage).toBeNull();
  });

  it('ignores injected or incomplete S3 settings in fixture mode', () => {
    expect(loadConfig({ ...required, ...storage }).uploadStorage).toBeNull();
    expect(loadConfig({ ...required, S3_ENDPOINT: 'invalid' }).uploadStorage).toBeNull();
  });

  it.each(Object.keys(storage))('requires %s when live storage is configured', (name) => {
    expect(() => loadConfig({ ...live, ...storage, [name]: '' })).toThrow(new RegExp(name));
  });

  it.each([
    'http://storage.example.test',
    'https://storage.example.test/bucket',
    'https://storage.example.test/bucket/..',
    'https://storage.example.test/?',
    'https://storage.example.test/#',
    'https://user:embedded-secret@storage.example.test',
    'https://storage.example.test\\path',
    '//storage.example.test',
  ])('refuses an unsafe endpoint %s without echoing values', (endpoint) => {
    const message = failureOf(() => loadConfig({ ...live, ...storage, S3_ENDPOINT: endpoint }));
    expect(message).toContain('S3_ENDPOINT');
    expect(message).not.toContain(endpoint);
    expect(message).not.toContain(storage.AWS_SECRET_ACCESS_KEY);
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

describe('PLAYBACK_SIGNING_SECRET', () => {
  it('is required by the service and never reaches the migration job', () => {
    expect(() => loadConfig({ ...required, PLAYBACK_SIGNING_SECRET: undefined })).toThrow(/PLAYBACK_SIGNING_SECRET/);
    const migration = loadMigrationConfig({ ...required });
    expect(migration).not.toHaveProperty('playbackSigningSecret');
    expect(JSON.stringify(migration)).not.toContain(playbackSecret);
  });

  it('accepts 32 random bytes in base64url and a 128-character value', () => {
    expect(loadConfig(required).playbackSigningSecret).toBe(playbackSecret);
    const long = 'Z'.repeat(128);
    expect(loadConfig({ ...required, PLAYBACK_SIGNING_SECRET: long }).playbackSigningSecret).toBe(long);
  });

  it.each([
    ['too short', randomBytes(32).toString('base64url').slice(0, 42)],
    ['too long', 'Z'.repeat(129)],
    ['standard base64', `${'+/'.repeat(21)}A=`],
    ['in the standard base64 alphabet, unpadded', `${'+/'.repeat(21)}A`],
    ['empty', ''],
  ])('refuses a value that is %s without echoing it', (_name, value) => {
    const message = failureOf(() => loadConfig({ ...required, PLAYBACK_SIGNING_SECRET: value }));
    expect(message).toContain('PLAYBACK_SIGNING_SECRET');
    if (value !== '') expect(message).not.toContain(value);
  });

  it.each([
    ['base64url', (bytes: Buffer) => bytes.toString('base64url')],
    ['hex', (bytes: Buffer) => bytes.toString('hex')],
  ])('refuses the admin token, given as %s, without echoing it', (_name, encode) => {
    const token = encode(randomBytes(32));
    const message = failureOf(() =>
      loadConfig({ ...required, ADMIN_BEARER_TOKEN: token, PLAYBACK_SIGNING_SECRET: token }),
    );
    expect(message).toContain('PLAYBACK_SIGNING_SECRET');
    expect(message).not.toContain(token);
  });

  it('refuses the same 256 bits as a base64url admin token in a different spelling', () => {
    // Base64url decoding ignores the unused low bits of the last character, so two spellings carry the same bytes.
    const bytes = randomBytes(32);
    const token = bytes.toString('base64url');
    const last = token.at(-1) ?? '';
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const respelled = token.slice(0, -1) + alphabet.charAt(alphabet.indexOf(last) ^ 1);
    expect(Buffer.from(respelled, 'base64url').equals(bytes)).toBe(true);
    const message = failureOf(() =>
      loadConfig({ ...required, ADMIN_BEARER_TOKEN: token, PLAYBACK_SIGNING_SECRET: respelled }),
    );
    expect(message).toContain('PLAYBACK_SIGNING_SECRET');
  });

  it('refuses the same 256 bits as the encryption secret without echoing either', () => {
    const bytes = randomBytes(32);
    const playback = bytes.toString('base64url');
    const message = failureOf(() =>
      loadConfig({
        ...required,
        OPENROUTER_KEY_ENCRYPTION_SECRET: bytes.toString('base64'),
        PLAYBACK_SIGNING_SECRET: playback,
      }),
    );
    expect(message).toContain('PLAYBACK_SIGNING_SECRET');
    expect(message).not.toContain(playback);
    expect(message).not.toContain(bytes.toString('base64'));
  });
});

describe('model catalog lifetime', () => {
  it('accepts each bound', () => {
    const low = loadConfig({ ...required, MODEL_CATALOG_TTL_SECONDS: '60', MODEL_CATALOG_MAX_STALE_SECONDS: '60' });
    expect([low.modelCatalogTtlSeconds, low.modelCatalogMaxStaleSeconds]).toEqual([60, 60]);
    const high = loadConfig({
      ...required,
      MODEL_CATALOG_TTL_SECONDS: '86400',
      MODEL_CATALOG_MAX_STALE_SECONDS: '604800',
    });
    expect([high.modelCatalogTtlSeconds, high.modelCatalogMaxStaleSeconds]).toEqual([86400, 604800]);
  });

  it.each([
    ['MODEL_CATALOG_TTL_SECONDS', '59'],
    ['MODEL_CATALOG_TTL_SECONDS', '86401'],
    ['MODEL_CATALOG_TTL_SECONDS', '90.5'],
    ['MODEL_CATALOG_TTL_SECONDS', ''],
    ['MODEL_CATALOG_MAX_STALE_SECONDS', '59'],
    ['MODEL_CATALOG_MAX_STALE_SECONDS', '604801'],
    ['MODEL_CATALOG_MAX_STALE_SECONDS', 'day'],
  ])('refuses %s=%j', (name, value) => {
    expect(() => loadConfig({ ...required, [name]: value })).toThrow(new RegExp(name));
  });

  it('refuses a maximum staleness below the TTL, naming the staleness variable', () => {
    const message = failureOf(() =>
      loadConfig({ ...required, MODEL_CATALOG_TTL_SECONDS: '7200', MODEL_CATALOG_MAX_STALE_SECONDS: '7199' }),
    );
    expect(message).toContain('MODEL_CATALOG_MAX_STALE_SECONDS');
    expect(message).not.toContain('7199');
    expect(message).not.toContain('MODEL_CATALOG_TTL_SECONDS');
  });

  it('accepts a maximum staleness equal to the TTL', () => {
    const config = loadConfig({
      ...required,
      MODEL_CATALOG_TTL_SECONDS: '600',
      MODEL_CATALOG_MAX_STALE_SECONDS: '600',
    });
    expect(config.modelCatalogMaxStaleSeconds).toBe(600);
  });
});

describe('default video models', () => {
  it('maps each set model id', () => {
    const config = loadConfig({
      ...required,
      VIDEO_DEFAULT_MODEL_TEXT: 'vendor/text-model',
      VIDEO_DEFAULT_MODEL_IMAGE: 'vendor/image.model:v2',
      VIDEO_DEFAULT_MODEL_REFERENCE: 'Vendor_x/ref-1',
    });
    expect(config.videoDefaultModels).toEqual({
      text: 'vendor/text-model',
      image: 'vendor/image.model:v2',
      reference: 'Vendor_x/ref-1',
    });
  });

  it('reads an empty value as no default', () => {
    const config = loadConfig({
      ...required,
      VIDEO_DEFAULT_MODEL_TEXT: '',
      VIDEO_DEFAULT_MODEL_IMAGE: '',
      VIDEO_DEFAULT_MODEL_REFERENCE: '',
    });
    expect(config.videoDefaultModels).toEqual({ text: null, image: null, reference: null });
  });

  it.each([
    ['VIDEO_DEFAULT_MODEL_TEXT', '/leading-slash'],
    ['VIDEO_DEFAULT_MODEL_TEXT', 'has space'],
    ['VIDEO_DEFAULT_MODEL_IMAGE', ' vendor/model'],
    ['VIDEO_DEFAULT_MODEL_IMAGE', 'vendor/model?x=hunter2'],
    ['VIDEO_DEFAULT_MODEL_REFERENCE', `a${'b'.repeat(200)}`],
    ['VIDEO_DEFAULT_MODEL_REFERENCE', 'vendor/model=2'],
  ])('refuses %s=%j without echoing it', (name, value) => {
    const message = failureOf(() => loadConfig({ ...required, [name]: value }));
    expect(message).toContain(name);
    expect(message).not.toContain(value.trim());
  });

  it('accepts a 200-character model id', () => {
    const id = `a${'b'.repeat(199)}`;
    expect(loadConfig({ ...required, VIDEO_DEFAULT_MODEL_TEXT: id }).videoDefaultModels.text).toBe(id);
  });
});

describe('VIDEO_REFERENCE_MODELS', () => {
  const referenceModels = (value: string) =>
    loadConfig({ ...required, VIDEO_REFERENCE_MODELS: value }).videoReferenceModels;

  it.each([
    ['', []],
    ['   ', []],
    ['a/b=2', [{ model: 'a/b', maxImages: 2, withFrames: false }]],
    ['a/b=2+frames', [{ model: 'a/b', maxImages: 2, withFrames: true }]],
    ['a/b=1', [{ model: 'a/b', maxImages: 1, withFrames: false }]],
    ['a/b=16', [{ model: 'a/b', maxImages: 16, withFrames: false }]],
    [
      ' a/b=2 , c/d.e:f=16+frames,g=3 ',
      [
        { model: 'a/b', maxImages: 2, withFrames: false },
        { model: 'c/d.e:f', maxImages: 16, withFrames: true },
        { model: 'g', maxImages: 3, withFrames: false },
      ],
    ],
  ])('reads %j', (value, expected) => {
    expect(referenceModels(value)).toEqual(expected);
  });

  // A trailing comma is refused like any other empty entry: it may be what is left of a cut-off edit.
  it.each([
    'a/b',
    'a/b=0',
    'a/b=17',
    'a/b=x',
    'a/b=02',
    'a/b=2+other',
    'a/b=2 +frames',
    'a/b=2,a/b=3+frames',
    'a/b=2,,c/d=1',
    'a/b=2,',
    ',a/b=2',
    '=2',
    'bad id=2',
  ])('refuses %j without echoing it', (value) => {
    const message = failureOf(() => referenceModels(value));
    expect(message).toContain('VIDEO_REFERENCE_MODELS');
    expect(message).not.toContain('a/b');
  });

  it('returns a list that cannot be changed afterwards', () => {
    const list = referenceModels('a/b=2');
    expect(Object.isFrozen(list)).toBe(true);
    expect(Object.isFrozen(list[0])).toBe(true);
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
