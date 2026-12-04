import sharp from 'sharp';
import { AppError } from '../errors.ts';

export const MAX_UPLOAD_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_UPLOAD_IMAGE_DIMENSION = 8192;
export const MAX_UPLOAD_IMAGE_PIXELS = 16_000_000;
export const UPLOAD_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;

export type UploadImageMimeType = (typeof UPLOAD_IMAGE_MIME_TYPES)[number];

export interface ValidatedUploadImage {
  bytes: Buffer;
  contentType: UploadImageMimeType;
  width: number;
  height: number;
}

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function invalidUpload(message: string): AppError {
  return new AppError('invalid_request', message, { status: 400, expose: true });
}

function oversizedUpload(): AppError {
  return new AppError('invalid_request', 'Image exceeds the 4 MiB upload limit', { status: 413, expose: true });
}

function isStaticPng(bytes: Buffer): boolean {
  if (!bytes.subarray(0, pngSignature.length).equals(pngSignature)) return false;

  // Sharp does not expose APNG frames. Check chunk types and the end of the datastream.
  // https://www.w3.org/TR/png-3/#acTL-chunk
  for (let offset = pngSignature.length; offset + 12 <= bytes.length; ) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString('latin1', offset + 4, offset + 8);
    const next = offset + length + 12;
    if (type === 'acTL' || type === 'fcTL' || type === 'fdAT') return false;
    if (type === 'IEND') return length === 0 && next === bytes.length;
    offset = next;
  }
  return false;
}

function isSingleJpeg(bytes: Buffer): boolean {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;

  // Walk top-level markers so an embedded thumbnail cannot end the image.
  // ITU-T T.81, B.1 and B.2: https://www.w3.org/Graphics/JPEG/itu-t81.pdf#page=35
  let offset = 2;
  let inScan = false;
  while (offset < bytes.length) {
    if (inScan) {
      offset = bytes.indexOf(0xff, offset);
      if (offset === -1) return false;
    } else if (bytes[offset] !== 0xff) {
      return false;
    }

    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === undefined) return false;
    const restart = marker >= 0xd0 && marker <= 0xd7;
    // A stuffed byte or restart marker continues the current entropy-coded scan.
    if (inScan && (marker === 0x00 || restart)) continue;
    if (marker === 0xd9) return offset === bytes.length;
    if (marker === 0xd8 || marker === 0x00 || restart) return false;

    inScan = marker === 0xda;
    if (marker === 0x01) continue; // TEM is a standalone marker.
    if (offset + 2 > bytes.length) return false;
    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length > bytes.length) return false;
    offset += length;
  }
  return false;
}

function isStaticWebp(bytes: Buffer): boolean {
  if (
    bytes.length < 12 ||
    bytes.toString('latin1', 0, 4) !== 'RIFF' ||
    bytes.toString('latin1', 8, 12) !== 'WEBP' ||
    bytes.readUInt32LE(4) !== bytes.length - 8
  ) {
    return false;
  }

  // Walk top-level chunks across the whole RIFF container, including odd-length chunk padding.
  // https://developers.google.com/speed/webp/docs/riff_container#riff_file_format
  let foundImage = false;
  for (let offset = 12; offset < bytes.length; ) {
    const payload = offset + 8;
    if (payload > bytes.length) return false;
    const type = bytes.toString('latin1', offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    const end = payload + length;
    const next = end + (length % 2);
    if (next > bytes.length || (next !== end && bytes[end] !== 0)) return false;

    if (type === 'ANIM' || type === 'ANMF') return false;
    if (type === 'VP8X' && (length < 10 || (bytes.readUInt8(payload) & 0x02) !== 0)) return false;
    if (type === 'VP8 ' || type === 'VP8L') {
      if (foundImage) return false;
      foundImage = true;
    }
    offset = next;
  }
  return foundImage;
}

function matchesImageContainer(bytes: Buffer, contentType: UploadImageMimeType): boolean {
  switch (contentType) {
    case 'image/png':
      return isStaticPng(bytes);
    case 'image/jpeg':
      return isSingleJpeg(bytes);
    case 'image/webp':
      return isStaticWebp(bytes);
  }
}

export async function validateUploadImage(bytes: Buffer, declaredType: string | null): Promise<ValidatedUploadImage> {
  if (bytes.length > MAX_UPLOAD_IMAGE_BYTES) throw oversizedUpload();
  const contentType = UPLOAD_IMAGE_MIME_TYPES.find((type) => type === declaredType?.toLowerCase());
  if (!contentType) throw invalidUpload('Upload a PNG, JPEG or WebP image');

  const invalidImage = 'Upload a complete, valid, single-frame image that matches its media type';
  if (!matchesImageContainer(bytes, contentType)) throw invalidUpload(invalidImage);

  try {
    const image = sharp(bytes, { failOn: 'warning', limitInputPixels: MAX_UPLOAD_IMAGE_PIXELS });
    const { mediaType, width, height, pages } = await image.metadata();
    if (mediaType !== contentType || (pages ?? 1) !== 1) throw invalidUpload(invalidImage);
    if (width < 1 || height < 1 || width > MAX_UPLOAD_IMAGE_DIMENSION || height > MAX_UPLOAD_IMAGE_DIMENSION) {
      throw invalidUpload(`Image sides cannot exceed ${MAX_UPLOAD_IMAGE_DIMENSION} pixels`);
    }

    // Metadata alone does not read the compressed pixels. Decode them all with a single-channel output.
    // https://sharp.pixelplumbing.com/api-input/#metadata
    await image.extractChannel(0).raw().toBuffer();
    return { bytes, contentType, width, height };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw invalidUpload(invalidImage);
  }
}

function readContentLength(value: string | null): number | undefined {
  if (value === null) return undefined;
  if (!/^\d+$/.test(value)) throw invalidUpload('Invalid Content-Length');
  const length = Number(value);
  if (length > MAX_UPLOAD_IMAGE_BYTES) throw oversizedUpload();
  return length;
}

async function readUploadBytes(request: Request): Promise<Buffer> {
  const { body } = request;
  let declaredLength: number | undefined;
  try {
    declaredLength = readContentLength(request.headers.get('content-length'));
  } catch (error) {
    void body?.cancel().catch(() => undefined);
    throw error;
  }
  if (!body) throw invalidUpload('An image body is required');

  const reader = body.getReader();
  let bytes = Buffer.alloc(0);
  let receivedLength = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const nextLength = receivedLength + value.byteLength;
      if (nextLength > MAX_UPLOAD_IMAGE_BYTES) throw oversizedUpload();
      if (declaredLength !== undefined && nextLength > declaredLength) {
        throw invalidUpload('Image size does not match Content-Length');
      }
      if (nextLength > bytes.length) {
        const capacity = Math.min(MAX_UPLOAD_IMAGE_BYTES, Math.max(nextLength, bytes.length * 2));
        const grown = Buffer.allocUnsafe(capacity);
        bytes.copy(grown, 0, 0, receivedLength);
        bytes = grown;
      }
      bytes.set(value, receivedLength);
      receivedLength = nextLength;
    }
  } catch (error) {
    void reader.cancel().catch(() => undefined);
    if (error instanceof AppError) throw error;
    throw invalidUpload('Could not read the image upload');
  } finally {
    reader.releaseLock();
  }

  if (declaredLength !== undefined && receivedLength !== declaredLength) {
    throw invalidUpload('Image size does not match Content-Length');
  }
  return bytes.subarray(0, receivedLength);
}

export async function readUploadImage(request: Request): Promise<ValidatedUploadImage> {
  return validateUploadImage(await readUploadBytes(request), request.headers.get('content-type'));
}
