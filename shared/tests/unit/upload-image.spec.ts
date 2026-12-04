import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  MAX_UPLOAD_IMAGE_BYTES,
  MAX_UPLOAD_IMAGE_DIMENSION,
  MAX_UPLOAD_IMAGE_PIXELS,
  readUploadImage,
  validateUploadImage,
} from '../../src/uploads/image.ts';

const formats = [
  ['png', 'image/png'],
  ['jpeg', 'image/jpeg'],
  ['webp', 'image/webp'],
] as const;

function makeImage(format: 'png' | 'jpeg' | 'webp' = 'png', width = 8, height = 6) {
  return sharp({ create: { width, height, channels: 3, background: '#4673a9' } })
    .toFormat(format)
    .toBuffer();
}

const invalidImage = { name: 'AppError', code: 'invalid_request', status: 400, expose: true };
const tooLarge = { ...invalidImage, status: 413 };

describe('validateUploadImage', () => {
  it.each(formats)('accepts a complete %s and preserves its original bytes', async (format, contentType) => {
    const bytes = await makeImage(format);
    const image = await validateUploadImage(bytes, contentType);
    expect(image).toEqual({ bytes, contentType, width: 8, height: 6 });
  });

  it('accepts a progressive JPEG and preserves its original bytes', async () => {
    const bytes = await sharp(await makeImage('jpeg'))
      .jpeg({ progressive: true })
      .toBuffer();
    await expect(validateUploadImage(bytes, 'image/jpeg')).resolves.toEqual({
      bytes,
      contentType: 'image/jpeg',
      width: 8,
      height: 6,
    });
  });

  it.each(formats)('refuses a truncated %s', async (format, contentType) => {
    const image = await makeImage(format);
    const truncated = image.subarray(0, image.length - 4);
    await expect(validateUploadImage(truncated, contentType)).rejects.toMatchObject(invalidImage);
  });

  it('refuses two JPEG images concatenated as one upload', async () => {
    const first = await makeImage('jpeg');
    const second = await makeImage('jpeg', 3, 5);
    const bytes = Buffer.concat([first, second]);
    await expect(validateUploadImage(bytes, 'image/jpeg')).rejects.toMatchObject(invalidImage);
  });

  it('refuses a PNG with damaged pixel data', async () => {
    const bytes = await makeImage();
    const dataStart = bytes.indexOf('IDAT') + 4;
    bytes.writeUInt32BE(0, dataStart);
    await expect(sharp(bytes).metadata()).resolves.toMatchObject({ width: 8, height: 6 });
    await expect(validateUploadImage(bytes, 'image/png')).rejects.toMatchObject(invalidImage);
  });

  it('refuses when the content and declared MIME type disagree', async () => {
    await expect(validateUploadImage(await makeImage('jpeg'), 'image/png')).rejects.toMatchObject(invalidImage);
  });

  it.each([null, 'application/octet-stream', 'image/svg+xml'])('refuses MIME type %s', async (mime) => {
    await expect(validateUploadImage(await makeImage(), mime)).rejects.toMatchObject(invalidImage);
  });

  it('refuses a non-image body labeled as an image', async () => {
    await expect(validateUploadImage(Buffer.from('not an image'), 'image/png')).rejects.toMatchObject(invalidImage);
  });

  it('refuses a file over 4 MiB', async () => {
    const bytes = Buffer.alloc(4 * 1024 * 1024 + 1);
    await expect(validateUploadImage(bytes, 'image/png')).rejects.toMatchObject(tooLarge);
  });

  it('refuses images over the maximum side length even within the pixel limit', async () => {
    const bytes = await makeImage('png', MAX_UPLOAD_IMAGE_DIMENSION + 1, 1);
    await expect(validateUploadImage(bytes, 'image/png')).rejects.toMatchObject(invalidImage);
  });

  it('refuses images above the pixel limit even within the maximum side length', async () => {
    const width = 4000;
    const bytes = await makeImage('png', width, MAX_UPLOAD_IMAGE_PIXELS / width + 1);
    await expect(validateUploadImage(bytes, 'image/png')).rejects.toMatchObject(invalidImage);
  });

  it('refuses a two-frame WebP', async () => {
    const bytes = await sharp(Buffer.from([0, 0, 0, 255, 255, 255]), {
      raw: { width: 1, height: 2, channels: 3, pageHeight: 1 },
    })
      .webp()
      .toBuffer();
    await expect(validateUploadImage(bytes, 'image/webp')).rejects.toMatchObject(invalidImage);
  });

  it('refuses a two-frame PNG', async () => {
    // Two synthetic 1-by-1 frames, red and blue.
    const bytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAACGFjVEwAAAACAAAAAPONk3AAAAAaZmNUTAAAAAAAAAABAAAAAQAAAAAAAAAAAAEAAQAAVirfMQAAAAxJREFUeJxj+M/AAAADAQEAyf6S7wAAABpmY1RMAAAAAQAAAAEAAAABAAAAAAAAAAAAAQABAADNWTXlAAAAEGZkQVQAAAACeJxjYGD4DwABAwEAaL/t9AAAAABJRU5ErkJggg==',
      'base64',
    );
    await expect(validateUploadImage(bytes, 'image/png')).rejects.toMatchObject(invalidImage);
  });
});

function uploadRequest(body: ReadableStream<Uint8Array>, length?: string): Request {
  const headers = new Headers({ 'content-type': 'image/png' });
  if (length !== undefined) headers.set('content-length', length);
  return new Request('https://upload.example/test', { method: 'POST', headers, body, duplex: 'half' });
}

function uploadStream(chunks: Uint8Array[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

describe('readUploadImage', () => {
  it('collects a raw upload split across chunks without a Content-Length', async () => {
    const bytes = await makeImage();
    const body = uploadStream([bytes.subarray(0, 20), bytes.subarray(20)]);
    await expect(readUploadImage(uploadRequest(body))).resolves.toMatchObject({ bytes, contentType: 'image/png' });
  });

  it('reads an upload with an accurate Content-Length', async () => {
    const bytes = await makeImage();
    const body = uploadStream([bytes]);
    await expect(readUploadImage(uploadRequest(body, String(bytes.length)))).resolves.toMatchObject({ bytes });
  });

  it('cancels the body without reading it if the declared length is too large', async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>(
      {
        pull() {
          throw new Error('The oversized upload must not pull data');
        },
        cancel() {
          cancelled = true;
        },
      },
      { highWaterMark: 0 },
    );
    await expect(readUploadImage(uploadRequest(body, String(MAX_UPLOAD_IMAGE_BYTES + 1)))).rejects.toMatchObject(
      tooLarge,
    );
    expect(cancelled).toBe(true);
  });

  it('cancels as soon as cumulative bytes exceed 4 MiB', async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(Buffer.alloc(MAX_UPLOAD_IMAGE_BYTES));
        controller.enqueue(new Uint8Array(1));
      },
      cancel() {
        cancelled = true;
      },
    });
    await expect(readUploadImage(uploadRequest(body))).rejects.toMatchObject(tooLarge);
    expect(cancelled).toBe(true);
  });

  it.each([-1, 1])('refuses when the declared size differs by %i bytes from the received size', async (delta) => {
    const bytes = await makeImage();
    const body = uploadStream([bytes]);
    await expect(readUploadImage(uploadRequest(body, String(bytes.length + delta)))).rejects.toMatchObject(
      invalidImage,
    );
  });

  it('refuses an invalid Content-Length', async () => {
    const body = uploadStream([await makeImage()]);
    await expect(readUploadImage(uploadRequest(body, '1.8'))).rejects.toMatchObject(invalidImage);
  });

  it('refuses an upload whose body cannot be read', async () => {
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.error(new Error('connection lost'));
      },
    });
    await expect(readUploadImage(uploadRequest(body))).rejects.toMatchObject(invalidImage);
  });
});
