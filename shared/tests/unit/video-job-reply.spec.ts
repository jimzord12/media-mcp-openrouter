import { describe, expect, it } from 'vitest';
import type { VideoJob, VideoJobProvider, VideoJobStatus } from '../../src/db/schema.ts';
import { type VideoJobReplyContext, videoJobReply } from '../../src/videos/video-job-reply.ts';
import type { VideoJobSettings } from '../../src/videos/video-jobs.ts';
import { textVideoModel, textVideoPrompt, textVideoSettings } from '../support/video-jobs.ts';

// Every job here is a row built in memory; nothing reads the database.

const createdAt = new Date('2026-03-01T12:00:00.000Z');
const later = new Date('2026-03-01T12:00:03.000Z');
const plain: VideoJobReplyContext = { usedDefaultModel: false, audioWarning: false };

const withoutAspectRatio: VideoJobSettings = {
  mode: textVideoSettings.mode,
  frameImages: textVideoSettings.frameImages,
  referenceImages: textVideoSettings.referenceImages,
  duration: textVideoSettings.duration,
  resolution: textVideoSettings.resolution,
  generateAudio: textVideoSettings.generateAudio,
};

/** A row in `status` that satisfies the table's checks; `values` win. */
function jobIn(status: VideoJobStatus, values: Partial<VideoJob> = {}): VideoJob {
  const accepted = status === 'submitted' || status === 'completed';
  return {
    id: '7d3c1f9e-2b4a-4c8d-9e1f-0a1b2c3d4e5f',
    userId: '0f1e2d3c-4b5a-4968-8776-655443322110',
    requestId: 'reply-request',
    fingerprint: 'a'.repeat(64),
    provider: 'fake',
    status,
    keyRevision: '11111111-2222-4333-8444-555555555555',
    prompt: textVideoPrompt,
    model: textVideoModel,
    settings: textVideoSettings,
    providerJobId: accepted ? 'fixture-job-0b6c3c1e-9b0d-4a8f-8c3e-1d2f3a4b5c6d' : null,
    rejection: status === 'rejected' ? 'interrupted' : null,
    createdAt,
    submittedAt: accepted ? later : null,
    finishedAt: status === 'rejected' || status === 'completed' ? later : null,
    ...values,
  };
}

const mayRun =
  'The request may or may not have reached the provider. It will not be sent again, and it holds a generation slot.';
const tryAgain = 'Its slot is free. To try again, use a new request ID.';
const providerRefused = (status: number, reason: string) =>
  `The provider did not accept this request as a job (HTTP ${status}). ${reason} ${tryAgain}`;

const meanings: [string, VideoJob, string][] = [
  ['a reserved openrouter job', jobIn('reserved', { provider: 'openrouter' }), mayRun],
  [
    'a reserved fake job',
    jobIn('reserved'),
    `${mayRun} This fixture job ends as rejected (interrupted) 60 seconds after it was reserved.`,
  ],
  [
    'a submitted fake job',
    jobIn('submitted'),
    'Accepted. This is a fixture job: it completes 5 seconds after acceptance and makes no video.',
  ],
  [
    'a submitted openrouter job',
    jobIn('submitted', { provider: 'openrouter' }),
    'Accepted by the provider. The video cannot be retrieved yet.',
  ],
  [
    'a submit_unknown fake job',
    jobIn('submit_unknown'),
    'The provider may have accepted the request. It will not be sent again, and it holds a generation slot.',
  ],
  [
    'a submit_unknown openrouter job',
    jobIn('submit_unknown', { provider: 'openrouter' }),
    'The provider may have accepted the request. It will not be sent again, and it holds a generation slot.',
  ],
  ['a completed fake job', jobIn('completed'), 'The fixture job finished. It made no video, and its slot is free.'],
  [
    'a completed openrouter job',
    jobIn('completed', { provider: 'openrouter' }),
    'The fixture job finished. It made no video, and its slot is free.',
  ],
  [
    'a job rejected with 401',
    jobIn('rejected', { rejection: '401' }),
    providerRefused(401, 'The OpenRouter key was refused: check your key in the settings.'),
  ],
  [
    'a job rejected with 403',
    jobIn('rejected', { rejection: '403' }),
    providerRefused(
      403,
      'The OpenRouter key was refused, a spending limit is reached, or the prompt was flagged: check your key and its limits, or change the prompt.',
    ),
  ],
  [
    'a job rejected with 402',
    jobIn('rejected', { rejection: '402' }),
    providerRefused(402, "There are not enough credits, or OpenRouter's in-flight budget is used up."),
  ],
  [
    'a job rejected with 413',
    jobIn('rejected', { rejection: '413' }),
    providerRefused(
      413,
      'The request is too large, its prompt or its images: shorten the prompt, or use fewer or smaller images.',
    ),
  ],
  [
    'a job rejected with 429',
    jobIn('rejected', { rejection: '429' }),
    providerRefused(429, 'Too many requests: wait before trying again.'),
  ],
  [
    'a job rejected with 404',
    jobIn('rejected', { rejection: '404' }),
    providerRefused(404, 'The request was refused.'),
  ],
  [
    'a job rejected as key_changed',
    jobIn('rejected', { rejection: 'key_changed' }),
    `Nothing was sent to the provider: the OpenRouter key this job was accepted under was changed. It was not accepted as a job. ${tryAgain}`,
  ],
  [
    'a job rejected as interrupted',
    jobIn('rejected', { rejection: 'interrupted' }),
    `The service stopped before this job was submitted. It was not accepted as a job. ${tryAgain}`,
  ],
  [
    'a job rejected as input_unavailable',
    jobIn('rejected', { rejection: 'input_unavailable' }),
    `Nothing was sent to the provider: an image of this job could not be read back from storage. It was not accepted as a job. ${tryAgain}`,
  ],
];

const aspectNote = 'The provider chooses the aspect ratio.';
const audioNote = 'Audio was not requested, but a silent result is not guaranteed.';

describe('videoJobReply', () => {
  it.each(meanings)('gives the meaning of %s', (_name, job, meaning) => {
    expect(videoJobReply(job, plain).meaning).toBe(meaning);
  });

  it('gives every field of a reply', () => {
    const job = jobIn('submitted', { provider: 'fake' });
    expect(videoJobReply(job, plain)).toStrictEqual({
      request_id: 'reply-request',
      status: 'submitted',
      provider: 'fake',
      model: textVideoModel,
      default_model: false,
      settings: {
        mode: 'text',
        duration: textVideoSettings.duration,
        resolution: textVideoSettings.resolution,
        aspect_ratio: textVideoSettings.aspectRatio,
        audio: textVideoSettings.generateAudio,
      },
      created_at: '2026-03-01T12:00:00.000Z',
      meaning: 'Accepted. This is a fixture job: it completes 5 seconds after acceptance and makes no video.',
      notes: [],
    });
  });

  it('gives the audio the row asked for and leaves out an aspect ratio the row does not hold', () => {
    const job = jobIn('reserved', { settings: { ...withoutAspectRatio, generateAudio: true } });
    const reply = videoJobReply(job, plain);
    expect(reply.settings).toStrictEqual({ mode: 'text', duration: 5, resolution: '720p', audio: true });
    expect(reply.settings).not.toHaveProperty('aspect_ratio');
  });

  it('marks the default model as the context says', () => {
    const job = jobIn('submitted');
    expect(videoJobReply(job, { usedDefaultModel: true, audioWarning: false }).default_model).toBe(true);
    expect(videoJobReply(job, { usedDefaultModel: false, audioWarning: false }).default_model).toBe(false);
  });

  it('gives the rejection only for a rejected job', () => {
    expect(videoJobReply(jobIn('rejected', { rejection: '402' }), plain).rejection).toBe('402');
    expect(videoJobReply(jobIn('rejected', { rejection: 'key_changed' }), plain).rejection).toBe('key_changed');
    for (const status of ['reserved', 'submitted', 'submit_unknown', 'completed'] as const) {
      expect(videoJobReply(jobIn(status), plain)).not.toHaveProperty('rejection');
    }
  });

  it.each(['reserved', 'submitted', 'submit_unknown'] as const)(
    'notes a missing aspect ratio, then the audio warning, for a %s job',
    (status) => {
      const job = jobIn(status, { settings: withoutAspectRatio });
      expect(videoJobReply(job, { usedDefaultModel: false, audioWarning: true }).notes).toEqual([
        aspectNote,
        audioNote,
      ]);
    },
  );

  it('gives no note to a job the provider may run when the aspect ratio is set and no warning is due', () => {
    expect(videoJobReply(jobIn('submitted'), plain).notes).toEqual([]);
  });

  it('gives each note on its own', () => {
    const noAspect = jobIn('reserved', { settings: withoutAspectRatio });
    expect(videoJobReply(noAspect, plain).notes).toEqual([aspectNote]);
    expect(videoJobReply(jobIn('reserved'), { usedDefaultModel: false, audioWarning: true }).notes).toEqual([
      audioNote,
    ]);
  });

  it.each(['rejected', 'completed'] as const)('gives no note to a %s job, even when both would apply', (status) => {
    const job = jobIn(status, { settings: withoutAspectRatio });
    expect(videoJobReply(job, { usedDefaultModel: true, audioWarning: true }).notes).toEqual([]);
  });

  it('reads the provider from the row', () => {
    const provider: VideoJobProvider = 'openrouter';
    expect(videoJobReply(jobIn('reserved', { provider }), plain).provider).toBe('openrouter');
  });
});
