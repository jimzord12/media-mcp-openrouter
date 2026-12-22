import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { fakeVideoModels } from '../../src/openrouter/fake.ts';
import { createUserService } from '../../src/users/service.ts';
import {
  rejectionOf,
  seedUpload,
  seedVideoJob,
  videoJobRefusals,
  videoKeyStore,
  videoUploads,
} from '../support/video-jobs.ts';
import {
  countingModelCatalog,
  createToolUser,
  failingModelCatalog,
  generateVideoRefusals,
  holdInspect,
  videoJobRowCount,
} from '../support/video-tool.ts';
import { createTestDatabase } from './helpers.ts';

// The shared helpers of the generate_video specs, checked on their own so a failure in a tool spec is the tool's.

describe('generate_video test support', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  const db = () => database.handle.db;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());

  it('createToolUser gives an active user whose token signs in, with a stored key', async () => {
    const { userId, token } = await createToolUser(db());
    expect(await createUserService(db()).authenticate(token)).toMatchObject({ userId });
    expect(await videoKeyStore(db()).status(userId)).toMatchObject({ configured: true });
  });

  it('createToolUser stores no key when withKey is false', async () => {
    const { userId } = await createToolUser(db(), { withKey: false });
    expect(await videoKeyStore(db()).status(userId)).toMatchObject({ configured: false });
  });

  it("videoJobRowCount counts only the user's own rows", async () => {
    const mine = await createToolUser(db());
    const other = await createToolUser(db());
    await seedVideoJob(db(), { userId: mine.userId, status: 'completed' });
    await seedVideoJob(db(), { userId: mine.userId, status: 'rejected' });
    await seedVideoJob(db(), { userId: other.userId, status: 'completed' });
    expect(await videoJobRowCount(db(), mine.userId)).toBe(2);
    expect(await videoJobRowCount(db(), (await createToolUser(db())).userId)).toBe(0);
  });

  it('countingModelCatalog serves the fake catalog and counts each read', async () => {
    const counting = countingModelCatalog();
    expect(counting.reads()).toBe(0);
    expect(await counting.catalog.models()).toEqual(fakeVideoModels);
    await counting.catalog.models();
    expect(counting.reads()).toBe(2);
  });

  it.each([
    ['before', 'refused, as the read comes after the claim'],
    ['after', 'answered, as the read came before the claim'],
  ] as const)('holdInspect holds %s the read: an upload claimed meanwhile is %s', async (when, _outcome) => {
    const { userId } = await createToolUser(db());
    const uploads = videoUploads(db());
    const upload = await seedUpload(db(), uploads, userId);
    const held = holdInspect(uploads, when);

    const inspected = Promise.allSettled([held.uploads.inspect(userId, upload.reference)]);
    try {
      await held.arrived;
      await uploads.claim(userId, upload.reference, randomUUID());
    } finally {
      held.release();
    }

    const [result] = await inspected;
    if (when === 'before') {
      expect(result).toMatchObject({ status: 'rejected', reason: videoJobRefusals.uploadUnavailable });
    } else {
      expect(result).toEqual({ status: 'fulfilled', value: upload });
    }
  });

  it('failingModelCatalog refuses as unavailable, with the text the tool extends', async () => {
    const failing = failingModelCatalog();
    const failure = await rejectionOf(failing.catalog.models());
    expect(failure).toMatchObject({ code: 'catalog_unavailable', status: 503, expose: true });
    expect(`${(failure as Error).message} Nothing was reserved.`).toBe(generateVideoRefusals.catalogUnavailable);
    expect(failing.log.records()).toContainEqual(
      expect.objectContaining({ msg: 'video model catalog refresh failed' }),
    );
  });
});
