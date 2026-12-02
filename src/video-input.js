export class InputError extends Error {}

export const requestId = /^[A-Za-z0-9_-]{1,80}$/;
export const maxImageBytes = 8 * 1024 * 1024;
export const models = {text:'alibaba/wan-3.0',image:'tbc/mischief-1'};
export const imageFileSchema = {
  type: 'object', additionalProperties: false, required: ['download_url','file_id'],
  properties: {
    download_url: {type: 'string'}, file_id: {type: 'string'},
    mime_type: {type: 'string'}, file_name: {type: 'string'}
  },
  description: 'Select the actual image attached in ChatGPT. Accepts PNG, JPEG or WebP up to 8 MiB.'
};

export const decode = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));

export async function digest(bytes) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function receivedFormat(bytes) {
  const starts = signature => signature.every((v, i) => bytes[i] === v);
  if (bytes.length >= 33 && starts([137,80,78,71,13,10,26,10]) &&
      String.fromCharCode(...bytes.slice(12,16)) === 'IHDR') return 'png';
  if (bytes.length >= 12 && starts([255,216,255])) return 'jpeg';
  if (bytes.length >= 20 && starts([82,73,70,70]) &&
      String.fromCharCode(...bytes.slice(8,12)) === 'WEBP') return 'webp';
  throw new InputError('The delivered file is not a recognized PNG, JPEG or WebP image.');
}

function httpsUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw new InputError('Expected a valid HTTPS image URL.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !url.hostname.includes('.') ||
      /^\d+(?:\.\d+){3}$/.test(url.hostname) || /\.(?:localhost|local|internal|onion)\.?$/i.test(url.hostname)) {
    throw new InputError('Expected an HTTPS URL on a public hostname.');
  }
  return url;
}

function attachmentUrl(value) {
  const url = httpsUrl(value);
  const host = url.hostname;
  if (!(host.endsWith('.oaiusercontent.com') || host === 'chatgpt.com' ||
      /^oaisdmntpr[a-z0-9-]*\.blob\.core\.windows\.net$/.test(host) ||
      /^oaisdmntpr[a-z0-9-]*aws\.s3\.[a-z0-9-]+\.amazonaws\.com$/.test(host))) {
    throw new InputError('Unsupported attachment download host.');
  }
  return url;
}

export async function readImage(value, validate = httpsUrl) {
  let url = validate(value);
  const signal = AbortSignal.timeout(15000);
  try {
    for (let hop = 0; hop <= 3; hop++) {
      const response = await fetch(url, {redirect: 'manual', signal, credentials: 'omit'});
      if ([301,302,303,307,308].includes(response.status)) {
        const location = response.headers.get('location');
        await response.body?.cancel();
        if (!location) break;
        url = validate(new URL(location, url));
        continue;
      }
      if (!response.ok || !response.body) {
        await response.body?.cancel();
        throw new InputError(`Image download returned HTTP ${response.status}.`);
      }
      const reader = response.body.getReader();
      let size = 0;
      const chunks = [];
      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxImageBytes) {
          await reader.cancel();
          throw new InputError('Choose an image under 8 MiB.');
        }
        chunks.push(value);
      }
      const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
      return {format: receivedFormat(bytes), bytes};
    }
    throw new InputError('Too many image download redirects.');
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError('Could not download the image. Reattach it or supply a readable URL.');
  }
}

export function readChatImage(file) {
  if (!file || typeof file.file_id !== 'string' || !file.file_id.trim()) {
    throw new InputError('Missing ChatGPT attachment ID.');
  }
  return readImage(file.download_url, attachmentUrl);
}

export async function normalizeVideo(args, existingModel) {
  if (!args || typeof args !== 'object' || !requestId.test(args.request_id ?? '') ||
      typeof args.request_id !== 'string') throw new InputError('Supply a valid request ID.');
  const {request_id, mode, prompt, duration, aspect_ratio = '16:9', resolution = '480p'} = args;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 4000) {
    throw new InputError('Supply a non-empty prompt up to 4000 characters.');
  }
  if (![3,5].includes(duration)) throw new InputError('Duration must be 3 or 5 seconds.');
  if (aspect_ratio !== '16:9' || resolution !== '480p') throw new InputError('Use 16:9 at 480p.');
  const hasUrl = Object.hasOwn(args, 'image_url');
  const hasFile = Object.hasOwn(args, 'image_file');
  if ((mode === 'image' && hasUrl === hasFile) || (mode === 'text' && (hasUrl || hasFile)) ||
      !['text','image'].includes(mode)) throw new InputError('Use text mode with no image, or image mode with one URL or attachment.');
  let reference = null;
  if (hasUrl) {
    const url = httpsUrl(args.image_url);
    url.hash = '';
    reference = {kind: 'url', identity: url.href};
  }
  if (hasFile) {
    const id = args.image_file?.file_id;
    if (typeof id !== 'string' || !id.trim() || id.length > 200) throw new InputError('Missing ChatGPT attachment ID.');
    reference = {kind: 'attachment', identity: id};
  }
  const values = {request_id, mode, prompt, duration, aspect_ratio, resolution, model:existingModel ?? models[mode]};
  return {...values, reference: reference?.kind ?? null,
    fingerprint: await digest(new TextEncoder().encode(JSON.stringify([values, reference])))};
}
