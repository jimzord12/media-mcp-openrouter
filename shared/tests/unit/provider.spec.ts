import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.ts';
import { fakeModelIds } from '../../src/openrouter/fake.ts';
import { selectModelPolicy } from '../../src/openrouter/provider.ts';

const unset = { text: null, image: null, reference: null };
const operatorReferences = [{ model: 'vendor/r', maxImages: 4, withFrames: false }];

describe('selectModelPolicy', () => {
  it('falls back to fixture models under the fake provider when nothing is set', () => {
    expect(selectModelPolicy({ mediaProvider: 'fake', videoDefaultModels: unset, videoReferenceModels: [] })).toEqual({
      defaults: {
        text: fakeModelIds.textVideo,
        image: fakeModelIds.frameVideo,
        reference: fakeModelIds.referenceVideo,
      },
      referenceModels: [{ model: fakeModelIds.referenceVideo, maxImages: 3, withFrames: true }],
    });
  });

  it('keeps what the operator set under the fake provider, filling only the gaps', () => {
    const policy = selectModelPolicy({
      mediaProvider: 'fake',
      videoDefaultModels: { text: 'vendor/t', image: null, reference: null },
      videoReferenceModels: operatorReferences,
    });
    expect(policy).toEqual({
      defaults: { text: 'vendor/t', image: fakeModelIds.frameVideo, reference: fakeModelIds.referenceVideo },
      referenceModels: operatorReferences,
    });
  });

  it('keeps every default the operator set under the fake provider', () => {
    const set = { text: 'vendor/t', image: 'vendor/i', reference: 'vendor/r' };
    const policy = selectModelPolicy({ mediaProvider: 'fake', videoDefaultModels: set, videoReferenceModels: [] });
    expect(policy.defaults).toEqual(set);
  });

  it('never invents a default or a reference model under OpenRouter', () => {
    const policy = selectModelPolicy({
      mediaProvider: 'openrouter',
      videoDefaultModels: unset,
      videoReferenceModels: [],
    });
    expect(policy).toEqual({ defaults: unset, referenceModels: [] });
    expect(JSON.stringify(policy)).not.toContain('fixture/');
  });

  it('uses exactly the configuration under OpenRouter', () => {
    const policy = selectModelPolicy({
      mediaProvider: 'openrouter',
      videoDefaultModels: { text: null, image: 'vendor/i', reference: null },
      videoReferenceModels: operatorReferences,
    });
    expect(policy).toEqual({
      defaults: { text: null, image: 'vendor/i', reference: null },
      referenceModels: operatorReferences,
    });
  });

  it('reads a loaded configuration', () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      ADMIN_BEARER_TOKEN: 'a'.repeat(64),
      DATABASE_URL: 'postgres://media:placeholder@localhost:5432/media',
      OPENROUTER_KEY_ENCRYPTION_SECRET: Buffer.alloc(32, 7).toString('base64'),
      PLAYBACK_SIGNING_SECRET: Buffer.alloc(32, 9).toString('base64url'),
      PUBLIC_ORIGIN: 'https://media.example.test',
      MEDIA_PROVIDER: 'openrouter',
      VIDEO_DEFAULT_MODEL_TEXT: 'vendor/t',
      VIDEO_REFERENCE_MODELS: 'vendor/r=4',
    });
    expect(selectModelPolicy(config)).toEqual({
      defaults: { ...unset, text: 'vendor/t' },
      referenceModels: operatorReferences,
    });
  });
});
