import type { VideoJob, VideoJobProvider, VideoJobRejectionReason, VideoJobStatus } from '../db/schema.ts';
import type { InputMode } from './capabilities.ts';
import type { VideoJobSettings } from './video-jobs.ts';

/** What the row does not hold. A retry carries the same inputs, so the caller computes both again. */
export interface VideoJobReplyContext {
  /** `ResolvedVideoRequest.usedDefaultModel`; on a retry the caller recomputes it (no `model` in the input). */
  usedDefaultModel: boolean;
  /** Audio not requested and the model's catalog audio flag is not false (V10). */
  audioWarning: boolean;
}

export interface VideoJobReply {
  request_id: string;
  status: VideoJobStatus;
  provider: VideoJobProvider;
  model: string;
  default_model: boolean;
  settings: { mode: InputMode; duration: number; resolution: string; aspect_ratio?: string; audio: boolean };
  /** ISO 8601. */
  created_at: string;
  /** Present exactly for 'rejected'. */
  rejection?: string;
  meaning: string;
  notes: string[];
}

const mayRunMeaning = 'It will not be sent again, and it holds a generation slot.';
const slotFree = 'Its slot is free. To try again, use a new request ID.';
const notAccepted = `It was not accepted as a job. ${slotFree}`;

const reasonMeanings: Record<VideoJobRejectionReason, string> = {
  key_changed: `Nothing was sent to the provider: the OpenRouter key this job was accepted under was changed. ${notAccepted}`,
  interrupted: `The service stopped before this job was submitted. ${notAccepted}`,
  input_unavailable: `Nothing was sent to the provider: an image of this job could not be read back from storage. ${notAccepted}`,
};

function refusalReason(status: string): string {
  switch (status) {
    case '401':
      return 'The OpenRouter key was refused: check your key in the settings.';
    case '402':
      return "There are not enough credits, or OpenRouter's in-flight budget is used up.";
    case '403':
      return 'The OpenRouter key was refused, a spending limit is reached, or the prompt was flagged: check your key and its limits, or change the prompt.';
    case '413':
      return 'The request is too large, its prompt or its images: shorten the prompt, or use fewer or smaller images.';
    case '429':
      return 'Too many requests: wait before trying again.';
    default:
      return 'The request was refused.';
  }
}

function isRejectionReason(rejection: string): rejection is VideoJobRejectionReason {
  return Object.hasOwn(reasonMeanings, rejection);
}

function meaningOf(job: VideoJob): string {
  switch (job.status) {
    case 'reserved': {
      const meaning = `The request may or may not have reached the provider. ${mayRunMeaning}`;
      return job.provider === 'fake'
        ? `${meaning} This fixture job ends as rejected (interrupted) 60 seconds after it was reserved.`
        : meaning;
    }
    case 'submitted':
      return job.provider === 'fake'
        ? 'Accepted. This is a fixture job: it completes 5 seconds after acceptance and makes no video.'
        : 'Accepted by the provider. The video cannot be retrieved yet.';
    case 'submit_unknown':
      return `The provider may have accepted the request. ${mayRunMeaning}`;
    case 'completed':
      return 'The fixture job finished. It made no video, and its slot is free.';
    case 'rejected': {
      // A rejected row always has its rejection: a reason, or a provider 4xx status (the table's checks).
      const rejection = job.rejection ?? '';
      if (isRejectionReason(rejection)) return reasonMeanings[rejection];
      return `The provider did not accept this request as a job (HTTP ${rejection}). ${refusalReason(rejection)} ${slotFree}`;
    }
  }
}

/** Pure: reads only `job` (its `settings` as the VideoJobSettings reserve wrote) and `context`. */
export function videoJobReply(job: VideoJob, context: VideoJobReplyContext): VideoJobReply {
  const stored = job.settings as VideoJobSettings;
  const settings: VideoJobReply['settings'] = {
    mode: stored.mode,
    duration: stored.duration,
    resolution: stored.resolution,
    audio: stored.generateAudio,
  };
  // Stored only when the user chose it, so its absence means the provider chooses.
  if (stored.aspectRatio !== undefined) settings.aspect_ratio = stored.aspectRatio;

  // Only for a job the provider may run.
  const notes: string[] = [];
  if (job.status === 'reserved' || job.status === 'submitted' || job.status === 'submit_unknown') {
    if (stored.aspectRatio === undefined) notes.push('The provider chooses the aspect ratio.');
    if (context.audioWarning) notes.push('Audio was not requested, but a silent result is not guaranteed.');
  }

  const reply: VideoJobReply = {
    request_id: job.requestId,
    status: job.status,
    provider: job.provider,
    model: job.model,
    default_model: context.usedDefaultModel,
    settings,
    created_at: job.createdAt.toISOString(),
    meaning: meaningOf(job),
    notes,
  };
  if (job.status === 'rejected' && job.rejection !== null) reply.rejection = job.rejection;
  return reply;
}
