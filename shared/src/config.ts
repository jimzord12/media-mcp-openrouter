import { z } from 'zod';
import { AppError } from './errors.ts';

const databaseUrlSchema = z.url({ protocol: /^postgres(ql)?$/ });

// Each variable is declared once here and mapped once below. The exported types follow from the schemas.
const baseVariables = {
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: databaseUrlSchema.describe(
    'PostgreSQL connection string. Keep it private and TLS-enabled outside local development.',
  ),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(20).default(5),
  // Lets production connect without verified TLS, for the local stack only. Unset or empty means false.
  DATABASE_ALLOW_PLAINTEXT: optionalFlag(),
  DATABASE_CA_CERT: z
    .string()
    .optional()
    .transform((value, context) => {
      if (!value) return null;
      const pem = toCertificatePem(value);
      if (pem === null) context.addIssue({ code: 'custom', message: 'Expected PEM certificates' });
      return pem ?? z.NEVER;
    })
    .describe('CA certificates the database server chains to, in PEM. Newlines may be written as \\n.'),
};

/** Exactly `true` or `false`. Unset or empty means false. */
function optionalFlag() {
  return z
    .enum(['', 'true', 'false'])
    .optional()
    .transform((value) => value === 'true');
}

const certificateBlock = '-----BEGIN CERTIFICATE-----\\n(?:[A-Za-z0-9+/=]+\\n)+-----END CERTIFICATE-----';
// One or more blocks, separated only by blank lines. The certificates are not decoded.
const certificatePem = new RegExp(`^${certificateBlock}(?:\\n(?:[ \\t]*\\n)*${certificateBlock})*$`);

/** The normalized PEM text, or null when it is not only certificate blocks. */
function toCertificatePem(value: string): string | null {
  const pem = value.replaceAll('\\n', '\n').replaceAll('\r\n', '\n').trim();
  return certificatePem.test(pem) ? pem : null;
}

const modelIdPattern = '[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}';
const modelId = new RegExp(`^${modelIdPattern}$`);
// No leading zero, so each count has one spelling. The upper bound is checked after the match.
const referenceEntry = new RegExp(`^(?<model>${modelIdPattern})=(?<count>[1-9][0-9]?)(?<frames>\\+frames)?$`);

export const defaultUploadUnclaimedTtlSeconds = 3600;
export const defaultUploadTempByteLimit = 64 * 1024 * 1024;

const serviceVariables = {
  ...baseVariables,
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  // 32 random bytes are 43 base64url or 64 hex characters. Shorter values are refused.
  ADMIN_BEARER_TOKEN: z
    .string()
    .regex(/^[A-Za-z0-9_-]{43,128}$/)
    .describe('Owner administration credential: 256 random bits, base64url or hex. Independent of user tokens.'),
  // Live generation stays off until the owner approves a model and spend limit.
  MEDIA_PROVIDER: z.enum(['fake', 'openrouter']).default('fake'),
  // Active video jobs at once, for one user and for all users. The total must be at least the per-user limit.
  GENERATION_LIMIT_PER_USER: z.coerce.number().int().min(1).default(1),
  GENERATION_LIMIT_TOTAL: z.coerce.number().int().min(1).default(5),
  // Canonical standard base64 of exactly 32 bytes: 43 characters and one `=`.
  OPENROUTER_KEY_ENCRYPTION_SECRET: z
    .string()
    .regex(/^[A-Za-z0-9+/]{43}=$/)
    .refine((value) => Buffer.from(value, 'base64').toString('base64') === value)
    .describe('AES-256-GCM wrapping key for stored OpenRouter keys. Independent of every other credential.'),
  // 32 random bytes are 43 base64url characters. Shorter values are refused.
  PLAYBACK_SIGNING_SECRET: z
    .string()
    .regex(/^[A-Za-z0-9_-]{43,128}$/)
    .describe(
      'HMAC key for short-lived playback links: 256 random bits, base64url. Independent of every other credential.',
    ),
  PUBLIC_ORIGIN: z
    .string()
    .transform((value, context) => {
      const origin = toOrigin(value);
      if (origin === null) context.addIssue({ code: 'custom', message: 'Expected an origin' });
      return origin ?? z.NEVER;
    })
    .describe('The origin users reach the service on, such as https://media.example.com. Builds settings links.'),
  MODEL_CATALOG_TTL_SECONDS: z.coerce.number().int().min(60).max(86_400).default(3600),
  // Must be at least the TTL. A copy older than this is never used to validate a request.
  MODEL_CATALOG_MAX_STALE_SECONDS: z.coerce.number().int().min(60).max(604_800).default(86_400),
  UPLOAD_UNCLAIMED_TTL_SECONDS: z.coerce.number().int().min(1).max(86_400).default(defaultUploadUnclaimedTtlSeconds),
  UPLOAD_CLEANUP_INTERVAL_SECONDS: z.coerce.number().int().min(1).max(3600).default(30),
  UPLOAD_TEMP_BYTE_LIMIT: z.coerce
    .number()
    .int()
    .min(1)
    .max(Number.MAX_SAFE_INTEGER)
    .default(defaultUploadTempByteLimit),
  // Lets production run without object storage, for the local stack only. Unset or empty means false.
  UPLOAD_STORAGE_ALLOW_MEMORY: optionalFlag(),
  // Unset or empty means no default. Production defaults are the owner's choice.
  VIDEO_DEFAULT_MODEL_TEXT: optionalModelId(),
  VIDEO_DEFAULT_MODEL_IMAGE: optionalModelId(),
  VIDEO_DEFAULT_MODEL_REFERENCE: optionalModelId(),
  VIDEO_REFERENCE_MODELS: z
    .string()
    .optional()
    .transform((value, context) => {
      const models = referenceModels(value ?? '');
      if (models === null) context.addIssue({ code: 'custom', message: 'Expected model-id=N or model-id=N+frames' });
      return models ?? z.NEVER;
    })
    .describe(
      'Owner-verified reference-image models, comma-separated: model-id=N or model-id=N+frames, N from 1 to 16.',
    ),
};

function optionalModelId() {
  return z
    .string()
    .refine((value) => value === '' || modelId.test(value), { message: 'Expected a model id' })
    .optional()
    .transform((value) => value || null);
}

/** A model the owner has verified to accept reference images. */
export interface ReferenceModel {
  model: string;
  /** The most reference images one request may carry. */
  maxImages: number;
  /** Whether references may be combined with frame images on this model. */
  withFrames: boolean;
}

/** The list, or null for a malformed entry, a count outside 1 to 16, or a model listed twice. */
function referenceModels(value: string): readonly ReferenceModel[] | null {
  if (value.trim() === '') return Object.freeze([]);
  const models: ReferenceModel[] = [];
  for (const entry of value.split(',')) {
    const match = referenceEntry.exec(entry.trim());
    if (!match?.groups) return null;
    const { model = '', count, frames } = match.groups;
    const maxImages = Number(count);
    if (maxImages > 16 || models.some((known) => known.model === model)) return null;
    models.push(Object.freeze({ model, maxImages, withFrames: frames !== undefined }));
  }
  return Object.freeze(models);
}

const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

/** The normalized origin, or null for anything with a path, query, fragment or credentials. */
function toOrigin(value: string): string | null {
  if (!URL.canParse(value) || /[?#]/.test(value)) return null;
  const url = new URL(value);
  if (url.username || url.password || url.pathname !== '/') return null;
  if (url.protocol === 'https:' || (url.protocol === 'http:' && loopbackHosts.has(url.hostname))) return url.origin;
  return null;
}

/** The 32 bytes an admin token encodes, in each encoding the token pattern admits. */
function adminTokenBytes(token: string): Buffer[] {
  const encodings = [Buffer.from(token, 'base64url')];
  if (/^[0-9A-Fa-f]{64}$/.test(token)) encodings.push(Buffer.from(token, 'hex'));
  return encodings;
}

const baseSchema = z.object(baseVariables);

const mapBase = (value: z.output<typeof baseSchema>) => ({
  nodeEnv: value.NODE_ENV,
  logLevel: value.LOG_LEVEL,
  databaseUrl: value.DATABASE_URL,
  databasePoolMax: value.DATABASE_POOL_MAX,
  databaseAllowPlaintext: value.DATABASE_ALLOW_PLAINTEXT,
  databaseCaCert: value.DATABASE_CA_CERT,
});

/** Matches what makes pg-connection-string re-encode the whole URL before reading it. */
const reencodedUrl = / |%[^a-f0-9]|%[a-f0-9][^a-f0-9]/i;

/**
 * The user a connection with this URL logs in as, or null when that cannot be read with certainty.
 * pg reads a `user` query parameter before the URL's user name, and with an empty name falls back to
 * `PGUSER` or the operating system's user. Pure, never throws.
 */
export function databaseUserName(url: string): string | null {
  if (!URL.canParse(url) || reencodedUrl.test(url)) return null;
  const parsed = new URL(url);
  if (parsed.searchParams.has('user')) return null;
  let name: string;
  try {
    name = decodeURIComponent(parsed.username);
  } catch {
    return null;
  }
  return name === '' ? null : name;
}

/** The one user name PostgreSQL reads as PUBLIC, every role, even quoted, so it names no single role. */
export const publicRoleName = 'public';

const migrationSchema = z
  .object({
    ...baseVariables,
    // Unset or empty means the migrator connects with DATABASE_URL and grants nothing.
    MIGRATION_DATABASE_URL: z
      .preprocess((value) => (value === '' ? undefined : value), databaseUrlSchema.optional())
      .transform((value) => value ?? null)
      .describe('PostgreSQL connection string of the migration user, which owns the schema. Keep it private.'),
  })
  // With a separate migration user, the service's user is granted access by name, so both names must be certain.
  .superRefine((value, context) => {
    if (value.MIGRATION_DATABASE_URL === null) return;
    for (const variable of ['MIGRATION_DATABASE_URL', 'DATABASE_URL'] as const) {
      const url: unknown = value[variable];
      // A URL that failed its format check already has its issue.
      if (!databaseUrlSchema.safeParse(url).success) continue;
      const user = databaseUserName(url as string);
      if (user === null || user === publicRoleName) {
        context.addIssue({ code: 'custom', path: [variable], message: 'Expected a certain user name' });
      }
    }
  })
  .transform((value) => ({ ...mapBase(value), migrationDatabaseUrl: value.MIGRATION_DATABASE_URL }));

const uploadStorageSchema = z
  .object({
    S3_BUCKET: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9.-]{1,61}[A-Za-z0-9]$/),
    S3_ENDPOINT: z
      .string()
      .regex(/^https:\/\/[a-z0-9][a-z0-9.-]*(?::[0-9]+)?\/?$/i)
      .refine((value) => URL.canParse(value))
      .transform((value) => new URL(value).origin),
    AWS_REGION: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
    AWS_ACCESS_KEY_ID: z
      .string()
      .min(1)
      .regex(/^[!-~]+$/),
    AWS_SECRET_ACCESS_KEY: z
      .string()
      .min(1)
      .regex(/^[!-~]+$/),
  })
  .transform((value) => ({
    bucket: value.S3_BUCKET,
    endpoint: value.S3_ENDPOINT,
    region: value.AWS_REGION,
    accessKeyId: value.AWS_ACCESS_KEY_ID,
    secretAccessKey: value.AWS_SECRET_ACCESS_KEY,
  }));

const serviceSchema = z
  .object(serviceVariables)
  // Reusing one credential's bits as another key would let one leak expose both.
  .superRefine((value, context) => {
    const adminBytes = adminTokenBytes(value.ADMIN_BEARER_TOKEN);
    const secret = Buffer.from(value.OPENROUTER_KEY_ENCRYPTION_SECRET, 'base64');
    if (adminBytes.some((bytes) => bytes.equals(secret))) {
      context.addIssue({
        code: 'custom',
        path: ['OPENROUTER_KEY_ENCRYPTION_SECRET'],
        message: 'Must differ from ADMIN_BEARER_TOKEN',
      });
    }
    const playbackBytes = Buffer.from(value.PLAYBACK_SIGNING_SECRET, 'base64url');
    if (adminBytes.some((bytes) => bytes.equals(playbackBytes))) {
      context.addIssue({
        code: 'custom',
        path: ['PLAYBACK_SIGNING_SECRET'],
        message: 'Must differ from ADMIN_BEARER_TOKEN',
      });
    }
    if (playbackBytes.equals(secret)) {
      context.addIssue({
        code: 'custom',
        path: ['PLAYBACK_SIGNING_SECRET'],
        message: 'Must differ from OPENROUTER_KEY_ENCRYPTION_SECRET',
      });
    }
    if (value.MODEL_CATALOG_MAX_STALE_SECONDS < value.MODEL_CATALOG_TTL_SECONDS) {
      context.addIssue({
        code: 'custom',
        path: ['MODEL_CATALOG_MAX_STALE_SECONDS'],
        message: 'Must be at least MODEL_CATALOG_TTL_SECONDS',
      });
    }
    if (value.GENERATION_LIMIT_PER_USER > value.GENERATION_LIMIT_TOTAL) {
      context.addIssue({
        code: 'custom',
        path: ['GENERATION_LIMIT_TOTAL'],
        message: 'Must be at least GENERATION_LIMIT_PER_USER',
      });
    }
  })
  .transform((value) => ({
    ...mapBase(value),
    host: value.HOST,
    port: value.PORT,
    adminBearerToken: value.ADMIN_BEARER_TOKEN,
    openrouterKeyEncryptionSecret: value.OPENROUTER_KEY_ENCRYPTION_SECRET,
    playbackSigningSecret: value.PLAYBACK_SIGNING_SECRET,
    publicOrigin: value.PUBLIC_ORIGIN,
    mediaProvider: value.MEDIA_PROVIDER,
    generationLimitPerUser: value.GENERATION_LIMIT_PER_USER,
    generationLimitTotal: value.GENERATION_LIMIT_TOTAL,
    modelCatalogTtlSeconds: value.MODEL_CATALOG_TTL_SECONDS,
    modelCatalogMaxStaleSeconds: value.MODEL_CATALOG_MAX_STALE_SECONDS,
    uploadUnclaimedTtlMs: value.UPLOAD_UNCLAIMED_TTL_SECONDS * 1000,
    uploadCleanupIntervalMs: value.UPLOAD_CLEANUP_INTERVAL_SECONDS * 1000,
    uploadTempByteLimit: value.UPLOAD_TEMP_BYTE_LIMIT,
    uploadStorageAllowMemory: value.UPLOAD_STORAGE_ALLOW_MEMORY,
    videoDefaultModels: Object.freeze({
      text: value.VIDEO_DEFAULT_MODEL_TEXT,
      image: value.VIDEO_DEFAULT_MODEL_IMAGE,
      reference: value.VIDEO_DEFAULT_MODEL_REFERENCE,
    }),
    videoReferenceModels: value.VIDEO_REFERENCE_MODELS,
  }));

/** What the one-shot migration job needs. It never receives application credentials. */
export type MigrationConfig = Readonly<z.output<typeof migrationSchema>>;

export type UploadStorageConfig = Readonly<z.output<typeof uploadStorageSchema>>;

export type Config = Readonly<
  Omit<z.output<typeof serviceSchema>, 'uploadStorageAllowMemory'> & { uploadStorage: UploadStorageConfig | null }
>;

type Env = Record<string, string | undefined>;

/** Error messages name variables and never echo their values. */
function parse<Schema extends z.ZodType>(schema: Schema, env: Env): Readonly<z.output<Schema>> {
  const parsed = schema.safeParse(env);
  if (parsed.success) return Object.freeze(parsed.data);
  const problems = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.code}`).join('; ');
  throw new AppError('config_invalid', `Invalid configuration (${problems})`, { status: 500 });
}

export function loadMigrationConfig(env: Env = process.env): MigrationConfig {
  return parse(migrationSchema, env);
}

export function loadConfig(env: Env = process.env): Config {
  const { uploadStorageAllowMemory, ...config } = parse(serviceSchema, env);
  // Only service-specific S3 settings opt in, in either provider mode. Ambient AWS variables alone are ignored.
  const uploadStorage = env.S3_BUCKET || env.S3_ENDPOINT ? parse(uploadStorageSchema, env) : null;
  // In production, uploads held in memory are lost on restart and not shared, so storage is required unless allowed.
  if (uploadStorage === null && config.nodeEnv === 'production' && !uploadStorageAllowMemory) {
    throw new AppError('config_invalid', 'Invalid configuration (UPLOAD_STORAGE: required)', { status: 500 });
  }
  return Object.freeze({ ...config, uploadStorage });
}
