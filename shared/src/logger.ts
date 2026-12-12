import { DrizzleQueryError } from 'drizzle-orm/errors';
import { type DestinationStream, type Logger, type LoggerOptions, pino } from 'pino';
import type { Config } from './config.ts';
import { errorField } from './db/errors.ts';

export type { Logger };

/** Credential-bearing fields. Add a path here before logging any new secret-carrying object. */
export const redactedPaths = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-api-key"]',
  'headers.authorization',
  'headers.cookie',
  'headers["x-api-key"]',
  '*.authorization',
  'apiKey',
  '*.apiKey',
  '*.api_key',
  '*.key',
  '*.ciphertext',
  '*.encryptionSecret',
  '*.openrouterKeyEncryptionSecret',
  'openrouterKeyEncryptionSecret',
  '*.token',
  '*.password',
  '*.secret',
  '*.tokenHash',
  '*.adminBearerToken',
  'adminBearerToken',
  '*.databaseUrl',
  'databaseUrl',
  'signedUrl',
  '*.signedUrl',
];

function serializeDatabaseCause(cause: unknown): unknown {
  if (!(cause instanceof Error)) return { type: typeof cause };
  // PostgreSQL puts row values in `detail`, `where` and `internalQuery`, so only these fields are kept.
  const code = errorField(cause, 'code');
  const constraint = errorField(cause, 'constraint');
  return {
    type: cause.name,
    message: cause.message,
    ...(code === null ? {} : { code }),
    ...(constraint === null ? {} : { constraint }),
  };
}

function wrapsQueryError(error: unknown): boolean {
  for (let current = error, depth = 0; current instanceof Error && depth < 10; current = current.cause, depth++) {
    if (current instanceof DrizzleQueryError) return true;
  }
  return false;
}

/**
 * Drizzle reports a failed query with its bind parameters in the message, the stack, and a
 * `params` property. Those parameters include token hashes and other private values, so a
 * failed query is logged as its SQL text and underlying cause only. An error that wraps one
 * is serialized link by link, because the standard serializer joins every message in the chain.
 */
function serializeError(error: unknown): unknown {
  if (error instanceof DrizzleQueryError) {
    return {
      type: 'DrizzleQueryError',
      message: 'Database query failed',
      query: error.query,
      ...(error.cause === undefined ? {} : { cause: serializeDatabaseCause(error.cause) }),
    };
  }
  if (!(error instanceof Error)) return error;
  if (!wrapsQueryError(error)) return pino.stdSerializers.err(error);
  const code = errorField(error, 'code');
  return {
    type: error.name,
    message: error.message,
    ...(code === null ? {} : { code }),
    stack: error.stack,
    cause: serializeError(error.cause),
  };
}

export function createLogger(config: Pick<Config, 'logLevel' | 'nodeEnv'>, destination?: DestinationStream): Logger {
  const options: LoggerOptions = {
    level: config.logLevel,
    base: { service: 'media-mcp-shared' },
    redact: { paths: redactedPaths, censor: '[redacted]' },
    serializers: { err: serializeError },
    timestamp: pino.stdTimeFunctions.isoTime,
  };
  if (destination) return pino(options, destination);
  // pino-pretty is a development dependency and is absent from the production image.
  if (config.nodeEnv === 'development') {
    return pino({ ...options, transport: { target: 'pino-pretty', options: { colorize: true } } });
  }
  return pino(options);
}
