import { createHash } from 'node:crypto';
import { addAbortSignal, Readable } from 'node:stream';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectVersionsCommand,
  PutObjectCommand,
  S3Client,
  type S3ClientConfig,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import type { Config, UploadStorageConfig } from '../config.ts';
import { AppError } from '../errors.ts';
import { MAX_UPLOAD_IMAGE_BYTES, type UploadImageMimeType } from './image.ts';

/** Where a store keeps upload bytes: S3-compatible storage, process memory, or nowhere. */
export type UploadStorageKind = 's3' | 'memory' | 'none';

export interface UploadObjectStore {
  readonly kind: UploadStorageKind;
  readonly namespace: string | null;
  put(key: string, bytes: Buffer, contentType: UploadImageMimeType): Promise<{ versionId: string }>;
  read(key: string, versionId: string, byteLength: number): Promise<Buffer>;
  delete(key: string, versionId: string): Promise<void>;
  /** Reclaims an app-owned key even if a PUT completed without returning its version ID. */
  deleteAllVersions(key: string): Promise<void>;
}

const uploadKeyPattern = /^uploads\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const storageTimeoutMs = 30_000;
const maxVersionPages = 16;
const versionPageSize = 100;

function storageUnavailable(): AppError {
  // SDK exceptions can carry request metadata. Keep it out of both responses and logs.
  return new AppError('not_ready', 'Upload storage is unavailable', { status: 503, expose: true });
}

function requireUploadKey(key: string): void {
  if (!uploadKeyPattern.test(key)) throw storageUnavailable();
}

/** Derive a private key from the server-generated upload UUID. */
export function uploadObjectKey(uploadId: string): string {
  const key = `uploads/${uploadId}`;
  requireUploadKey(key);
  return key;
}

function requireVersion(versionId: string | undefined, allowNull = false): string {
  if (!versionId?.trim() || (versionId === 'null' && !allowNull)) throw storageUnavailable();
  return versionId;
}

function requireByteLength(byteLength: number): void {
  if (!Number.isSafeInteger(byteLength) || byteLength < 1 || byteLength > MAX_UPLOAD_IMAGE_BYTES) {
    throw storageUnavailable();
  }
}

async function storageOperation<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T> {
  try {
    return await operation(AbortSignal.timeout(storageTimeoutMs));
  } catch {
    throw storageUnavailable();
  }
}

async function readBytes(body: Readable, byteLength: number, signal: AbortSignal): Promise<Buffer> {
  const bytes = Buffer.allocUnsafe(byteLength);
  let offset = 0;
  for await (const chunk of addAbortSignal(signal, body)) {
    if (!(chunk instanceof Uint8Array) || offset + chunk.byteLength > byteLength) throw storageUnavailable();
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  if (offset !== byteLength) throw storageUnavailable();
  return bytes;
}

type ListedVersion = { versionId: string; deleteMarker: boolean };

async function listExactVersions(
  client: S3Client,
  bucket: string,
  key: string,
  abortSignal: AbortSignal,
): Promise<ListedVersion[]> {
  const versions = new Map<string, ListedVersion>();
  const seenCursors = new Set<string>();
  let keyMarker: string | undefined;
  let versionMarker: string | undefined;
  for (let page = 0; page < maxVersionPages; page++) {
    // Both markers are needed when a page ends between versions of one key.
    // https://www.backblaze.com/apidocs/s3-list-object-versions
    const result = await client.send(
      new ListObjectVersionsCommand({
        Bucket: bucket,
        Prefix: key,
        KeyMarker: keyMarker,
        VersionIdMarker: versionMarker,
        MaxKeys: versionPageSize,
      }),
      { abortSignal },
    );
    if ((result.Versions?.length ?? 0) + (result.DeleteMarkers?.length ?? 0) > versionPageSize) {
      throw storageUnavailable();
    }
    for (const entry of result.Versions ?? []) {
      if (entry.Key !== key) continue;
      const versionId = requireVersion(entry.VersionId, true);
      versions.set(versionId, { versionId, deleteMarker: false });
    }
    for (const entry of result.DeleteMarkers ?? []) {
      if (entry.Key !== key) continue;
      const versionId = requireVersion(entry.VersionId, true);
      versions.set(versionId, { versionId, deleteMarker: true });
    }
    if (result.IsTruncated === false) return [...versions.values()];

    keyMarker = result.NextKeyMarker;
    versionMarker = result.NextVersionIdMarker;
    const cursor = JSON.stringify([keyMarker, versionMarker]);
    if (!result.IsTruncated || !keyMarker || (keyMarker === key && !versionMarker) || seenCursors.has(cursor)) {
      throw storageUnavailable();
    }
    seenCursors.add(cursor);
  }
  throw storageUnavailable();
}

async function deleteVersion(
  client: S3Client,
  bucket: string,
  key: string,
  { versionId, deleteMarker }: ListedVersion,
  abortSignal: AbortSignal,
): Promise<void> {
  try {
    // On B2, omitting VersionId creates a delete marker and leaves the object bytes in storage.
    // https://www.backblaze.com/apidocs/s3-delete-object
    const result = await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key, VersionId: versionId }), {
      abortSignal,
    });
    if ((result.VersionId !== undefined && result.VersionId !== versionId) || (result.DeleteMarker && !deleteMarker)) {
      throw storageUnavailable();
    }
  } catch (error) {
    if (
      !(error instanceof S3ServiceException && error.name === 'NoSuchVersion' && error.$metadata.httpStatusCode === 404)
    ) {
      throw error;
    }
  }
}

export function createS3UploadObjectStore(
  storage: UploadStorageConfig,
  requestHandler?: S3ClientConfig['requestHandler'],
): UploadObjectStore {
  const { bucket, endpoint, region, accessKeyId, secretAccessKey } = storage;
  const origin = new URL(endpoint).origin;
  // The target stays the same when credentials rotate. Persist an opaque ID for its location.
  const namespace =
    's3:' +
    createHash('sha256')
      .update(JSON.stringify([origin, bucket]))
      .digest('hex');
  const client = new S3Client({
    endpoint: origin,
    region,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true,
    defaultsMode: 'standard',
    // A timed-out PUT can already have written a version. The app owns recovery by exact key.
    maxAttempts: 1,
    // Send only the checksums required by the S3-compatible API.
    // https://docs.aws.amazon.com/sdkref/latest/guide/feature-dataintegrity.html
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    ...(requestHandler === undefined ? {} : { requestHandler }),
  });

  return {
    kind: 's3',
    namespace,
    put: (key, bytes, contentType) =>
      storageOperation(async (abortSignal) => {
        requireUploadKey(key);
        requireByteLength(bytes.length);
        const result = await client.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: bytes,
            ContentLength: bytes.length,
            ContentType: contentType,
            CacheControl: 'private, no-store',
          }),
          { abortSignal },
        );
        return { versionId: requireVersion(result.VersionId) };
      }),
    read: (key, versionId, byteLength) =>
      storageOperation(async (abortSignal) => {
        requireUploadKey(key);
        requireVersion(versionId);
        requireByteLength(byteLength);
        const result = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key, VersionId: versionId }), {
          abortSignal,
        });
        const body = result.Body;
        if (!(body instanceof Readable)) throw storageUnavailable();
        try {
          if (
            result.VersionId !== versionId ||
            (result.ContentLength !== undefined && result.ContentLength !== byteLength)
          ) {
            throw storageUnavailable();
          }
          return await readBytes(body, byteLength, abortSignal);
        } finally {
          body.destroy();
        }
      }),
    delete: (key, versionId) =>
      storageOperation(async (abortSignal) => {
        requireUploadKey(key);
        requireVersion(versionId);
        await deleteVersion(client, bucket, key, { versionId, deleteMarker: false }, abortSignal);
      }),
    deleteAllVersions: (key) =>
      storageOperation(async (abortSignal) => {
        requireUploadKey(key);
        // List before deleting so version markers used to continue listing still exist.
        const versions = await listExactVersions(client, bucket, key, abortSignal);
        versions.sort((left, right) => Number(left.deleteMarker) - Number(right.deleteMarker));
        for (const version of versions) await deleteVersion(client, bucket, key, version, abortSignal);
        if (versions.length > 0 && (await listExactVersions(client, bucket, key, abortSignal)).length > 0) {
          throw storageUnavailable();
        }
      }),
  };
}

export function createFakeUploadObjectStore(): UploadObjectStore {
  const objects = new Map<string, Map<string, Buffer>>();
  let nextVersion = 0;
  return {
    kind: 'memory',
    namespace: 'fake',
    async put(key, bytes) {
      requireUploadKey(key);
      requireByteLength(bytes.length);
      const versionId = `fixture-${++nextVersion}`;
      const versions = objects.get(key) ?? new Map<string, Buffer>();
      versions.set(versionId, Buffer.from(bytes));
      objects.set(key, versions);
      return { versionId };
    },
    async read(key, versionId, byteLength) {
      requireUploadKey(key);
      requireVersion(versionId);
      const bytes = objects.get(key)?.get(versionId);
      if (bytes?.length !== byteLength) throw storageUnavailable();
      return Buffer.from(bytes);
    },
    async delete(key, versionId) {
      requireUploadKey(key);
      requireVersion(versionId);
      const versions = objects.get(key);
      versions?.delete(versionId);
      if (versions?.size === 0) objects.delete(key);
    },
    async deleteAllVersions(key) {
      requireUploadKey(key);
      objects.delete(key);
    },
  };
}

export function createUploadObjectStore(config: Pick<Config, 'mediaProvider' | 'uploadStorage'>): UploadObjectStore {
  // Configured storage wins in either provider mode. Without it, fixture mode keeps bytes in memory.
  if (config.uploadStorage) return createS3UploadObjectStore(config.uploadStorage);
  if (config.mediaProvider === 'fake') return createFakeUploadObjectStore();

  const unavailable = async (): Promise<never> => {
    throw storageUnavailable();
  };
  return {
    kind: 'none',
    namespace: null,
    put: unavailable,
    read: unavailable,
    delete: unavailable,
    deleteAllVersions: unavailable,
  };
}
