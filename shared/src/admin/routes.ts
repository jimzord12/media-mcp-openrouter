import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import { requireAdmin } from '../auth/middleware.ts';
import { AppError } from '../errors.ts';
import type { AppEnv } from '../http/env.ts';
import { type UserService, userLabelSchema } from '../users/service.ts';

const createUserSchema = z.strictObject({ label: userLabelSchema });
const userIdSchema = z.uuid();

function parseUserId(value: string): string {
  const parsed = userIdSchema.safeParse(value);
  // A malformed ID cannot name a user, so it reads as an unknown one.
  if (!parsed.success) throw new AppError('not_found', 'User not found', { status: 404, expose: true });
  return parsed.data;
}

/** Owner administration. Responses that carry a token show it once and are never cacheable. */
export function createAdminRoutes(users: UserService, adminToken: string) {
  const admin = new Hono<AppEnv>();

  // Registered first so refusals are uncacheable too.
  admin.use(async (c, next) => {
    await next();
    c.header('cache-control', 'no-store');
  });
  admin.use(requireAdmin(adminToken));
  // After the credential check, so an unauthenticated body is never read at all.
  admin.use(
    bodyLimit({
      maxSize: 16 * 1024,
      onError: () => {
        throw new AppError('invalid_request', 'Request body too large', { status: 413, expose: true });
      },
    }),
  );

  admin.get('/users', async (c) => c.json({ users: await users.list() }));

  admin.post('/users', async (c) => {
    const body: unknown = await c.req.json().catch(() => undefined);
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError('invalid_request', 'Expected {"label": "<1-80 letters, digits, spaces or ._@->"}', {
        status: 400,
        expose: true,
      });
    }
    return c.json(await users.create(parsed.data.label), 201);
  });

  admin.post('/users/:id/rotate-token', async (c) => c.json(await users.rotateToken(parseUserId(c.req.param('id')))));

  admin.post('/users/:id/revoke', async (c) => c.json({ user: await users.revoke(parseUserId(c.req.param('id'))) }));

  return admin;
}
