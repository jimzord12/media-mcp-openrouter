import { models } from './video-input.js';

const api = 'https://openrouter.ai/api/v1';

export class ProviderError extends Error {
  constructor(status, detail) {
    super(status ? `OpenRouter returned HTTP ${status}.${detail ? ' ' + detail : ''}` : 'OpenRouter did not confirm the response.');
    this.status = status;
    this.rejected = [400,401,402,403,404,413,422,429].includes(status);
  }
}

async function call(path, key, init = {}) {
  const headers = {...init.headers};
  if (key) headers.authorization = `Bearer ${key}`;
  let response;
  try {
    response = await fetch(api + path, {...init, headers, redirect: 'manual', signal: AbortSignal.timeout(18000)});
  } catch {
    throw new ProviderError();
  }
  if (!response.ok) {
    let detail;
    try {
      const {error} = await response.json();
      if (typeof error?.message === 'string') {
        detail = error.message.replaceAll(key || '\0','[redacted]')
          .replace(/(?:https?:\/\/|data:)[^\s"'<>]+|sk-[A-Za-z0-9_-]{16,}/gi,'[redacted]')
          .replace(/[\x00-\x1f\x7f]/g,' ').slice(0,240);
      }
    } catch { /* use the HTTP status when the provider has no JSON error body */ }
    throw new ProviderError(response.status,detail);
  }
  return response;
}

async function json(path, key, init) {
  const response = await call(path, key, init);
  try { return await response.json(); } catch { throw new ProviderError(); }
}

export async function keyBudget(key) {
  const {data} = await json('/key', key);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new ProviderError();
  const reset = data.limit_reset;
  return {
    usage: Number.isFinite(data.usage_daily) ? data.usage_daily : null,
    remaining: Number.isFinite(data.limit_remaining) ? Math.max(0, data.limit_remaining) : null,
    limit: Number.isFinite(data.limit) ? data.limit : null,
    reset: ['daily','weekly','monthly'].includes(reset) ? reset : null,
    expiresAt: typeof data.expires_at === 'string' && Number.isFinite(Date.parse(data.expires_at))
      ? new Date(data.expires_at).toISOString() : null,
    privileged: data.is_management_key === true || data.is_provisioning_key === true
  };
}

export async function pricePerSecond(model) {
  const {data} = await json('/videos/models');
  const skus = data?.find(entry => entry.id === model)?.pricing_skus;
  const isImageModel = model === models.image;
  const sku = isImageModel ? skus?.cents_per_video_output_second_480p : skus?.duration_seconds_480p;
  return typeof sku === 'string' && /^\d+(?:\.\d+)?$/.test(sku)
    ? Math.ceil(Number(sku) * (isImageModel ? 10_000 : 1_000_000)) : null;
}

export function openrouterProvider(key) {
  return {
    async submit(settings, image) {
      const {model, prompt, duration, resolution, aspect_ratio} = settings;
      const body = {model, prompt, duration, resolution, aspect_ratio, generate_audio: false};
      if (image) {
        const bytes = new Uint8Array(await image.arrayBuffer());
        const src = `data:image/${image.customMetadata.format};base64,${bytes.toBase64()}`;
        body.frame_images = [{type:'image_url',frame_type:'first_frame',image_url:{url:src}}];
      }
      const result = await json('/videos', key, {
        method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)
      });
      if (typeof result.id !== 'string' || !result.id) throw new ProviderError();
      return {id: result.id};
    },
    async status(id) {
      const result = await json(`/videos/${encodeURIComponent(id)}`, key);
      const cost = result.usage?.cost;
      return {state: result.status, cost: Number.isFinite(cost) && cost >= 0 ? Math.ceil(cost * 1e6) : null};
    },
    download: id => call(`/videos/${encodeURIComponent(id)}/content`, key)
  };
}
