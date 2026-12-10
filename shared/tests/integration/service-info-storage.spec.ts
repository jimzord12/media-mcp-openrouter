import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { hashToken } from '../../src/auth/secrets.ts';
import { type Config, loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import { createService } from '../../src/service.ts';
import { type ValidatedUploadImage, validateUploadImage } from '../../src/uploads/image.ts';
import { createFakeUploadObjectStore, type UploadObjectStore } from '../../src/uploads/objects.ts';
import type { UserSummary } from '../../src/users/service.ts';
import { required, storage } from '../support/config.ts';
import { captureLog } from '../support/log.ts';
import { connectClient } from '../support/mcp.ts';
import { createTestDatabase } from './helpers.ts';

// createService takes an injected upload store, and get_service_info reports the kind of the store
// the service uses (TASK-25.2). Fixture mode outside production; nothing here contacts storage.

const withoutStorage = loadConfig(required);
const withStorage = loadConfig({ ...required, ...storage });
const description =
  'Report the Media MCP service name, version, whether generation runs against the fake provider or OpenRouter, and which upload storage it uses.';

/** Keeps bytes in memory, reports itself as S3, and records each `put`. */
function s3Double() {
  const base = createFakeUploadObjectStore();
  const put = vi.fn((...args: Parameters<UploadObjectStore['put']>) => base.put(...args));
  const store: UploadObjectStore = { ...base, kind: 's3', namespace: `s3:${'d'.repeat(64)}`, put };
  return { store, put };
}

describe('the upload store createService uses', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let image: ValidatedUploadImage;
  const services: Awaited<ReturnType<typeof createService>>[] = [];
  let users = 0;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    const bytes = await sharp({ create: { width: 7, height: 5, channels: 3, background: '#2a6b9c' } })
      .png()
      .toBuffer();
    image = await validateUploadImage(bytes, 'image/png');
  });
  afterAll(async () => {
    for (const service of services) await service.app.closeMcp();
    await database?.drop();
  });

  async function start(config: Config, uploadObjects?: UploadObjectStore) {
    const resources = { logger: captureLog().logger, database: database.handle };
    const service = await createService(config, uploadObjects ? { ...resources, uploadObjects } : resources);
    services.push(service);
    return service;
  }

  /** A user created through the admin API of `service`. */
  async function createUser(service: Awaited<ReturnType<typeof createService>>) {
    const created = await service.app.request('/admin/users', {
      method: 'POST',
      headers: { authorization: `Bearer ${required.ADMIN_BEARER_TOKEN}`, 'content-type': 'application/json' },
      // Labels are unique, and every test here shares one database.
      body: JSON.stringify({ label: `Synthetic storage reader ${++users}` }),
    });
    expect(created.status).toBe(201);
    return (await created.json()) as { user: UserSummary; token: string };
  }

  /** Saves one upload through the service's own upload service and returns the namespace stored for it. */
  async function saveAndReadNamespace(service: Awaited<ReturnType<typeof createService>>) {
    const { user, token } = await createUser(service);
    const { grant } = await service.uploads.issueGrant(user.id, hashToken(token));
    const saved = await service.uploads.saveUpload(grant, 'reference', image);
    const { rows } = await database.handle.pool.query('select storage_namespace from uploads where object_key = $1', [
      `uploads/${saved.reference.slice(5)}`,
    ]);
    expect(rows).toHaveLength(1);
    return rows[0].storage_namespace as unknown;
  }

  /** Calls get_service_info as a fresh user and checks both of its payloads match `expected` exactly. */
  async function expectServiceInfo(service: Awaited<ReturnType<typeof createService>>, expected: object) {
    const { token } = await createUser(service);
    const { client } = await connectClient(service.app, token, 'auto');
    try {
      const info = await client.callTool({ name: 'get_service_info', arguments: {} });
      expect(info.isError).toBeFalsy();
      expect(info.structuredContent).toEqual(expected);
      expect(Object.keys(info.structuredContent ?? {})).toEqual(['name', 'version', 'provider_mode', 'upload_storage']);
      expect(info.content).toEqual([{ type: 'text', text: JSON.stringify(expected) }]);
      const { tools } = await client.listTools();
      expect(tools.find((tool) => tool.name === 'get_service_info')?.description).toBe(description);
    } finally {
      await client.close();
    }
  }

  it('reads and writes uploads through an injected store instead of one built from the config', async () => {
    const { store, put } = s3Double();
    const service = await start(withoutStorage, store);
    expect(await saveAndReadNamespace(service)).toBe(store.namespace);
    expect(put).toHaveBeenCalledOnce();
  });

  it('builds its store from the config when none is injected', async () => {
    const service = await start(withoutStorage);
    expect(await saveAndReadNamespace(service)).toBe('fake');
  });

  it('reports memory storage without storage settings or an injected store', async () => {
    const service = await start(withoutStorage);
    await expectServiceInfo(service, {
      name: 'media-mcp-shared',
      version: '0.1.0',
      provider_mode: 'fake',
      upload_storage: 'memory',
    });
  });

  it('reports s3 storage with the five storage settings', async () => {
    const service = await start(withStorage);
    await expectServiceInfo(service, {
      name: 'media-mcp-shared',
      version: '0.1.0',
      provider_mode: 'fake',
      upload_storage: 's3',
    });
  });

  it('reports the injected store, not the config: s3 without storage settings', async () => {
    const service = await start(withoutStorage, s3Double().store);
    await expectServiceInfo(service, {
      name: 'media-mcp-shared',
      version: '0.1.0',
      provider_mode: 'fake',
      upload_storage: 's3',
    });
  });
});
