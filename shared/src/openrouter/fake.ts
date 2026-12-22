import { randomUUID } from 'node:crypto';
import { AppError } from '../errors.ts';
import type { VideoModel } from './catalog.ts';
import {
  classifyKey,
  type KeyVerification,
  type OpenRouterClient,
  type VideoSubmission,
  type VideoSubmissionOutcome,
} from './client.ts';

// The fake for MEDIA_PROVIDER=fake never touches the network. A key is well formed when it is `sk-or-v1-`
// followed by at least 16 letters or digits. A well-formed key is connected with a fixed allowance, unless
// it ends in one of these suffixes, which drive the other outcomes:
//   -invalid      OpenRouter rejected the key
//   -expired      the key expired a day before `now`
//   -management   a management key
//   -unavailable  OpenRouter could not be reached
// Anything else is invalid.
const fakeKey = /^sk-or-v1-[A-Za-z0-9]{16,}(?:-(invalid|expired|management|unavailable))?$/;
const allowance = { limit: 10, remaining: 10, reset: 'monthly' as const };
const dayMs = 86_400_000;

/** Synthetic catalog ids. The `fixture/` prefix cannot be mistaken for a real OpenRouter model. */
export const fakeModelIds = {
  textVideo: 'fixture/text-video',
  frameVideo: 'fixture/frame-video',
  firstFrameVideo: 'fixture/first-frame-video',
  referenceVideo: 'fixture/reference-video',
  avatar: 'fixture/avatar',
} as const;

/** The fake video catalog, one model for each shape of capability the validation must handle. */
export const fakeVideoModels: readonly VideoModel[] = [
  {
    id: fakeModelIds.textVideo,
    name: 'Fixture: Text Video',
    inputs: ['text'],
    frameRoles: [],
    durations: [3, 5],
    resolutions: ['480p', '720p'],
    aspectRatios: ['16:9', '9:16'],
    sizes: ['854x480', '480x854', '1280x720', '720x1280'],
    audio: false,
  },
  {
    id: fakeModelIds.frameVideo,
    name: 'Fixture: Frame Video',
    inputs: ['text', 'image'],
    frameRoles: ['first_frame', 'last_frame'],
    durations: [3, 4, 5, 6, 7, 8],
    resolutions: ['480p', '720p', '1080p'],
    aspectRatios: ['16:9', '9:16', '1:1'],
    sizes: null,
    audio: true,
  },
  {
    id: fakeModelIds.firstFrameVideo,
    name: 'Fixture: First Frame Video',
    inputs: ['text', 'image'],
    frameRoles: ['first_frame'],
    durations: [5, 10],
    resolutions: ['720p'],
    aspectRatios: ['16:9'],
    sizes: ['1280x720'],
    audio: null,
  },
  {
    id: fakeModelIds.referenceVideo,
    name: 'Fixture: Reference Video',
    inputs: ['text', 'image'],
    frameRoles: ['first_frame'],
    durations: [4, 6, 8],
    resolutions: ['720p', '1080p'],
    aspectRatios: ['16:9', '9:16'],
    sizes: null,
    audio: true,
  },
  {
    id: fakeModelIds.avatar,
    name: 'Fixture: Avatar',
    inputs: ['text', 'image', 'audio'],
    frameRoles: [],
    durations: null,
    resolutions: ['1080p'],
    aspectRatios: null,
    sizes: null,
    audio: false,
  },
];

/** Test-only: how every submitVideo call of this fake answers. Default { answer: 'accept' }. */
export type FakeSubmitAnswer =
  | { answer: 'accept' }
  /** A 4xx; not checked at run time. */
  | { answer: 'refuse'; status: number }
  | { answer: 'timeout' }
  | { answer: 'unreadable' }
  | { answer: 'throw'; error: Error };

export interface FakeOpenRouterOptions {
  submitVideo?: FakeSubmitAnswer;
  /**
   * Whether `submissions` keeps each submission. Default true, for a test that reads them. The service's fake
   * turns it off: a submission holds the user's key and the prompt, so a long-running fake must keep none.
   */
  record?: boolean;
}

export interface FakeOpenRouterClient extends OpenRouterClient {
  /** Every submitVideo argument, as received, in call order, also for a call that then throws. Empty with record off. */
  readonly submissions: readonly VideoSubmission[];
}

export function createFakeOpenRouterClient(options: FakeOpenRouterOptions = {}): FakeOpenRouterClient {
  const submitAnswer = options.submitVideo ?? { answer: 'accept' };
  const record = options.record ?? true;
  const submissions: VideoSubmission[] = [];
  return {
    submissions,
    async submitVideo(submission): Promise<VideoSubmissionOutcome> {
      if (record) submissions.push(submission);
      // Whatever the answer: a wrong length is a fault of the service, not a provider's answer, so it is thrown.
      for (const [index, image] of submission.images.entries()) {
        if (image.bytes.length !== image.byteLength) {
          throw new AppError(
            'internal',
            `Fixture submission image ${index + 1} does not have the length its upload recorded`,
          );
        }
      }
      switch (submitAnswer.answer) {
        case 'accept':
          return { outcome: 'accepted', providerJobId: `fixture-job-${randomUUID()}` };
        case 'refuse':
          return { outcome: 'refused', status: submitAnswer.status };
        case 'timeout':
          // At once: a fake timeout does not wait.
          return { outcome: 'unknown', cause: 'timeout' };
        case 'unreadable':
          return { outcome: 'unknown', cause: 'unreadable' };
        case 'throw':
          throw submitAnswer.error;
      }
    },
    // A fresh copy each time, so a caller cannot change the shared list.
    async listVideoModels() {
      return structuredClone(fakeVideoModels) as VideoModel[];
    },
    async verifyKey(apiKey, now): Promise<KeyVerification> {
      const match = fakeKey.exec(apiKey);
      if (!match) return { status: 'invalid' };
      switch (match[1]) {
        case 'invalid':
          return { status: 'invalid' };
        case 'unavailable':
          return { status: 'unavailable' };
        case 'management':
          return classifyKey({ ...allowance, expiresAt: null, privileged: true }, now);
        case 'expired': {
          const expiresAt = new Date(now.getTime() - dayMs).toISOString();
          return classifyKey({ ...allowance, expiresAt, privileged: false }, now);
        }
        default:
          return classifyKey({ ...allowance, expiresAt: null, privileged: false }, now);
      }
    },
  };
}
