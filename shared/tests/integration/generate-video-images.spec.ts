import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import type { UploadRole } from '../../src/db/schema.ts';
import type { ValidatedUploadImage } from '../../src/uploads/image.ts';
import type { UploadMetadata, UploadService } from '../../src/uploads/service.ts';
import { videoRequestFingerprint } from '../../src/videos/fingerprint.ts';
import {
  seedUpload,
  syntheticOpenRouterKey,
  syntheticUploadImage,
  textVideoPrompt,
  uploadHolds,
  videoJobRows,
  videoUploads,
} from '../support/video-jobs.ts';
import {
  callGenerateVideo,
  completeImageArgs,
  countingModelCatalog,
  createToolUser,
  expectToolRefusal,
  expectToolReply,
  generateVideoRefusals,
  newRequestId,
  optionsMeaning,
  supportingModels,
  videoJobRowCount,
  videoToolApp,
} from '../support/video-tool.ts';
import { createTestDatabase } from './helpers.ts';

// generate_video with uploaded images, through MCP, on a real video job service over PostgreSQL, in-memory uploads
// and the fake provider. Every image is synthetic and has bytes of its own.

/** An upload as saved, with the image it was saved from. */
interface SeededImage {
  upload: UploadMetadata;
  image: ValidatedUploadImage;
}

const references = (images: readonly SeededImage[]) => images.map(({ upload }) => upload.reference);

/** `count` well-formed references that name no upload. */
const unknownReferences = (count: number) => Array.from({ length: count }, () => `mmup_${randomUUID()}`);

/** `uploads`, with each reference `inspect` was asked for, in call order. */
function recordInspect(uploads: UploadService): { uploads: UploadService; inspected: string[] } {
  const inspected: string[] = [];
  return {
    inspected,
    uploads: {
      ...uploads,
      inspect: (userId, reference) => {
        inspected.push(reference);
        return uploads.inspect(userId, reference);
      },
    },
  };
}

describe('generate_video with images', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let imageWidth = 4;
  const db = () => database.handle.db;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
  });
  afterAll(() => database?.drop());

  /** Uploads one image for each of `roles`, in order, in formats that take turns. No two images are the same. */
  async function seedImages(uploads: UploadService, userId: string, roles: readonly UploadRole[]) {
    const formats = ['png', 'jpeg', 'webp'] as const;
    const seeded: SeededImage[] = [];
    for (const [index, role] of roles.entries()) {
      imageWidth += 1;
      const image = await syntheticUploadImage(formats[index % formats.length], { width: imageWidth });
      seeded.push({ image, upload: await seedUpload(db(), uploads, userId, { role, image }) });
    }
    return seeded;
  }

  async function expectUnclaimed(images: readonly string[]) {
    for (const hold of await uploadHolds(db(), images)) {
      expect(hold).toMatchObject({ claimId: null, consumedAt: null });
    }
  }

  describe('a complete request', () => {
    it.each<{
      name: string;
      roles: UploadRole[];
      model?: string;
      seconds: number;
      expected: { mode: string; model: string; defaultModel: boolean; frameImages: string[]; referenceImages: number };
    }>([
      {
        name: 'two frames on the default model',
        roles: ['last_frame', 'first_frame'],
        seconds: 5,
        expected: {
          mode: 'image',
          model: 'fixture/frame-video',
          defaultModel: true,
          frameImages: ['first_frame', 'last_frame'],
          referenceImages: 0,
        },
      },
      {
        name: 'two references on the default model',
        roles: ['reference', 'reference'],
        seconds: 4,
        expected: {
          mode: 'reference',
          model: 'fixture/reference-video',
          defaultModel: true,
          frameImages: [],
          referenceImages: 2,
        },
      },
      {
        name: 'a reference and a frame on a named model',
        roles: ['reference', 'first_frame'],
        model: 'fixture/reference-video',
        seconds: 4,
        expected: {
          mode: 'image',
          model: 'fixture/reference-video',
          defaultModel: false,
          frameImages: ['first_frame'],
          referenceImages: 1,
        },
      },
    ])('accepts $name, in the roles of the uploads', async ({ roles, model, seconds, expected }) => {
      const uploads = videoUploads(db());
      const { app, fake } = videoToolApp(db(), { uploads });
      const { userId, token } = await createToolUser(db());
      const images = await seedImages(uploads, userId, roles);
      const named = model === undefined ? {} : { model };

      const reply = expectToolReply(
        await callGenerateVideo(
          app,
          token,
          completeImageArgs(newRequestId(), references(images), { duration: seconds, ...named }),
        ),
      );

      expect(reply).toMatchObject({
        status: 'submitted',
        model: expected.model,
        default_model: expected.defaultModel,
        settings: { mode: expected.mode },
      });
      // The reply says the mode only: the caller sent the references.
      for (const reference of references(images)) expect(JSON.stringify(reply)).not.toContain(reference);

      const rows = await videoJobRows(db(), userId);
      expect(rows).toHaveLength(1);
      expect(rows[0]?.settings).toStrictEqual({
        mode: expected.mode,
        frameImages: expected.frameImages,
        referenceImages: expected.referenceImages,
        duration: seconds,
        resolution: '720p',
        aspectRatio: '16:9',
        generateAudio: false,
        uploads: images.map(({ upload }) => ({ reference: upload.reference, role: upload.role })),
      });
      expect(rows[0]?.fingerprint).toBe(
        videoRequestFingerprint({
          prompt: textVideoPrompt,
          ...named,
          duration: seconds,
          resolution: '720p',
          aspectRatio: '16:9',
          images: references(images),
        }),
      );
      expect(fake.submissions).toEqual([
        {
          apiKey: syntheticOpenRouterKey,
          model: expected.model,
          prompt: textVideoPrompt,
          settings: { duration: seconds, resolution: '720p', aspectRatio: '16:9', generateAudio: false },
          images: images.map(({ image }, index) => ({
            role: roles[index],
            contentType: image.contentType,
            byteLength: image.bytes.length,
            bytes: image.bytes,
          })),
        },
      ]);
    });

    it('takes an empty list of images as a text request', async () => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());

      const reply = expectToolReply(await callGenerateVideo(app, token, completeImageArgs(newRequestId(), [])));

      expect(reply).toMatchObject({
        status: 'submitted',
        model: 'fixture/text-video',
        default_model: true,
        settings: { mode: 'text' },
      });
      const rows = await videoJobRows(db(), userId);
      expect(rows).toHaveLength(1);
      expect(rows[0]?.settings).toStrictEqual({
        mode: 'text',
        frameImages: [],
        referenceImages: 0,
        duration: 5,
        resolution: '720p',
        aspectRatio: '16:9',
        generateAudio: false,
      });
      expect(fake.submissions).toHaveLength(1);
      expect(fake.submissions[0]).toMatchObject({ model: 'fixture/text-video', images: [] });
    });
  });

  it('answers a request without a duration with the options of the model its images need, then takes the same upload in the confirmed request', async () => {
    const uploads = videoUploads(db());
    const { app, fake } = videoToolApp(db(), { uploads });
    const { userId, token } = await createToolUser(db());
    const images = references(await seedImages(uploads, userId, ['first_frame']));
    const requestId = newRequestId();
    const { duration: _left, ...withoutDuration } = completeImageArgs(requestId, images);

    const options = expectToolReply(await callGenerateVideo(app, token, withoutDuration));

    expect(options).toEqual({
      request_id: requestId,
      status: 'needs_confirmation',
      model: 'fixture/frame-video',
      default_model: true,
      missing: ['duration'],
      durations: [3, 4, 5, 6, 7, 8],
      resolutions: ['480p', '720p', '1080p'],
      aspect_ratios: ['16:9', '9:16', '1:1'],
      meaning: optionsMeaning,
    });
    expect(await videoJobRowCount(db(), userId)).toBe(0);
    expect(fake.submissions).toHaveLength(0);
    await expectUnclaimed(images);

    const confirmed = expectToolReply(await callGenerateVideo(app, token, completeImageArgs(newRequestId(), images)));

    expect(confirmed).toMatchObject({ status: 'submitted', model: 'fixture/frame-video', settings: { mode: 'image' } });
    expect(await videoJobRowCount(db(), userId)).toBe(1);
    expect(fake.submissions).toHaveLength(1);
  });

  describe('refusals', () => {
    it.each<{ name: string; roles: UploadRole[]; model?: string; text: string }>([
      {
        name: 'a last frame its model does not take',
        roles: ['last_frame'],
        model: 'fixture/first-frame-video',
        text: generateVideoRefusals.resolver(
          'fixture/first-frame-video does not accept a last_frame image. It accepts only: first_frame.',
          supportingModels(['fixture/frame-video']),
        ),
      },
      {
        name: 'two first frames, dropping neither',
        roles: ['first_frame', 'first_frame'],
        text: 'Only one first_frame image can be supplied. Nothing was submitted. Nothing was reserved.',
      },
    ])('refuses $name', async ({ roles, model, text }) => {
      const uploads = videoUploads(db());
      const { app, fake } = videoToolApp(db(), { uploads });
      const { userId, token } = await createToolUser(db());
      const images = references(await seedImages(uploads, userId, roles));

      const result = await callGenerateVideo(
        app,
        token,
        completeImageArgs(newRequestId(), images, model === undefined ? {} : { model }),
      );

      expectToolRefusal(result, text);
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
      await expectUnclaimed(images);
    });

    it("refuses another user's upload after the user's own free one, and looks at no image after it", async () => {
      const recorded = recordInspect(videoUploads(db()));
      const { app, fake } = videoToolApp(db(), { uploads: recorded.uploads });
      const { userId, token } = await createToolUser(db());
      const other = await createToolUser(db());
      const [first, last] = references(await seedImages(recorded.uploads, userId, ['first_frame', 'last_frame']));
      const [foreign] = references(await seedImages(recorded.uploads, other.userId, ['reference']));
      const images = [first, foreign, last] as [string, string, string];

      const result = await callGenerateVideo(app, token, completeImageArgs(newRequestId(), images));

      expectToolRefusal(result, generateVideoRefusals.uploadUnavailable);
      expect(recorded.inspected).toEqual(images.slice(0, 2));
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(await videoJobRowCount(db(), other.userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
      await expectUnclaimed(images);
    });

    it('refuses one reference given twice, before it reads an upload or the catalog', async () => {
      const recorded = recordInspect(videoUploads(db()));
      const counting = countingModelCatalog();
      const { app, fake } = videoToolApp(db(), { uploads: recorded.uploads, modelCatalog: counting.catalog });
      const { userId, token } = await createToolUser(db());
      const [twice, once] = references(await seedImages(recorded.uploads, userId, ['reference', 'reference'])) as [
        string,
        string,
      ];

      const result = await callGenerateVideo(app, token, completeImageArgs(newRequestId(), [twice, once, twice]));

      expectToolRefusal(result, generateVideoRefusals.duplicateReference);
      expect(recorded.inspected).toEqual([]);
      expect(counting.reads()).toBe(0);
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
      await expectUnclaimed([twice, once]);
    });

    it.each([
      ['19 references', unknownReferences(19)],
      ['a reference of 513 characters', ['m'.repeat(513)]],
    ])('refuses %s by the schema', async (_name, images) => {
      const recorded = recordInspect(videoUploads(db()));
      const { app, fake } = videoToolApp(db(), { uploads: recorded.uploads });
      const { userId, token } = await createToolUser(db());

      const result = await callGenerateVideo(app, token, completeImageArgs(newRequestId(), images));

      expectToolRefusal(result, generateVideoRefusals.schema);
      expect(recorded.inspected).toEqual([]);
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
    });

    it.each([
      ['an empty reference, first of 18', ['', ...unknownReferences(17)]],
      ['a reference of 512 characters', ['m'.repeat(512)]],
    ])('takes %s past the schema, and refuses it as unavailable', async (_name, images) => {
      const { app, fake } = videoToolApp(db());
      const { userId, token } = await createToolUser(db());

      const result = await callGenerateVideo(app, token, completeImageArgs(newRequestId(), images));

      expectToolRefusal(result, generateVideoRefusals.uploadUnavailable);
      expect(await videoJobRowCount(db(), userId)).toBe(0);
      expect(fake.submissions).toHaveLength(0);
    });
  });

  describe('under the request ID of an accepted image job', () => {
    /** A user whose one-image request was accepted, with the call's arguments and its reply. */
    async function acceptedImageJob() {
      const recorded = recordInspect(videoUploads(db()));
      const { app, fake } = videoToolApp(db(), { uploads: recorded.uploads });
      const { userId, token } = await createToolUser(db());
      const [reference] = references(await seedImages(recorded.uploads, userId, ['first_frame'])) as [string];
      const args = completeImageArgs(newRequestId(), [reference]);
      const reply = expectToolReply(await callGenerateVideo(app, token, args));
      return { ...recorded, app, fake, userId, token, reference, args, reply };
    }

    it('returns the same job for the identical call, without looking at its consumed upload', async () => {
      const { app, fake, userId, token, args, reply, inspected } = await acceptedImageJob();
      const inspectedBefore = inspected.length;

      const again = expectToolReply(await callGenerateVideo(app, token, args));

      expect(again).toEqual(reply);
      expect(inspected).toHaveLength(inspectedBefore);
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(fake.submissions).toHaveLength(1);
    });

    it('refuses another image as a conflict, and leaves that image unclaimed', async () => {
      const { app, fake, userId, token, args, uploads } = await acceptedImageJob();
      const other = references(await seedImages(uploads, userId, ['first_frame']));

      const result = await callGenerateVideo(app, token, { ...args, images: other });

      expectToolRefusal(result, generateVideoRefusals.conflict);
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(fake.submissions).toHaveLength(1);
      await expectUnclaimed(other);
    });

    it('refuses its image given twice as given twice, before the job is looked up', async () => {
      const { app, fake, userId, token, args, reference } = await acceptedImageJob();

      const result = await callGenerateVideo(app, token, { ...args, images: [reference, reference] });

      expectToolRefusal(result, generateVideoRefusals.duplicateReference);
      expect(await videoJobRowCount(db(), userId)).toBe(1);
      expect(fake.submissions).toHaveLength(1);
    });
  });
});
