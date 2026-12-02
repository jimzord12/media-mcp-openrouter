import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/errors.ts';
import type { VideoModel } from '../../src/openrouter/catalog.ts';
import { createModelCatalog, type ModelCatalog } from '../../src/openrouter/catalog-cache.ts';
import { OpenRouterError } from '../../src/openrouter/client.ts';
import { fakeVideoModels } from '../../src/openrouter/fake.ts';
import { captureLog } from '../support/log.ts';

const ttlMs = 60 * 60_000;
const maxStaleMs = 24 * 60 * 60_000;
const cooldownMs = 60_000;

type Outcome = VideoModel[] | Error;

/** A stub client that answers from a queue of outcomes, and a clock the test moves by hand. */
function setup(outcomes: Outcome[] = []) {
  let time = 1_000_000;
  const queue = [...outcomes];
  const calls: number[] = [];
  const log = captureLog();
  const client = {
    async listVideoModels(): Promise<VideoModel[]> {
      calls.push(time);
      const next = queue.shift() ?? structuredClone(fakeVideoModels as VideoModel[]);
      if (next instanceof Error) throw next;
      return next;
    },
  };
  const catalog = createModelCatalog({ client, ttlMs, maxStaleMs, logger: log.logger, now: () => time });
  return {
    catalog,
    calls,
    log,
    queue,
    advance: (ms: number) => {
      time += ms;
    },
  };
}

const models = (...ids: string[]): VideoModel[] =>
  ids.map((id) => ({ ...structuredClone(fakeVideoModels[0] as VideoModel), id }));

const ids = (list: readonly VideoModel[]) => list.map((model) => model.id);

async function unavailable(catalog: ModelCatalog): Promise<AppError> {
  const error = await catalog.models().then(
    () => null,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(AppError);
  const appError = error as AppError;
  expect([appError.code, appError.status, appError.expose]).toEqual(['catalog_unavailable', 503, true]);
  return appError;
}

describe('createModelCatalog', () => {
  it('does not call the provider until a caller asks', () => {
    const { calls } = setup();
    expect(calls).toEqual([]);
  });

  it('fetches on first use and serves a copy younger than the TTL without a provider call', async () => {
    const { catalog, calls, advance } = setup([models('a/one')]);
    expect(ids(await catalog.models())).toEqual(['a/one']);
    advance(ttlMs - 1);
    expect(ids(await catalog.models())).toEqual(['a/one']);
    expect(calls).toHaveLength(1);
  });

  // Boundary: a copy whose age is exactly the TTL is expired and is refreshed.
  it('refreshes a copy whose age is exactly the TTL', async () => {
    const { catalog, calls, advance } = setup([models('a/one'), models('a/two')]);
    await catalog.models();
    advance(ttlMs);
    expect(ids(await catalog.models())).toEqual(['a/two']);
    expect(calls).toHaveLength(2);
  });

  it('shares one provider call among concurrent callers', async () => {
    const { catalog, calls } = setup([models('a/one')]);
    const results = await Promise.all(Array.from({ length: 5 }, () => catalog.models()));
    expect(calls).toHaveLength(1);
    for (const result of results) expect(ids(result)).toEqual(['a/one']);
  });

  it('shares one failed provider call among concurrent callers and clears it afterwards', async () => {
    const { catalog, calls, advance } = setup([new OpenRouterError(502), models('a/one')]);
    const results = await Promise.allSettled(Array.from({ length: 3 }, () => catalog.models()));
    expect(calls).toHaveLength(1);
    for (const result of results) expect(result.status).toBe('rejected');
    advance(cooldownMs);
    expect(ids(await catalog.models())).toEqual(['a/one']);
    expect(calls).toHaveLength(2);
  });

  it('serves a stale copy after a failed refresh and logs a warning', async () => {
    const { catalog, calls, advance, log } = setup([models('a/one'), new OpenRouterError(503)]);
    await catalog.models();
    advance(ttlMs + 5);
    expect(ids(await catalog.models())).toEqual(['a/one']);
    expect(calls).toHaveLength(2);
    const warning = log.records().find((record) => record.level === 40);
    expect(warning).toBeDefined();
    expect(log.text()).toContain('OpenRouter returned HTTP 503.');
  });

  it('waits out the cooldown after a failed refresh, serving the stale copy meanwhile', async () => {
    const { catalog, calls, advance } = setup([models('a/one'), new OpenRouterError(), models('a/two')]);
    await catalog.models();
    advance(ttlMs);
    await catalog.models();
    expect(calls).toHaveLength(2);
    advance(cooldownMs - 1);
    expect(ids(await catalog.models())).toEqual(['a/one']);
    expect(calls).toHaveLength(2);
    advance(1);
    expect(ids(await catalog.models())).toEqual(['a/two']);
    expect(calls).toHaveLength(3);
  });

  it('replaces the copy after recovery and counts its age from the new fetch', async () => {
    const { catalog, calls, advance } = setup([models('a/one'), new OpenRouterError(), models('a/two')]);
    await catalog.models();
    advance(ttlMs);
    await catalog.models();
    advance(cooldownMs);
    expect(ids(await catalog.models())).toEqual(['a/two']);
    advance(ttlMs - 1);
    expect(ids(await catalog.models())).toEqual(['a/two']);
    expect(calls).toHaveLength(3);
  });

  // Boundary: a copy whose age is exactly the maximum staleness is still served; one millisecond older is not.
  it('serves a stale copy aged exactly the maximum staleness and refuses one a millisecond older', async () => {
    const atLimit = setup([models('a/one'), new OpenRouterError()]);
    await atLimit.catalog.models();
    atLimit.advance(maxStaleMs);
    expect(ids(await atLimit.catalog.models())).toEqual(['a/one']);

    const beyond = setup([models('a/one'), new OpenRouterError()]);
    await beyond.catalog.models();
    beyond.advance(maxStaleMs + 1);
    await unavailable(beyond.catalog);
  });

  it('counts a stale copy’s age from its original fetch, not from the failed refresh', async () => {
    const { catalog, calls, advance } = setup([models('a/one'), new OpenRouterError(), new OpenRouterError()]);
    await catalog.models();
    advance(maxStaleMs - 10);
    expect(ids(await catalog.models())).toEqual(['a/one']);
    // Still inside the cooldown, so no provider call, but the copy is now too old to serve.
    advance(11);
    await unavailable(catalog);
    expect(calls).toHaveLength(2);
  });

  it('never returns a copy older than the maximum staleness during the cooldown', async () => {
    const { catalog, calls, advance } = setup([models('a/one'), new OpenRouterError()]);
    await catalog.models();
    advance(maxStaleMs - 1);
    expect(ids(await catalog.models())).toEqual(['a/one']);
    advance(2);
    await unavailable(catalog);
    expect(calls).toHaveLength(2);
  });

  it('applies the staleness limit even to a copy inside a TTL configured above it', async () => {
    const log = captureLog();
    let time = 0;
    const outcomes: Outcome[] = [models('a/one'), new OpenRouterError()];
    const client = {
      async listVideoModels(): Promise<VideoModel[]> {
        const next = outcomes.shift() as Outcome;
        if (next instanceof Error) throw next;
        return next;
      },
    };
    const catalog = createModelCatalog({
      client,
      ttlMs: 10_000,
      maxStaleMs: 5_000,
      logger: log.logger,
      now: () => time,
    });
    await catalog.models();
    time = 5_001;
    await unavailable(catalog);
  });

  it('refuses with an exposed error when the first fetch fails, and does not retry during the cooldown', async () => {
    const { catalog, calls, advance } = setup([new OpenRouterError(500), models('a/one')]);
    const error = await unavailable(catalog);
    expect(error.message).toMatch(/nothing was submitted/);
    advance(cooldownMs - 1);
    await unavailable(catalog);
    expect(calls).toHaveLength(1);
    advance(1);
    expect(ids(await catalog.models())).toEqual(['a/one']);
  });

  it('treats an empty catalog as a failed refresh and keeps the good copy', async () => {
    const { catalog, advance } = setup([models('a/one'), []]);
    await catalog.models();
    advance(ttlMs);
    expect(ids(await catalog.models())).toEqual(['a/one']);
  });

  it('refuses when the first fetch returns an empty catalog', async () => {
    const { catalog } = setup([[]]);
    await unavailable(catalog);
  });

  it('turns an unexpected client error into the exposed refusal without logging its text', async () => {
    const { catalog, log } = setup([new TypeError('secret provider echo sk-or-v1-abc')]);
    const error = await unavailable(catalog);
    expect(error.message).not.toContain('secret');
    expect(error.cause).toBeUndefined();
    expect(log.text()).not.toContain('secret');
  });

  it('serves a stale copy when the client throws an unexpected error', async () => {
    const { catalog, advance } = setup([models('a/one'), new TypeError('boom')]);
    await catalog.models();
    advance(ttlMs);
    expect(ids(await catalog.models())).toEqual(['a/one']);
  });

  it('counts a copy’s age from the start of the fetch that produced it', async () => {
    const log = captureLog();
    let time = 0;
    let calls = 0;
    const outcomes: Outcome[] = [models('a/one'), models('a/two'), new OpenRouterError()];
    const client = {
      async listVideoModels(): Promise<VideoModel[]> {
        calls += 1;
        const next = outcomes.shift() as Outcome;
        // Each provider call takes ten seconds.
        time += 10_000;
        if (next instanceof Error) throw next;
        return next;
      },
    };
    const catalog = createModelCatalog({ client, ttlMs, maxStaleMs, logger: log.logger, now: () => time });
    await catalog.models();
    // Past the TTL counted from the start of the first fetch, though not from its end.
    time = ttlMs + 5_000;
    expect(ids(await catalog.models())).toEqual(['a/two']);
    expect(calls).toBe(2);
    // The second copy was fetched from ttlMs + 5 s. A refresh starting 5 s before it is too old fails 5 s after.
    time = ttlMs + 5_000 + maxStaleMs - 5_000;
    await unavailable(catalog);
    expect(calls).toBe(3);
  });

  it('is not changed when the client later changes the objects it returned', async () => {
    const source = models('a/one');
    const { catalog } = setup([source]);
    await catalog.models();
    const returned = source[0] as VideoModel;
    returned.id = 'changed';
    (returned.inputs as string[]).push('video');
    const [cached] = await catalog.models();
    expect(cached?.id).toBe('a/one');
    expect(cached?.inputs).not.toContain('video');
  });

  it('does not let a caller change the cached copy', async () => {
    const source = models('a/one');
    const { catalog } = setup([source]);
    const first = await catalog.models();
    expect(() => (first as VideoModel[]).push(models('a/x')[0] as VideoModel)).toThrow(TypeError);
    const model = first[0] as VideoModel;
    expect(() => {
      model.id = 'changed';
    }).toThrow(TypeError);
    expect(() => (model.inputs as string[]).push('video')).toThrow(TypeError);
    // The client's own array is not the cached one either.
    source[0] = { ...(source[0] as VideoModel), id: 'changed' };
    expect(ids(await catalog.models())).toEqual(['a/one']);
  });
});
