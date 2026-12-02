import { z } from 'zod';
import { AppError } from './errors.ts';

// Each variable is declared once here and mapped once below. The exported types follow from the schemas.
const baseVariables = {
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z
    .url({ protocol: /^postgres(ql)?$/ })
    .describe('PostgreSQL connection string. Keep it private and TLS-enabled outside local development.'),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(20).default(5),
};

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
  // Canonical standard base64 of exactly 32 bytes: 43 characters and one `=`.
  OPENROUTER_KEY_ENCRYPTION_SECRET: z
    .string()
    .regex(/^[A-Za-z0-9+/]{43}=$/)
    .refine((value) => Buffer.from(value, 'base64').toString('base64') === value)
    .describe('AES-256-GCM wrapping key for stored OpenRouter keys. Independent of every other credential.'),
  PUBLIC_ORIGIN: z
    .string()
    .transform((value, context) => {
      const origin = toOrigin(value);
      if (origin === null) context.addIssue({ code: 'custom', message: 'Expected an origin' });
      return origin ?? z.NEVER;
    })
    .describe('The origin users reach the service on, such as https://media.example.com. Builds settings links.'),
};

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
});

const migrationSchema = baseSchema.transform(mapBase);

const serviceSchema = z
  .object(serviceVariables)
  // Reusing the admin credential's bits as the wrapping key would let one leak expose both.
  .superRefine((value, context) => {
    const secret = Buffer.from(value.OPENROUTER_KEY_ENCRYPTION_SECRET, 'base64');
    if (adminTokenBytes(value.ADMIN_BEARER_TOKEN).some((bytes) => bytes.equals(secret))) {
      context.addIssue({
        code: 'custom',
        path: ['OPENROUTER_KEY_ENCRYPTION_SECRET'],
        message: 'Must differ from ADMIN_BEARER_TOKEN',
      });
    }
  })
  .transform((value) => ({
    ...mapBase(value),
    host: value.HOST,
    port: value.PORT,
    adminBearerToken: value.ADMIN_BEARER_TOKEN,
    openrouterKeyEncryptionSecret: value.OPENROUTER_KEY_ENCRYPTION_SECRET,
    publicOrigin: value.PUBLIC_ORIGIN,
    mediaProvider: value.MEDIA_PROVIDER,
  }));

/** What the one-shot migration job needs. It never receives application credentials. */
export type MigrationConfig = Readonly<z.output<typeof migrationSchema>>;

export type Config = Readonly<z.output<typeof serviceSchema>>;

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
  return parse(serviceSchema, env);
}
