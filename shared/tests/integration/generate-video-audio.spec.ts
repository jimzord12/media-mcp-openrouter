import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import {
  audioNote,
  callGenerateVideo,
  completeTextArgs,
  createToolUser,
  expectToolReply,
  failingModelCatalog,
  newRequestId,
  videoJobRowCount,
  videoToolApp,
} from '../support/video-tool.ts';
import { createTestDatabase } from './helpers.ts';

// The audio warning of generate_video: a job whose audio was not requested, from a model the catalog does not
// show to be silent, says that a silent result is not guaranteed; on a new job and on a retry alike.

describe('generate_video audio warning', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  const db = () => database.handle.db;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());

  it.each([
    ['fixture/frame-video', 'whose catalog flag is true', {}, [audioNote], false],
    ['fixture/first-frame-video', 'whose catalog does not say', {}, [audioNote], false],
    ['fixture/text-video', 'whose catalog flag is false', {}, [], false],
    ['fixture/frame-video', 'with audio requested', { audio: true }, [], true],
  ])(
    'on a new job from %s, %s, warns exactly when audio may be added unasked',
    async (model, _why, change, notes, audio) => {
      const { app } = videoToolApp(db());
      const { token } = await createToolUser(db());

      const reply = expectToolReply(
        await callGenerateVideo(app, token, completeTextArgs(newRequestId(), { model, ...change })),
      );

      expect(reply).toMatchObject({ status: 'submitted', model, settings: { audio } });
      expect(reply.notes).toEqual(notes);
    },
  );

  it('warns again on a retry of a job whose model may add audio', async () => {
    const { app, fake } = videoToolApp(db());
    const { userId, token } = await createToolUser(db());
    const args = completeTextArgs(newRequestId(), { model: 'fixture/frame-video' });

    const first = expectToolReply(await callGenerateVideo(app, token, args));
    const again = expectToolReply(await callGenerateVideo(app, token, args));

    expect(first.notes).toEqual([audioNote]);
    expect(again).toEqual(first);
    expect(await videoJobRowCount(db(), userId)).toBe(1);
    expect(fake.submissions).toHaveLength(1);
  });

  it('returns the job with the warning on a retry while the catalog is unavailable, and logs no tool failure', async () => {
    const { app } = videoToolApp(db());
    const { userId, token } = await createToolUser(db());
    const args = completeTextArgs(newRequestId(), { model: 'fixture/frame-video' });
    const first = expectToolReply(await callGenerateVideo(app, token, args));

    const failing = failingModelCatalog();
    const { app: later, fake, log } = videoToolApp(db(), { modelCatalog: failing.catalog });
    const again = expectToolReply(await callGenerateVideo(later, token, args));

    expect(again).toEqual(first);
    expect(again.notes).toEqual([audioNote]);
    expect(await videoJobRowCount(db(), userId)).toBe(1);
    expect(fake.submissions).toHaveLength(0);
    expect(log.records().filter((record) => record.msg === 'tool failed')).toEqual([]);
  });

  it('warns on a retry when the catalog no longer says the model is silent', async () => {
    const { app } = videoToolApp(db());
    const { token } = await createToolUser(db());
    const args = completeTextArgs(newRequestId());
    expect(expectToolReply(await callGenerateVideo(app, token, args)).notes).toEqual([]);

    const failing = failingModelCatalog();
    const { app: later } = videoToolApp(db(), { modelCatalog: failing.catalog });
    const again = expectToolReply(await callGenerateVideo(later, token, args));

    expect(again.notes).toEqual([audioNote]);
  });
});
