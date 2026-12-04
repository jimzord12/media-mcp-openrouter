import type { AddressInfo } from 'node:net';
import { serve } from '@hono/node-server';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { closeHttpServer } from '../../src/shutdown.ts';
import { MAX_UPLOAD_IMAGE_BYTES } from '../../src/uploads/image.ts';
import { createFakeUploadObjectStore } from '../../src/uploads/objects.ts';
import { createUploadService } from '../../src/uploads/service.ts';
import { createUserService } from '../../src/users/service.ts';
import { adminToken, buildTestApp, type TestApp } from '../support/app.ts';
import type { CapturedLog } from '../support/log.ts';
import { connectClient } from '../support/mcp.ts';
import { createTestDatabase } from './helpers.ts';

describe('shared mobile uploads over HTTP and MCP', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let server: ReturnType<typeof serve>;
  let app: TestApp;
  let log: CapturedLog;
  let users: ReturnType<typeof createUserService>;
  let objects: ReturnType<typeof createFakeUploadObjectStore>;
  let origin: string;
  let png: Uint8Array<ArrayBuffer>;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    users = createUserService(database.handle.db);
    objects = createFakeUploadObjectStore();
    const uploads = createUploadService(database.handle.db, objects);
    png = Uint8Array.from(
      await sharp({ create: { width: 4, height: 3, channels: 3, background: '#486adc' } })
        .png()
        .toBuffer(),
    );
    const address = await new Promise<AddressInfo>((resolve) => {
      server = serve({ fetch: (request) => app.fetch(request), hostname: '127.0.0.1', port: 0 }, resolve);
    });
    origin = `http://127.0.0.1:${address.port}`;
    ({ app, log } = buildTestApp({
      users,
      uploads,
      config: { mediaProvider: 'fake', adminBearerToken: adminToken, publicOrigin: origin },
    }));
  });

  afterAll(async () => {
    if (server) await closeHttpServer(server);
    if (app) await app.closeMcp();
    await database?.drop();
  });

  const mcp = () => new URL('/mcp', origin);

  async function issue(token: string) {
    const { client } = await connectClient(mcp(), token, 'legacy', { 'x-forwarded-host': 'untrusted.invalid' });
    try {
      const result = await client.callTool({ name: 'create_upload_link', arguments: {} });
      expect(result.isError).toBeFalsy();
      expect(result.structuredContent).toMatchObject({
        upload_url: expect.any(String),
        expires_at: expect.any(String),
        instructions: expect.stringMatching(/one link per image/i),
      });
      const { upload_url, expires_at } = result.structuredContent as { upload_url: string; expires_at: string };
      const url = new URL(upload_url);
      expect(url.origin).toBe(origin);
      expect(url.pathname).toBe('/uploads/open');
      expect(url.search).toBe('');
      const grant = new URLSearchParams(url.hash.slice(1)).get('grant') ?? '';
      expect(grant.startsWith('mmug_')).toBe(true);
      expect(Date.parse(expires_at)).toBeGreaterThan(Date.now());
      return { url, grant };
    } finally {
      await client.close();
    }
  }

  const post = (
    url: URL,
    grant: string,
    role = 'first_frame',
    headers: Record<string, string> = {},
    body: RequestInit['body'] = png,
  ) =>
    fetch(url, {
      method: 'POST',
      headers: { origin, 'content-type': 'image/png', 'x-upload-grant': grant, 'x-upload-role': role, ...headers },
      body,
    });

  it('prefetches a private link without consuming it, uploads once, and inspects metadata only for its owner', async () => {
    const owner = await users.create('Upload owner');
    const stranger = await users.create('Second upload account');
    const { url, grant } = await issue(owner.token);

    for (const method of ['HEAD', 'GET', 'GET']) {
      const page = await fetch(url, { method });
      expect(page.status).toBe(200);
      expect(page.headers.get('cache-control')).toContain('no-store');
      expect(page.headers.get('referrer-policy')).toBe('no-referrer');
      expect(page.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
      if (method === 'HEAD') continue;
      const html = await page.text();
      expect(html).toContain('type="file"');
      expect(html).toContain('first_frame');
      expect(html).toContain('last_frame');
      expect(html).toContain('reference');
      expect(html.includes(grant)).toBe(false);
    }

    const upload = await post(url, grant);
    expect(upload.status).toBe(201);
    expect(upload.headers.get('cache-control')).toContain('no-store');
    const receipt = (await upload.json()) as { reference: string };
    expect(receipt).toEqual({ reference: expect.stringMatching(/^mmup_/) });
    const repeated = await post(url, grant, 'last_frame');
    expect(repeated.status).toBe(404);
    await repeated.body?.cancel();

    const ownSession = await connectClient(mcp(), owner.token, 'auto');
    const foreignSession = await connectClient(mcp(), stranger.token, 'legacy');
    try {
      const inspect = (session: typeof ownSession, reference: string) =>
        session.client.callTool({ name: 'inspect_upload', arguments: { reference } });
      const result = await inspect(ownSession, receipt.reference);
      expect(result.structuredContent).toEqual({
        reference: receipt.reference,
        role: 'first_frame',
        content_type: 'image/png',
        byte_length: png.byteLength,
        width: 4,
        height: 3,
      });
      const foreign = await inspect(foreignSession, receipt.reference);
      const unknown = await inspect(ownSession, 'mmup_00000000-0000-4000-8000-000000000000');
      const unsafe = await inspect(ownSession, `${origin}/healthz`);
      for (const result of [foreign, unknown, unsafe]) {
        expect(result).toMatchObject({
          isError: true,
          content: [{ type: 'text', text: 'Upload reference is unavailable' }],
        });
      }
    } finally {
      await ownSession.client.close();
      await foreignSession.client.close();
    }

    const object = await fetch(new URL(`/uploads/${receipt.reference}`, origin));
    expect(object.status).toBe(404);
    await object.body?.cancel();
    const logs = log.text();
    expect(logs).toContain('/uploads/open');
    expect(logs.includes(grant)).toBe(false);
    expect(logs.includes(owner.token)).toBe(false);
    expect(logs.includes(stranger.token)).toBe(false);
  });

  it.each([
    ['jpeg', 'image/jpeg', 'last_frame'],
    ['webp', 'image/webp', 'reference'],
  ] as const)('reports an uploaded %s with its selected role through MCP', async (format, contentType, role) => {
    const owner = await users.create(`Upload ${format}`);
    const { url, grant } = await issue(owner.token);
    const bytes = Uint8Array.from(
      await sharp({ create: { width: 5, height: 6, channels: 3, background: '#a94b63' } })
        .toFormat(format)
        .toBuffer(),
    );
    const upload = await post(url, grant, role, { 'content-type': contentType }, bytes);
    expect(upload.status).toBe(201);
    const { reference } = (await upload.json()) as { reference: string };
    const { client } = await connectClient(mcp(), owner.token, 'legacy');
    try {
      const result = await client.callTool({ name: 'inspect_upload', arguments: { reference } });
      expect(result.structuredContent).toEqual({
        reference,
        role,
        content_type: contentType,
        byte_length: bytes.byteLength,
        width: 5,
        height: 6,
      });
    } finally {
      await client.close();
    }
  });

  it('rejects cross-origin preflight, foreign origin, bad role, invalid content, unsafe URL bodies and oversize images before a valid retry', async () => {
    const owner = await users.create('Upload with retries');
    const { url, grant } = await issue(owner.token);
    const preflight = await fetch(url, {
      method: 'OPTIONS',
      headers: {
        origin: 'https://foreign.invalid',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'x-upload-grant',
      },
    });
    expect(preflight.headers.get('access-control-allow-origin')).toBeNull();
    await preflight.body?.cancel();

    const foreign = await post(url, grant, 'reference', { origin: 'https://foreign.invalid' });
    expect(foreign.status).toBe(403);
    await foreign.body?.cancel();
    const badRole = await post(url, grant, 'unrecognized');
    expect(badRole.status).toBe(400);
    await badRole.body?.cancel();
    const urlBody = await post(url, grant, 'reference', { 'content-type': 'text/uri-list' }, `${origin}/healthz`);
    expect(urlBody.status).toBe(400);
    await urlBody.body?.cancel();
    const invalidImage = await post(url, grant, 'reference', {}, `${origin}/healthz`);
    expect(invalidImage.status).toBe(400);
    await invalidImage.body?.cancel();
    const empty = await post(url, grant, 'reference', {}, null);
    expect(empty.status).toBe(400);
    await empty.body?.cancel();
    const oversized = await post(url, grant, 'reference', {}, new Uint8Array(MAX_UPLOAD_IMAGE_BYTES + 1));
    expect(oversized.status).toBe(413);
    await oversized.body?.cancel();
    const valid = await post(url, grant, 'reference');
    expect(valid.status).toBe(201);
    await valid.body?.cancel();
    expect(log.text()).not.toContain('"path":"/healthz"');
  });

  it('invalidates an already issued link when its issuing token is rotated', async () => {
    const owner = await users.create('Upload with rotation');
    const { url, grant } = await issue(owner.token);
    await users.rotateToken(owner.user.id);
    const retired = await post(url, grant, 'last_frame');
    expect(retired.status).toBe(404);
    await retired.body?.cancel();
  });

  it('keeps storage error details and credentials out of the response and logs', async () => {
    const owner = await users.create('Storage failure');
    const { url, grant } = await issue(owner.token);
    const storageDetail = 'synthetic private storage request details';
    const put = vi.spyOn(objects, 'put').mockRejectedValueOnce(new Error(storageDetail));
    try {
      const failed = await post(url, grant);
      expect(failed.status).toBe(503);
      expect(failed.headers.get('cache-control')).toContain('no-store');
      expect(await failed.json()).toEqual({
        error: { code: 'not_ready', message: 'Upload storage is unavailable' },
      });

      const retry = await post(url, grant);
      expect(retry.status).toBe(404);
      await retry.body?.cancel();
      const logs = log.text();
      expect(logs).toContain('request failed');
      for (const privateValue of [storageDetail, grant, owner.token]) {
        expect(logs.includes(privateValue)).toBe(false);
      }
    } finally {
      put.mockRestore();
    }
  });
});
