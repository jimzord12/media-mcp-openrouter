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
};

const baseSchema = z.object(baseVariables);

const mapBase = (value: z.output<typeof baseSchema>) => ({
  nodeEnv: value.NODE_ENV,
  logLevel: value.LOG_LEVEL,
  databaseUrl: value.DATABASE_URL,
  databasePoolMax: value.DATABASE_POOL_MAX,
});

const migrationSchema = baseSchema.transform(mapBase);

const serviceSchema = z.object(serviceVariables).transform((value) => ({
  ...mapBase(value),
  host: value.HOST,
  port: value.PORT,
  adminBearerToken: value.ADMIN_BEARER_TOKEN,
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
