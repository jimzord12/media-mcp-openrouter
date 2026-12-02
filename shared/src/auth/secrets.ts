import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const tokenPrefix = 'mmcp_';
const tokenPattern = /^mmcp_[A-Za-z0-9_-]{43}$/;

export interface IssuedSecret {
  /** Handed out once and never stored. */
  secret: string;
  /** The stored lookup key, from `hashToken`. */
  hash: string;
}

/** An opaque secret carrying 256 bits from the system CSPRNG, behind a prefix that names its kind. */
export function issueSecret(prefix: string): IssuedSecret {
  const secret = prefix + randomBytes(32).toString('base64url');
  return { secret, hash: hashToken(secret) };
}

export interface IssuedToken {
  /** Shown to the admin once and never stored. */
  token: string;
  hash: string;
  hint: string;
}

/** A user access token. */
export function issueToken(): IssuedToken {
  const { secret: token, hash } = issueSecret(tokenPrefix);
  return { token, hash, hint: token.slice(-4) };
}

/** Tokens are high-entropy random values, so an unsalted SHA-256 is a sufficient lookup key. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function isWellFormedToken(value: string): boolean {
  return tokenPattern.test(value);
}

/** Compares two secrets without leaking where they differ or how long they are. */
export function secretsMatch(supplied: string, expected: string): boolean {
  const left = createHash('sha256').update(supplied).digest();
  const right = createHash('sha256').update(expected).digest();
  return timingSafeEqual(left, right);
}
