import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { fakeVideoModels } from '../../src/openrouter/fake.ts';
import { textVideoModel, textVideoPrompt } from '../support/video-jobs.ts';
import {
  callGenerateVideo,
  completeTextArgs,
  createToolUser,
  expectToolRefusal,
  expectToolReply,
  generateVideoRefusals,
  newRequestId,
  nullAspectRatioModel,
  nullResolutionModel,
  optionsMeaning,
  supportingModels,
  videoJobRowCount,
  videoToolApp,
} from '../support/video-tool.ts';
import { createTestDatabase } from './helpers.ts';

// The price confirmation of generate_video: a request without a duration or a resolution gets the model's options
// and reserves nothing; a model whose catalog entry declares no resolutions cannot be confirmed at all.

describe('generate_video price confirmation', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  const db = () => database.handle.db;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());

  const textOptions = {
    status: 'needs_confirmation',
    model: textVideoModel,
    durations: [3, 5],
    resolutions: ['480p', '720p'],
    aspect_ratios: ['16:9', '9:16'],
    meaning: optionsMeaning,
  };

  it.each([
    [
      'no duration',
      { model: textVideoModel, resolution: '720p', aspect_ratio: '16:9' },
      { default_model: false, missing: ['duration'] },
    ],
    [
      'no resolution',
      { model: textVideoModel, duration: 5, aspect_ratio: '16:9' },
      { default_model: false, missing: ['resolution'] },
    ],
    ['neither, and no model', { aspect_ratio: '16:9' }, { default_model: true, missing: ['duration', 'resolution'] }],
  ])('replies to a request with %s with the options, and reserves nothing', async (_name, fields, expected) => {
    const { app, fake } = videoToolApp(db());
    const { userId, token } = await createToolUser(db());
    const requestId = newRequestId();

    const reply = expectToolReply(
      await callGenerateVideo(app, token, { request_id: requestId, prompt: textVideoPrompt, ...fields }),
    );

    expect(reply).toEqual({ request_id: requestId, ...textOptions, ...expected });
    expect(await videoJobRowCount(db(), userId)).toBe(0);
    expect(fake.submissions).toHaveLength(0);
  });

  it('gives null aspect ratios when the catalog lists none for the model', async () => {
    const { app, fake } = videoToolApp(db(), { models: [...fakeVideoModels, nullAspectRatioModel] });
    const { userId, token } = await createToolUser(db());
    const requestId = newRequestId();

    const reply = expectToolReply(
      await callGenerateVideo(app, token, {
        request_id: requestId,
        prompt: textVideoPrompt,
        model: nullAspectRatioModel.id,
        resolution: '1080p',
      }),
    );

    expect(reply).toEqual({
      request_id: requestId,
      status: 'needs_confirmation',
      model: nullAspectRatioModel.id,
      default_model: false,
      missing: ['duration'],
      durations: [6],
      resolutions: ['1080p'],
      aspect_ratios: null,
      meaning: optionsMeaning,
    });
    expect(await videoJobRowCount(db(), userId)).toBe(0);
    expect(fake.submissions).toHaveLength(0);
  });

  it('accepts a complete request under the request ID an options reply was given for', async () => {
    const { app, fake } = videoToolApp(db());
    const { userId, token } = await createToolUser(db());
    const requestId = newRequestId();

    const options = expectToolReply(
      await callGenerateVideo(app, token, completeTextArgs(requestId, { duration: undefined })),
    );
    expect(options.status).toBe('needs_confirmation');

    const accepted = expectToolReply(await callGenerateVideo(app, token, completeTextArgs(requestId)));

    expect(accepted).toMatchObject({ request_id: requestId, status: 'submitted', settings: { duration: 5 } });
    expect(await videoJobRowCount(db(), userId)).toBe(1);
    expect(fake.submissions).toHaveLength(1);
  });

  describe('a model whose catalog entry declares no resolutions', () => {
    const models = [...fakeVideoModels, nullResolutionModel];
    const supporting = supportingModels(['fixture/frame-video', 'fixture/reference-video']);

    it('is refused without a resolution, with no options, listing the models that declare resolutions', async () => {
      const { app, fake } = videoToolApp(db(), { models });
      const { userId, token } = await createToolUser(db());

      const result = await callGenerateVideo(app, token, {
        request_id: newRequestId(),
        prompt: textVideoPrompt,
        model: nullResolutionModel.id,
        duration: 4,
      });

      expectToolRefusal(result, generateVideoRefusals.noResolutions(nullResolutionModel.id, supporting));
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
    });

    it("is refused with a resolution by the resolver's text, then says nothing was reserved", async () => {
      const { app, fake } = videoToolApp(db(), { models });
      const { userId, token } = await createToolUser(db());

      const result = await callGenerateVideo(app, token, {
        request_id: newRequestId(),
        prompt: textVideoPrompt,
        model: nullResolutionModel.id,
        duration: 4,
        resolution: '720p',
      });

      expectToolRefusal(
        result,
        generateVideoRefusals.resolver(
          'The catalog declares no resolutions for fixture/no-resolution-video, so the resolution 720p cannot be confirmed.',
          supporting,
        ),
      );
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
    });
  });
});
