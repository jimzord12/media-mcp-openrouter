import type { MiddlewareHandler } from 'hono';
import { AppError } from '../errors.ts';
import type { UserEnv } from '../http/env.ts';
import type { UserService } from '../users/service.ts';
import { hashToken, secretsMatch } from './secrets.ts';

/**
 * Headers that carry an identity on other deployments, such as the Sites ingress. This
 * service is reached directly from the internet, so a request that asserts one is refused
 * outright. Identity here comes only from a verified access token.
 */
export const callerIdentityHeaders = [
  'oai-authenticated-user-id',
  'oai-sites-authorization',
  'x-authenticated-user-id',
  'x-user-id',
  'x-forwarded-user',
];

export const rejectCallerIdentity: MiddlewareHandler = async (c, next) => {
  if (callerIdentityHeaders.some((name) => c.req.header(name) !== undefined)) {
    throw new AppError('identity_header_rejected', 'Identity headers are not accepted', { status: 400, expose: true });
  }
  await next();
};

const unauthorized = () => new AppError('unauthorized', 'Unauthorized', { status: 401, expose: true });

/** Guards `/admin/*` with the admin bearer token. User tokens are never consulted here. */
export function requireAdmin(adminToken: string): MiddlewareHandler {
  return async (c, next) => {
    // RFC 9110 makes the scheme name case-insensitive.
    const match = /^Bearer ([^\s]+)$/i.exec(c.req.header('authorization') ?? '');
    if (!match?.[1] || !secretsMatch(match[1], adminToken)) throw unauthorized();
    await next();
  };
}

/** Resolves `x-api-key` to an active user. The admin token is never consulted here. */
export function requireUser(users: Pick<UserService, 'authenticate'>): MiddlewareHandler<UserEnv> {
  return async (c, next) => {
    const token = c.req.header('x-api-key');
    if (!token) throw unauthorized();
    const principal = await users.authenticate(token);
    if (!principal) throw unauthorized();
    c.set('principal', principal);
    c.set('mcpTokenHash', hashToken(token));
    await next();
  };
}
