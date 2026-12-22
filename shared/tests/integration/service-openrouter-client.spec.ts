import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import type { VideoModel } from '../../src/openrouter/catalog.ts';
import type { OpenRouterClient } from '../../src/openrouter/client.ts';
import { createFakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import { createService } from '../../src/service.ts';
import { required } from '../support/config.ts';
import { captureLog } from '../support/log.ts';
import { connectClient } from '../support/mcp.ts';
import { seedUpload, syntheticOpenRouterKey, videoJobRows } from '../support/video-jobs.ts';
import {
  callGenerateVideo,
  completeImageArgs,
  completeTextArgs,
  createToolUser,
  expectToolReply,
  newRequestId,
} from '../support/video-tool.ts';
import { createTestDatabase } from './helpers.ts';

// The OpenRouter client a test gives createService, in place of the one the config selects. The given fetch throws,
// so nothing can reach the network whichever client the service uses.

/** A model that only the given client's catalog lists. */
const givenModel: VideoModel = {
  id: 'fixture/given-client-video',
  name: 'Fixture: Given Client Video',
  inputs: ['text', 'image'],
  frameRoles: ['first_frame'],
  durations: [5],
  resolutions: ['720p'],
  aspectRatios: ['16:9'],
  sizes: null,
  audio: false,
};

describe('createService with a given OpenRouter client', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  const db = () => database.handle.db;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());

  /** A service over the given client, a recording fake with a catalog of its own, and a fetch that throws. */
  async function serviceWithClient(mediaProvider: 'fake' | 'openrouter') {
    const fake = createFakeOpenRouterClient();
    const verifyKey = vi.fn<OpenRouterClient['verifyKey']>((apiKey, now) => fake.verifyKey(apiKey, now));
    const openRouter: OpenRouterClient = { ...fake, listVideoModels: async () => [givenModel], verifyKey };
    const fetch = vi.fn<typeof globalThis.fetch>(() => Promise.reject(new Error('No network call is allowed')));
    const service = await createService(loadConfig({ ...required, MEDIA_PROVIDER: mediaProvider }), {
      logger: captureLog().logger,
      database: database.handle,
      fetch,
      openRouter,
    });
    return { service, fake, verifyKey, fetch };
  }

  it('reads its catalog and submits an image request to it', async () => {
    const { service, fake, fetch } = await serviceWithClient('fake');
    try {
      const { userId, token } = await createToolUser(db());
      const { reference } = await seedUpload(db(), service.uploads, userId, { role: 'first_frame' });

      const reply = expectToolReply(
        await callGenerateVideo(
          service.app,
          token,
          completeImageArgs(newRequestId(), [reference], { model: givenModel.id }),
        ),
      );

      expect(reply).toMatchObject({ status: 'submitted', model: givenModel.id, settings: { mode: 'image' } });
      expect(fake.submissions).toHaveLength(1);
      expect(fake.submissions[0]).toMatchObject({ model: givenModel.id, images: [{ role: 'first_frame' }] });
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      await service.app.closeMcp();
    }
  });

  it('checks a stored key through it', async () => {
    const { service, verifyKey, fetch } = await serviceWithClient('fake');
    try {
      const { token } = await createToolUser(db());
      const { client } = await connectClient(service.app, token, 'auto');
      const result = await client.callTool({ name: 'get_openrouter_key_status', arguments: {} });
      await client.close();

      expect(expectToolReply(result)).toMatchObject({ status: 'connected', provider: 'fake' });
      expect(verifyKey).toHaveBeenCalledExactlyOnceWith(syntheticOpenRouterKey, expect.any(Date));
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      await service.app.closeMcp();
    }
  });

  it('leaves the provider to the config', async () => {
    const { service, fake, fetch } = await serviceWithClient('openrouter');
    try {
      const { userId, token } = await createToolUser(db());

      const reply = expectToolReply(
        await callGenerateVideo(service.app, token, completeTextArgs(newRequestId(), { model: givenModel.id })),
      );

      expect(reply).toMatchObject({ status: 'submitted', model: givenModel.id });
      expect(await videoJobRows(db(), userId)).toMatchObject([{ provider: 'openrouter', status: 'submitted' }]);
      expect(fake.submissions).toHaveLength(1);
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      await service.app.closeMcp();
    }
  });
});
