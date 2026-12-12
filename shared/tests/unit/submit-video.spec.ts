import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../../src/errors.ts';
import { createOpenRouterClient, type VideoSubmission } from '../../src/openrouter/client.ts';
import { createFakeOpenRouterClient, type FakeSubmitAnswer, fakeVideoModels } from '../../src/openrouter/fake.ts';
import { selectOpenRouterClient } from '../../src/openrouter/provider.ts';
import { expectedTextSubmission, fixtureProviderJobId, syntheticOpenRouterKey } from '../support/video-jobs.ts';

// Every client here is the fake or the real client with a fetch that fails the test when called: nothing reaches
// the network, and the key is synthetic.

const otherSubmission: VideoSubmission = {
  ...expectedTextSubmission,
  prompt: 'A grey wolf at dusk',
  settings: { duration: 3, resolution: '480p', generateAudio: true },
};

/** A fetch that records its calls and fails any test that reaches it. */
function forbiddenFetch() {
  return vi.fn<typeof fetch>(async () => {
    throw new Error('fetch must not be called');
  });
}

/** What `attempt` rejected with, or undefined when it resolved. */
async function rejectionOf(attempt: Promise<unknown>): Promise<unknown> {
  return attempt.then(
    () => undefined,
    (error: unknown) => error,
  );
}

describe('createFakeOpenRouterClient submitVideo', () => {
  it('accepts with a fixture job ID when no answer is set', async () => {
    const fake = createFakeOpenRouterClient();
    const outcome = await fake.submitVideo(expectedTextSubmission);
    expect(outcome).toEqual({ outcome: 'accepted', providerJobId: expect.stringMatching(fixtureProviderJobId) });
  });

  it('accepts with a fixture job ID when the answer is accept', async () => {
    const fake = createFakeOpenRouterClient({ submitVideo: { answer: 'accept' } });
    const outcome = await fake.submitVideo(expectedTextSubmission);
    expect(outcome).toEqual({ outcome: 'accepted', providerJobId: expect.stringMatching(fixtureProviderJobId) });
  });

  it('gives a new fixture job ID to each accepted submission', async () => {
    const fake = createFakeOpenRouterClient();
    const first = await fake.submitVideo(expectedTextSubmission);
    const second = await fake.submitVideo(expectedTextSubmission);
    if (first.outcome !== 'accepted' || second.outcome !== 'accepted') throw new Error('both must be accepted');
    expect(first.providerJobId).toMatch(fixtureProviderJobId);
    expect(second.providerJobId).toMatch(fixtureProviderJobId);
    expect(second.providerJobId).not.toBe(first.providerJobId);
  });

  it('refuses with the status it was given', async () => {
    const fake = createFakeOpenRouterClient({ submitVideo: { answer: 'refuse', status: 402 } });
    expect(await fake.submitVideo(expectedTextSubmission)).toEqual({ outcome: 'refused', status: 402 });
  });

  it('answers a timeout at once as unknown, without waiting', async () => {
    const fake = createFakeOpenRouterClient({ submitVideo: { answer: 'timeout' } });
    const tooLate = new Promise<'waited'>((resolve) => setTimeout(() => resolve('waited'), 200));
    expect(await Promise.race([fake.submitVideo(expectedTextSubmission), tooLate])).toEqual({
      outcome: 'unknown',
      cause: 'timeout',
    });
  });

  it('answers an unreadable response as unknown', async () => {
    const fake = createFakeOpenRouterClient({ submitVideo: { answer: 'unreadable' } });
    expect(await fake.submitVideo(expectedTextSubmission)).toEqual({ outcome: 'unknown', cause: 'unreadable' });
  });

  it('rejects with the very error it was given, and still records the submission', async () => {
    const injected = new Error('injected submit fault');
    const fake = createFakeOpenRouterClient({ submitVideo: { answer: 'throw', error: injected } });

    expect(await rejectionOf(fake.submitVideo(expectedTextSubmission))).toBe(injected);
    expect(fake.submissions).toEqual([expectedTextSubmission]);
  });

  it('puts the key in no outcome', async () => {
    const answers: FakeSubmitAnswer[] = [
      { answer: 'accept' },
      { answer: 'refuse', status: 401 },
      { answer: 'timeout' },
      { answer: 'unreadable' },
    ];
    for (const answer of answers) {
      const outcome = await createFakeOpenRouterClient({ submitVideo: answer }).submitVideo(expectedTextSubmission);
      expect(JSON.stringify(outcome)).not.toContain(syntheticOpenRouterKey);
    }
  });

  it('records each submission as received, in call order', async () => {
    const fake = createFakeOpenRouterClient({ submitVideo: { answer: 'refuse', status: 429 } });
    expect(fake.submissions).toEqual([]);

    await fake.submitVideo(expectedTextSubmission);
    await fake.submitVideo(otherSubmission);

    expect(fake.submissions).toEqual([expectedTextSubmission, otherSubmission]);
  });

  it('keeps the submissions of each fake apart', async () => {
    const first = createFakeOpenRouterClient();
    const second = createFakeOpenRouterClient();

    await first.submitVideo(expectedTextSubmission);

    expect(first.submissions).toEqual([expectedTextSubmission]);
    expect(second.submissions).toEqual([]);
  });

  it('leaves verifyKey and listVideoModels as they are whatever the submit answer', async () => {
    const now = new Date('2026-03-01T12:00:00.000Z');
    const plain = createFakeOpenRouterClient();
    const refusing = createFakeOpenRouterClient({ submitVideo: { answer: 'refuse', status: 401 } });
    const keys = [
      syntheticOpenRouterKey,
      `${syntheticOpenRouterKey}-invalid`,
      `${syntheticOpenRouterKey}-expired`,
      'not-a-key',
    ];

    for (const key of keys) {
      expect(await refusing.verifyKey(key, now)).toEqual(await plain.verifyKey(key, now));
    }
    expect(await refusing.verifyKey(syntheticOpenRouterKey, now)).toMatchObject({ status: 'connected' });
    expect(await refusing.listVideoModels()).toEqual(fakeVideoModels);
  });
});

describe('selectOpenRouterClient submitVideo', () => {
  it('accepts through the fake provider without calling fetch', async () => {
    const fetch = forbiddenFetch();
    const outcome = await selectOpenRouterClient('fake', fetch).submitVideo(expectedTextSubmission);

    expect(outcome).toEqual({ outcome: 'accepted', providerJobId: expect.stringMatching(fixtureProviderJobId) });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects through the openrouter provider as an internal error, without calling fetch', async () => {
    const fetch = forbiddenFetch();
    const failure = await rejectionOf(selectOpenRouterClient('openrouter', fetch).submitVideo(expectedTextSubmission));

    expect(failure).toBeInstanceOf(AppError);
    expect(failure).toMatchObject({ code: 'internal', status: 500, expose: false });
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('createOpenRouterClient submitVideo', () => {
  it('rejects as not implemented, sends nothing and leaves the key out of the message', async () => {
    const fetch = forbiddenFetch();
    const failure = await rejectionOf(createOpenRouterClient({ fetch }).submitVideo(expectedTextSubmission));

    expect(failure).toBeInstanceOf(AppError);
    expect(failure).toMatchObject({
      code: 'internal',
      status: 500,
      expose: false,
      message: 'submitVideo is not implemented yet; nothing was sent',
    });
    expect(String((failure as Error).message)).not.toContain(syntheticOpenRouterKey);
    expect(fetch).not.toHaveBeenCalled();
  });
});
