import { Hono } from 'hono';
import { AppError } from '../errors.ts';
import type { AppEnv } from '../http/env.ts';
import { readUploadImage, UPLOAD_IMAGE_MIME_TYPES } from './image.ts';
import { uploadPage, uploadPagePolicy } from './page.ts';
import { type UploadService, uploadRoles } from './service.ts';

export function createUploadRoutes(uploads: UploadService, publicOrigin: string) {
  const routes = new Hono<AppEnv>();

  routes.use('/open', async (c, next) => {
    c.header('Cache-Control', 'private, no-store');
    c.header('Referrer-Policy', 'no-referrer');
    await next();
  });

  // The fragment never reaches this GET. Link previews can load the same public HTML safely.
  routes.get('/open', (c) => c.html(uploadPage, 200, { 'Content-Security-Policy': uploadPagePolicy }));

  routes.post('/open', async (c) => {
    if (c.req.header('origin') !== publicOrigin) {
      throw new AppError('invalid_request', 'Open the upload page again and submit from there', {
        status: 403,
        expose: true,
      });
    }
    const grant = c.req.header('x-upload-grant');
    if (!grant || !(await uploads.isGrantEligible(grant))) {
      throw new AppError('not_found', 'Upload link is no longer available', { status: 404, expose: true });
    }
    const role = uploadRoles.find((value) => value === c.req.header('x-upload-role'));
    if (!role) throw new AppError('invalid_request', 'Choose a valid image role', { status: 400, expose: true });
    const contentType = c.req.header('content-type')?.toLowerCase();
    if (!UPLOAD_IMAGE_MIME_TYPES.some((type) => type === contentType)) {
      throw new AppError('invalid_request', 'Upload a PNG, JPEG or WebP image', { status: 400, expose: true });
    }
    const { reference } = await uploads.saveUpload(grant, role, await readUploadImage(c.req.raw));
    return c.json({ reference }, 201);
  });

  return routes;
}
