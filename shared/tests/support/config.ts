import { randomBytes } from 'node:crypto';
import { expect } from 'vitest';
import { AppError } from '../../src/errors.ts';

// Synthetic configuration shared by the configuration specs. No value here is a real credential.
export const databaseUrl = 'postgres://media:placeholder@localhost:5432/media';
export const adminToken = 'a'.repeat(64);
export const encryptionSecret = randomBytes(32).toString('base64');
export const playbackSecret = randomBytes(32).toString('base64url');
export const publicOrigin = 'https://media.example.test';

/** The service variables every `loadConfig` call needs, outside production. */
export const required = {
  NODE_ENV: 'test',
  ADMIN_BEARER_TOKEN: adminToken,
  DATABASE_URL: databaseUrl,
  OPENROUTER_KEY_ENCRYPTION_SECRET: encryptionSecret,
  PLAYBACK_SIGNING_SECRET: playbackSecret,
  PUBLIC_ORIGIN: publicOrigin,
};

/** A complete, valid set of private upload storage settings. */
export const storage = {
  S3_BUCKET: 'private-media-fixture',
  S3_ENDPOINT: 'https://storage.example.test/',
  AWS_REGION: 'test-region-1',
  AWS_ACCESS_KEY_ID: 'fixture-access-id',
  AWS_SECRET_ACCESS_KEY: 'fixture-secret-key',
};

/** The configuration error `attempt` throws. */
export function refusalOf(attempt: () => unknown): AppError {
  try {
    attempt();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    return error as AppError;
  }
  throw new Error('Expected the configuration to be refused');
}

/** The message of the configuration error `attempt` throws. */
export function failureOf(attempt: () => unknown): string {
  return refusalOf(attempt).message;
}
