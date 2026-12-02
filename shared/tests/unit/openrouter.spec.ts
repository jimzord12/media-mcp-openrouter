import { describe, expect, it, vi } from 'vitest';
import { createOpenRouterClient, type KeyVerification, OpenRouterError } from '../../src/openrouter/client.ts';
import { createFakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import { selectOpenRouterClient } from '../../src/openrouter/provider.ts';

// Synthetic keys only. Nothing here reaches a network.
const key = `sk-or-v1-${'q'.repeat(64)}`;
const now = new Date('2026-06-01T12:00:00.000Z');

type FetchArgs = Parameters<typeof fetch>;

function fakeFetch(respond: (...args: FetchArgs) => Response | Promise<Response>) {
  return vi.fn<typeof fetch>(async (...args) => respond(...args));
}

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const keyInfo = (data: Record<string, unknown>) => jsonResponse({ data });

async function verifyWith(response: () => Response | Promise<Response>, options: { timeoutMs?: number } = {}) {
  const fetch = fakeFetch(response);
  const client = createOpenRouterClient({ fetch, ...options });
  const outcome = await client.verifyKey(key, now);
  return { outcome, fetch };
}

describe('createOpenRouterClient request', () => {
  it('sends one GET to the fixed key endpoint with only the bearer key, no redirects and an abort signal', async () => {
    const { fetch } = await verifyWith(() => keyInfo({}));
    expect(fetch).toHaveBeenCalledTimes(1);
    const [input, init] = fetch.mock.calls[0] ?? [];
    expect(input).toBe('https://openrouter.ai/api/v1/key');
    expect(init?.method).toBe('GET');
    expect(init?.redirect).toBe('manual');
    expect(init?.credentials).toBe('omit');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(new Headers(init?.headers).get('authorization')).toBe(`Bearer ${key}`);
    expect(new Headers(init?.headers).has('cookie')).toBe(false);
    expect(init?.body).toBeUndefined();
  });

  it('refuses a key that cannot travel in a header without calling the provider', async () => {
    const fetch = fakeFetch(() => keyInfo({}));
    const client = createOpenRouterClient({ fetch });
    await expect(client.verifyKey(`${key}\r\nx-evil: 1`, now)).resolves.toEqual({ status: 'invalid' });
    await expect(client.verifyKey('', now)).resolves.toEqual({ status: 'invalid' });
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('verifyKey outcomes', () => {
  it('reports a regular key as connected with the provider-reported allowance', async () => {
    const { outcome } = await verifyWith(() =>
      keyInfo({
        limit: 25,
        limit_remaining: 12.5,
        limit_reset: 'monthly',
        usage_daily: 1.25,
        expires_at: '2027-01-01T00:00:00Z',
        is_management_key: false,
        is_provisioning_key: false,
      }),
    );
    expect(outcome).toEqual({
      status: 'connected',
      allowance: { limit: 25, remaining: 12.5, reset: 'monthly', expiresAt: '2027-01-01T00:00:00.000Z' },
    });
  });

  it.each([401, 403])('reports HTTP %i as invalid', async (status) => {
    const { outcome } = await verifyWith(() => jsonResponse({ error: { message: `bad key ${key}` } }, status));
    expect(outcome).toEqual({ status: 'invalid' });
  });

  it.each([402, 404, 429, 500, 502, 503])('reports HTTP %i as unavailable', async (status) => {
    const { outcome } = await verifyWith(() => jsonResponse({ error: { message: 'nope' } }, status));
    expect(outcome).toEqual({ status: 'unavailable' });
  });

  it.each([301, 302, 307, 308])('treats a %i redirect as unavailable and never follows it', async (status) => {
    const { outcome, fetch } = await verifyWith(
      () => new Response(null, { status, headers: { location: 'https://attacker.example/key' } }),
    );
    expect(outcome).toEqual({ status: 'unavailable' });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('reports a thrown fetch as unavailable', async () => {
    const { outcome } = await verifyWith(() => {
      throw new TypeError(`fetch failed for ${key}`);
    });
    expect(outcome).toEqual({ status: 'unavailable' });
  });

  it('aborts a request that outlives the timeout and reports it as unavailable', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
        }),
    );
    const client = createOpenRouterClient({ fetch, timeoutMs: 5 });
    await expect(client.verifyKey(key, now)).resolves.toEqual({ status: 'unavailable' });
    expect(fetch.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  });

  it('reports a non-JSON 200 as unavailable', async () => {
    const { outcome } = await verifyWith(() => new Response('<html>ok</html>', { status: 200 }));
    expect(outcome).toEqual({ status: 'unavailable' });
  });

  it.each([
    ['no data', {}],
    ['null data', { data: null }],
    ['array data', { data: [] }],
    ['string data', { data: 'x' }],
    ['a bare array', []],
  ])('reports a 200 with %s as unavailable', async (_name, body) => {
    const { outcome } = await verifyWith(() => jsonResponse(body));
    expect(outcome).toEqual({ status: 'unavailable' });
  });

  it('normalizes missing, mistyped and out-of-range fields as the provider allowance', async () => {
    const { outcome } = await verifyWith(() =>
      keyInfo({ limit: '25', limit_remaining: -3, limit_reset: 'hourly', expires_at: 'not a date' }),
    );
    expect(outcome).toEqual({
      status: 'connected',
      allowance: { limit: null, remaining: 0, reset: null, expiresAt: null },
    });
  });

  it('reports an empty data object as connected with no allowance', async () => {
    const { outcome } = await verifyWith(() =>
      keyInfo({ limit: null, limit_remaining: null, limit_reset: null, expires_at: null }),
    );
    expect(outcome).toEqual({
      status: 'connected',
      allowance: { limit: null, remaining: null, reset: null, expiresAt: null },
    });
  });

  it.each([
    ['management', { is_management_key: true }],
    ['provisioning', { is_provisioning_key: true }],
  ])('refuses a %s key', async (_name, flags) => {
    const { outcome } = await verifyWith(() => keyInfo({ limit: 5, ...flags }));
    expect(outcome).toEqual({ status: 'management_key' });
  });

  it('checks the management flag before expiry, as the Worker does', async () => {
    const { outcome } = await verifyWith(() =>
      keyInfo({ is_management_key: true, expires_at: '2020-01-01T00:00:00Z' }),
    );
    expect(outcome).toEqual({ status: 'management_key' });
  });

  it.each([
    ['before now', '2026-06-01T11:59:59.999Z', 'expired'],
    ['exactly now', '2026-06-01T12:00:00.000Z', 'expired'],
    ['after now', '2026-06-01T12:00:00.001Z', 'connected'],
  ] as const)('reports a key expiring %s as %s', async (_name, expiresAt, status) => {
    const { outcome } = await verifyWith(() => keyInfo({ limit: 5, expires_at: expiresAt }));
    expect(outcome).toEqual({
      status,
      allowance: { limit: 5, remaining: null, reset: null, expiresAt },
    });
  });
});

describe('key secrecy', () => {
  const leaks: Array<[string, () => Response | Promise<Response>]> = [
    ['an echoing 401', () => jsonResponse({ error: { message: `Key ${key} is not valid` } }, 401)],
    ['an echoing 500', () => jsonResponse({ error: { message: `Internal error for ${key}` } }, 500)],
    ['an echoing 200', () => keyInfo({ label: key, name: key, limit_reset: key, expires_at: key })],
    ['an echoing non-JSON body', () => new Response(`bad ${key}`, { status: 200 })],
    [
      'a throwing fetch',
      () => {
        throw new Error(`connect failed with Bearer ${key}`);
      },
    ],
  ];

  it.each(leaks)('keeps the key out of the outcome for %s', async (_name, respond) => {
    const { outcome } = await verifyWith(respond);
    expect(JSON.stringify(outcome)).not.toContain(key);
    expect(JSON.stringify(outcome)).not.toContain('q'.repeat(16));
  });

  it('keeps the key out of every OpenRouterError message and property', async () => {
    const errors: unknown[] = [];
    for (const [, respond] of leaks) {
      const client = createOpenRouterClient({ fetch: fakeFetch(respond) });
      try {
        await client.keyInfo(key);
      } catch (error) {
        errors.push(error);
      }
    }
    expect(errors.length).toBeGreaterThanOrEqual(3);
    for (const error of errors) {
      expect(error).toBeInstanceOf(OpenRouterError);
      const own = error as OpenRouterError;
      expect(own.cause).toBeUndefined();
      const exposed = [own.message, own.stack, String(own), JSON.stringify(own), ...Object.values(own)].join('\n');
      expect(exposed).not.toContain(key);
      expect(exposed).not.toContain('q'.repeat(16));
    }
  });

  it('keeps the HTTP status on a refused request without carrying the provider body', async () => {
    const client = createOpenRouterClient({
      fetch: fakeFetch(() => jsonResponse({ error: { message: `Key ${key}` } }, 401)),
    });
    const error = await client.keyInfo(key).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(OpenRouterError);
    expect(error).toMatchObject({ status: 401, message: 'OpenRouter returned HTTP 401.' });
  });

  it('reports an unconfirmed response with no status', async () => {
    const client = createOpenRouterClient({ fetch: fakeFetch(() => new Response('x', { status: 200 })) });
    const error = await client.keyInfo(key).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ status: null, message: 'OpenRouter did not confirm the response.' });
  });
});

describe('createFakeOpenRouterClient', () => {
  const fake = (suffix = '') => `sk-or-v1-${'f'.repeat(32)}${suffix}`;

  it.each<[string, string, KeyVerification['status']]>([
    ['a well-formed key', '', 'connected'],
    ['the -invalid suffix', '-invalid', 'invalid'],
    ['the -expired suffix', '-expired', 'expired'],
    ['the -management suffix', '-management', 'management_key'],
    ['the -unavailable suffix', '-unavailable', 'unavailable'],
  ])('maps %s to %s', async (_name, suffix, status) => {
    const outcome = await createFakeOpenRouterClient().verifyKey(fake(suffix), now);
    expect(outcome.status).toBe(status);
  });

  it('reports a fixed allowance for a connected key', async () => {
    await expect(createFakeOpenRouterClient().verifyKey(fake(), now)).resolves.toEqual({
      status: 'connected',
      allowance: { limit: 10, remaining: 10, reset: 'monthly', expiresAt: null },
    });
  });

  it('reports an expired key as expiring before now', async () => {
    const outcome = await createFakeOpenRouterClient().verifyKey(fake('-expired'), now);
    expect(outcome).toEqual({
      status: 'expired',
      allowance: { limit: 10, remaining: 10, reset: 'monthly', expiresAt: '2026-05-31T12:00:00.000Z' },
    });
  });

  it.each(['', 'sk-or-v1-short', `sk-ant-${'f'.repeat(32)}`, `${fake()}-other`, `${fake()}\n`])(
    'reports the malformed key %j as invalid',
    async (value) => {
      await expect(createFakeOpenRouterClient().verifyKey(value, now)).resolves.toEqual({ status: 'invalid' });
    },
  );
});

describe('selectOpenRouterClient', () => {
  it('returns the fake client for MEDIA_PROVIDER=fake and never calls fetch', async () => {
    const fetch = fakeFetch(() => keyInfo({}));
    const client = selectOpenRouterClient('fake', fetch);
    for (const suffix of ['', '-invalid', '-expired', '-management', '-unavailable']) {
      await client.verifyKey(`sk-or-v1-${'f'.repeat(32)}${suffix}`, now);
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('returns the real client for MEDIA_PROVIDER=openrouter, using the injected fetch', async () => {
    const fetch = fakeFetch(() => keyInfo({ limit: 1 }));
    const client = selectOpenRouterClient('openrouter', fetch);
    await expect(client.verifyKey(key, now)).resolves.toMatchObject({ status: 'connected' });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
