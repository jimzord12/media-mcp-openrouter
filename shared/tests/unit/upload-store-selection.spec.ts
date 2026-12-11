import { describe, expect, it } from 'vitest';
import { loadConfig, type UploadStorageConfig } from '../../src/config.ts';
import {
  createFakeUploadObjectStore,
  createS3UploadObjectStore,
  createUploadObjectStore,
} from '../../src/uploads/objects.ts';
import { required, storage } from '../support/config.ts';

// Which upload object store the configuration selects, and the kind each store reports (TASK-25.2).
// Building a store contacts no storage, so the synthetic settings below are never sent anywhere.

const key = 'uploads/b9089789-0c55-456c-9f4d-8b5a1578afe3';
const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const mediaType = 'image/png';
const unavailable = { code: 'not_ready', status: 503, expose: true, message: 'Upload storage is unavailable' };

/** The storage settings `loadConfig` builds from the five synthetic storage variables. */
const uploadStorage = loadConfig({ ...required, ...storage }).uploadStorage as UploadStorageConfig;

describe('upload store selection', () => {
  it.each(['fake', 'openrouter'] as const)(
    'selects the S3 store whenever storage is configured, in %s mode',
    (mode) => {
      expect(uploadStorage).not.toBeNull();
      const store = createUploadObjectStore({ mediaProvider: mode, uploadStorage });
      expect(store.kind).toBe('s3');
      expect(store.namespace).toBe(createS3UploadObjectStore(uploadStorage).namespace);
      expect(store.namespace).toMatch(/^s3:[0-9a-f]{64}$/);
    },
  );

  it('selects the in-memory store in fixture mode without storage', () => {
    const store = createUploadObjectStore({ mediaProvider: 'fake', uploadStorage: null });
    expect(store.kind).toBe('memory');
    expect(store.namespace).toBe('fake');
  });

  it('selects the refusing store in OpenRouter mode without storage', async () => {
    const store = createUploadObjectStore({ mediaProvider: 'openrouter', uploadStorage: null });
    expect(store.kind).toBe('none');
    expect(store.namespace).toBeNull();
    await expect(store.put(key, bytes, mediaType)).rejects.toMatchObject(unavailable);
    await expect(store.read(key, 'stored-v1', bytes.length)).rejects.toMatchObject(unavailable);
    await expect(store.delete(key, 'stored-v1')).rejects.toMatchObject(unavailable);
    await expect(store.deleteAllVersions(key)).rejects.toMatchObject(unavailable);
  });

  it('returns a new store on each call, and two in-memory stores share no objects', async () => {
    const config = { mediaProvider: 'fake', uploadStorage: null } as const;
    const first = createUploadObjectStore(config);
    const second = createUploadObjectStore(config);
    expect(second).not.toBe(first);
    expect(createUploadObjectStore({ mediaProvider: 'fake', uploadStorage })).not.toBe(
      createUploadObjectStore({ mediaProvider: 'fake', uploadStorage }),
    );
    const { versionId } = await first.put(key, bytes, mediaType);
    await expect(first.read(key, versionId, bytes.length)).resolves.toEqual(bytes);
    await expect(second.read(key, versionId, bytes.length)).rejects.toMatchObject(unavailable);
  });
});

describe('upload store kinds', () => {
  it('reports s3 for the S3 store', () => {
    expect(createS3UploadObjectStore(uploadStorage).kind).toBe('s3');
  });

  it('reports memory for the in-memory store', () => {
    expect(createFakeUploadObjectStore().kind).toBe('memory');
  });
});
