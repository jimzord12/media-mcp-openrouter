import { createHmac, randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { AppError } from '../../src/errors.ts';
import { createPlaybackSigner, playbackLinkTtlSeconds } from '../../src/videos/playback-links.ts';

const secret = randomBytes(32).toString('base64url');
const signer = createPlaybackSigner(secret);
const job = { requestId: 'req_1', userId: '7f1c2a9e-4b6d-4e8f-9a0b-1c2d3e4f5a6b' };
const otherUserId = '0b9e8d7c-6f5a-4b3c-8d2e-1f0a9b8c7d6e';
const issuedAt = new Date('2026-12-06T12:00:00.500Z');
const issuedAtSeconds = Math.floor(issuedAt.getTime() / 1000);

/** The instant `seconds` seconds after the link was issued. */
const after = (seconds: number) => new Date(issuedAt.getTime() + seconds * 1000);

/** A signature computed independently of the module, over the documented message. */
const sign = (message: string, key = secret) => createHmac('sha256', key).update(message).digest('base64url');

describe('playback links', () => {
  const link = { ...job, ...signer.issue(job, issuedAt) };

  it('expires exactly ten minutes after issue, in whole unix seconds', () => {
    expect(playbackLinkTtlSeconds).toBe(600);
    expect(link.exp).toBe(issuedAtSeconds + 600);
  });

  it('signs exactly the domain-separated message, in base64url', () => {
    expect(link.sig).toBe(sign(`fixture-playback:v1\n${job.requestId}\n${job.userId}\n${link.exp}`));
  });

  it('accepts a freshly issued link until the second before it expires', () => {
    expect(signer.accepts(link, issuedAt)).toBe(true);
    expect(signer.accepts(link, new Date(link.exp * 1000 - 1000))).toBe(true);
    expect(signer.accepts(link, new Date(link.exp * 1000 - 1))).toBe(true);
  });

  it('refuses a link at and after its expiry', () => {
    expect(signer.accepts(link, new Date(link.exp * 1000))).toBe(false);
    expect(signer.accepts(link, after(3600))).toBe(false);
  });

  it('refuses a link for another request or another user', () => {
    expect(signer.accepts({ ...link, requestId: 'req_2' }, issuedAt)).toBe(false);
    expect(signer.accepts({ ...link, userId: otherUserId }, issuedAt)).toBe(false);
  });

  it('refuses an expired link whose expiry was raised', () => {
    const later = after(601);
    expect(signer.accepts(link, later)).toBe(false);
    expect(signer.accepts({ ...link, exp: link.exp + 3600 }, later)).toBe(false);
  });

  it.each([
    ['empty', ''],
    ['truncated', link.sig.slice(0, -1)],
    ['altered', link.sig.slice(0, -2) + (link.sig.at(-2) === 'A' ? 'B' : 'A') + link.sig.slice(-1)],
    ['padded', `${link.sig}=`],
  ])('refuses an %s signature', (_name, sig) => {
    expect(signer.accepts({ ...link, sig }, issuedAt)).toBe(false);
  });

  it('refuses a link signed under a different secret', () => {
    const other = createPlaybackSigner(randomBytes(32).toString('base64url'));
    expect(other.accepts(link, issuedAt)).toBe(false);
    expect(signer.accepts({ ...job, ...other.issue(job, issuedAt) }, issuedAt)).toBe(false);
  });

  it.each([
    ['NaN', Number.NaN],
    ['infinite', Number.POSITIVE_INFINITY],
    ['fractional', issuedAtSeconds + 0.5],
    ['beyond the safe integers', Number.MAX_SAFE_INTEGER + 2],
  ])('refuses a %s expiry, even when it is signed', (_name, exp) => {
    const sig = sign(`fixture-playback:v1\n${job.requestId}\n${job.userId}\n${exp}`);
    expect(signer.accepts({ ...job, exp, sig }, issuedAt)).toBe(false);
  });

  it('keeps fields apart: no field may carry the separator', () => {
    // These two jobs would produce the same message if a newline were allowed inside a field.
    const exp = issuedAtSeconds + 60;
    const sig = sign(`fixture-playback:v1\na\nb\nc\n${exp}`);
    expect(signer.accepts({ requestId: 'a\nb', userId: 'c', exp, sig }, issuedAt)).toBe(false);
    expect(signer.accepts({ requestId: 'a', userId: 'b\nc', exp, sig }, issuedAt)).toBe(false);
    expect(() => signer.issue({ requestId: 'a', userId: 'b\nc' }, issuedAt)).toThrow(AppError);
    expect(() => signer.issue({ requestId: 'a\nb', userId: 'c' }, issuedAt)).toThrow(AppError);
  });
});
