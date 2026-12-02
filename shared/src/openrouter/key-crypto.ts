import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { AppError } from '../errors.ts';

const algorithm = 'aes-256-gcm';
const secretLength = 32;
const ivLength = 12;
const tagLength = 16;

/** A stored key. `ciphertext` is the AES-GCM output followed by its tag, as Web Crypto writes it. Both are base64. */
export interface SealedKey {
  ciphertext: string;
  iv: string;
}

/** What a sealed key is bound to. Opening it under any other user or revision fails. */
export interface KeyBinding {
  userId: string;
  revision: string;
}

// The Sites Worker's additional data, so its rows and these share one format.
const additionalData = ({ userId, revision }: KeyBinding) => Buffer.from(JSON.stringify([userId, revision]));

export function requireSecret(secret: Uint8Array): void {
  if (secret.length !== secretLength) throw new AppError('internal', 'The key encryption secret must be 32 bytes');
}

export function sealKey(secret: Uint8Array, apiKey: string, binding: KeyBinding): SealedKey {
  requireSecret(secret);
  const iv = randomBytes(ivLength);
  const cipher = createCipheriv(algorithm, secret, iv, { authTagLength: tagLength });
  cipher.setAAD(additionalData(binding));
  const ciphertext = Buffer.concat([cipher.update(apiKey, 'utf8'), cipher.final(), cipher.getAuthTag()]);
  return { ciphertext: ciphertext.toString('base64'), iv: iv.toString('base64') };
}

/**
 * Decrypts and authenticates a sealed key. Any mismatch, whether of secret, user, revision,
 * IV, ciphertext or tag, fails with the same internal error, which carries no key material.
 */
export function openKey(secret: Uint8Array, sealed: SealedKey, binding: KeyBinding): string {
  requireSecret(secret);
  const iv = Buffer.from(sealed.iv, 'base64');
  const data = Buffer.from(sealed.ciphertext, 'base64');
  try {
    if (iv.length !== ivLength || data.length < tagLength) throw new Error('malformed');
    const decipher = createDecipheriv(algorithm, secret, iv, { authTagLength: tagLength });
    decipher.setAAD(additionalData(binding));
    decipher.setAuthTag(data.subarray(-tagLength));
    return Buffer.concat([decipher.update(data.subarray(0, -tagLength)), decipher.final()]).toString('utf8');
  } catch {
    // The cause is dropped on purpose: nothing about the failure is safe or useful to log.
    throw new AppError('internal', 'A stored OpenRouter key could not be decrypted');
  }
}
