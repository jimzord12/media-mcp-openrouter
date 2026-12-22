import { inspect } from 'node:util';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../../src/errors.ts';
import {
  createOpenRouterClient,
  type VideoSubmission,
  type VideoSubmissionImage,
  type VideoSubmissionOutcome,
} from '../../src/openrouter/client.ts';
import { selectOpenRouterClient } from '../../src/openrouter/provider.ts';
import { expectedTextSubmission, rejectionOf, syntheticOpenRouterKey } from '../support/video-jobs.ts';

// The real client's submitVideo. Every client here gets a mocked fetch, so nothing reaches a network, and every key
// and image is synthetic.

const videosUrl = 'https://openrouter.ai/api/v1/videos';
const jobId = 'gen-vid-1700000000-SyntheticJob00000001';

const jsonResponse = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const acceptedResponse = () =>
  jsonResponse({ id: jobId, polling_url: `https://openrouter.ai/api/v1/videos/${jobId}`, status: 'pending' }, 202);

type Respond = (init: RequestInit) => Response | Promise<Response>;

/** A fetch that never touches a network: it answers every call with `respond`. */
const mockedFetch = (respond: Respond) => vi.fn<typeof fetch>(async (_input, init) => respond(init ?? {}));

/** What `submission` came to when the provider answers with `respond`, once it is known that fetch was called once. */
async function outcomeOf(
  respond: Respond,
  { submission = expectedTextSubmission, timeoutMs }: { submission?: VideoSubmission; timeoutMs?: number } = {},
): Promise<VideoSubmissionOutcome> {
  const fetch = mockedFetch(respond);
  const client = createOpenRouterClient({ fetch, ...(timeoutMs === undefined ? {} : { timeoutMs }) });
  const outcome = await client.submitVideo(submission);
  expect(fetch).toHaveBeenCalledTimes(1);
  return outcome;
}

/** Sends `submission`, accepted, and returns fetch's arguments with the body it was given, as bytes and parsed. */
async function requestFor(submission: VideoSubmission) {
  const fetch = mockedFetch(acceptedResponse);
  await createOpenRouterClient({ fetch }).submitVideo(submission);
  expect(fetch).toHaveBeenCalledTimes(1);
  const [url, init = {}] = fetch.mock.calls[0] ?? [];
  const bytes = new Uint8Array(await new Response(init.body).arrayBuffer());
  const body: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  return { url, init, bytes, body };
}

function image(
  role: VideoSubmissionImage['role'],
  contentType: string,
  bytes: Uint8Array,
  byteLength = bytes.length,
): VideoSubmissionImage {
  return { role, contentType, byteLength, bytes };
}

/** Resolves with the abort's reason once `signal` aborts. */
const aborted = (signal: AbortSignal | null | undefined) =>
  new Promise<unknown>((resolve) => {
    if (!signal) throw new Error('The request carries no signal');
    signal.addEventListener('abort', () => resolve(signal.reason), { once: true });
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createOpenRouterClient submitVideo request', () => {
  it('sends one POST /videos with the key, the exact headers, and the whole submission as a sized stream', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const { url, init, bytes, body } = await requestFor({
      apiKey: syntheticOpenRouterKey,
      model: 'fixture/live-path-video',
      prompt: 'Ein Fuchs im Schnee – 雪の中の狐 🦊',
      settings: { duration: 5, resolution: '720p', aspectRatio: '16:9', generateAudio: true },
      images: [
        // Base64 with every character that differs in the URL-safe alphabet, and padding.
        image('reference', 'image/png', Uint8Array.of(0xfb, 0xef, 0xff, 0x01)),
        image('last_frame', 'image/jpeg', Uint8Array.of(1, 2, 3, 4, 5)),
        // A view into a larger buffer, as a pooled Buffer is.
        image('first_frame', 'image/webp', Uint8Array.of(0, 0, 0x61, 0x62, 0x63, 0).subarray(2, 5)),
        image('reference', 'image/webp', Uint8Array.of(0x52, 0x49, 0x46, 0x46)),
      ],
    });

    expect(url).toBe(videosUrl);
    expect(init.method).toBe('POST');
    expect(Object.fromEntries(new Headers(init.headers))).toStrictEqual({
      authorization: `Bearer ${syntheticOpenRouterKey}`,
      'content-type': 'application/json',
      accept: 'application/json',
      'content-length': String(bytes.length),
    });
    expect(init.body).toBeInstanceOf(ReadableStream);
    expect((init as { duplex?: unknown }).duplex).toBe('half');
    expect(init.redirect).toBe('manual');
    expect(init.credentials).toBe('omit');
    expect(timeout).toHaveBeenCalledExactlyOnceWith(60_000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
    expect(body).toStrictEqual({
      model: 'fixture/live-path-video',
      prompt: 'Ein Fuchs im Schnee – 雪の中の狐 🦊',
      duration: 5,
      resolution: '720p',
      aspect_ratio: '16:9',
      generate_audio: true,
      frame_images: [
        { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AQIDBAU=' }, frame_type: 'last_frame' },
        { type: 'image_url', image_url: { url: 'data:image/webp;base64,YWJj' }, frame_type: 'first_frame' },
      ],
      input_references: [
        { type: 'image_url', image_url: { url: 'data:image/png;base64,++//AQ==' } },
        { type: 'image_url', image_url: { url: 'data:image/webp;base64,UklGRg==' } },
      ],
    });
  });

  it('leaves out the aspect ratio and both image lists of a text submission that has none, and sends audio false', async () => {
    const { body } = await requestFor({
      ...expectedTextSubmission,
      settings: { duration: 3, resolution: '480p', generateAudio: false },
    });

    expect(body).toStrictEqual({
      model: expectedTextSubmission.model,
      prompt: expectedTextSubmission.prompt,
      duration: 3,
      resolution: '480p',
      generate_audio: false,
    });
  });

  it('sends a lone first frame as frame_images only, its recorded length neither sent nor checked', async () => {
    const { body } = await requestFor({
      ...expectedTextSubmission,
      images: [image('first_frame', 'image/png', Uint8Array.of(0x61, 0x62, 0x63), 99)],
    });

    expect(body).toStrictEqual({
      model: expectedTextSubmission.model,
      prompt: expectedTextSubmission.prompt,
      duration: 5,
      resolution: '720p',
      aspect_ratio: '16:9',
      generate_audio: false,
      frame_images: [
        { type: 'image_url', image_url: { url: 'data:image/png;base64,YWJj' }, frame_type: 'first_frame' },
      ],
    });
  });

  it('is what the client selected for openrouter sends, through the fetch it was given', async () => {
    const fetch = mockedFetch(acceptedResponse);

    const outcome = await selectOpenRouterClient('openrouter', fetch).submitVideo(expectedTextSubmission);

    expect(outcome).toStrictEqual({ outcome: 'accepted', providerJobId: jobId });
    expect(fetch).toHaveBeenCalledExactlyOnceWith(videosUrl, expect.objectContaining({ method: 'POST' }));
  });
});

describe('createOpenRouterClient listVideoModels', () => {
  it('keeps its own default timeout of 18 seconds', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await createOpenRouterClient({ fetch: mockedFetch(() => jsonResponse({ data: [] }, 200)) }).listVideoModels();

    expect(timeout).toHaveBeenCalledExactlyOnceWith(18_000);
  });
});

describe('createOpenRouterClient submitVideo failures that are no answer', () => {
  it('rejects a key that cannot travel in a header, without calling fetch or quoting the key', async () => {
    const fetch = mockedFetch(acceptedResponse);
    const apiKey = `${syntheticOpenRouterKey}\r\nx-evil: 1`;

    const failure = await rejectionOf(
      createOpenRouterClient({ fetch }).submitVideo({ ...expectedTextSubmission, apiKey }),
    );

    expect(failure).toBeInstanceOf(AppError);
    expect(failure).toMatchObject({
      code: 'internal',
      status: 500,
      expose: false,
      message: 'The stored OpenRouter key cannot be sent in a header; nothing was sent',
    });
    expect(inspect(failure, { showHidden: true })).not.toContain(syntheticOpenRouterKey);
    expect((failure as Error).stack).not.toContain(syntheticOpenRouterKey);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects with a fault met while it builds the body, and does not report it as a lost connection', async () => {
    const fetch = mockedFetch(acceptedResponse);
    const fault = new Error('synthetic image fault');
    const broken: VideoSubmissionImage = {
      ...image('first_frame', 'image/png', Uint8Array.of(1)),
      get bytes(): Uint8Array {
        throw fault;
      },
    };

    const failure = await rejectionOf(
      createOpenRouterClient({ fetch }).submitVideo({ ...expectedTextSubmission, images: [broken] }),
    );

    expect(failure).toBe(fault);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('createOpenRouterClient submitVideo outcomes', () => {
  it('accepts the 202 the provider gives, keeping only the job ID', async () => {
    expect(await outcomeOf(acceptedResponse)).toStrictEqual({ outcome: 'accepted', providerJobId: jobId });
  });

  it('accepts a 200 with an ID of 256 characters in another format, its outer spaces too, unchanged', async () => {
    const id = ` ${'j'.repeat(254)} `;
    expect(await outcomeOf(() => jsonResponse({ id, status: 'pending' }, 200))).toStrictEqual({
      outcome: 'accepted',
      providerJobId: id,
    });
  });

  it.each(['pending', 'in_progress', 'completed', 'failed', 'cancelled', 'expired'])(
    'accepts a job whose status is %s',
    async (status) => {
      expect(await outcomeOf(() => jsonResponse({ id: jobId, status }, 202))).toStrictEqual({
        outcome: 'accepted',
        providerJobId: jobId,
      });
    },
  );

  it.each([400, 401, 402, 403, 404, 413, 429])('refuses with %i', async (status) => {
    const respond = () => new Response('{}', { status, headers: { 'retry-after': '0' } });
    expect(await outcomeOf(respond)).toStrictEqual({ outcome: 'refused', status });
  });

  it.each([301, 307])('does not follow a %i, and calls it unknown', async (status) => {
    const respond = () => new Response(null, { status, headers: { location: 'https://redirect.example.test/videos' } });
    expect(await outcomeOf(respond)).toStrictEqual({ outcome: 'unknown', cause: 'redirect' });
  });

  it('calls an opaque redirect, which has status 0, unknown as a redirect', async () => {
    expect(await outcomeOf(() => Response.error())).toStrictEqual({ outcome: 'unknown', cause: 'redirect' });
  });

  it.each([408, 409, 421, 422, 499, 500, 503])('calls a %i unknown, and does not send again', async (status) => {
    const respond = () => new Response('{}', { status, headers: { 'retry-after': '0' } });
    expect(await outcomeOf(respond)).toStrictEqual({ outcome: 'unknown', cause: 'status' });
  });

  // The cases above name the statuses that matter most. This one leaves no status out: a refusal read where a job may
  // run frees its slot, and the user pays twice.
  it('refuses with exactly the seven statuses, accepts every 2xx that names a job, and calls the rest unknown', async () => {
    const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
    // A Response of these statuses can carry no body.
    const bodiless = [204, 205, 304];
    const read: Record<string, number[]> = {};
    for (const status of range(200, 599)) {
      const outcome = await outcomeOf(() =>
        bodiless.includes(status)
          ? new Response(null, { status })
          : jsonResponse({ id: jobId, status: 'pending' }, status),
      );
      const kind = outcome.outcome === 'unknown' ? outcome.cause : outcome.outcome;
      read[kind] = [...(read[kind] ?? []), status];
    }

    const refused = [400, 401, 402, 403, 404, 413, 429];
    expect(read).toStrictEqual({
      accepted: range(200, 299).filter((status) => !bodiless.includes(status)),
      unreadable: [204, 205],
      redirect: range(300, 399),
      refused,
      status: range(400, 599).filter((status) => !refused.includes(status)),
    });
  });

  it.each<[string, string]>([
    ['that is not JSON', '<html>accepted</html>'],
    ['of JSON null', 'null'],
    ['without an ID', JSON.stringify({ status: 'pending' })],
    ['with an empty ID', JSON.stringify({ id: '', status: 'pending' })],
    ['with a number as its ID', JSON.stringify({ id: 17, status: 'pending' })],
    ['with an ID of 257 characters', JSON.stringify({ id: 'j'.repeat(257), status: 'pending' })],
    ['with an ID of 129 emoji, 258 by its length', JSON.stringify({ id: '🦊'.repeat(129), status: 'pending' })],
    ['without a status', JSON.stringify({ id: jobId })],
    ['with an unknown status', JSON.stringify({ id: jobId, status: 'queued' })],
  ])('calls a 202 with a body %s unknown as unreadable', async (_name, body) => {
    expect(await outcomeOf(() => new Response(body, { status: 202 }))).toStrictEqual({
      outcome: 'unknown',
      cause: 'unreadable',
    });
  });

  it('calls a fetch that fails unknown as a lost connection', async () => {
    const respond = () => Promise.reject(new TypeError('fetch failed'));
    expect(await outcomeOf(respond)).toStrictEqual({ outcome: 'unknown', cause: 'connection' });
  });

  it('calls a 202 whose body breaks off unknown as a lost connection', async () => {
    const respond = () =>
      new Response(
        new ReadableStream({
          pull: (controller) => controller.error(new TypeError('terminated')),
        }),
        { status: 202 },
      );
    expect(await outcomeOf(respond)).toStrictEqual({ outcome: 'unknown', cause: 'connection' });
  });

  it('calls a fetch that is aborted by the timeout unknown as a timeout', async () => {
    const respond: Respond = async ({ signal }) => {
      throw await aborted(signal);
    };
    expect(await outcomeOf(respond, { timeoutMs: 20 })).toStrictEqual({ outcome: 'unknown', cause: 'timeout' });
  });

  it('calls a 202 whose body is aborted by the timeout unknown as a timeout', async () => {
    const respond: Respond = ({ signal }) =>
      new Response(
        new ReadableStream({
          pull: async (controller) => controller.error(await aborted(signal)),
        }),
        { status: 202 },
      );
    expect(await outcomeOf(respond, { timeoutMs: 20 })).toStrictEqual({ outcome: 'unknown', cause: 'timeout' });
  });
});

describe('createOpenRouterClient submitVideo and an answer other than 2xx', () => {
  it.each<[string, number, () => Promise<void>, VideoSubmissionOutcome]>([
    ['a 400 whose cancel never settles', 400, () => new Promise(() => {}), { outcome: 'refused', status: 400 }],
    [
      'a 500 whose cancel fails',
      500,
      () => Promise.reject(new Error('synthetic cancel fault')),
      { outcome: 'unknown', cause: 'status' },
    ],
    ['a 307 whose cancel never settles', 307, () => new Promise(() => {}), { outcome: 'unknown', cause: 'redirect' }],
  ])('cancels the body of %s once, unread, and answers all the same', async (_name, status, onCancel, expected) => {
    const pull = vi.fn();
    const cancel = vi.fn(onCancel);
    const respond = () => new Response(new ReadableStream({ pull, cancel }, { highWaterMark: 0 }), { status });

    expect(await outcomeOf(respond)).toStrictEqual(expected);
    expect(pull).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});

describe('createOpenRouterClient submitVideo secrecy', () => {
  const bytes = new TextEncoder().encode('synthetic private image bytes');
  const base64 = 'c3ludGhldGljIHByaXZhdGUgaW1hZ2UgYnl0ZXM=';
  const prompt = 'A private prompt marker';
  const submission: VideoSubmission = {
    ...expectedTextSubmission,
    prompt,
    images: [image('first_frame', 'image/png', bytes)],
  };
  const echo = `${syntheticOpenRouterKey} ${prompt} ${base64}`;

  it.each<[string, Respond, VideoSubmissionOutcome]>([
    ['a 401 body', () => jsonResponse({ error: { message: echo } }, 401), { outcome: 'refused', status: 401 }],
    ['a 500 body', () => jsonResponse({ error: { message: echo } }, 500), { outcome: 'unknown', cause: 'status' }],
    [
      'the bad status of a 202',
      () => jsonResponse({ id: jobId, status: echo }, 202),
      { outcome: 'unknown', cause: 'unreadable' },
    ],
    ['a 202 that is not JSON', () => new Response(echo, { status: 202 }), { outcome: 'unknown', cause: 'unreadable' }],
    [
      'the extra fields of a valid 202',
      () => jsonResponse({ id: jobId, status: 'pending', polling_url: echo, error: echo }, 202),
      { outcome: 'accepted', providerJobId: jobId },
    ],
    [
      'the error of a fetch that fails',
      () => Promise.reject(new Error(`request failed: ${echo}`)),
      { outcome: 'unknown', cause: 'connection' },
    ],
  ])(
    'keeps the key, the prompt and the image out of the outcome and the console for %s',
    async (_name, respond, expected) => {
      const consoles = (['debug', 'log', 'info', 'warn', 'error'] as const).map((method) =>
        vi.spyOn(console, method).mockImplementation(() => {}),
      );

      const outcome = await outcomeOf(respond, { submission });

      expect(outcome).toStrictEqual(expected);
      const shown = inspect(outcome, { showHidden: true, depth: null });
      for (const secret of [syntheticOpenRouterKey, prompt, base64]) expect(shown).not.toContain(secret);
      for (const written of consoles) expect(written).not.toHaveBeenCalled();
    },
  );
});
