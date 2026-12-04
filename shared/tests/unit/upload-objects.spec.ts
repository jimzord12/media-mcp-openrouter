import { Readable } from 'node:stream';
import type { S3ClientConfig } from '@aws-sdk/client-s3';
import { describe, expect, it, vi } from 'vitest';
import {
  createFakeUploadObjectStore,
  createS3UploadObjectStore,
  createUploadObjectStore,
  uploadObjectKey,
} from '../../src/uploads/objects.ts';

const id = 'b9089789-0c55-456c-9f4d-8b5a1578afe3';
const key = `uploads/${id}`;
const otherKey = 'uploads/e3b701e8-90d8-485b-81bc-e3b306126c51';
const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const mediaType = 'image/png';
const unavailable = { code: 'not_ready', status: 503, expose: true, message: 'Upload storage is unavailable' };
const storage = {
  bucket: 'private-media-fixture',
  endpoint: 'https://storage.example.test',
  region: 'test-region-1',
  accessKeyId: 'fixture-access-id',
  secretAccessKey: 'fixture-secret-key',
};

type Handler = Extract<S3ClientConfig['requestHandler'], { handle: unknown }>;
type StorageRequest = Parameters<Handler['handle']>[0];

function fixture() {
  const handle = vi.fn<Handler['handle']>();
  const handler: Handler = { handle, destroy() {}, updateHttpClientConfig() {}, httpHandlerConfigs: () => ({}) };
  const store = createS3UploadObjectStore(storage, handler);
  return { store, handle };
}

function response(statusCode: number, headers: Record<string, string> = {}, body: Readable = Readable.from([])) {
  return { response: { statusCode, headers, body } };
}

function versionEntry(tag: 'Version' | 'DeleteMarker', objectKey: string, version: string) {
  return `<${tag}><Key>${objectKey}</Key><VersionId>${version}</VersionId></${tag}>`;
}

function listing(contents: string, next?: string) {
  const cursor = next ? `<NextKeyMarker>${key}</NextKeyMarker><NextVersionIdMarker>${next}</NextVersionIdMarker>` : '';
  return response(
    200,
    {},
    Readable.from([
      Buffer.from(
        `<ListVersionsResult><IsTruncated>${Boolean(next)}</IsTruncated>${cursor}${contents}</ListVersionsResult>`,
      ),
    ]),
  );
}

describe('S3 transient inputs', () => {
  it('uses the trusted bucket and UUID key, writes exact bytes and returns the storage version', async () => {
    const { store, handle } = fixture();
    handle.mockResolvedValueOnce(response(200, { 'x-amz-version-id': 'stored-v1' }));
    expect(uploadObjectKey(id)).toBe(key);
    await expect(store.put(key, bytes, mediaType)).resolves.toEqual({ versionId: 'stored-v1' });
    expect(handle.mock.calls[0]?.[0]).toMatchObject({
      method: 'PUT',
      protocol: 'https:',
      hostname: 'storage.example.test',
      path: `/private-media-fixture/${key}`,
      body: bytes,
      headers: { 'content-type': mediaType, 'cache-control': 'private, no-store', 'content-length': '4' },
    });
    expect(handle.mock.calls[0]?.[0].headers.authorization).toContain('Credential=fixture-access-id/');
    expect(handle.mock.calls[0]?.[0].headers).not.toHaveProperty('x-amz-acl');
  });

  it('rejects keys outside the UUID upload namespace before making storage requests', async () => {
    const { store, handle } = fixture();
    const unsafe = 'uploads/../../other-user.jpg';
    expect(() => uploadObjectKey('original-filename.jpg')).toThrow();
    await expect(store.put(unsafe, bytes, mediaType)).rejects.toMatchObject(unavailable);
    await expect(store.read(unsafe, 'stored-v1', bytes.length)).rejects.toMatchObject(unavailable);
    await expect(store.delete(unsafe, 'stored-v1')).rejects.toMatchObject(unavailable);
    await expect(store.deleteAllVersions(unsafe)).rejects.toMatchObject(unavailable);
    expect(handle).not.toHaveBeenCalled();
  });

  it.each([undefined, 'null'])('rejects a PUT response without a durable version ID (%s)', async (versionId) => {
    const { store, handle } = fixture();
    handle.mockResolvedValueOnce(response(200, versionId === undefined ? {} : { 'x-amz-version-id': versionId }));
    await expect(store.put(key, bytes, mediaType)).rejects.toMatchObject(unavailable);
  });

  it('reads the exact storage version and returns its bytes across multiple chunks', async () => {
    const { store, handle } = fixture();
    handle.mockResolvedValueOnce(
      response(
        200,
        { 'x-amz-version-id': 'stored-v1', 'content-length': '4' },
        Readable.from([bytes.subarray(0, 2), bytes.subarray(2)]),
      ),
    );
    await expect(store.read(key, 'stored-v1', bytes.length)).resolves.toEqual(bytes);
    expect(handle.mock.calls[0]?.[0]).toMatchObject({ method: 'GET', query: { versionId: 'stored-v1' } });
  });

  it.each([
    { version: 'different', chunks: [bytes], headers: {} },
    { version: 'stored-v1', chunks: [bytes], headers: { 'content-length': '5' } },
    { version: 'stored-v1', chunks: [bytes.subarray(0, 2)], headers: {} },
    { version: 'stored-v1', chunks: [bytes, Buffer.from([0])], headers: {} },
  ])('refuses incorrect version or size and closes the body', async ({ version, chunks, headers }) => {
    const { store, handle } = fixture();
    const body = Readable.from(chunks);
    handle.mockResolvedValueOnce(response(200, { 'x-amz-version-id': version, ...headers }, body));
    await expect(store.read(key, 'stored-v1', bytes.length)).rejects.toMatchObject(unavailable);
    expect(body.destroyed).toBe(true);
  });

  it('rejects oversized metadata before requesting the body', async () => {
    const { store, handle } = fixture();
    await expect(store.read(key, 'stored-v1', 4 * 1024 * 1024 + 1)).rejects.toMatchObject(unavailable);
    expect(handle).not.toHaveBeenCalled();
  });

  it('closes a response stalled after headers when the operation times out', async () => {
    const { store, handle } = fixture();
    const controller = new AbortController();
    const fakeDeadline = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(controller.signal);
    const body = new Readable({ read: () => controller.abort(new Error('synthetic timeout')) });
    handle.mockResolvedValueOnce(response(200, { 'x-amz-version-id': 'stored-v1' }, body));
    try {
      await expect(store.read(key, 'stored-v1', bytes.length)).rejects.toMatchObject(unavailable);
      expect(body.destroyed).toBe(true);
    } finally {
      fakeDeadline.mockRestore();
    }
  });

  it('returns a safe error after a lost PUT response, then reclaims all exact-key versions across pages', async () => {
    const { store, handle } = fixture();
    const networkMessage = 'request was lost after the private upload committed';
    handle.mockRejectedValueOnce(new Error(networkMessage));
    const lostPut = store.put(key, bytes, mediaType);
    await expect(lostPut).rejects.toMatchObject(unavailable);
    await expect(lostPut).rejects.not.toHaveProperty('cause');
    expect(handle).toHaveBeenCalledTimes(1);

    handle
      .mockResolvedValueOnce(listing(versionEntry('Version', key, 'put-with-lost-response'), 'cursor-v1'))
      .mockResolvedValueOnce(
        listing(
          versionEntry('Version', `${key}-neighbor`, 'neighbor-version') +
            versionEntry('Version', key, 'put-with-lost-response-2') +
            versionEntry('DeleteMarker', key, 'old-marker'),
        ),
      )
      .mockImplementation(async (request: StorageRequest) => {
        if (request.method === 'GET') return listing(versionEntry('Version', `${key}-neighbor`, 'neighbor-version'));
        const version = String(request.query?.versionId);
        return response(204, {
          'x-amz-version-id': version,
          ...(version === 'old-marker' ? { 'x-amz-delete-marker': 'true' } : {}),
        });
      });
    await expect(store.deleteAllVersions(key)).resolves.toBeUndefined();
    const requests = handle.mock.calls.map(([request]) => request);
    expect(requests[1]).toMatchObject({ method: 'GET', query: { prefix: key } });
    expect(requests[2]).toMatchObject({
      method: 'GET',
      query: {
        prefix: key,
        'key-marker': key,
        'version-id-marker': 'cursor-v1',
      },
    });
    const deletions = requests.filter((request) => request.method === 'DELETE');
    expect(deletions.map((request) => [request.path, request.query?.versionId])).toEqual([
      [`/private-media-fixture/${key}`, 'put-with-lost-response'],
      [`/private-media-fixture/${key}`, 'put-with-lost-response-2'],
      [`/private-media-fixture/${key}`, 'old-marker'],
    ]);
    expect(requests.at(-1)).toMatchObject({ method: 'GET', query: { prefix: key } });
  });

  it('requires a version on direct deletes and rejects a different deletion version or marker', async () => {
    const { store, handle } = fixture();
    await expect(store.delete(key, '')).rejects.toMatchObject(unavailable);
    expect(handle).not.toHaveBeenCalled();
    handle
      .mockResolvedValueOnce(response(204, { 'x-amz-version-id': 'stored-v1' }))
      .mockResolvedValueOnce(response(204, { 'x-amz-version-id': 'different-v1' }))
      .mockResolvedValueOnce(response(204, { 'x-amz-version-id': 'stored-v1', 'x-amz-delete-marker': 'true' }));
    await expect(store.delete(key, 'stored-v1')).resolves.toBeUndefined();
    expect(handle.mock.calls[0]?.[0]).toMatchObject({ method: 'DELETE', query: { versionId: 'stored-v1' } });
    await expect(store.delete(key, 'stored-v1')).rejects.toMatchObject(unavailable);
    await expect(store.delete(key, 'stored-v1')).rejects.toMatchObject(unavailable);
  });

  it('fails cleanup on a repeating cursor or on surviving versions', async () => {
    const { store, handle } = fixture();
    handle
      .mockResolvedValueOnce(listing(versionEntry('Version', key, 'cursor-v1'), 'cursor-v1'))
      .mockResolvedValueOnce(listing(versionEntry('Version', key, 'cursor-v1'), 'cursor-v1'));
    await expect(store.deleteAllVersions(key)).rejects.toMatchObject(unavailable);
    expect(handle).toHaveBeenCalledTimes(2);

    handle
      .mockResolvedValueOnce(listing(versionEntry('Version', key, 'persisting-v1')))
      .mockResolvedValueOnce(response(204, { 'x-amz-version-id': 'persisting-v1' }))
      .mockResolvedValueOnce(listing(versionEntry('Version', key, 'persisting-v1')));
    await expect(store.deleteAllVersions(key)).rejects.toMatchObject(unavailable);
  });

  it('refuses to skip the remaining versions when a truncated page omits its version cursor', async () => {
    const { store, handle } = fixture();
    handle
      .mockResolvedValueOnce(
        response(
          200,
          {},
          Readable.from([
            Buffer.from(
              `<ListVersionsResult><IsTruncated>true</IsTruncated><NextKeyMarker>${key}</NextKeyMarker></ListVersionsResult>`,
            ),
          ]),
        ),
      )
      .mockResolvedValueOnce(listing(''));
    await expect(store.deleteAllVersions(key)).rejects.toMatchObject(unavailable);
    expect(handle).toHaveBeenCalledTimes(1);
  });

  it('accepts a specifically missing version and refuses a missing bucket', async () => {
    const { store, handle } = fixture();
    const missing = (code: string) =>
      response(404, {}, Readable.from([Buffer.from(`<Error><Code>${code}</Code></Error>`)]));
    handle.mockResolvedValueOnce(missing('NoSuchVersion')).mockResolvedValueOnce(missing('NoSuchBucket'));
    await expect(store.delete(key, 'stored-v1')).resolves.toBeUndefined();
    await expect(store.delete(key, 'stored-v1')).rejects.toMatchObject(unavailable);
  });
});

describe('storage selection and fixtures', () => {
  it('identifies the storage target by backend, normalized endpoint and bucket across credential rotations', () => {
    const original = createS3UploadObjectStore(storage).namespace;
    expect(original).toMatch(/^s3:[0-9a-f]{64}$/);
    expect(
      createS3UploadObjectStore({
        ...storage,
        endpoint: 'HTTPS://STORAGE.EXAMPLE.TEST:443/',
        accessKeyId: 'rotated-fixture-id',
        secretAccessKey: 'rotated-fixture-value',
      }).namespace,
    ).toBe(original);
    expect(createS3UploadObjectStore({ ...storage, bucket: 'other-fixture' }).namespace).not.toBe(original);
    expect(createS3UploadObjectStore({ ...storage, endpoint: 'https://other.example.test' }).namespace).not.toBe(
      original,
    );
    expect(createS3UploadObjectStore({ ...storage, endpoint: 'https://storage.example.test:8443' }).namespace).not.toBe(
      original,
    );
    const fake = createUploadObjectStore({ mediaProvider: 'fake', uploadStorage: storage }).namespace;
    expect(fake).toBe(createFakeUploadObjectStore().namespace);
    expect(fake).not.toBe(original);
    expect(createUploadObjectStore({ mediaProvider: 'openrouter', uploadStorage: null }).namespace).toBeNull();
  });

  it('gives fake mode its own deterministic private versions even with S3 configurations present', async () => {
    const store = createUploadObjectStore({ mediaProvider: 'fake', uploadStorage: storage });
    const repeat = createFakeUploadObjectStore();
    const mutable = Buffer.from(bytes);
    const { versionId } = await store.put(key, mutable, mediaType);
    mutable[0] = 0;
    const copy = await store.read(key, versionId, bytes.length);
    expect(copy).toEqual(bytes);
    copy[0] = 0;
    await expect(store.read(key, versionId, bytes.length)).resolves.toEqual(bytes);
    await expect(repeat.put(key, bytes, mediaType)).resolves.toEqual({ versionId });
    const second = await store.put(key, bytes, mediaType);
    const other = await store.put(otherKey, bytes, mediaType);
    expect(second.versionId).not.toBe(versionId);
    await expect(store.read(otherKey, versionId, bytes.length)).rejects.toMatchObject(unavailable);
    await store.delete(key, versionId);
    await store.delete(key, versionId);
    await expect(store.read(key, versionId, bytes.length)).rejects.toMatchObject(unavailable);
    await expect(store.read(key, second.versionId, bytes.length)).resolves.toEqual(bytes);
    await store.deleteAllVersions(key);
    await expect(store.read(key, second.versionId, bytes.length)).rejects.toMatchObject(unavailable);
    await expect(store.read(otherKey, other.versionId, bytes.length)).resolves.toEqual(bytes);
  });

  it('refuses upload storage operations in an existing live installation without storage', async () => {
    const store = createUploadObjectStore({ mediaProvider: 'openrouter', uploadStorage: null });
    await expect(store.put(key, bytes, mediaType)).rejects.toMatchObject(unavailable);
    await expect(store.read(key, 'stored-v1', bytes.length)).rejects.toMatchObject(unavailable);
    await expect(store.delete(key, 'stored-v1')).rejects.toMatchObject(unavailable);
    await expect(store.deleteAllVersions(key)).rejects.toMatchObject(unavailable);
  });
});
