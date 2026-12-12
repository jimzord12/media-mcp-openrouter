import { z } from 'zod';
import { AppError } from '../errors.ts';
import { parseVideoModels, type VideoModel } from './catalog.ts';

// Why this is our own fetch client and not @openrouter/sdk: docs/decisions/0001-openrouter-http-client.md.
// Every request goes to this fixed HTTPS base. Callers name a path, never a URL, so the key cannot be sent elsewhere.
const apiBase = 'https://openrouter.ai/api/v1';
const defaultTimeoutMs = 18_000;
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

/** One image of a submission. Milestone 3 fills it from a claimed upload; this Milestone always passes []. */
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
  /** An HTTP status, 400 to 499. */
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
  /** Abort a provider call after this long. Tests shorten it. */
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

export function createOpenRouterClient(options: OpenRouterClientOptions): RealOpenRouterClient {
  const timeoutMs = options.timeoutMs ?? defaultTimeoutMs;

  // `apiKey` is null only for a public endpoint: a request that needs no key does not carry one.
  async function request(path: `/${string}`, apiKey: string | null): Promise<Response> {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (apiKey !== null) headers.authorization = `Bearer ${apiKey}`;
    let response: Response;
    try {
      response = await options.fetch(apiBase + path, {
        method: 'GET',
        headers,
        redirect: 'manual',
        credentials: 'omit',
        signal: AbortSignal.timeout(timeoutMs),
      });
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

  return {
    keyInfo,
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
    // Milestone 3 replaces it with the real POST /videos. Unreachable until then: the video job service refuses
    // every request while the provider is openrouter, and a throw leaves a job reserved, its safe state.
    async submitVideo() {
      throw new AppError('internal', 'submitVideo is not implemented yet; nothing was sent');
    },
  };
}
