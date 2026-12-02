import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { VideoModel } from '../../src/openrouter/catalog.ts';
import { createOpenRouterClient, OpenRouterError } from '../../src/openrouter/client.ts';
import { createFakeOpenRouterClient, fakeModelIds, fakeVideoModels } from '../../src/openrouter/fake.ts';
import { selectOpenRouterClient } from '../../src/openrouter/provider.ts';

// The real catalog response of 2 December 2026, with the descriptions emptied. Nothing here reaches a network.
const fixtureText = readFileSync(new URL('../fixtures/openrouter-video-models.json', import.meta.url), 'utf8');

interface RawModality {
  type: string;
  supported_inputs?: { role?: { values?: unknown[] } };
}
interface RawRecord {
  id: string;
  supported_frame_images: string[] | null;
  supported_durations: number[] | null;
  supported_resolutions: string[] | null;
  supported_aspect_ratios: string[] | null;
  supported_sizes: string[] | null;
  input_modalities: RawModality[];
  output_modalities: Array<{ supported_parameters?: Record<string, { values?: unknown[] } | undefined> }>;
  [key: string]: unknown;
}
const fixture = () => JSON.parse(fixtureText) as { data: RawRecord[] };

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function listWith(respond: () => Response | Promise<Response>) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => respond());
  const client = createOpenRouterClient({ fetch });
  return { fetch, models: client.listVideoModels() };
}

const catalogOf = async (records: unknown[]) => listWith(() => jsonResponse({ data: records })).models;

// A minimal record that parses, with every capability declared. Each edge test changes one field.
const record = (overrides: Record<string, unknown> = {}) => ({
  id: 'vendor/model',
  name: 'Vendor: Model',
  supported_resolutions: ['720p'],
  supported_aspect_ratios: ['16:9'],
  supported_sizes: ['1280x720'],
  supported_durations: [4, 8],
  supported_frame_images: ['first_frame', 'last_frame'],
  generate_audio: true,
  input_modalities: [
    { type: 'text' },
    { type: 'image', supported_inputs: { role: { type: 'enum', values: ['first_frame', 'last_frame'] } } },
  ],
  output_modalities: [{ type: 'video' }],
  ...overrides,
});

describe('listVideoModels against the live catalog fixture', () => {
  it('loads all 30 models in catalog order', async () => {
    const models = await listWith(() => new Response(fixtureText, { status: 200 })).models;
    expect(models).toHaveLength(30);
    expect(models.map((model) => model.id)).toEqual(fixture().data.map((raw) => raw.id));
  });

  it.each<[string, Partial<VideoModel>]>([
    [
      'google/gemini-omni-1.2-flash',
      {
        name: 'Google: Gemini Omni 1.2 Flash',
        inputs: ['text', 'image', 'video'],
        frameRoles: ['first_frame', 'last_frame'],
        durations: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
        resolutions: ['720p', '1080p', '4K', '360p'],
        aspectRatios: ['16:9', '9:16'],
        sizes: ['1280x720', '720x1280', '1920x1080', '1080x1920', '3840x2160', '2160x3840', '640x360', '360x640'],
        audio: true,
      },
    ],
    [
      'tbc/mischief-1',
      {
        inputs: ['text', 'image'],
        frameRoles: ['first_frame'],
        durations: [3, 5],
        resolutions: ['480p', '720p'],
        aspectRatios: ['16:9'],
        sizes: ['854x480', '1280x720'],
        audio: false,
      },
    ],
    ['alibaba/happyhorse-1.1', { frameRoles: ['first_frame'], audio: null }],
    ['heygen/heygen-avatar-6', { inputs: ['text', 'image', 'video', 'audio'], frameRoles: [], durations: null }],
    ['black-forest-labs/flux-video-edit', { resolutions: null, aspectRatios: null, sizes: null, durations: null }],
    ['google/veo-3.1-lite', { durations: [4, 6, 8] }],
  ])('normalizes %s', async (id, expected) => {
    const models = await listWith(() => new Response(fixtureText, { status: 200 })).models;
    expect(models.find((model) => model.id === id)).toMatchObject(expected);
  });

  it('drops the "provider chooses" -1 duration', async () => {
    const models = await listWith(() => new Response(fixtureText, { status: 200 })).models;
    const seedance = models.find((model) => model.id === 'bytedance/seedance-2.5-flash');
    expect(seedance?.durations?.[0]).toBe(4);
    expect(seedance?.durations).not.toContain(-1);
    expect(seedance?.durations).toHaveLength(27);
  });

  it('returns plain data', async () => {
    const models = await listWith(() => new Response(fixtureText, { status: 200 })).models;
    expect(JSON.parse(JSON.stringify(models))).toEqual(models);
  });
});

describe('the verified catalog schema', () => {
  // These hold for every record of the fixture. If OpenRouter breaks one, the normalization rules need a rethink.
  const roleValues = (raw: RawRecord) =>
    raw.input_modalities.find((modality) => modality.type === 'image')?.supported_inputs?.role?.values ?? [];

  it.each(fixture().data.map((raw) => [raw.id, raw] as const))(
    'states the frame roles and output parameters of %s consistently',
    (_id, raw) => {
      expect(raw.supported_frame_images ?? []).toEqual(roleValues(raw));
      const parameters = raw.output_modalities[0]?.supported_parameters ?? {};
      expect(parameters.duration?.values ?? null).toEqual(raw.supported_durations);
      expect(parameters.resolution?.values ?? null).toEqual(raw.supported_resolutions);
      expect(parameters.aspect_ratio?.values ?? null).toEqual(raw.supported_aspect_ratios);
      expect(parameters.size?.values ?? null).toEqual(raw.supported_sizes);
    },
  );
});

describe('listVideoModels request', () => {
  it('sends one keyless GET to the fixed catalog endpoint with no redirects and an abort signal', async () => {
    const { fetch, models } = listWith(() => jsonResponse({ data: [] }));
    await models;
    expect(fetch).toHaveBeenCalledTimes(1);
    const [input, init] = fetch.mock.calls[0] ?? [];
    expect(input).toBe('https://openrouter.ai/api/v1/videos/models');
    expect(init?.method).toBe('GET');
    expect(init?.redirect).toBe('manual');
    expect(init?.credentials).toBe('omit');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(new Headers(init?.headers).has('authorization')).toBe(false);
    expect(new Headers(init?.headers).has('cookie')).toBe(false);
    expect(init?.body).toBeUndefined();
  });

  it('carries no key even after the same client has verified one', async () => {
    const apiKey = `sk-or-v1-${'a'.repeat(64)}`;
    const fetch = vi.fn<typeof globalThis.fetch>(async (input) =>
      input === 'https://openrouter.ai/api/v1/key'
        ? jsonResponse({ data: { limit: null, limit_remaining: null, limit_reset: null, expires_at: null } })
        : jsonResponse({ data: [record()] }),
    );
    const client = createOpenRouterClient({ fetch });
    expect((await client.verifyKey(apiKey, new Date('2026-12-02T00:00:00Z'))).status).toBe('connected');
    await client.listVideoModels();
    const [keyCall, catalogCall] = fetch.mock.calls;
    // The key request did carry the key, so the absence below is not an accident of the stub.
    expect(new Headers(keyCall?.[1]?.headers).get('authorization')).toBe(`Bearer ${apiKey}`);
    expect(catalogCall?.[0]).toBe('https://openrouter.ai/api/v1/videos/models');
    expect(new Headers(catalogCall?.[1]?.headers).has('authorization')).toBe(false);
  });

  it('reports a thrown fetch as an OpenRouterError without its cause', async () => {
    const error = await listWith(() => {
      throw new TypeError('fetch failed');
    }).models.catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(OpenRouterError);
    expect(error).toMatchObject({ status: null });
    expect((error as OpenRouterError).cause).toBeUndefined();
  });

  it.each([404, 429, 500, 503])('carries HTTP %i on the error', async (status) => {
    const error = await listWith(() => jsonResponse({ error: { message: 'nope' } }, status)).models.catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(OpenRouterError);
    expect(error).toMatchObject({ status });
  });

  it.each([301, 302, 307, 308])('does not follow a %i redirect', async (status) => {
    const { fetch, models } = listWith(
      () => new Response(null, { status, headers: { location: 'https://attacker.example/models' } }),
    );
    await expect(models).rejects.toMatchObject({ name: 'OpenRouterError', status });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('refuses a body that is not JSON', async () => {
    await expect(listWith(() => new Response('<html>ok</html>', { status: 200 })).models).rejects.toBeInstanceOf(
      OpenRouterError,
    );
  });

  it.each([
    ['no data', {}],
    ['null data', { data: null }],
    ['object data', { data: {} }],
    ['string data', { data: 'x' }],
    ['a bare array', []],
    ['null', null],
  ])('refuses a 200 with %s', async (_name, body) => {
    await expect(listWith(() => jsonResponse(body)).models).rejects.toBeInstanceOf(OpenRouterError);
  });
});

describe('listVideoModels parsing', () => {
  it('accepts the minimal record as fully declared', async () => {
    await expect(catalogOf([record()])).resolves.toEqual([
      {
        id: 'vendor/model',
        name: 'Vendor: Model',
        inputs: ['text', 'image'],
        frameRoles: ['first_frame', 'last_frame'],
        durations: [4, 8],
        resolutions: ['720p'],
        aspectRatios: ['16:9'],
        sizes: ['1280x720'],
        audio: true,
      },
    ]);
  });

  it.each<[string, unknown]>([
    ['a missing id', record({ id: undefined })],
    ['an empty id', record({ id: '' })],
    ['a numeric id', record({ id: 7 })],
    ['a missing name', record({ name: undefined })],
    ['string durations', record({ supported_durations: '4' })],
    ['a non-numeric duration', record({ supported_durations: [4, '8'] })],
    ['a non-string resolution', record({ supported_resolutions: [720] })],
    ['an object aspect ratio list', record({ supported_aspect_ratios: { 0: '16:9' } })],
    ['a string size list', record({ supported_sizes: '1280x720' })],
    ['a string frame list', record({ supported_frame_images: 'first_frame' })],
    ['a modality without a type', record({ input_modalities: [{}] })],
    ['a malformed role statement', record({ input_modalities: [{ type: 'image', supported_inputs: { role: 'x' } }] })],
    ['a string', 'vendor/model'],
    ['null', null],
  ])('drops a record with %s and still loads the rest', async (_name, bad) => {
    const models = await catalogOf([record({ id: 'vendor/before' }), bad, record({ id: 'vendor/after' })]);
    expect(models.map((model) => model.id)).toEqual(['vendor/before', 'vendor/after']);
  });

  it('keeps only the frame roles both statements declare', async () => {
    const [model] = await catalogOf([
      record({
        supported_frame_images: ['first_frame', 'last_frame'],
        input_modalities: [
          { type: 'text' },
          { type: 'image', supported_inputs: { role: { type: 'enum', values: ['last_frame', 'reference'] } } },
        ],
      }),
    ]);
    expect(model?.frameRoles).toEqual(['last_frame']);
  });

  it('declares no frame roles when the image modality is absent', async () => {
    const [model] = await catalogOf([
      record({ supported_frame_images: ['first_frame', 'last_frame'], input_modalities: [{ type: 'text' }] }),
    ]);
    expect(model?.frameRoles).toEqual([]);
    expect(model?.inputs).toEqual(['text']);
  });

  it('declares no frame roles when the image modality states none', async () => {
    const [model] = await catalogOf([
      record({ supported_frame_images: ['first_frame'], input_modalities: [{ type: 'text' }, { type: 'image' }] }),
    ]);
    expect(model?.frameRoles).toEqual([]);
  });

  it('takes frame roles from the image modality only, never from another modality', async () => {
    const roles = { role: { type: 'enum', values: ['first_frame', 'last_frame'] } };
    const [model] = await catalogOf([
      record({
        supported_frame_images: ['first_frame', 'last_frame'],
        input_modalities: [{ type: 'text' }, { type: 'image' }, { type: 'video', supported_inputs: roles }],
      }),
    ]);
    expect(model?.frameRoles).toEqual([]);
  });

  it('declares no frame roles when supported_frame_images is null', async () => {
    const [model] = await catalogOf([record({ supported_frame_images: null })]);
    expect(model?.frameRoles).toEqual([]);
  });

  it('ignores unknown frame roles', async () => {
    const roles = ['first_frame', 'middle_frame', 'reference'];
    const [model] = await catalogOf([
      record({
        supported_frame_images: roles,
        input_modalities: [{ type: 'image', supported_inputs: { role: { type: 'enum', values: roles } } }],
      }),
    ]);
    expect(model?.frameRoles).toEqual(['first_frame']);
  });

  it('keeps positive whole durations, de-duplicated and ascending', async () => {
    const [model] = await catalogOf([record({ supported_durations: [-1, 8, 0, 4.5, 4, 8, 2] })]);
    expect(model?.durations).toEqual([2, 4, 8]);
  });

  it.each([
    ['only -1', [-1]],
    ['an empty list', []],
    ['null', null],
    ['absent', undefined],
  ])('declares no durations for %s', async (_name, durations) => {
    const [model] = await catalogOf([record({ supported_durations: durations })]);
    expect(model?.durations).toBeNull();
  });

  it('keeps non-empty format strings as given, de-duplicated', async () => {
    const [model] = await catalogOf([
      record({
        supported_resolutions: ['1080p', '', '720p', '1080p'],
        supported_aspect_ratios: ['', ''],
        supported_sizes: null,
      }),
    ]);
    expect(model).toMatchObject({ resolutions: ['1080p', '720p'], aspectRatios: null, sizes: null });
  });

  it.each([
    ['a string', 'true'],
    ['a number', 1],
    ['an object', { enabled: true }],
    ['null', null],
    ['absent', undefined],
  ])('reports generate_audio given as %s as not stated', async (_name, value) => {
    const [model] = await catalogOf([record({ generate_audio: value })]);
    expect(model?.audio).toBeNull();
  });

  it('keeps known input types once and ignores unknown ones', async () => {
    const [model] = await catalogOf([
      record({ input_modalities: [{ type: 'text' }, { type: 'hologram' }, { type: 'audio' }, { type: 'text' }] }),
    ]);
    expect(model?.inputs).toEqual(['text', 'audio']);
  });

  it('declares no inputs and no roles when input_modalities is absent', async () => {
    const [model] = await catalogOf([record({ input_modalities: undefined })]);
    expect(model).toMatchObject({ inputs: [], frameRoles: [] });
  });

  it('keeps the first of two records with the same id', async () => {
    const models = await catalogOf([
      record({ name: 'First', supported_durations: [4] }),
      record({ name: 'Second', supported_durations: [4, 8, 12] }),
    ]);
    expect(models).toHaveLength(1);
    expect(models[0]).toMatchObject({ name: 'First', durations: [4] });
  });
});

describe('the fake catalog', () => {
  it('lists the synthetic fixture/ models and never calls fetch', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const models = await selectOpenRouterClient('fake', fetch).listVideoModels();
    expect(fetch).not.toHaveBeenCalled();
    expect(models).toEqual(fakeVideoModels);
    expect(models.length).toBeGreaterThanOrEqual(5);
    for (const model of models) expect(model.id.startsWith('fixture/')).toBe(true);
    expect(models.map((model) => model.id)).toEqual(expect.arrayContaining(Object.values(fakeModelIds)));
  });

  it.each<[string, VideoModel]>([
    [
      fakeModelIds.textVideo,
      {
        id: 'fixture/text-video',
        name: 'Fixture: Text Video',
        inputs: ['text'],
        frameRoles: [],
        durations: [3, 5],
        resolutions: ['480p', '720p'],
        aspectRatios: ['16:9', '9:16'],
        sizes: ['854x480', '480x854', '1280x720', '720x1280'],
        audio: false,
      },
    ],
    [
      fakeModelIds.frameVideo,
      {
        id: 'fixture/frame-video',
        name: 'Fixture: Frame Video',
        inputs: ['text', 'image'],
        frameRoles: ['first_frame', 'last_frame'],
        durations: [3, 4, 5, 6, 7, 8],
        resolutions: ['480p', '720p', '1080p'],
        aspectRatios: ['16:9', '9:16', '1:1'],
        sizes: null,
        audio: true,
      },
    ],
    [
      fakeModelIds.firstFrameVideo,
      {
        id: 'fixture/first-frame-video',
        name: 'Fixture: First Frame Video',
        inputs: ['text', 'image'],
        frameRoles: ['first_frame'],
        durations: [5, 10],
        resolutions: ['720p'],
        aspectRatios: ['16:9'],
        sizes: ['1280x720'],
        audio: null,
      },
    ],
    [
      fakeModelIds.referenceVideo,
      {
        id: 'fixture/reference-video',
        name: 'Fixture: Reference Video',
        inputs: ['text', 'image'],
        frameRoles: ['first_frame'],
        durations: [4, 6, 8],
        resolutions: ['720p', '1080p'],
        aspectRatios: ['16:9', '9:16'],
        sizes: null,
        audio: true,
      },
    ],
    [
      fakeModelIds.avatar,
      {
        id: 'fixture/avatar',
        name: 'Fixture: Avatar',
        inputs: ['text', 'image', 'audio'],
        frameRoles: [],
        durations: null,
        resolutions: ['1080p'],
        aspectRatios: null,
        sizes: null,
        audio: false,
      },
    ],
  ])('declares %s', async (id, expected) => {
    const models = await createFakeOpenRouterClient().listVideoModels();
    expect(models.find((model) => model.id === id)).toEqual(expected);
  });

  it('returns a fresh copy, so a caller cannot change the next answer', async () => {
    const client = createFakeOpenRouterClient();
    const first = await client.listVideoModels();
    first.pop();
    const [model] = first;
    if (!model) throw new Error('The fake catalog is empty.');
    (model.frameRoles as string[]).push('last_frame');
    (model.inputs as string[]).length = 0;
    model.durations = [1];
    expect(await client.listVideoModels()).toEqual(fakeVideoModels);
    expect(fakeVideoModels.find((entry) => entry.id === fakeModelIds.textVideo)?.frameRoles).toEqual([]);
  });
});
