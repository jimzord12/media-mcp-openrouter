import pg from 'pg';

/** The SQLSTATE codes the service tells apart. */
export const pgErrorCodes = {
  uniqueViolation: '23505',
  foreignKeyViolation: '23503',
  checkViolation: '23514',
  notNullViolation: '23502',
} as const;

// The same bound the logger uses to look for a failed query in a cause chain.
const maxChainLinks = 10;

/** The PostgreSQL error code of `error` or of the first cause in its chain that carries one; null when none does. */
export function pgErrorCode(error: unknown): string | null {
  let current: unknown = error;
  for (let link = 0; link < maxChainLinks; link++) {
    if (typeof current !== 'object' || current === null) return null;
    // Only pg's error for a server response carries a SQLSTATE. Other codes, such as an
    // AppError's own code or a socket's ECONNREFUSED, are skipped.
    if (current instanceof pg.DatabaseError && typeof current.code === 'string') return current.code;
    try {
      current = (current as { cause?: unknown }).cause;
    } catch {
      return null;
    }
  }
  return null;
}

/** One link's own string `code` or `constraint`, whatever raised it; null when absent or not a string. Walks no chain. */
export function errorField(value: unknown, field: 'code' | 'constraint'): string | null {
  if (typeof value !== 'object' || value === null) return null;
  try {
    const found: unknown = (value as Record<string, unknown>)[field];
    return typeof found === 'string' ? found : null;
  } catch {
    return null;
  }
}
