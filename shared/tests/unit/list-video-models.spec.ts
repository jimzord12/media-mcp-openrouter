import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/errors.ts';
import { parseVideoModels, type VideoModel } from '../../src/openrouter/catalog.ts';
import { fakeModelIds, fakeVideoModels } from '../../src/openrouter/fake.ts';
import { type ModelPolicy, resolveVideoRequest } from '../../src/videos/capabilities.ts';
import { offeredVideoModels } from '../../src/videos/models-tool.ts';
import { testModelPolicy } from '../support/app.ts';
import { nullAspectRatioModel, nullResolutionModel } from '../support/video-tool.ts';

// What list_video_models lists, on the recorded catalog and the fake one. Nothing here reaches a network.

const recordedModels =
  parseVideoModels(
    JSON.parse(readFileSync(new URL('../fixtures/openrouter-video-models.json', import.meta.url), 'utf8')),
  ) ?? [];

/** The recorded models that do not make video from a prompt alone, in catalog order. */
const notOffered = [
  'heygen/heygen-avatar-6-turbo',
  'heygen/heygen-avatar-6',
  'black-forest-labs/flux-video-edit',
  'heygen/avatar-iv',
  'black-forest-labs/flux-video-upscale',
  'runway/aleph-2',
];

const emptyPolicy: ModelPolicy = { defaults: { text: null, image: null, reference: null }, referenceModels: [] };

const noResolutionsNote =
  'The catalog declares no resolutions for this model, so generate_video cannot confirm one and refuses it.';

const offeredFakeIds = [
  fakeModelIds.textVideo,
  fakeModelIds.frameVideo,
  fakeModelIds.firstFrameVideo,
  fakeModelIds.referenceVideo,
];

/** The one entry listed when `id` is asked for. */
function entryOf(models: readonly VideoModel[], policy: ModelPolicy, id: string) {
  const listed = offeredVideoModels(models, policy, id);
  expect(listed.map((model) => model.id)).toEqual([id]);
  return listed[0];
}

/** The refusal `call` throws. */
function thrownBy(call: () => unknown): AppError {
  try {
    call();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    return error as AppError;
  }
  throw new Error('Expected a refusal');
}

describe('offeredVideoModels', () => {
  describe('on the recorded catalog, with an empty policy', () => {
    it('lists the 24 models that make video from a prompt, in catalog order', () => {
      const ids = offeredVideoModels(recordedModels, emptyPolicy).map((model) => model.id);

      expect(recordedModels).toHaveLength(30);
      expect(ids).toHaveLength(24);
      expect(ids).toEqual(recordedModels.map((model) => model.id).filter((id) => !notOffered.includes(id)));
    });

    it('lists only options generate_video accepts: the first duration, resolution and aspect ratio of each resolve', () => {
      const listed = offeredVideoModels(recordedModels, emptyPolicy);

      expect(listed).not.toHaveLength(0);
      for (const { id, durations, resolutions, aspect_ratios: aspectRatios } of listed) {
        const [duration] = durations;
        const resolution = resolutions?.[0];
        const aspectRatio = aspectRatios?.[0];
        const resolved = resolveVideoRequest(recordedModels, emptyPolicy, {
          model: id,
          frameImages: [],
          referenceImages: 0,
          ...(duration === undefined ? {} : { duration }),
          ...(resolution === undefined ? {} : { resolution }),
          ...(aspectRatio === undefined ? {} : { aspectRatio }),
        });
        expect(resolved.model).toBe(id);
      }
    });

    it.each(notOffered)('refuses %s, named alone, as generate_video does', (id) => {
      const refusal = thrownBy(() => offeredVideoModels(recordedModels, emptyPolicy, id));
      const resolverRefusal = thrownBy(() =>
        resolveVideoRequest(recordedModels, emptyPolicy, { model: id, frameImages: [], referenceImages: 0 }),
      );

      expect(refusal).toMatchObject({ code: 'invalid_request', status: 400, expose: true });
      expect(refusal.message).toBe(resolverRefusal.message);
    });

    it('shows no model as a default or as accepting reference images', () => {
      const listed = offeredVideoModels(recordedModels, emptyPolicy);

      expect(listed).not.toHaveLength(0);
      for (const model of listed) expect(model).toMatchObject({ default_for: [], reference_images: null });
    });

    it('gives a model the values of its catalog entry, and no other field', () => {
      expect(entryOf(recordedModels, emptyPolicy, 'tbc/mischief-1')).toStrictEqual({
        id: 'tbc/mischief-1',
        name: 'TBC: mischief 1',
        frame_roles: ['first_frame'],
        durations: [3, 5],
        resolutions: ['480p', '720p'],
        aspect_ratios: ['16:9'],
        audio: false,
        reference_images: null,
        default_for: [],
        notes: [],
      });
    });
  });

  describe('on the fake catalog', () => {
    it('lists the four offered models whole and in order, with the fixture policy, and leaves the avatar out', () => {
      expect(offeredVideoModels(fakeVideoModels, testModelPolicy)).toStrictEqual([
        {
          id: 'fixture/text-video',
          name: 'Fixture: Text Video',
          frame_roles: [],
          durations: [3, 5],
          resolutions: ['480p', '720p'],
          aspect_ratios: ['16:9', '9:16'],
          audio: false,
          reference_images: null,
          default_for: ['text'],
          notes: [],
        },
        {
          id: 'fixture/frame-video',
          name: 'Fixture: Frame Video',
          frame_roles: ['first_frame', 'last_frame'],
          durations: [3, 4, 5, 6, 7, 8],
          resolutions: ['480p', '720p', '1080p'],
          aspect_ratios: ['16:9', '9:16', '1:1'],
          audio: true,
          reference_images: null,
          default_for: ['image'],
          notes: [],
        },
        {
          id: 'fixture/first-frame-video',
          name: 'Fixture: First Frame Video',
          frame_roles: ['first_frame'],
          durations: [5, 10],
          resolutions: ['720p'],
          aspect_ratios: ['16:9'],
          audio: null,
          reference_images: null,
          default_for: [],
          notes: [],
        },
        {
          id: 'fixture/reference-video',
          name: 'Fixture: Reference Video',
          frame_roles: ['first_frame'],
          durations: [4, 6, 8],
          resolutions: ['720p', '1080p'],
          aspect_ratios: ['16:9', '9:16'],
          audio: true,
          reference_images: { max_images: 3, with_frame_images: true },
          default_for: ['reference'],
          notes: [],
        },
      ]);
    });

    it('matches a model ID exactly, letter case included', () => {
      const refusal = thrownBy(() => offeredVideoModels(fakeVideoModels, testModelPolicy, 'Fixture/Text-Video'));

      expect(refusal.message).toContain("Fixture/Text-Video is not in OpenRouter's video model catalog.");
    });

    it('is empty for a catalog with no offered model', () => {
      const avatarOnly = fakeVideoModels.filter((model) => model.id === fakeModelIds.avatar);

      expect(avatarOnly).toHaveLength(1);
      expect(offeredVideoModels(avatarOnly, testModelPolicy)).toEqual([]);
    });
  });

  describe('the model policy', () => {
    it('gives a model that is the default for every kind of input all three modes, and does not move it', () => {
      const id = fakeModelIds.referenceVideo;
      const policy: ModelPolicy = { defaults: { reference: id, image: id, text: id }, referenceModels: [] };

      expect(entryOf(fakeVideoModels, policy, id)?.default_for).toEqual(['text', 'image', 'reference']);
      expect(offeredVideoModels(fakeVideoModels, policy).map((model) => model.id)).toEqual(offeredFakeIds);
    });

    it('shows a default for image as configured, even on a model that accepts no frame image', () => {
      const id = fakeModelIds.textVideo;
      const policy: ModelPolicy = { ...emptyPolicy, defaults: { text: null, image: id, reference: null } };

      expect(entryOf(fakeVideoModels, policy, id)).toMatchObject({ frame_roles: [], default_for: ['image'] });
    });

    it.each([
      ['not in the catalog', 'fixture/none'],
      ['in the catalog but not offered', fakeModelIds.avatar],
    ])('shows a default and reference model that is %s nowhere, and adds no entry', (_name, id) => {
      const policy: ModelPolicy = {
        defaults: { text: id, image: id, reference: id },
        referenceModels: [{ model: id, maxImages: 2, withFrames: true }],
      };

      const listed = offeredVideoModels(fakeVideoModels, policy);

      expect(listed.map((model) => model.id)).toEqual(offeredFakeIds);
      for (const model of listed) expect(model).toMatchObject({ default_for: [], reference_images: null });
    });

    it('shows no reference images for a configured reference model without image input', () => {
      const id = fakeModelIds.textVideo;
      const policy: ModelPolicy = {
        ...emptyPolicy,
        referenceModels: [{ model: id, maxImages: 2, withFrames: true }],
      };

      expect(entryOf(fakeVideoModels, policy, id)?.reference_images).toBeNull();
    });

    it('says when reference images cannot be combined with frame images', () => {
      const id = fakeModelIds.frameVideo;
      const policy: ModelPolicy = {
        ...emptyPolicy,
        referenceModels: [{ model: id, maxImages: 2, withFrames: false }],
      };

      expect(entryOf(fakeVideoModels, policy, id)?.reference_images).toEqual({
        max_images: 2,
        with_frame_images: false,
      });
    });
  });

  describe('options the catalog does not declare', () => {
    const models = [...fakeVideoModels, nullResolutionModel, nullAspectRatioModel];

    it('lists a model without resolutions, with null and a note that generate_video refuses it', () => {
      const listed = offeredVideoModels(models, testModelPolicy);

      expect(listed.find((model) => model.id === nullResolutionModel.id)).toMatchObject({
        resolutions: null,
        aspect_ratios: ['16:9'],
        notes: [noResolutionsNote],
      });
    });

    it('lists a model without aspect ratios, with null and no note', () => {
      const listed = offeredVideoModels(models, testModelPolicy);

      expect(listed.find((model) => model.id === nullAspectRatioModel.id)).toMatchObject({
        resolutions: ['1080p'],
        aspect_ratios: null,
        notes: [],
      });
    });
  });
});
