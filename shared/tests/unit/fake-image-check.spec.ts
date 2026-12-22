import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/errors.ts';
import type { VideoSubmission, VideoSubmissionImage } from '../../src/openrouter/client.ts';
import { createFakeOpenRouterClient } from '../../src/openrouter/fake.ts';
import { expectedTextSubmission, fixtureProviderJobId, rejectionOf } from '../support/video-jobs.ts';

// Every client here is the fake: nothing reaches the network, and the key and the image bytes are synthetic.

/** An image whose bytes have the length it records. */
function image(role: VideoSubmissionImage['role'], bytes: number[]): VideoSubmissionImage {
  return { role, contentType: 'image/png', byteLength: bytes.length, bytes: Uint8Array.from(bytes) };
}

/** `whole` with its last byte missing and its recorded length kept. */
function oneByteShort(whole: VideoSubmissionImage): VideoSubmissionImage {
  return { ...whole, bytes: whole.bytes.slice(0, -1) };
}

const first = image('first_frame', [1, 2, 3, 4]);
const last = image('last_frame', [5, 6, 7, 8, 9]);

function submissionOf(...images: VideoSubmissionImage[]): VideoSubmission {
  return { ...expectedTextSubmission, images };
}

/** Asserts that `failure` is the fake's own error for image `n`, counted from 1. */
function expectLengthError(failure: unknown, n: number): void {
  expect(failure).toBeInstanceOf(AppError);
  expect(failure).toMatchObject({
    code: 'internal',
    status: 500,
    expose: false,
    message: `Fixture submission image ${n} does not have the length its upload recorded`,
  });
}

describe('createFakeOpenRouterClient image check', () => {
  it('accepts two images of their recorded length, rejects once the second is a byte short, and records both', async () => {
    const fake = createFakeOpenRouterClient();
    const matching = submissionOf(first, last);
    const short = submissionOf(first, oneByteShort(last));

    expect(await fake.submitVideo(matching)).toEqual({
      outcome: 'accepted',
      providerJobId: expect.stringMatching(fixtureProviderJobId),
    });
    expect(fake.submissions).toEqual([matching]);

    expectLengthError(await rejectionOf(fake.submitVideo(short)), 2);
    expect(fake.submissions).toEqual([matching, short]);
  });

  it('rejects a short second image, and records it, on a fake set to refuse', async () => {
    const fake = createFakeOpenRouterClient({ submitVideo: { answer: 'refuse', status: 402 } });
    const short = submissionOf(first, oneByteShort(last));

    expectLengthError(await rejectionOf(fake.submitVideo(short)), 2);
    expect(fake.submissions).toEqual([short]);
  });

  it('names the first image that fails, counted from 1', async () => {
    const fake = createFakeOpenRouterClient();
    const bothShort = submissionOf(oneByteShort(first), oneByteShort(last));

    expectLengthError(await rejectionOf(fake.submitVideo(bothShort)), 1);
  });
});
