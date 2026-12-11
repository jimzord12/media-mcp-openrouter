import { createHash, randomBytes } from 'node:crypto';
import type { Client } from '@modelcontextprotocol/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import { createService } from '../../src/service.ts';
import type { UserSummary } from '../../src/users/service.ts';
import { createPlaybackSigner } from '../../src/videos/playback-links.ts';
import { captureLog } from '../support/log.ts';
import { connectClient } from '../support/mcp.ts';
import { createTestDatabase } from './helpers.ts';

// Three different synthetic secrets, so a signer keyed with the wrong one shows.
const adminToken = randomBytes(32).toString('base64url');
const encryptionSecret = randomBytes(32).toString('base64');
const playbackSecret = randomBytes(32).toString('base64url');
const config = loadConfig({
  NODE_ENV: 'test',
  ADMIN_BEARER_TOKEN: adminToken,
  DATABASE_URL: 'postgres://media:placeholder@localhost:5432/media',
  OPENROUTER_KEY_ENCRYPTION_SECRET: encryptionSecret,
  PLAYBACK_SIGNING_SECRET: playbackSecret,
  PUBLIC_ORIGIN: 'https://media.example.test',
});

const fixtureSha256 = '93bec4779fba6a3de87511980633d8bc5b7b1941ce08b5cf70de70471cd1c97e';

describe('the service main.ts starts', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let service: Awaited<ReturnType<typeof createService>>;
  let client: Client | undefined;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    service = await createService(config, { logger: captureLog().logger, database: database.handle });
  });
  afterAll(async () => {
    await client?.close();
    await service?.app.closeMcp();
    await database?.drop();
  });

  it('signs playback links with PLAYBACK_SIGNING_SECRET and nothing else', async () => {
    const created = await service.app.request('/admin/users', {
      method: 'POST',
      headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ label: 'Synthetic' }),
    });
    expect(created.status).toBe(201);
    const { user, token } = (await created.json()) as { user: UserSummary; token: string };

    ({ client } = await connectClient(service.app, token, 'auto'));
    const result = await client.callTool({
      name: 'mobile_fixture',
      arguments: { action: 'submit', request_id: 'wiring_1', prompt: 'synthetic prompt' },
    });
    expect(result.isError).toBeFalsy();
    const url = new URL((result.structuredContent as { playback_url: string }).playback_url);
    const link = {
      requestId: 'wiring_1',
      userId: user.id,
      exp: Number(url.searchParams.get('exp')),
      sig: url.searchParams.get('sig') ?? '',
    };

    const now = new Date();
    expect(createPlaybackSigner(playbackSecret).accepts(link, now)).toBe(true);
    expect(createPlaybackSigner(adminToken).accepts(link, now)).toBe(false);
    expect(createPlaybackSigner(encryptionSecret).accepts(link, now)).toBe(false);

    const played = await service.app.request(`${url.pathname}${url.search}`);
    expect(played.status).toBe(200);
    const body = Buffer.from(await played.arrayBuffer());
    expect(createHash('sha256').update(body).digest('hex')).toBe(fixtureSha256);
  });
});
