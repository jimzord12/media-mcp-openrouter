import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/errors.ts';
import { openKey, type SealedKey, sealKey } from '../../src/openrouter/key-crypto.ts';

const apiKey = `sk-or-v1-${'q'.repeat(64)}`;
const binding = { userId: '6f1c2f0e-9a53-4b0b-8d0e-0c7a5b1e2d3f', revision: '0b7e4f9e-2a43-4f6c-9a51-3c2d1e0f9a8b' };

/** Flips one bit of a base64 field at the given byte. */
function flip(value: string, index: number): string {
  const bytes = Buffer.from(value, 'base64');
  const at = index < 0 ? bytes.length + index : index;
  bytes.writeUInt8(bytes.readUInt8(at) ^ 0x01, at);
  return bytes.toString('base64');
}

/** Asserts that opening fails closed: an internal, unexposed error that carries no key material. */
function expectRefused(attempt: () => unknown, secret: Buffer): void {
  let failure: unknown;
  try {
    attempt();
  } catch (error) {
    failure = error;
  }
  expect(failure).toBeInstanceOf(AppError);
  const error = failure as AppError;
  expect(error).toMatchObject({ code: 'internal', expose: false });
  expect(error.cause).toBeUndefined();
  const text = `${error.message} ${error.stack} ${JSON.stringify(error)}`;
  expect(text).not.toContain(apiKey);
  expect(text).not.toContain(secret.toString('base64'));
}

describe('sealKey and openKey', () => {
  it('round-trips a key under the same secret, user and revision', () => {
    const secret = randomBytes(32);
    expect(openKey(secret, sealKey(secret, apiKey, binding), binding)).toBe(apiKey);
  });

  it('stores a 12-byte IV and the ciphertext followed by a 16-byte tag, without the plaintext', () => {
    const secret = randomBytes(32);
    const sealed = sealKey(secret, apiKey, binding);
    const ciphertext = Buffer.from(sealed.ciphertext, 'base64');
    expect(Buffer.from(sealed.iv, 'base64')).toHaveLength(12);
    expect(ciphertext).toHaveLength(Buffer.byteLength(apiKey) + 16);
    expect(ciphertext.includes(Buffer.from(apiKey))).toBe(false);
    expect(ciphertext.includes(Buffer.from(apiKey.slice(-12)))).toBe(false);
    expect(JSON.stringify(sealed)).not.toContain(apiKey.slice(-12));
  });

  it('uses a fresh IV for every encryption', () => {
    const secret = randomBytes(32);
    const first = sealKey(secret, apiKey, binding);
    const second = sealKey(secret, apiKey, binding);
    expect(first.iv).not.toBe(second.iv);
    expect(first.ciphertext).not.toBe(second.ciphertext);
  });

  it.each<[string, (sealed: SealedKey) => SealedKey, typeof binding | undefined]>([
    ['another user', (sealed) => sealed, { ...binding, userId: 'a3d1c0b2-7e4f-4a5b-8c6d-9e0f1a2b3c4d' }],
    ['another revision', (sealed) => sealed, { ...binding, revision: 'c4b3a2d1-0f9e-4d8c-8b7a-6f5e4d3c2b1a' }],
    ['the initial revision', (sealed) => sealed, { ...binding, revision: 'initial' }],
    ['a tampered ciphertext', (sealed) => ({ ...sealed, ciphertext: flip(sealed.ciphertext, 0) }), undefined],
    ['a tampered tag', (sealed) => ({ ...sealed, ciphertext: flip(sealed.ciphertext, -1) }), undefined],
    ['a tampered IV', (sealed) => ({ ...sealed, iv: flip(sealed.iv, 0) }), undefined],
    [
      'a truncated tag',
      (sealed) => ({
        ...sealed,
        ciphertext: Buffer.from(sealed.ciphertext, 'base64').subarray(0, -4).toString('base64'),
      }),
      undefined,
    ],
    [
      'a short IV',
      (sealed) => ({ ...sealed, iv: Buffer.from(sealed.iv, 'base64').subarray(0, 8).toString('base64') }),
      undefined,
    ],
    ['an empty ciphertext', (sealed) => ({ ...sealed, ciphertext: '' }), undefined],
  ])('refuses to open with %s', (_name, tamper, otherBinding) => {
    const secret = randomBytes(32);
    const sealed = tamper(sealKey(secret, apiKey, binding));
    expectRefused(() => openKey(secret, sealed, otherBinding ?? binding), secret);
  });

  it('refuses to open with another secret', () => {
    const secret = randomBytes(32);
    const sealed = sealKey(secret, apiKey, binding);
    expectRefused(() => openKey(randomBytes(32), sealed, binding), secret);
  });

  it.each([16, 31, 33])('refuses a %i-byte secret', (length) => {
    const secret = randomBytes(length);
    expect(() => sealKey(secret, apiKey, binding)).toThrow(AppError);
    expect(() => openKey(secret, { ciphertext: 'AAAA', iv: 'AAAA' }, binding)).toThrow(AppError);
  });
});
