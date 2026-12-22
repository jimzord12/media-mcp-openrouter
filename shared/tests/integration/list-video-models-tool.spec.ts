import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { fakeModelIds, fakeVideoModels } from '../../src/openrouter/fake.ts';
import type { TestApp } from '../support/app.ts';
import { connectClient } from '../support/mcp.ts';
import { textVideoPrompt } from '../support/video-jobs.ts';
import {
  callGenerateVideo,
  countingModelCatalog,
  createToolUser,
  expectToolRefusal,
  expectToolReply,
  failingModelCatalog,
  newRequestId,
  supportingModels,
  type ToolResult,
  videoToolApp,
} from '../support/video-tool.ts';
import { createTestDatabase } from './helpers.ts';

// The list_video_models tool through MCP, on the fake catalog: its listing, the list, one model, every refusal,
// and that generate_video accepts what it lists. What each entry holds is pinned in the unit spec.

const offeredIds = [
  fakeModelIds.textVideo,
  fakeModelIds.frameVideo,
  fakeModelIds.firstFrameVideo,
  fakeModelIds.referenceVideo,
];

const schemaRefusal = { startsWith: 'Input validation error: Invalid arguments for tool list_video_models:' };
const catalogUnavailable =
  'The video model catalog is unavailable right now, so the request was not validated and nothing was submitted. Try again shortly.';
const resolverRefusal = (reason: string) =>
  `${reason} ${supportingModels(offeredIds)} Nothing was submitted: choose a model and settings, then try again.`;

interface ListedModel {
  id: string;
  durations: number[];
  resolutions: string[] | null;
  aspect_ratios: string[] | null;
}

/** Calls list_video_models through a real MCP client; without `args` the call carries no `arguments` at all. */
async function callListVideoModels(
  app: Pick<TestApp, 'fetch'>,
  token: string,
  args?: Record<string, unknown>,
): Promise<ToolResult> {
  const { client } = await connectClient(app, token, 'auto');
  try {
    return await client.callTool({ name: 'list_video_models', ...(args === undefined ? {} : { arguments: args }) });
  } finally {
    await client.close();
  }
}

/** The models of a successful reply, which holds nothing else. */
function listedModels(result: ToolResult): ListedModel[] {
  const reply = expectToolReply(result);
  expect(Object.keys(reply)).toEqual(['models']);
  return reply.models as ListedModel[];
}

describe('list_video_models tool', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let token: string;
  const db = () => database.handle.db;

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    // The tool needs no OpenRouter key, so its user has none.
    ({ token } = await createToolUser(database.handle.db, { withKey: false }));
  });
  afterAll(() => database?.drop());

  it('is listed eleventh and last, with a strict schema of one optional field, its title, annotations and description', async () => {
    const { app } = videoToolApp(db());
    const { client } = await connectClient(app, token, 'auto');
    const { tools } = await client.listTools();
    await client.close();

    expect(tools).toHaveLength(11);
    const tool = tools[10];
    expect(tool?.name).toBe('list_video_models');
    expect(tool?.title).toBe('Video models');
    const schema = tool?.inputSchema as Record<string, unknown>;
    expect(schema.type).toBe('object');
    expect(schema.properties).toEqual({ model: { type: 'string', minLength: 1, maxLength: 200 } });
    expect(schema.additionalProperties).toBe(false);
    expect(schema).not.toHaveProperty('required');
    expect(JSON.stringify(schema)).not.toContain('anyOf');
    expect(tool?.annotations).toEqual({ readOnlyHint: true, idempotentHint: true, openWorldHint: true });
    for (const part of [
      'generate_video',
      'a duration and a resolution',
      'aspect ratio too',
      'null cannot be requested',
      'needs a model named',
      'Prices are not shown',
      'starts nothing',
    ]) {
      expect(tool?.description).toContain(part);
    }
  });

  it('lists the offered models in catalog order, reading the catalog once', async () => {
    const { catalog, reads } = countingModelCatalog();
    const { app } = videoToolApp(db(), { modelCatalog: catalog });

    const models = listedModels(await callListVideoModels(app, token, {}));

    expect(models.map((model) => model.id)).toEqual(offeredIds);
    expect(reads()).toBe(1);
  });

  it('answers a call without arguments as it answers an empty object', async () => {
    const { app } = videoToolApp(db());

    const withoutArguments = listedModels(await callListVideoModels(app, token));

    expect(withoutArguments).toHaveLength(offeredIds.length);
    expect(withoutArguments).toEqual(listedModels(await callListVideoModels(app, token, {})));
  });

  it('gives only the model asked for, equal to its entry in the list', async () => {
    const { app } = videoToolApp(db());
    const all = listedModels(await callListVideoModels(app, token, {}));

    const one = listedModels(await callListVideoModels(app, token, { model: 'fixture/frame-video' }));

    expect(one).toHaveLength(1);
    expect(one[0]?.id).toBe('fixture/frame-video');
    expect(one).toEqual(all.filter((model) => model.id === 'fixture/frame-video'));
  });

  it('answers a catalog with no offered model with an empty list', async () => {
    const { app } = videoToolApp(db(), {
      models: fakeVideoModels.filter((model) => model.id === fakeModelIds.avatar),
    });

    expect(listedModels(await callListVideoModels(app, token, {}))).toEqual([]);
  });

  it('answers the list when the provider is openrouter', async () => {
    const { app } = videoToolApp(db(), { mediaProvider: 'openrouter' });

    const models = listedModels(await callListVideoModels(app, token, {}));

    expect(models.map((model) => model.id)).toEqual(offeredIds);
  });

  it('lists options that generate_video accepts', async () => {
    const { app, fake } = videoToolApp(db());
    const { token: tokenWithKey } = await createToolUser(db());
    const [model] = listedModels(await callListVideoModels(app, tokenWithKey, {}));

    const reply = expectToolReply(
      await callGenerateVideo(app, tokenWithKey, {
        request_id: newRequestId(),
        prompt: textVideoPrompt,
        model: model?.id,
        duration: model?.durations[0],
        resolution: model?.resolutions?.[0],
        aspect_ratio: model?.aspect_ratios?.[0],
      }),
    );

    expect(reply).toMatchObject({ status: 'submitted', model: model?.id });
    expect(fake.submissions).toHaveLength(1);
  });

  describe('refusals', () => {
    it.each([
      [
        'a model that is not in the catalog',
        'fixture/none',
        resolverRefusal("fixture/none is not in OpenRouter's video model catalog."),
      ],
      [
        'a model that is in the catalog but not offered',
        'fixture/avatar',
        resolverRefusal(
          'fixture/avatar cannot be used: the catalog does not show that this model generates video from a prompt.',
        ),
      ],
      ['a model of white space only', '   ', 'The model must not be empty. Nothing was submitted.'],
    ])('refuses %s', async (_name, model, text) => {
      const { app } = videoToolApp(db());

      expectToolRefusal(await callListVideoModels(app, token, { model }), text);
    });

    it.each([
      ['an empty model', { model: '' }],
      ['a model of 201 characters', { model: 'm'.repeat(201) }],
      ['an unknown key', { mode: 'text' }],
    ])('refuses %s by the schema', async (_name, args) => {
      const { app } = videoToolApp(db());

      expectToolRefusal(await callListVideoModels(app, token, args), schemaRefusal);
    });

    it.each([
      ['no model is named', {}],
      // The catalog is read before the model is looked at, so its refusal comes first.
      ['a blank model is named', { model: '   ' }],
    ])('refuses when the catalog has no usable copy and %s', async (_name, args) => {
      const { app } = videoToolApp(db(), { modelCatalog: failingModelCatalog().catalog });

      expectToolRefusal(await callListVideoModels(app, token, args), catalogUnavailable);
    });

    it('answers an unexpected failure with the generic text, and logs it under the tool name', async () => {
      const { app, log } = videoToolApp(db(), {
        modelCatalog: {
          models: async () => {
            throw new Error('synthetic failure');
          },
        },
      });

      expectToolRefusal(await callListVideoModels(app, token, {}), 'Media service unavailable');
      expect(log.records()).toContainEqual(expect.objectContaining({ tool: 'list_video_models', msg: 'tool failed' }));
    });
  });
});
