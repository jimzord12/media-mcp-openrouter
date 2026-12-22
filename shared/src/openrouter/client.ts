import { z } from 'zod';
import { AppError } from '../errors.ts';
import { parseVideoModels, type VideoModel } from './catalog.ts';

// Why this is our own fetch client and not @openrouter/sdk: docs/decisions/0001-openrouter-http-client.md.
// Every request goes to this fixed HTTPS base. Callers name a path, never a URL, so the key cannot be sent elsewhere.
const apiBase = 'https://openrouter.ai/api/v1';
const defaultTimeoutMs = 18_000;
const defaultSubmitTimeoutMs = 60_000;
// Printable ASCII without spaces. Anything else cannot travel in a header, and OpenRouter keys never contain it.
const sendableKey = /^[\x21-\x7e]{1,512}$/;

/**
 * A provider call that did not succeed. `status` is the HTTP status of a refusal, or null when the
 * provider could not be reached or its response was not confirmed. The message never carries the
 * provider body or the original error, so neither the key nor a provider echo of it can leak through.
 */
export class OpenRouterError extends Error {
  readonly status: number | null;

  constructor(status: number | null = null) {
    super(status ? `OpenRouter returned HTTP ${status}.` : 'OpenRouter did not confirm the response.');
    this.name = 'OpenRouterError';
    this.status = status;
  }
}

// Each field is optional. A mistyped value becomes null rather than failing the whole response, as in the Worker.
const nullable = <Schema extends z.ZodType>(schema: Schema) => schema.nullish().catch(null);

const keyInfoSchema = z.object({
  data: z.object({
    limit: nullable(z.number()),
    limit_remaining: nullable(z.number()),
    limit_reset: nullable(z.enum(['daily', 'weekly', 'monthly'])),
    expires_at: nullable(z.string()),
    is_management_key: nullable(z.boolean()),
    is_provisioning_key: nullable(z.boolean()),
  }),
});

// The statuses OpenRouter documents as sent before a job exists, so no job was made and nothing is charged. Any other
// 4xx, and every 5xx, may hide a job that runs and is charged.
const refusedStatuses: ReadonlySet<number> = new Set([400, 401, 402, 403, 404, 413, 429]);

// What makes a 2xx answer name a job. The length is `string.length`; Zod's own `max` counts code points.
const submittedSchema = z.object({
  id: z.string().refine((id) => id.length >= 1 && id.length <= 256),
  status: z.enum(['pending', 'in_progress', 'completed', 'failed', 'cancelled', 'expired']),
});

/** What OpenRouter reports about a key, in USD. Null means the provider did not report the value. */
export interface KeyAllowance {
  limit: number | null;
  remaining: number | null;
  reset: 'daily' | 'weekly' | 'monthly' | null;
  expiresAt: string | null;
}

export interface KeyInfo extends KeyAllowance {
  /** A management or provisioning key, which cannot generate media. */
  privileged: boolean;
}

export type KeyVerification =
  | { status: 'connected'; allowance: KeyAllowance }
  | { status: 'expired'; allowance: KeyAllowance }
  | { status: 'invalid' }
  | { status: 'management_key' }
  | { status: 'unavailable' };

/** One image of a submission, from a claimed upload. */
export interface VideoSubmissionImage {
  /** The upload's recorded role. */
  role: 'first_frame' | 'last_frame' | 'reference';
  /** The upload's recorded content type. */
  contentType: string;
  /** The length the upload recorded. */
  byteLength: number;
  /** As read back from storage. */
  bytes: Uint8Array;
}

export interface VideoSubmissionSettings {
  duration: number;
  resolution: string;
  aspectRatio?: string;
  generateAudio: boolean;
}

export interface VideoSubmission {
  apiKey: string;
  model: string;
  prompt: string;
  settings: VideoSubmissionSettings;
  images: readonly VideoSubmissionImage[];
}

/** For logs and tests only; nothing stores it. */
export type VideoSubmissionUnknownCause = 'timeout' | 'connection' | 'redirect' | 'status' | 'unreadable';

/**
 * What the provider made of one submission. A thrown error is not an outcome: it means the call failed for a
 * reason that is not a provider answer, and the caller treats it as nothing known. The key never appears in either.
 */
export type VideoSubmissionOutcome =
  /** `providerJobId` is non-empty and at most 256 characters. */
  | { outcome: 'accepted'; providerJobId: string }
  /** One of the seven HTTP statuses that mean no job was made: 400, 401, 402, 403, 404, 413 or 429. */
  | { outcome: 'refused'; status: number }
  | { outcome: 'unknown'; cause: VideoSubmissionUnknownCause };

/** The provider seam. The real client and the fake share it. */
export interface OpenRouterClient {
  /** Checks a key before it is stored. Never throws for a provider failure. */
  verifyKey(apiKey: string, now: Date): Promise<KeyVerification>;
  /** Reads the public video model catalog, without a key. Throws `OpenRouterError`. */
  listVideoModels(): Promise<VideoModel[]>;
  /** Sends one video job. Every provider answer, timeout, lost connection and redirect is an outcome, never a throw. */
  submitVideo(submission: VideoSubmission): Promise<VideoSubmissionOutcome>;
}

export interface OpenRouterClientOptions {
  fetch: typeof fetch;
  /** Abort a provider call after this long: by default 60 seconds for a submission, 18 for a read. Tests shorten it. */
  timeoutMs?: number;
}

export interface RealOpenRouterClient extends OpenRouterClient {
  /** Reads the key information endpoint. Throws `OpenRouterError`. */
  keyInfo(apiKey: string): Promise<KeyInfo>;
}

function validDate(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

/** Classifies a key the way the Worker's `checkKey` does. */
export function classifyKey(info: KeyInfo, now: Date): KeyVerification {
  if (info.privileged) return { status: 'management_key' };
  const allowance = { limit: info.limit, remaining: info.remaining, reset: info.reset, expiresAt: info.expiresAt };
  if (info.expiresAt && Date.parse(info.expiresAt) <= now.getTime()) return { status: 'expired', allowance };
  return { status: 'connected', allowance };
}

/** The JSON body of `POST /videos`. An optional field without a value is left out, never sent empty. */
function submissionBody({ model, prompt, settings, images }: VideoSubmission): string {
  const frameImages: object[] = [];
  const inputReferences: object[] = [];
  for (const { role, contentType, bytes } of images) {
    const base64 = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
    const image = { type: 'image_url', image_url: { url: `data:${contentType};base64,${base64}` } };
    if (role === 'reference') inputReferences.push(image);
    else frameImages.push({ ...image, frame_type: role });
  }
  return JSON.stringify({
    model,
    prompt,
    duration: settings.duration,
    resolution: settings.resolution,
    ...(settings.aspectRatio !== undefined && { aspect_ratio: settings.aspectRatio }),
    // Always sent: without it some providers make audio.
    generate_audio: settings.generateAudio,
    ...(frameImages.length > 0 && { frame_images: frameImages }),
    ...(inputReferences.length > 0 && { input_references: inputReferences }),
  });
}

export function createOpenRouterClient(options: OpenRouterClientOptions): RealOpenRouterClient {
  const timeoutMs = options.timeoutMs ?? defaultTimeoutMs;
  const submitTimeoutMs = options.timeoutMs ?? defaultSubmitTimeoutMs;

  // Every call leaves through here: to the fixed base, never following a redirect, and always with a time limit.
  async function send(path: `/${string}`, signal: AbortSignal, init: RequestInit): Promise<Response> {
    return options.fetch(apiBase + path, { ...init, redirect: 'manual', credentials: 'omit', signal });
  }

  // `apiKey` is null only for a public endpoint: a request that needs no key does not carry one.
  async function request(path: `/${string}`, apiKey: string | null): Promise<Response> {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (apiKey !== null) headers.authorization = `Bearer ${apiKey}`;
    let response: Response;
    try {
      response = await send(path, AbortSignal.timeout(timeoutMs), { method: 'GET', headers });
    } catch {
      // The original error is dropped: it may quote the request.
      throw new OpenRouterError();
    }
    // A manual redirect is not ok, so it fails here and is never followed. An opaque redirect has status 0.
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      throw new OpenRouterError(response.status || null);
    }
    return response;
  }

  async function json(path: `/${string}`, apiKey: string | null): Promise<unknown> {
    const response = await request(path, apiKey);
    try {
      return await response.json();
    } catch {
      throw new OpenRouterError();
    }
  }

  async function keyInfo(apiKey: string): Promise<KeyInfo> {
    const parsed = keyInfoSchema.safeParse(await json('/key', apiKey));
    if (!parsed.success) throw new OpenRouterError();
    const data = parsed.data.data;
    return {
      limit: data.limit ?? null,
      remaining: data.limit_remaining == null ? null : Math.max(0, data.limit_remaining),
      reset: data.limit_reset ?? null,
      expiresAt: validDate(data.expires_at),
      privileged: data.is_management_key === true || data.is_provisioning_key === true,
    };
  }

  // One POST, never repeated: a second one could be a second charge. Whatever fails, only the kind of failure is
  // kept, because an error or a body can quote the key or the prompt.
  async function submitVideo(submission: VideoSubmission): Promise<VideoSubmissionOutcome> {
    const { apiKey } = submission;
    // `fetch` would refuse such a header with an error that quotes it.
    if (!sendableKey.test(apiKey)) {
      throw new AppError('internal', 'The stored OpenRouter key cannot be sent in a header; nothing was sent');
    }
    // Built outside the `try`, so a fault here is thrown and never reported as a lost connection.
    const body = new TextEncoder().encode(submissionBody(submission));
    const signal = AbortSignal.timeout(submitTimeoutMs);
    const init: RequestInit = {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
        accept: 'application/json',
        // Without it a stream is sent chunked.
        'content-length': String(body.byteLength),
      },
      // A stream, because Node's `fetch` sends a string or bytes a second time, by itself, after a 421. A stream
      // cannot be replayed.
      body: ReadableStream.from([body]),
      duplex: 'half',
    };

    let text: string;
    try {
      const response = await send('/videos', signal, init);
      const { status } = response;
      if (!response.ok) {
        // The status alone decides. The cancel is not awaited: it may never settle.
        response.body?.cancel().catch(() => undefined);
        if (refusedStatuses.has(status)) return { outcome: 'refused', status };
        // An opaque redirect has status 0.
        const redirected = status === 0 || (status >= 300 && status <= 399);
        return { outcome: 'unknown', cause: redirected ? 'redirect' : 'status' };
      }
      text = await response.text();
    } catch {
      return { outcome: 'unknown', cause: signal.aborted ? 'timeout' : 'connection' };
    }

    let answer: unknown;
    try {
      answer = JSON.parse(text);
    } catch {
      return { outcome: 'unknown', cause: 'unreadable' };
    }
    const parsed = submittedSchema.safeParse(answer);
    if (!parsed.success) return { outcome: 'unknown', cause: 'unreadable' };
    return { outcome: 'accepted', providerJobId: parsed.data.id };
  }

  return {
    keyInfo,
    submitVideo,
    async listVideoModels() {
      const models = parseVideoModels(await json('/videos/models', null));
      if (!models) throw new OpenRouterError();
      return models;
    },
    async verifyKey(apiKey, now) {
      if (!sendableKey.test(apiKey)) return { status: 'invalid' };
      let info: KeyInfo;
      try {
        info = await keyInfo(apiKey);
      } catch (error) {
        const status = error instanceof OpenRouterError ? error.status : null;
        return { status: status === 401 || status === 403 ? 'invalid' : 'unavailable' };
      }
      return classifyKey(info, now);
    },
  };
}
