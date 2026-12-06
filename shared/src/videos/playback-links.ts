import { createHmac } from 'node:crypto';
import { secretsMatch } from '../auth/secrets.ts';
import { AppError } from '../errors.ts';

/** How long a playback link works after it is issued. */
export const playbackLinkTtlSeconds = 600;

/** The job a link plays. */
export interface PlaybackJob {
  requestId: string;
  userId: string;
}

export interface PlaybackLink extends PlaybackJob {
  /** Unix seconds. The link works strictly before this second. */
  exp: number;
  /** Base64url HMAC-SHA256 over the job and `exp`. */
  sig: string;
}

export interface PlaybackSigner {
  issue(job: PlaybackJob, now: Date): Pick<PlaybackLink, 'exp' | 'sig'>;
  accepts(link: PlaybackLink, now: Date): boolean;
}

// The label keeps any later kind of link under the same key from verifying as this one.
const domain = 'fixture-playback:v1';
const separator = '\n';

const nowSeconds = (now: Date) => Math.floor(now.getTime() / 1000);

/** The absolute link `playback-routes.ts` serves. It names the job but not its user: the signature picks the user. */
export function fixturePlaybackUrl({
  publicOrigin,
  requestId,
  exp,
  sig,
}: { publicOrigin: string; requestId: string } & Pick<PlaybackLink, 'exp' | 'sig'>): string {
  const url = new URL(`/playback/fixture/${encodeURIComponent(requestId)}`, publicOrigin);
  url.search = new URLSearchParams({ exp: String(exp), sig }).toString();
  return url.toString();
}

/**
 * Short-lived playback links, signed with a key used for nothing else. Request IDs and user
 * IDs never contain the separator; a field that does is refused, so no two jobs share a message.
 */
export function createPlaybackSigner(secret: string): PlaybackSigner {
  const sign = (job: PlaybackJob, exp: number) =>
    createHmac('sha256', secret)
      .update([domain, job.requestId, job.userId, String(exp)].join(separator))
      .digest('base64url');
  const separable = (job: PlaybackJob) => !job.requestId.includes(separator) && !job.userId.includes(separator);

  return {
    issue(job, now) {
      if (!separable(job)) throw new AppError('internal', 'A playback link field contains a newline.');
      const exp = nowSeconds(now) + playbackLinkTtlSeconds;
      return { exp, sig: sign(job, exp) };
    },

    accepts(link, now) {
      if (!Number.isSafeInteger(link.exp) || link.exp <= nowSeconds(now) || !separable(link)) return false;
      return secretsMatch(link.sig, sign(link, link.exp));
    },
  };
}
