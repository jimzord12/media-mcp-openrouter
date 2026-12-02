import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/errors.ts';
import { type FrameRole, parseVideoModels, type VideoModel } from '../../src/openrouter/catalog.ts';
import { fakeModelIds, fakeVideoModels } from '../../src/openrouter/fake.ts';
import {
  compatibleModels,
  type ModelPolicy,
  resolveVideoRequest,
  type VideoRequest,
} from '../../src/videos/capabilities.ts';

// The real catalog response of 2 December 2026, with the descriptions emptied. Nothing here reaches a network.
const fixtureText = readFileSync(new URL('../fixtures/openrouter-video-models.json', import.meta.url), 'utf8');
const realModels = parseVideoModels(JSON.parse(fixtureText)) ?? [];

const ids = fakeModelIds;
const fakes = fakeVideoModels;

// Hand-built policy for the fake catalog. The reference entries are test facts, not verified models.
const fakePolicy: ModelPolicy = {
  defaults: { text: ids.textVideo, image: ids.frameVideo, reference: ids.referenceVideo },
  referenceModels: [
    { model: ids.frameVideo, maxImages: 2, withFrames: false },
    { model: ids.referenceVideo, maxImages: 3, withFrames: true },
  ],
};

const noDefaults: ModelPolicy = {
  defaults: { text: null, image: null, reference: null },
  referenceModels: fakePolicy.referenceModels,
};

// Hypothetical reference entries for the real catalog. They exercise the rules; they are not verified models.
const realPolicy: ModelPolicy = {
  defaults: { text: 'alibaba/wan-3.0', image: 'google/veo-3.1-lite', reference: null },
  referenceModels: [
    { model: 'bytedance/seedance-2.0', maxImages: 9, withFrames: false },
    { model: 'alibaba/wan-3.0', maxImages: 4, withFrames: true },
  ],
};

const request = (overrides: Partial<VideoRequest> = {}): VideoRequest => ({
  frameImages: [],
  referenceImages: 0,
  ...overrides,
});

/** Runs a call that must refuse, checks the error is an exposed 400, and returns its message. */
function refusal(call: () => unknown): string {
  let caught: unknown;
  let result: unknown;
  try {
    result = call();
  } catch (error) {
    caught = error;
  }
  if (caught === undefined) throw new Error(`Expected a refusal, got ${JSON.stringify(result)}`);
  expect(caught).toBeInstanceOf(AppError);
  expect(caught).toMatchObject({ code: 'invalid_request', status: 400, expose: true });
  return (caught as AppError).message;
}

const refuse = (models: readonly VideoModel[], policy: ModelPolicy, overrides: Partial<VideoRequest>) =>
  refusal(() => resolveVideoRequest(models, policy, request(overrides)));

const resolve = (models: readonly VideoModel[], policy: ModelPolicy, overrides: Partial<VideoRequest>) =>
  resolveVideoRequest(models, policy, request(overrides));

const model = (overrides: Partial<VideoModel>): VideoModel => ({
  id: 'test/model',
  name: 'Test: Model',
  inputs: ['text', 'image'],
  frameRoles: ['first_frame', 'last_frame'],
  durations: [4, 8],
  resolutions: ['720p'],
  aspectRatios: ['16:9'],
  sizes: null,
  audio: true,
  ...overrides,
});

type GridAxes = { [Key in keyof Omit<VideoRequest, 'model'>]-?: readonly (VideoRequest[Key] | undefined)[] };

/** Every combination of the given values. An undefined value leaves its setting out of the request. */
function requestGrid(axes: GridAxes): VideoRequest[] {
  let grid: Record<string, unknown>[] = [{}];
  for (const [key, values] of Object.entries(axes) as [string, readonly unknown[]][])
    grid = grid.flatMap((partial) =>
      values.map((value) => (value === undefined ? partial : { ...partial, [key]: value })),
    );
  return grid as unknown as VideoRequest[];
}

describe('request shape', () => {
  it.each<[string, Partial<VideoRequest>]>([
    ['a duplicate first frame', { frameImages: ['first_frame', 'first_frame'] }],
    ['a duplicate last frame', { frameImages: ['last_frame', 'first_frame', 'last_frame'] }],
    ['an unknown frame role', { frameImages: ['middle_frame' as FrameRole] }],
    ['a negative reference count', { referenceImages: -1 }],
    ['a fractional reference count', { referenceImages: 1.5 }],
    ['a zero duration', { duration: 0 }],
    ['a negative duration', { duration: -5 }],
    ['a fractional duration', { duration: 4.5 }],
    ['an empty model', { model: '' }],
    ['a blank model', { model: '  ' }],
    ['an empty resolution', { resolution: '' }],
    ['an empty aspect ratio', { aspectRatio: '' }],
  ])('refuses %s before looking at any model', (_name, overrides) => {
    const message = refuse(fakes, fakePolicy, overrides);
    expect(message).toContain('Nothing was submitted');
    // No model list: no model was considered.
    for (const id of Object.values(ids)) expect(message).not.toContain(id);
  });

  // A caller that skips its own schema must not get a non-boolean audio flag or a crash through to a paid request.
  it.each<[string, Record<string, unknown>]>([
    ['generateAudio given as the string "true"', { generateAudio: 'true' }],
    ['generateAudio given as 1', { generateAudio: 1 }],
    ['generateAudio given as null', { generateAudio: null }],
    ['frame images given as null', { frameImages: null }],
    ['frame images given as a string', { frameImages: 'first_frame' }],
    ['a numeric model', { model: 7 }],
    ['a numeric resolution', { resolution: 720 }],
    ['a numeric aspect ratio', { aspectRatio: 1.78 }],
  ])('refuses %s before looking at any model', (_name, overrides) => {
    // The text default does not generate audio, so a truthy flag that slipped through would buy what it cannot make.
    const message = refuse(fakes, fakePolicy, overrides as Partial<VideoRequest>);
    expect(message).toContain('Nothing was submitted');
    for (const id of Object.values(ids)) expect(message).not.toContain(id);
  });

  it('names the duplicated role', () => {
    expect(refuse(fakes, fakePolicy, { frameImages: ['last_frame', 'last_frame'] })).toContain('last_frame');
  });

  it('accepts zero references and no frames', () => {
    expect(resolve(fakes, fakePolicy, {}).mode).toBe('text');
  });
});

describe('input mode and model choice', () => {
  it.each<[string, Partial<VideoRequest>, string, string]>([
    ['text', {}, 'text', ids.textVideo],
    ['image', { frameImages: ['first_frame'] }, 'image', ids.frameVideo],
    ['reference', { referenceImages: 2 }, 'reference', ids.referenceVideo],
  ])('a %s request uses its own mode default', (_name, overrides, mode, chosen) => {
    const resolved = resolve(fakes, fakePolicy, overrides);
    expect(resolved).toMatchObject({ mode, model: chosen, usedDefaultModel: true });
  });

  it('treats a single reference image as a reference request and uses the reference default', () => {
    expect(resolve(fakes, fakePolicy, { referenceImages: 1 })).toMatchObject({
      mode: 'reference',
      model: ids.referenceVideo,
      usedDefaultModel: true,
      referenceImages: 1,
    });
  });

  it('treats frames with references as an image request', () => {
    // The image default (frame video) does not take references with frames, so the image default is what failed.
    const message = refuse(fakes, fakePolicy, { frameImages: ['first_frame'], referenceImages: 1 });
    expect(message).toContain(`default model for image requests, ${ids.frameVideo}`);
    const policy = { ...fakePolicy, defaults: { ...fakePolicy.defaults, image: ids.referenceVideo } };
    expect(resolve(fakes, policy, { frameImages: ['first_frame'], referenceImages: 1 })).toMatchObject({
      mode: 'image',
      model: ids.referenceVideo,
    });
  });

  it('honors an explicit model even when a default exists', () => {
    const resolved = resolve(fakes, fakePolicy, { model: ids.frameVideo });
    expect(resolved).toMatchObject({ model: ids.frameVideo, usedDefaultModel: false, mode: 'text' });
  });

  it('refuses an explicit model that is not in the catalog', () => {
    const message = refuse(fakes, fakePolicy, { model: 'vendor/unknown' });
    expect(message).toContain('vendor/unknown');
    expect(message).toContain("not in OpenRouter's video model catalog");
    expect(message).toContain(ids.textVideo);
  });

  it('refuses when no default is configured for the mode', () => {
    const message = refuse(fakes, noDefaults, { frameImages: ['first_frame'] });
    expect(message).toContain('no default model is configured for image requests');
    expect(message).toContain(ids.firstFrameVideo);
  });

  it.each<[string, Partial<VideoRequest>, 'text' | 'image' | 'reference']>([
    ['a text request', {}, 'text'],
    ['a frame request', { frameImages: ['first_frame'] }, 'image'],
    ['a reference request', { referenceImages: 1 }, 'reference'],
  ])('never borrows the default of another mode for %s', (_name, overrides, mode) => {
    // Every other mode has a default that would accept the request. Only this mode's default is missing.
    const all = { text: ids.referenceVideo, image: ids.referenceVideo, reference: ids.referenceVideo };
    const policy: ModelPolicy = { ...fakePolicy, defaults: { ...all, [mode]: null } };
    expect(refuse(fakes, policy, overrides)).toContain(`no default model is configured for ${mode} requests`);
    expect(resolve(fakes, { ...fakePolicy, defaults: all }, overrides).model).toBe(ids.referenceVideo);
  });

  it('refuses when the configured default is not in the catalog', () => {
    const policy = { ...fakePolicy, defaults: { ...fakePolicy.defaults, text: 'vendor/gone' } };
    const message = refuse(fakes, policy, {});
    expect(message).toContain('configured default');
    expect(message).toContain('vendor/gone');
    expect(message).toContain("not in OpenRouter's video model catalog");
  });

  it('refuses when the configured default fails a check, and never resolves to a compatible model', () => {
    // The text default cannot do 8 seconds; frame and reference video can.
    const message = refuse(fakes, fakePolicy, { duration: 8 });
    expect(message).toContain('configured default');
    expect(message).toContain(ids.textVideo);
    expect(message).toContain(`${ids.frameVideo}, ${ids.referenceVideo}`);
    expect(message).toContain('Nothing was submitted');
  });

  it('refuses an explicit model that fails a check, even when the default would pass', () => {
    const message = refuse(fakes, fakePolicy, { model: ids.textVideo, frameImages: ['first_frame'] });
    expect(message).toContain(ids.textVideo);
    expect(message).not.toContain('configured default');
  });
});

describe('usable for generation', () => {
  it('refuses a model without declared durations', () => {
    const message = refuse(fakes, fakePolicy, { model: ids.avatar });
    expect(message).toContain(ids.avatar);
    expect(message).toContain('does not show that this model generates video from a prompt');
  });

  it('refuses a model without text input', () => {
    const noText = model({ inputs: ['image'] });
    expect(refuse([noText], fakePolicy, { model: noText.id })).toContain('generates video from a prompt');
  });

  it('accepts a model with text input and durations', () => {
    expect(resolve(fakes, fakePolicy, { model: ids.textVideo }).model).toBe(ids.textVideo);
  });
});

describe('frame images', () => {
  it('accepts first and last frames on a model with both, first before last', () => {
    const resolved = resolve(fakes, fakePolicy, { model: ids.frameVideo, frameImages: ['last_frame', 'first_frame'] });
    expect(resolved.frameImages).toEqual(['first_frame', 'last_frame']);
    expect(resolved.mode).toBe('image');
  });

  it('accepts a first frame on a first-only model', () => {
    expect(resolve(fakes, fakePolicy, { model: ids.firstFrameVideo, frameImages: ['first_frame'] }).model).toBe(
      ids.firstFrameVideo,
    );
  });

  it('refuses a last frame on a first-only model', () => {
    const message = refuse(fakes, fakePolicy, { model: ids.firstFrameVideo, frameImages: ['last_frame'] });
    expect(message).toContain(ids.firstFrameVideo);
    expect(message).toContain('last_frame');
    expect(message).toContain(ids.frameVideo);
  });

  it('refuses frames on a model without image input', () => {
    const message = refuse(fakes, fakePolicy, { model: ids.textVideo, frameImages: ['first_frame'] });
    expect(message).toContain(ids.textVideo);
    expect(message).toContain('frame images');
  });

  it('refuses frames on a model that declares image input but no frame roles', () => {
    const noRoles = model({ frameRoles: [] });
    expect(refuse([noRoles], fakePolicy, { model: noRoles.id, frameImages: ['first_frame'] })).toContain(
      `${noRoles.id} does not accept frame images.`,
    );
  });
});

describe('reference images', () => {
  it('accepts a count equal to maxImages', () => {
    expect(resolve(fakes, fakePolicy, { model: ids.referenceVideo, referenceImages: 3 })).toMatchObject({
      referenceImages: 3,
      mode: 'reference',
    });
  });

  it('refuses a count one above maxImages', () => {
    const message = refuse(fakes, fakePolicy, { model: ids.referenceVideo, referenceImages: 4 });
    expect(message).toContain(ids.referenceVideo);
    expect(message).toContain('3');
    expect(message).toContain('4');
  });

  it('refuses references on a model with image input that the policy does not list', () => {
    const message = refuse(fakes, fakePolicy, { model: ids.firstFrameVideo, referenceImages: 1 });
    expect(message).toContain(ids.firstFrameVideo);
    expect(message).toContain('silently ignored');
  });

  it('refuses references on a listed model without image input', () => {
    const policy = { ...fakePolicy, referenceModels: [{ model: ids.textVideo, maxImages: 4, withFrames: true }] };
    expect(refuse(fakes, policy, { model: ids.textVideo, referenceImages: 1 })).toContain(ids.textVideo);
  });

  it('accepts references with frames when the entry allows it', () => {
    const resolved = resolve(fakes, fakePolicy, {
      model: ids.referenceVideo,
      frameImages: ['first_frame'],
      referenceImages: 2,
    });
    expect(resolved).toMatchObject({ mode: 'image', referenceImages: 2, frameImages: ['first_frame'] });
  });

  it('refuses references with frames when the entry does not allow it', () => {
    const message = refuse(fakes, fakePolicy, {
      model: ids.frameVideo,
      frameImages: ['first_frame'],
      referenceImages: 1,
    });
    expect(message).toContain(ids.frameVideo);
    expect(message).toContain(ids.referenceVideo);
  });

  it('accepts references alone on an entry without withFrames', () => {
    expect(resolve(fakes, fakePolicy, { model: ids.frameVideo, referenceImages: 2 }).model).toBe(ids.frameVideo);
  });
});

describe('duration', () => {
  it('accepts a listed duration', () => {
    expect(resolve(fakes, fakePolicy, { model: ids.textVideo, duration: 5 }).duration).toBe(5);
  });

  it('refuses an unlisted duration and says what is offered', () => {
    const message = refuse(fakes, fakePolicy, { model: ids.textVideo, duration: 4 });
    expect(message).toContain(ids.textVideo);
    expect(message).toContain('4');
    expect(message).toContain('3, 5');
  });
});

describe('resolution', () => {
  it('matches case-insensitively and returns the catalog spelling', () => {
    expect(resolve(fakes, fakePolicy, { model: ids.textVideo, resolution: '720P' }).resolution).toBe('720p');
    const fourK = model({ resolutions: ['4K'] });
    expect(resolve([fourK], fakePolicy, { model: fourK.id, resolution: '4k' }).resolution).toBe('4K');
  });

  it('refuses an unlisted resolution', () => {
    const message = refuse(fakes, fakePolicy, { model: ids.textVideo, resolution: '1080p' });
    expect(message).toContain('1080p');
    expect(message).toContain('480p, 720p');
  });

  it('refuses any resolution when the catalog declares none', () => {
    const none = model({ resolutions: null });
    const message = refuse([none], fakePolicy, { model: none.id, resolution: '720p' });
    expect(message).toContain(none.id);
    expect(message).toContain('declares no resolutions');
  });
});

describe('aspect ratio', () => {
  it('accepts a listed ratio', () => {
    expect(resolve(fakes, fakePolicy, { model: ids.textVideo, aspectRatio: '9:16' }).aspectRatio).toBe('9:16');
  });

  it('refuses an unlisted ratio', () => {
    const message = refuse(fakes, fakePolicy, { model: ids.textVideo, aspectRatio: '1:1' });
    expect(message).toContain('1:1');
    expect(message).toContain('16:9, 9:16');
  });

  it('matches exactly', () => {
    expect(refuse(fakes, fakePolicy, { model: ids.textVideo, aspectRatio: '16:09' })).toContain('16:09');
  });

  it('refuses any ratio when the catalog declares none', () => {
    const none = model({ aspectRatios: null });
    expect(refuse([none], fakePolicy, { model: none.id, aspectRatio: '16:9' })).toContain('declares no aspect ratios');
  });
});

describe('resolution with aspect ratio', () => {
  it('accepts a pair confirmed by a size whose area is that of the 16:9 frame at the resolution', () => {
    // Seedance 2.5 lists 752x560 for 480p at 4:3: the short side is not 480, the area is that of 854x480.
    const area = model({
      resolutions: ['480p', '720p'],
      aspectRatios: ['16:9', '4:3'],
      sizes: ['854x480', '1280x720', '752x560'],
    });
    expect(resolve([area], fakePolicy, { model: area.id, resolution: '480p', aspectRatio: '4:3' }).resolution).toBe(
      '480p',
    );
    refuse([area], fakePolicy, { model: area.id, resolution: '720p', aspectRatio: '4:3' });
  });

  it('refuses a size whose area is more than 6% from the frame area', () => {
    // 480p frame area is 409600. 800x600 is 480000 (17% above); 768x576 is 442368 (8% above); 760x570 is 5.8% above.
    const near = (size: string) => model({ resolutions: ['480p'], aspectRatios: ['4:3'], sizes: [size] });
    refuse([near('800x600')], fakePolicy, { model: 'test/model', resolution: '480p', aspectRatio: '4:3' });
    refuse([near('768x576')], fakePolicy, { model: 'test/model', resolution: '480p', aspectRatio: '4:3' });
    // 764x574 is 7.1% above.
    refuse([near('764x574')], fakePolicy, { model: 'test/model', resolution: '480p', aspectRatio: '4:3' });
    expect(
      resolve([near('760x570')], fakePolicy, { model: 'test/model', resolution: '480p', aspectRatio: '4:3' })
        .aspectRatio,
    ).toBe('4:3');
  });

  it('accepts a pair on the fake catalog', () => {
    expect(resolve(fakes, fakePolicy, { model: ids.textVideo, resolution: '480p', aspectRatio: '9:16' })).toMatchObject(
      { resolution: '480p', aspectRatio: '9:16' },
    );
  });

  it('accepts a pair confirmed by the short side, and refuses the other resolution', () => {
    const partial = model({
      resolutions: ['480p', '720p'],
      aspectRatios: ['16:9', '1:1'],
      sizes: ['854x480', '1280x720', '720x720'],
    });
    expect(resolve([partial], fakePolicy, { model: partial.id, resolution: '720p', aspectRatio: '1:1' }).model).toBe(
      partial.id,
    );
    expect(refuse([partial], fakePolicy, { model: partial.id, resolution: '480p', aspectRatio: '1:1' })).toContain(
      `The catalog lists no 480p size at 1:1 for ${partial.id}`,
    );
  });

  it('maps 2K and 4K to their short sides', () => {
    const big = model({
      resolutions: ['720p', '2K', '4K'],
      aspectRatios: ['16:9', '1:1'],
      sizes: ['1280x720', '2560x1440', '3840x2160', '1440x1440', '2160x2160'],
    });
    expect(resolve([big], fakePolicy, { model: big.id, resolution: '2k', aspectRatio: '1:1' }).resolution).toBe('2K');
    expect(resolve([big], fakePolicy, { model: big.id, resolution: '4K', aspectRatio: '1:1' }).resolution).toBe('4K');
    refuse([big], fakePolicy, { model: big.id, resolution: '720p', aspectRatio: '1:1' });
  });

  it('refuses a resolution label without a pixel number, however many sizes the ratio has', () => {
    const odd = model({ resolutions: ['720p', 'HD'], aspectRatios: ['16:9', '1:1'], sizes: ['1280x720', '720x720'] });
    refuse([odd], fakePolicy, { model: odd.id, resolution: 'HD', aspectRatio: '1:1' });
    const full = model({ resolutions: ['720p', 'HD'], aspectRatios: ['1:1'], sizes: ['720x720', '1080x1080'] });
    refuse([full], fakePolicy, { model: full.id, resolution: 'HD', aspectRatio: '1:1' });
  });

  it('ignores sizes that do not parse', () => {
    const messy = model({ resolutions: ['720p'], aspectRatios: ['1:1'], sizes: ['720 by 720', 'x', '0x0'] });
    refuse([messy], fakePolicy, { model: messy.id, resolution: '720p', aspectRatio: '1:1' });
  });

  it('relies on the independent checks when the catalog lists no sizes', () => {
    expect(
      resolve(fakes, fakePolicy, { model: ids.frameVideo, resolution: '1080p', aspectRatio: '1:1' }),
    ).toMatchObject({ resolution: '1080p', aspectRatio: '1:1' });
  });

  // With one of the two left to the provider, the other must hold whatever the provider picks.
  it('refuses an aspect ratio alone when the sizes confirm it at only some resolutions', () => {
    const seedance = 'bytedance/seedance-2.0';
    expect(refuse(realModels, realPolicy, { model: seedance, aspectRatio: '9:21' })).toContain(
      `${seedance} offers 9:21 only at 720p, so name a resolution.`,
    );
    expect(refuse(realModels, realPolicy, { model: 'bytedance/seedance-2.0-fast', aspectRatio: '9:21' })).toContain(
      'only at 720p',
    );
    expect(resolve(realModels, realPolicy, { model: seedance, aspectRatio: '16:9' })).toMatchObject({
      aspectRatio: '16:9',
      providerChooses: ['duration', 'resolution'],
    });
    expect(
      resolve(realModels, realPolicy, { model: seedance, aspectRatio: '9:21', resolution: '720p' }).resolution,
    ).toBe('720p');
  });

  it('refuses a resolution alone when the sizes confirm it at only some aspect ratios', () => {
    const seedance = 'bytedance/seedance-2.0';
    expect(refuse(realModels, realPolicy, { model: seedance, resolution: '1080p' })).toContain(
      `${seedance} offers 1080p only at 1:1, 3:4, 9:16, 4:3, 16:9, 21:9, so name an aspect ratio.`,
    );
    expect(resolve(realModels, realPolicy, { model: seedance, resolution: '720p' })).toMatchObject({
      resolution: '720p',
      providerChooses: ['duration', 'aspectRatio'],
    });
  });

  it('refuses one of the two alone when no size confirms it at all', () => {
    const partial = model({ resolutions: ['480p', '720p'], aspectRatios: ['1:1'], sizes: ['720x720'] });
    expect(refuse([partial], fakePolicy, { model: partial.id, resolution: '480p' })).toContain(
      'The catalog lists no 480p size',
    );
    expect(refuse([partial], fakePolicy, { model: partial.id, aspectRatio: '1:1' })).toContain('only at 720p');
    expect(resolve([partial], fakePolicy, { model: partial.id, resolution: '720p' }).resolution).toBe('720p');
  });

  it('refuses one of the two alone when the model lists sizes but not the other list', () => {
    const noRatios = model({ resolutions: ['480p', '720p'], aspectRatios: null, sizes: ['1280x720'] });
    expect(refuse([noRatios], fakePolicy, { model: noRatios.id, resolution: '480p' })).toContain(
      'lists sizes for test/model but no aspect ratios, so 480p cannot be confirmed',
    );
    const noResolutions = model({ resolutions: null, aspectRatios: ['16:9'], sizes: ['1280x720'] });
    expect(refuse([noResolutions], fakePolicy, { model: noResolutions.id, aspectRatio: '16:9' })).toContain(
      'but no resolutions, so 16:9 cannot be confirmed',
    );
  });

  it('does not take a size at a nearby aspect ratio for the one asked', () => {
    // 3:2 is 12.5% from 4:3; the tolerance is 3%.
    const near = model({ resolutions: ['720p'], aspectRatios: ['4:3', '3:2'], sizes: ['1080x720'] });
    expect(resolve([near], fakePolicy, { model: near.id, resolution: '720p', aspectRatio: '3:2' }).aspectRatio).toBe(
      '3:2',
    );
    expect(refuse([near], fakePolicy, { model: near.id, resolution: '720p', aspectRatio: '4:3' })).toContain(
      'The catalog lists no 720p size at 4:3',
    );
    // 992x720 is 3.3% above 4:3 and is refused; 984x720 is 2.5% above and is accepted.
    const outside = model({ resolutions: ['720p'], aspectRatios: ['4:3'], sizes: ['992x720'] });
    refuse([outside], fakePolicy, { model: outside.id, resolution: '720p', aspectRatio: '4:3' });
    const inside = model({ resolutions: ['720p'], aspectRatios: ['4:3'], sizes: ['984x720'] });
    resolve([inside], fakePolicy, { model: inside.id, resolution: '720p', aspectRatio: '4:3' });
  });

  it('does not let a size that belongs to one listed resolution confirm another by its area', () => {
    // 1440x1440 is the 2K square and has exactly the area of 1920x1080.
    const squares = model({
      resolutions: ['1080p', '2K'],
      aspectRatios: ['16:9', '1:1'],
      sizes: ['1920x1080', '2560x1440', '1440x1440'],
    });
    resolve([squares], fakePolicy, { model: squares.id, resolution: '2K', aspectRatio: '1:1' });
    expect(refuse([squares], fakePolicy, { model: squares.id, resolution: '1080p', aspectRatio: '1:1' })).toContain(
      'The catalog lists no 1080p size at 1:1',
    );
  });

  it('accepts one of the two alone on every real model that lists every pair', () => {
    for (const real of realModels.filter((candidate) => candidate.sizes !== null && candidate.durations !== null)) {
      if (real.id.startsWith('bytedance/seedance-2.0')) continue;
      for (const resolution of real.resolutions ?? []) resolve(realModels, realPolicy, { model: real.id, resolution });
      for (const aspectRatio of real.aspectRatios ?? [])
        resolve(realModels, realPolicy, { model: real.id, aspectRatio });
    }
  });

  it('reads 4K as 2160 pixels on its own, without another size to lean on', () => {
    const fourK = model({
      resolutions: ['720p', '4K'],
      aspectRatios: ['16:9', '1:1'],
      sizes: ['1280x720', '3840x2160', '2160x2160'],
    });
    expect(resolve([fourK], fakePolicy, { model: fourK.id, resolution: '4K', aspectRatio: '1:1' }).resolution).toBe(
      '4K',
    );
    refuse([fourK], fakePolicy, { model: fourK.id, resolution: '720p', aspectRatio: '1:1' });
  });

  it('does not confirm a pair at an aspect ratio label that is not a number pair', () => {
    const auto = model({ resolutions: ['720p'], aspectRatios: ['16:9', 'auto'], sizes: ['1280x720'] });
    expect(refuse([auto], fakePolicy, { model: auto.id, resolution: '720p', aspectRatio: 'auto' })).toContain(
      `The catalog lists no 720p size at auto for ${auto.id}`,
    );
    // Alone it is refused too: no size confirms it at any resolution. Without sizes the listed label is accepted.
    expect(refuse([auto], fakePolicy, { model: auto.id, aspectRatio: 'auto' })).toContain('lists no auto size');
    const unsized = model({ resolutions: ['720p'], aspectRatios: ['16:9', 'auto'], sizes: null });
    expect(resolve([unsized], fakePolicy, { model: unsized.id, aspectRatio: 'auto' }).aspectRatio).toBe('auto');
  });

  it('does not read a size or a ratio out of a longer string', () => {
    const odd = model({
      resolutions: ['720p'],
      aspectRatios: ['16:9', '1:1', 'about 4:3'],
      sizes: ['1280x720', '720x720 (beta)', '960x720'],
    });
    refuse([odd], fakePolicy, { model: odd.id, resolution: '720p', aspectRatio: '1:1' });
    refuse([odd], fakePolicy, { model: odd.id, resolution: '720p', aspectRatio: 'about 4:3' });
  });

  it('does not count more sizes at a ratio than resolutions as covering every resolution', () => {
    const extra = model({
      resolutions: ['480p', '720p'],
      aspectRatios: ['1:1'],
      sizes: ['720x720', '1080x1080', '1440x1440'],
    });
    refuse([extra], fakePolicy, { model: extra.id, resolution: '480p', aspectRatio: '1:1' });
  });

  // Each size is matched on its own. Comparing how many sizes a ratio has with how many resolutions there are would
  // let a size for another resolution confirm a pair that has no size.
  it('does not confirm a resolution that has no size at the ratio when the size count happens to match', () => {
    const mismatched = model({
      resolutions: ['480p', '720p'],
      aspectRatios: ['16:9', '1:1'],
      sizes: ['854x480', '1280x720', '720x720', '1080x1080'],
    });
    expect(
      resolve([mismatched], fakePolicy, { model: mismatched.id, resolution: '720p', aspectRatio: '1:1' }).resolution,
    ).toBe('720p');
    expect(
      refuse([mismatched], fakePolicy, { model: mismatched.id, resolution: '480p', aspectRatio: '1:1' }),
    ).toContain(`The catalog lists no 480p size at 1:1 for ${mismatched.id}`);
  });
});

describe('audio', () => {
  it.each<[string, boolean | null]>([
    [ids.textVideo, false],
    [ids.frameVideo, true],
    [ids.firstFrameVideo, null],
  ])('resolves an omitted generateAudio to false on %s (audio %s)', (id) => {
    expect(resolve(fakes, fakePolicy, { model: id }).generateAudio).toBe(false);
  });

  it.each([ids.textVideo, ids.frameVideo, ids.firstFrameVideo])('accepts an explicit false on %s', (id) => {
    expect(resolve(fakes, fakePolicy, { model: id, generateAudio: false }).generateAudio).toBe(false);
  });

  it('accepts true on a model whose audio is true', () => {
    expect(resolve(fakes, fakePolicy, { model: ids.frameVideo, generateAudio: true }).generateAudio).toBe(true);
  });

  it('refuses true on a model whose audio is false', () => {
    const message = refuse(fakes, fakePolicy, { model: ids.textVideo, generateAudio: true });
    expect(message).toContain(ids.textVideo);
    expect(message).toContain('audio');
  });

  it('refuses true on a model whose audio is not stated', () => {
    const message = refuse(fakes, fakePolicy, { model: ids.firstFrameVideo, generateAudio: true });
    expect(message).toContain('does not say whether this model can generate audio');
  });
});

describe('settings left out', () => {
  it('stays absent and lists what the provider chooses', () => {
    const resolved = resolve(fakes, fakePolicy, { model: ids.textVideo });
    expect(resolved).toEqual({
      model: ids.textVideo,
      usedDefaultModel: false,
      mode: 'text',
      frameImages: [],
      referenceImages: 0,
      generateAudio: false,
      providerChooses: ['duration', 'resolution', 'aspectRatio'],
    });
    expect(Object.keys(resolved)).not.toContain('duration');
  });

  it('has no duration, resolution or aspectRatio key, not even an undefined one', () => {
    const resolved = resolve(fakes, fakePolicy, { model: ids.textVideo });
    expect(Object.keys(resolved).sort()).toEqual([
      'frameImages',
      'generateAudio',
      'mode',
      'model',
      'providerChooses',
      'referenceImages',
      'usedDefaultModel',
    ]);
  });

  it('lists only what was left out', () => {
    const resolved = resolve(fakes, fakePolicy, { model: ids.textVideo, duration: 3, aspectRatio: '16:9' });
    expect(resolved.providerChooses).toEqual(['resolution']);
  });
});

describe('compatibleModels', () => {
  it.each<[string, Partial<VideoRequest>, string[]]>([
    ['a bare text request', {}, [ids.textVideo, ids.frameVideo, ids.firstFrameVideo, ids.referenceVideo]],
    ['a first frame', { frameImages: ['first_frame'] }, [ids.frameVideo, ids.firstFrameVideo, ids.referenceVideo]],
    ['a last frame', { frameImages: ['last_frame'] }, [ids.frameVideo]],
    ['two references', { referenceImages: 2 }, [ids.frameVideo, ids.referenceVideo]],
    ['a first frame with a reference', { frameImages: ['first_frame'], referenceImages: 1 }, [ids.referenceVideo]],
    ['audio', { generateAudio: true }, [ids.frameVideo, ids.referenceVideo]],
    ['five seconds', { duration: 5 }, [ids.textVideo, ids.frameVideo, ids.firstFrameVideo]],
    ['1080p at 9:16', { resolution: '1080p', aspectRatio: '9:16' }, [ids.frameVideo, ids.referenceVideo]],
    ['nothing fits', { duration: 99 }, []],
  ])('lists the fake models for %s', (_name, overrides, expected) => {
    expect(compatibleModels(fakes, fakePolicy, request(overrides))).toEqual(expected);
  });

  it('ignores request.model', () => {
    expect(compatibleModels(fakes, fakePolicy, request({ model: ids.avatar, frameImages: ['last_frame'] }))).toEqual([
      ids.frameVideo,
    ]);
  });

  it('returns nothing for a malformed request', () => {
    expect(compatibleModels(fakes, fakePolicy, request({ frameImages: ['first_frame', 'first_frame'] }))).toEqual([]);
  });

  it('agrees with resolveVideoRequest for every model over a grid of real requests', () => {
    const grid = requestGrid({
      frameImages: [[], ['first_frame'], ['last_frame'], ['first_frame', 'last_frame']],
      referenceImages: [0, 2],
      duration: [undefined, 5, 8],
      resolution: [undefined, '720p', '4k'],
      aspectRatio: [undefined, '16:9', '9:21'],
      generateAudio: [undefined, true, false],
    });
    expect(grid).toHaveLength(4 * 2 * 3 ** 4);
    let accepted = 0;
    let refused = 0;
    for (const base of grid) {
      const compatible = new Set(compatibleModels(realModels, realPolicy, base));
      for (const { id } of realModels) {
        const call = () => resolveVideoRequest(realModels, realPolicy, { ...base, model: id });
        if (compatible.has(id)) {
          expect(call().model).toBe(id);
          accepted += 1;
        } else {
          expect(call).toThrow(AppError);
          refused += 1;
        }
      }
    }
    // The grid must exercise both sides.
    expect(accepted).toBeGreaterThan(100);
    expect(refused).toBeGreaterThan(100);
  });
});

describe('no substitution', () => {
  const refusals: [string, ModelPolicy, Partial<VideoRequest>][] = [
    ['unknown explicit model', fakePolicy, { model: 'vendor/unknown' }],
    ['explicit model failing a check', fakePolicy, { model: ids.textVideo, duration: 8 }],
    ['no default', noDefaults, {}],
    ['default not in catalog', { ...fakePolicy, defaults: { ...fakePolicy.defaults, text: 'vendor/gone' } }, {}],
    ['default failing a check', fakePolicy, { duration: 8 }],
    ['explicit avatar', fakePolicy, { model: ids.avatar }],
    ['references to an unlisted model', fakePolicy, { model: ids.firstFrameVideo, referenceImages: 1 }],
    ['audio on an unstated model', fakePolicy, { model: ids.firstFrameVideo, generateAudio: true }],
  ];

  it.each(refusals)('throws and returns no other model for %s', (_name, policy, overrides) => {
    let result: unknown;
    expect(() => {
      result = resolveVideoRequest(fakes, policy, request(overrides));
    }).toThrow(AppError);
    expect(result).toBeUndefined();
    // There are compatible models to substitute; none was applied.
    expect(compatibleModels(fakes, policy, request(overrides)).length).toBeGreaterThan(0);
  });
});

describe('the real catalog fixture', () => {
  it('has the 30 models', () => {
    expect(realModels).toHaveLength(30);
  });

  it('resolves a bare text request to wan-3.0 without audio and leaves every setting to the provider', () => {
    expect(resolve(realModels, realPolicy, { model: 'alibaba/wan-3.0' })).toEqual({
      model: 'alibaba/wan-3.0',
      usedDefaultModel: false,
      mode: 'text',
      frameImages: [],
      referenceImages: 0,
      generateAudio: false,
      providerChooses: ['duration', 'resolution', 'aspectRatio'],
    });
  });

  it('resolves first and last frames on gemini-omni-1.2-flash', () => {
    const resolved = resolve(realModels, realPolicy, {
      model: 'google/gemini-omni-1.2-flash',
      frameImages: ['first_frame', 'last_frame'],
    });
    expect(resolved.frameImages).toEqual(['first_frame', 'last_frame']);
  });

  it('refuses a last frame on mischief-1', () => {
    expect(refuse(realModels, realPolicy, { model: 'tbc/mischief-1', frameImages: ['last_frame'] })).toContain(
      'tbc/mischief-1',
    );
  });

  it.each(['heygen/heygen-avatar-6', 'black-forest-labs/flux-video-edit'])(
    'refuses %s as not usable for generation',
    (id) => {
      expect(refuse(realModels, realPolicy, { model: id })).toContain(
        'does not show that this model generates video from a prompt',
      );
    },
  );

  it.each(['alibaba/happyhorse-1.1', 'tbc/mischief-1'])('refuses audio on %s', (id) => {
    expect(refuse(realModels, realPolicy, { model: id, generateAudio: true })).toContain(id);
  });

  it('confirms 9:21 at 720p on seedance-2.0 and refuses it at 480p, 1080p and 4K', () => {
    const seedance = 'bytedance/seedance-2.0';
    expect(resolve(realModels, realPolicy, { model: seedance, resolution: '720p', aspectRatio: '9:21' }).model).toBe(
      seedance,
    );
    for (const resolution of ['480p', '1080p', '4K'])
      expect(refuse(realModels, realPolicy, { model: seedance, resolution, aspectRatio: '9:21' })).toContain(
        `The catalog lists no ${resolution} size at 9:21 for ${seedance}`,
      );
  });

  it('confirms 4:3 at 480p on seedance-2.5', () => {
    expect(
      resolve(realModels, realPolicy, { model: 'bytedance/seedance-2.5', resolution: '480p', aspectRatio: '4:3' })
        .resolution,
    ).toBe('480p');
  });

  it.each(realModels.filter((entry) => entry.sizes !== null).map((entry) => [entry.id, entry] as const))(
    'confirms exactly as many resolution and ratio pairs as %s lists sizes',
    (_id, entry) => {
      let confirmed = 0;
      for (const resolution of entry.resolutions ?? [])
        for (const aspectRatio of entry.aspectRatios ?? []) {
          try {
            resolveVideoRequest(realModels, realPolicy, request({ model: entry.id, resolution, aspectRatio }));
            confirmed += 1;
          } catch (error) {
            if (!(error instanceof AppError)) throw error;
          }
        }
      expect(confirmed).toBe(entry.sizes?.length);
    },
  );
});

describe('refusal messages', () => {
  it('names the chosen model and the offending value, lists compatible ids, and says nothing was submitted', () => {
    const message = refuse(realModels, realPolicy, { model: 'tbc/mischief-1', duration: 7 });
    expect(message).toContain('tbc/mischief-1');
    expect(message).toContain('7');
    expect(message).toContain('alibaba/wan-3.0');
    expect(message).toMatch(/Nothing was submitted[^]*choose/);
  });

  it('lists at most 10 compatible models, then how many more', () => {
    const compatible = compatibleModels(realModels, realPolicy, request());
    expect(compatible).toHaveLength(24);
    const message = refuse(realModels, realPolicy, { model: 'heygen/heygen-avatar-6' });
    // Whole words: some ids are prefixes of others (google/veo-3.1, google/veo-3.1-fast).
    const words = new Set(message.split(/[\s,]+/).map((word) => word.replace(/\.$/, '')));
    for (const id of compatible.slice(0, 10)) expect(words).toContain(id);
    for (const id of compatible.slice(10)) expect(words).not.toContain(id);
    expect(message).toContain('and 14 more');
  });

  it('says when no model supports the combination', () => {
    const message = refuse(fakes, fakePolicy, { model: ids.textVideo, duration: 99 });
    expect(message).toContain('No model in the catalog supports this combination');
  });

  it('lists exactly ten compatible models without a "more" count', () => {
    const ten = Array.from({ length: 10 }, (_, index) => model({ id: `test/audio-${index}` }));
    const silent = model({ id: 'test/silent', audio: false });
    const message = refuse([...ten, silent], fakePolicy, { model: silent.id, generateAudio: true });
    for (const { id } of ten) expect(message).toContain(id);
    expect(message).not.toContain('more');
  });
});

describe('a request without a model', () => {
  const policy: ModelPolicy = {
    defaults: { text: 'alibaba/wan-3.0', image: 'google/veo-3.1-lite', reference: 'alibaba/wan-3.0' },
    referenceModels: realPolicy.referenceModels,
  };

  it('resolves only to the default for its mode, with exactly the settings asked for, over a grid', () => {
    const grid = requestGrid({
      frameImages: [[], ['first_frame'], ['last_frame'], ['last_frame', 'first_frame']],
      referenceImages: [0, 1, 5],
      duration: [undefined, 4, 8],
      resolution: [undefined, '720P', '1080p'],
      aspectRatio: [undefined, '16:9', '1:1'],
      generateAudio: [undefined, true, false],
    });
    expect(grid).toHaveLength(4 * 3 ** 5);
    let accepted = 0;
    let refused = 0;
    for (const asked of grid) {
      const mode = asked.frameImages.length > 0 ? 'image' : asked.referenceImages > 0 ? 'reference' : 'text';
      let resolved: ReturnType<typeof resolveVideoRequest>;
      try {
        resolved = resolveVideoRequest(realModels, policy, asked);
      } catch (error) {
        expect(error).toBeInstanceOf(AppError);
        refused += 1;
        continue;
      }
      accepted += 1;
      expect(resolved.model).toBe(policy.defaults[mode]);
      expect(resolved.usedDefaultModel).toBe(true);
      expect(resolved.mode).toBe(mode);
      expect([...resolved.frameImages].sort()).toEqual([...asked.frameImages].sort());
      expect(resolved.referenceImages).toBe(asked.referenceImages);
      expect(resolved.duration).toBe(asked.duration);
      expect(resolved.resolution?.toLowerCase()).toBe(asked.resolution?.toLowerCase());
      expect(resolved.aspectRatio).toBe(asked.aspectRatio);
      expect(resolved.generateAudio).toBe(asked.generateAudio ?? false);
    }
    expect(accepted).toBeGreaterThan(50);
    expect(refused).toBeGreaterThan(50);
  });
});
