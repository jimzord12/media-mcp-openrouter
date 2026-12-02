import { describe, expect, it } from 'vitest';
import { hashToken, issueSecret, issueToken, isWellFormedToken } from '../../src/auth/secrets.ts';

describe('issueSecret', () => {
  it('prefixes 32 random bytes in base64url and returns their SHA-256 lookup hash', () => {
    const { secret, hash } = issueSecret('test_');
    expect(secret).toMatch(/^test_[A-Za-z0-9_-]{43}$/);
    expect(Buffer.from(secret.slice('test_'.length), 'base64url')).toHaveLength(32);
    expect(hash).toBe(hashToken(secret));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('issues a different secret on every call', () => {
    const first = issueSecret('test_');
    const second = issueSecret('test_');
    expect(first.secret).not.toBe(second.secret);
    expect(first.hash).not.toBe(second.hash);
  });
});

describe('issueToken', () => {
  it('issues a well-formed user token with its hash and a four-character hint', () => {
    const { token, hash, hint } = issueToken();
    expect(isWellFormedToken(token)).toBe(true);
    expect(token.startsWith('mmcp_')).toBe(true);
    expect(hash).toBe(hashToken(token));
    expect(hint).toBe(token.slice(-4));
  });
});
