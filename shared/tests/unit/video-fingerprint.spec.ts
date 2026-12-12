import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { type VideoRequestInput, videoRequestFingerprint } from '../../src/videos/fingerprint.ts';

const prompt = 'A red fox at dawn';
const full: VideoRequestInput = {
  prompt,
  model: 'fixture/text-video',
  duration: 5,
  resolution: '720p',
  aspectRatio: '16:9',
  audio: false,
};
const hex = /^[0-9a-f]{64}$/;

function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

describe('videoRequestFingerprint', () => {
  it('hashes a prompt alone to its pinned value', () => {
    expect(sha256('{"prompt":"A red fox at dawn"}')).toBe(
      '99f535a0b7ee931e3deeec14b7a62a84864e324343e1289a2b85f26321be5d21',
    );
    expect(videoRequestFingerprint({ prompt })).toBe(
      '99f535a0b7ee931e3deeec14b7a62a84864e324343e1289a2b85f26321be5d21',
    );
  });

  it('hashes every field, under its generate_video name in sorted order, to its pinned value', () => {
    expect(
      sha256(
        '{"aspect_ratio":"16:9","audio":false,"duration":5,"model":"fixture/text-video","prompt":"A red fox at dawn","resolution":"720p"}',
      ),
    ).toBe('921a0277d5cc6840924c727a288f0b1b9c31157a0d9b939956a0068c0f6431b7');
    expect(videoRequestFingerprint(full)).toBe('921a0277d5cc6840924c727a288f0b1b9c31157a0d9b939956a0068c0f6431b7');
  });

  it('gives the same value for the same fields in another property order', () => {
    const reordered: VideoRequestInput = {
      audio: false,
      resolution: '720p',
      prompt,
      aspectRatio: '16:9',
      duration: 5,
      model: 'fixture/text-video',
    };
    expect(videoRequestFingerprint(reordered)).toBe(videoRequestFingerprint(full));
  });

  it('leaves out a field given as undefined', () => {
    const withUndefined = { prompt, model: undefined } as unknown as VideoRequestInput;
    expect(videoRequestFingerprint(withUndefined)).toBe(videoRequestFingerprint({ prompt }));
  });

  it('keeps audio false apart from no audio', () => {
    expect(videoRequestFingerprint({ prompt, audio: false })).not.toBe(videoRequestFingerprint({ prompt }));
  });

  it('keeps the prompt exactly as given', () => {
    const base = videoRequestFingerprint({ prompt });
    expect(videoRequestFingerprint({ prompt: `${prompt} ` })).not.toBe(base);
    expect(videoRequestFingerprint({ prompt: prompt.toLowerCase() })).not.toBe(base);
    const composed = 'Café at dawn';
    const decomposed = 'Café at dawn';
    expect(videoRequestFingerprint({ prompt: composed })).not.toBe(videoRequestFingerprint({ prompt: decomposed }));
  });

  it('changes with the model', () => {
    expect(videoRequestFingerprint({ ...full, model: 'fixture/other-video' })).not.toBe(videoRequestFingerprint(full));
  });

  it('hashes the UTF-8 bytes of the canonical JSON', () => {
    const unicode = 'Füchse im Schnee 🦊';
    expect(videoRequestFingerprint({ prompt: unicode })).toBe(sha256(JSON.stringify({ prompt: unicode })));
  });

  it.each<[string, VideoRequestInput]>([
    ['a prompt alone', { prompt }],
    ['every field', full],
    ['an empty prompt', { prompt: '' }],
    ['audio true', { prompt, audio: true }],
  ])('returns 64 lowercase hex characters for %s', (_name, input) => {
    expect(videoRequestFingerprint(input)).toMatch(hex);
  });
});
