import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { runMigrations } from '../../src/db/client.ts';
import type { VideoJob } from '../../src/db/schema.ts';
import { fakeVideoModels } from '../../src/openrouter/fake.ts';
import { createService } from '../../src/service.ts';
import { videoRequestFingerprint } from '../../src/videos/fingerprint.ts';
import { videoJobReply } from '../../src/videos/video-job-reply.ts';
import { required } from '../support/config.ts';
import { captureLog } from '../support/log.ts';
import { connectClient } from '../support/mcp.ts';
import {
  seedVideoJob,
  syntheticOpenRouterKey,
  textVideoModel,
  textVideoPrompt,
  videoJobRows,
} from '../support/video-jobs.ts';
import {
  aspectRatioNote,
  audioNote,
  callGenerateVideo,
  completeTextArgs,
  countingModelCatalog,
  createToolUser,
  expectToolRefusal,
  expectToolReply,
  failingModelCatalog,
  fixtureSubmittedMeaning,
  generateVideoRefusals,
  newRequestId,
  openrouterSubmittedMeaning,
  supportingModels,
  videoJobRowCount,
  videoToolApp,
} from '../support/video-tool.ts';
import { createTestDatabase } from './helpers.ts';

// The generate_video tool through MCP, on a real video job service over PostgreSQL and the fake provider: its
// listing, an accepted text request, an identical retry, and every refusal before any reservation.

const toolNames = [
  'get_service_info',
  'get_account',
  'mobile_fixture',
  'get_openrouter_key_status',
  'set_openrouter_key',
  'replace_openrouter_key',
  'clear_openrouter_key',
  'create_upload_link',
  'inspect_upload',
  'generate_video',
  'list_video_models',
];

// The meaning of a fake job still reserved.
const fixtureReservedMeaning =
  'The request may or may not have reached the provider. It will not be sent again, and it holds a generation slot.' +
  ' This fixture job ends as rejected (interrupted) 60 seconds after it was reserved.';

describe('generate_video tool', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  const db = () => database.handle.db;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());

  describe('listing', () => {
    it('is listed tenth, with a strict eight-field input schema, its title, annotations and description', async () => {
      const { app } = videoToolApp(db());
      const { token } = await createToolUser(db());
      const { client } = await connectClient(app, token, 'auto');
      const { tools } = await client.listTools();
      await client.close();

      expect(tools.map((tool) => tool.name)).toEqual(toolNames);
      const tool = tools[9];
      expect(tool?.name).toBe('generate_video');
      const schema = tool?.inputSchema as Record<string, unknown>;
      expect(Object.keys(schema.properties as object).sort()).toEqual(
        ['aspect_ratio', 'audio', 'duration', 'images', 'model', 'prompt', 'request_id', 'resolution'].sort(),
      );
      expect((schema.properties as Record<string, unknown>).images).toEqual({
        type: 'array',
        maxItems: 18,
        items: { type: 'string', maxLength: 512 },
      });
      expect(schema.required).toEqual(['request_id', 'prompt']);
      expect(schema.additionalProperties).toBe(false);
      expect(JSON.stringify(schema)).not.toContain('anyOf');
      expect(tool?.title).toBe('Generate a video');
      expect(tool?.annotations).toEqual({
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      });
      for (const part of [
        'request ID',
        'new request ID',
        '5 seconds',
        'no video',
        'no credits',
        "spends the user's credits",
        'cannot be retrieved yet',
        'reserved nothing',
        'up to 18 images',
        'upload references',
        'create_upload_link',
        'first frame, last frame or reference',
        'same order',
        'one job only',
      ]) {
        expect(tool?.description).toContain(part);
      }
    });
  });

  describe('a complete text request', () => {
    it('is accepted as a fixture job, replied with the job, stored once and submitted once', async () => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());
      const requestId = newRequestId();

      const reply = expectToolReply(await callGenerateVideo(app, token, completeTextArgs(requestId)));

      const rows = await videoJobRows(db(), userId);
      expect(rows).toHaveLength(1);
      const [row] = rows as [VideoJob];
      expect(reply).toEqual({ ...videoJobReply(row, { usedDefaultModel: false, audioWarning: false }) });
      expect(reply).toEqual({
        request_id: requestId,
        status: 'submitted',
        provider: 'fake',
        model: textVideoModel,
        default_model: false,
        settings: { mode: 'text', duration: 5, resolution: '720p', aspect_ratio: '16:9', audio: false },
        created_at: row.createdAt.toISOString(),
        meaning: fixtureSubmittedMeaning,
        notes: [],
      });
      // The input as given, with no field added: no audio key, nothing defaulted.
      expect(row.fingerprint).toBe(
        videoRequestFingerprint({
          prompt: textVideoPrompt,
          model: textVideoModel,
          duration: 5,
          resolution: '720p',
          aspectRatio: '16:9',
        }),
      );
      expect(row).toMatchObject({ requestId, prompt: textVideoPrompt, model: textVideoModel, status: 'submitted' });
      expect(row.settings).toEqual({
        mode: 'text',
        frameImages: [],
        referenceImages: 0,
        duration: 5,
        resolution: '720p',
        aspectRatio: '16:9',
        generateAudio: false,
      });
      expect(fake.submissions).toEqual([
        {
          apiKey: syntheticOpenRouterKey,
          model: textVideoModel,
          prompt: textVideoPrompt,
          settings: { duration: 5, resolution: '720p', aspectRatio: '16:9', generateAudio: false },
          images: [],
        },
      ]);
    });

    it('without a model or an aspect ratio uses the default model and lets the provider choose the ratio', async () => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());
      const requestId = newRequestId();

      const reply = expectToolReply(
        await callGenerateVideo(app, token, {
          request_id: requestId,
          prompt: textVideoPrompt,
          duration: 5,
          resolution: '720p',
        }),
      );

      expect(reply).toMatchObject({
        request_id: requestId,
        status: 'submitted',
        model: textVideoModel,
        default_model: true,
        settings: { mode: 'text', duration: 5, resolution: '720p', audio: false },
        notes: [aspectRatioNote],
      });
      expect(reply.settings).not.toHaveProperty('aspect_ratio');
      const [row] = (await videoJobRows(db(), userId)) as [VideoJob];
      expect(row.fingerprint).toBe(
        videoRequestFingerprint({ prompt: textVideoPrompt, duration: 5, resolution: '720p' }),
      );
      expect(row.settings).not.toHaveProperty('aspectRatio');
      expect(fake.submissions).toHaveLength(1);
      expect(fake.submissions[0]?.settings).toEqual({ duration: 5, resolution: '720p', generateAudio: false });
    });

    it('stores a resolution in the catalog spelling and fingerprints it as given', async () => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());
      const requestId = newRequestId();
      const args = completeTextArgs(requestId, { resolution: '720P' });

      const first = expectToolReply(await callGenerateVideo(app, token, args));
      expect(first).toMatchObject({ status: 'submitted', settings: { resolution: '720p' } });
      const [row] = (await videoJobRows(db(), userId)) as [VideoJob];
      expect((row.settings as { resolution: string }).resolution).toBe('720p');
      expect(row.fingerprint).toBe(
        videoRequestFingerprint({
          prompt: textVideoPrompt,
          model: textVideoModel,
          duration: 5,
          resolution: '720P',
          aspectRatio: '16:9',
        }),
      );
      expect(fake.submissions[0]?.settings.resolution).toBe('720p');

      const again = expectToolReply(await callGenerateVideo(app, token, args));
      expect(again).toEqual(first);
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(fake.submissions).toHaveLength(1);
    });

    it('passes the audio field into the fingerprint and the settings when it is given', async () => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());
      const requestId = newRequestId();

      expectToolReply(await callGenerateVideo(app, token, completeTextArgs(requestId, { audio: false })));

      const [row] = (await videoJobRows(db(), userId)) as [VideoJob];
      expect(row.fingerprint).toBe(
        videoRequestFingerprint({
          prompt: textVideoPrompt,
          model: textVideoModel,
          duration: 5,
          resolution: '720p',
          aspectRatio: '16:9',
          audio: false,
        }),
      );
      expect(fake.submissions[0]?.settings.generateAudio).toBe(false);
    });

    it('keeps the prompt exactly as given, untrimmed', async () => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());
      const prompt = `  ${textVideoPrompt}  `;

      expectToolReply(await callGenerateVideo(app, token, completeTextArgs(newRequestId(), { prompt })));

      const [row] = (await videoJobRows(db(), userId)) as [VideoJob];
      expect(row.prompt).toBe(prompt);
      expect(fake.submissions[0]?.prompt).toBe(prompt);
    });
  });

  describe('a retry under the same request ID', () => {
    it('returns the same job, with default_model recomputed, and neither stores nor submits again', async () => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());
      const args = { request_id: newRequestId(), prompt: textVideoPrompt, duration: 5, resolution: '720p' };

      const first = expectToolReply(await callGenerateVideo(app, token, args));
      const again = expectToolReply(await callGenerateVideo(app, token, args));

      expect(again).toEqual(first);
      expect(again).toMatchObject({ request_id: args.request_id, created_at: first.created_at, default_model: true });
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(fake.submissions).toHaveLength(1);
    });

    it('answers two concurrent identical calls with one job, each as it stood, stored and submitted once', async () => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());
      const args = completeTextArgs(newRequestId());

      const results = await Promise.all([callGenerateVideo(app, token, args), callGenerateVideo(app, token, args)]);
      const replies = results.map((result) => expectToolReply(result));

      // Either call may find the job while it is still reserved, before the other's submission: which one does is
      // not fixed, so only what holds for both is asserted.
      const [first, second] = replies as [Record<string, unknown>, Record<string, unknown>];
      for (const key of ['request_id', 'created_at', 'model', 'default_model', 'settings']) {
        expect(second[key]).toEqual(first[key]);
      }
      expect(first.request_id).toBe(args.request_id);
      for (const reply of replies) {
        expect(['submitted', 'reserved']).toContain(reply.status);
        expect(reply.meaning).toBe(reply.status === 'submitted' ? fixtureSubmittedMeaning : fixtureReservedMeaning);
      }
      expect(replies.map((reply) => reply.status)).toContain('submitted');
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(fake.submissions).toHaveLength(1);
    });

    it('returns an existing job without resolving it again, even when the catalog no longer lists its model', async () => {
      const { app } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());
      const args = completeTextArgs(newRequestId());
      const first = expectToolReply(await callGenerateVideo(app, token, args));
      expect(first.notes).toEqual([]);

      const withoutModel = fakeVideoModels.filter((model) => model.id !== textVideoModel);
      const { app: later, fake } = videoToolApp(db(), { models: withoutModel });
      const again = expectToolReply(await callGenerateVideo(later, token, args));

      // No catalog entry for the job's model: its audio flag is unknown, so the reply warns.
      expect(again).toEqual({ ...first, notes: [audioNote] });
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(fake.submissions).toHaveLength(0);
    });
  });

  describe('in openrouter mode', () => {
    it('accepts a complete text request as an openrouter job, stored once and submitted once', async () => {
      const { app, fake } = videoToolApp(db(), { mediaProvider: 'openrouter' });
      const { userId, token } = await createToolUser(db());
      const requestId = newRequestId();

      const reply = expectToolReply(await callGenerateVideo(app, token, completeTextArgs(requestId)));

      expect(reply).toMatchObject({
        request_id: requestId,
        status: 'submitted',
        provider: 'openrouter',
        meaning: openrouterSubmittedMeaning,
      });
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(fake.submissions).toHaveLength(1);
    });

    it('returns the job that has the same request ID and inputs, and submits nothing', async () => {
      const { app, fake } = videoToolApp(db(), { mediaProvider: 'openrouter' });
      const { userId, token } = await createToolUser(db());
      const requestId = newRequestId();
      const seeded = await seedVideoJob(db(), {
        userId,
        requestId,
        provider: 'openrouter',
        status: 'submitted',
        fingerprint: videoRequestFingerprint({
          prompt: textVideoPrompt,
          model: textVideoModel,
          duration: 5,
          resolution: '720p',
          aspectRatio: '16:9',
        }),
      });

      const reply = expectToolReply(await callGenerateVideo(app, token, completeTextArgs(requestId)));

      expect(reply).toEqual({ ...videoJobReply(seeded, { usedDefaultModel: false, audioWarning: false }) });
      expect(await videoJobRows(db(), userId)).toEqual([seeded]);
      expect(fake.submissions).toHaveLength(0);
    });
  });

  describe('through createService', () => {
    it('accepts a complete text request with the fake catalog and policy wired in', async () => {
      // A total limit above the jobs the other cases of this file leave active.
      const service = await createService(loadConfig({ ...required, GENERATION_LIMIT_TOTAL: '1000' }), {
        logger: captureLog().logger,
        database: database.handle,
      });
      try {
        const { userId, token } = await createToolUser(db());
        const requestId = newRequestId();

        const reply = expectToolReply(
          await callGenerateVideo(service.app, token, {
            request_id: requestId,
            prompt: textVideoPrompt,
            duration: 5,
            resolution: '720p',
            aspect_ratio: '16:9',
          }),
        );

        expect(reply).toMatchObject({
          request_id: requestId,
          status: 'submitted',
          provider: 'fake',
          model: textVideoModel,
          default_model: true,
          notes: [],
        });
        expect(await videoJobRowCount(db(), userId)).toBe(1);
      } finally {
        await service.app.closeMcp();
      }
    });
  });

  describe('refusals', () => {
    it.each([
      ['an unknown key', { seed: 7 }],
      ['a duration of the wrong type', { duration: '5' }],
      ['a duration that is not whole', { duration: 2.5 }],
      ['a duration of zero', { duration: 0 }],
      ['a request ID with a dot', { request_id: 'bad.id' }],
      ['a request ID over 80 characters', { request_id: 'r'.repeat(81) }],
      ['an empty prompt', { prompt: '' }],
      ['a prompt over 4000 characters', { prompt: 'p'.repeat(4001) }],
      ['an empty model', { model: '' }],
      ['a model over 200 characters', { model: 'm'.repeat(201) }],
      ['a resolution over 32 characters', { resolution: 'r'.repeat(33) }],
      ['an empty aspect ratio', { aspect_ratio: '' }],
      ['an audio field that is not a boolean', { audio: 'yes' }],
    ])('refuses %s by the schema, before anything runs', async (_name, change) => {
      const counting = countingModelCatalog();
      const { app, fake } = videoToolApp(db(), { modelCatalog: counting.catalog });
      const { userId, token } = await createToolUser(db());

      const result = await callGenerateVideo(app, token, completeTextArgs(newRequestId(), change));

      expectToolRefusal(result, generateVideoRefusals.schema);
      expect(counting.reads()).toBe(0);
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
    });

    it('refuses a missing request ID or prompt by the schema', async () => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());

      expectToolRefusal(await callGenerateVideo(app, token, { prompt: textVideoPrompt }), generateVideoRefusals.schema);
      expectToolRefusal(
        await callGenerateVideo(app, token, { request_id: newRequestId() }),
        generateVideoRefusals.schema,
      );
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
    });

    it('refuses a blank prompt without reading the catalog', async () => {
      const counting = countingModelCatalog();
      const { app, fake } = videoToolApp(db(), { modelCatalog: counting.catalog });
      const { userId, token } = await createToolUser(db());

      const result = await callGenerateVideo(app, token, completeTextArgs(newRequestId(), { prompt: '   ' }));

      expectToolRefusal(result, generateVideoRefusals.blankPrompt);
      expect(counting.reads()).toBe(0);
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
    });

    it('refuses other inputs under an accepted request ID as a conflict, before reading the catalog', async () => {
      const counting = countingModelCatalog();
      const { app, fake } = videoToolApp(db(), { modelCatalog: counting.catalog });
      const { userId, token } = await createToolUser(db());
      const requestId = newRequestId();
      expectToolReply(await callGenerateVideo(app, token, completeTextArgs(requestId)));
      const readsBefore = counting.reads();

      const result = await callGenerateVideo(
        app,
        token,
        completeTextArgs(requestId, { prompt: 'A grey heron in the rain' }),
      );

      expectToolRefusal(result, generateVideoRefusals.conflict);
      expect(counting.reads()).toBe(readsBefore);
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(fake.submissions).toHaveLength(1);
    });

    it('refuses when the catalog has no usable copy', async () => {
      const failing = failingModelCatalog();
      const { app, fake } = videoToolApp(db(), { modelCatalog: failing.catalog });
      const { userId, token } = await createToolUser(db());

      const result = await callGenerateVideo(app, token, completeTextArgs(newRequestId()));

      expectToolRefusal(result, generateVideoRefusals.catalogUnavailable);
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
    });

    it.each([
      [
        'an unknown model',
        { model: 'fixture/none' },
        generateVideoRefusals.resolver(
          "fixture/none is not in OpenRouter's video model catalog.",
          supportingModels(['fixture/text-video', 'fixture/frame-video', 'fixture/first-frame-video']),
        ),
      ],
      [
        'a duration the model does not offer',
        { duration: 7 },
        generateVideoRefusals.resolver(
          'fixture/text-video does not offer a duration of 7 seconds. It offers: 3, 5 seconds.',
          supportingModels(['fixture/frame-video']),
        ),
      ],
      [
        'audio from a model that cannot generate it',
        { audio: true },
        generateVideoRefusals.resolver(
          'fixture/text-video cannot generate audio, according to the catalog.',
          supportingModels(['fixture/frame-video']),
        ),
      ],
    ])('refuses %s with the resolver text, then says nothing was reserved', async (_name, change, text) => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());

      const result = await callGenerateVideo(app, token, completeTextArgs(newRequestId(), change));

      expectToolRefusal(result, text);
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
    });

    it('refuses a user with no key, saying nothing was reserved or submitted', async () => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db(), { withKey: false });

      const result = await callGenerateVideo(app, token, completeTextArgs(newRequestId()));

      expectToolRefusal(result, generateVideoRefusals.noKey);
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
    });

    it("refuses a second request ID while the user's first job is active, at the per-user limit", async () => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());
      expectToolReply(await callGenerateVideo(app, token, completeTextArgs(newRequestId())));

      const result = await callGenerateVideo(app, token, completeTextArgs(newRequestId()));

      expectToolRefusal(result, generateVideoRefusals.perUserLimit(1));
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(fake.submissions).toHaveLength(1);
    });

    it("refuses at the service's total limit", async () => {
      // Another user's fake job, reserved just now, stays active for a minute: the limit of 1 is reached.
      const busy = await createToolUser(db());
      await seedVideoJob(db(), { userId: busy.userId, status: 'reserved' });

      const { app, fake } = videoToolApp(db(), { generationLimitTotal: 1 });
      const { userId, token } = await createToolUser(db());
      const result = await callGenerateVideo(app, token, completeTextArgs(newRequestId()));

      expectToolRefusal(result, generateVideoRefusals.totalLimit(1));
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
    });

    it('answers a failure the service does not expose with the generic reply, and logs it', async () => {
      const { app, fake, log } = videoToolApp(db(), {
        submitVideo: { answer: 'throw', error: new Error('synthetic provider fault') },
      });
      const { token } = await createToolUser(db());

      const result = await callGenerateVideo(app, token, completeTextArgs(newRequestId()));

      expectToolRefusal(result, 'Media service unavailable');
      expect(fake.submissions).toHaveLength(1);
      expect(log.records()).toContainEqual(expect.objectContaining({ tool: 'generate_video', msg: 'tool failed' }));
    });

    it('refuses a prompt the database cannot store, reserving and sending nothing, and keeps it out of the reply and the log', async () => {
      const { app, fake, log } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());
      // PostgreSQL text cannot hold a NUL character, so the tool refuses such a prompt before it reaches the insert.
      const marker = 'private-prompt-marker';
      const prompt = `A red fox \u0000 ${marker}`;

      const result = await callGenerateVideo(app, token, completeTextArgs(newRequestId(), { prompt }));

      expectToolRefusal(
        result,
        'The prompt must not contain a NUL character (U+0000). Nothing was reserved or submitted.',
      );
      expect(JSON.stringify(result)).not.toContain(marker);
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
      // A malformed input is the caller's error: nothing at error level (pino's 50) reaches the operator.
      expect(log.records().filter((record) => Number(record.level) >= 50)).toEqual([]);
      const logged = JSON.stringify(log.records());
      expect(logged).not.toContain(marker);
      expect(logged).not.toContain(syntheticOpenRouterKey);
    });
  });
});
