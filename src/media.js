import { counted, maxVideoBytes } from './quota.js';
import { ownerIdentity } from './owner.js';

export const inputKey = job => `input/${job.asset_key}`;
export const outputKey = job => `video/${job.asset_key}.mp4`;

export async function copyMp4(env, job, response, now) {
  const declared = response.headers.get('content-length');
  const length = declared === null ? null : Number(declared);
  if (!response.body || (length !== null && (!Number.isSafeInteger(length) || length < 12 || length > maxVideoBytes)) ||
      !/^video\/mp4(?:;|$)/i.test(response.headers.get('content-type') ?? '')) {
    await response.body?.cancel();
    throw new Error('Provider did not return a bounded MP4.');
  }
  const reader = response.body.getReader();
  const firstChunks = [];
  let firstBytes = 0;
  while (firstBytes < 12) {
    const {value, done} = await reader.read();
    if (done) throw new Error('Provider MP4 was truncated.');
    firstChunks.push(value);
    firstBytes += value.byteLength;
  }
  const prefix = new Uint8Array(12);
  let offset = 0;
  for (const chunk of firstChunks) {
    const part = chunk.subarray(0, prefix.length - offset);
    prefix.set(part, offset);
    offset += part.length;
  }
  if (String.fromCharCode(...prefix.slice(4,8)) !== 'ftyp') {
    await reader.cancel();
    throw new Error('Provider response is not an MP4.');
  }
  if (length === null) {
    // R2 requires a known length. Bound the fallback when the provider uses chunked transfer.
    let size = firstBytes;
    if (size > maxVideoBytes) {
      await reader.cancel();
      throw new Error('Provider MP4 exceeded the storage reservation.');
    }
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxVideoBytes) {
        await reader.cancel();
        throw new Error('Provider MP4 exceeded the storage reservation.');
      }
      firstChunks.push(value);
    }
    await counted(env,'class_a',now,() => env.BUCKET.put(outputKey(job),new Blob(firstChunks),
      {httpMetadata:{contentType:'video/mp4'}}));
    return size;
  }
  if (firstBytes > length) {
    await reader.cancel();
    throw new Error('Provider MP4 exceeded its declared length.');
  }
  let size = firstBytes;
  const stream = new ReadableStream({
    start(controller) { for (const chunk of firstChunks) controller.enqueue(chunk); },
    async pull(controller) {
      const {value, done} = await reader.read();
      if (done) {
        if (size === length) controller.close();
        else controller.error(new Error('Provider MP4 length changed.'));
        return;
      }
      size += value.byteLength;
      if (size > length) {
        controller.error(new Error('Provider MP4 exceeded its declared length.'));
        await reader.cancel();
      } else controller.enqueue(value);
    },
    cancel(reason) { return reader.cancel(reason); }
  });
  try {
    await counted(env, 'class_a', now, () => {
      // Workers require a known-length stream for R2. The local test bucket accepts a plain stream.
      const body = typeof FixedLengthStream === 'function' ? stream.pipeThrough(new FixedLengthStream(length)) : stream;
      return env.BUCKET.put(outputKey(job), body, {httpMetadata: {contentType: 'video/mp4'}});
    });
  } catch (error) {
    if (!stream.locked) await stream.cancel().catch(() => {});
    throw error;
  }
  return length;
}

function parseRange(value, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start >= size || start > end) return null;
  return {offset: start, length: end - start + 1};
}

async function signature(env, job, expires) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.MEDIA_LINK_SECRET),
    {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  const data = new TextEncoder().encode(`${job.asset_key}.${expires}`);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, data)).toBase64({alphabet:'base64url',omitPadding:true});
}

export async function signedLink(env, origin, job, now) {
  if (!env.MEDIA_LINK_SECRET) return null;
  const expires = Math.floor(Math.min(now + 15 * 60_000, job.expires_at) / 1000);
  const proof = await signature(env, job, expires);
  return `${origin}/video/${job.asset_key}.mp4?expires=${expires}&sig=${proof}`;
}

async function validProof(url, env, job, now) {
  if (!env.MEDIA_LINK_SECRET) return false;
  const expires = url.searchParams.get('expires');
  const proof = url.searchParams.get('sig') ?? '';
  if (!/^\d{10}$/.test(expires ?? '') || !/^[\w-]{43}$/.test(proof) || Number(expires) * 1000 <= now) return false;
  const expected = await signature(env, job, expires);
  let differences = 0;
  for (let i = 0; i < expected.length; i++) differences |= proof.charCodeAt(i) ^ expected.charCodeAt(i);
  return differences === 0;
}

export async function serveVideo(request, env, now) {
  const url = new URL(request.url);
  const path = /^\/video\/([A-Za-z0-9_-]+)\.mp4$/.exec(url.pathname);
  if (!path) return new Response(null, {status:404});
  const job = await env.DB.prepare('SELECT * FROM video_jobs WHERE asset_key = ?').bind(path[1]).first();
  if (!job || job.state !== 'available' || job.expires_at <= now || !await validProof(url, env, job, now)) {
    return new Response(null, {status:404});
  }
  return storedVideo(request,env,job,now);
}

export async function serveAgentVideo(request, env, now) {
  // The owner-private Sites gateway verifies either the owner session or its service header.
  const path = /^\/agent\/video\/([A-Za-z0-9_-]{1,80})\.mp4$/.exec(new URL(request.url).pathname);
  if (!path) return new Response(null,{status:404});
  const id = request.headers.get('oai-authenticated-user-id') ?? env.MEDIA_OWNER_ID ?? null;
  const {results} = await env.DB.prepare(`SELECT * FROM video_jobs WHERE request_id = ? AND
    (? IS NULL OR owner_id = ?) AND state = 'available' AND expires_at > ? LIMIT 2`).bind(path[1],id,id,now).all();
  if (results.length !== 1) return new Response(null,{status:404});
  return storedVideo(request,env,results[0],now);
}

export async function watchVideo(request, env, now) {
  const url = new URL(request.url);
  const path = /^\/watch\/([A-Za-z0-9_-]{1,80})$/.exec(url.pathname);
  const owner = ownerIdentity(request,env);
  if (!owner || !path) return new Response(null,{status:404});
  const job = await env.DB.prepare(`SELECT * FROM video_jobs WHERE owner_id = ? AND request_id = ?
    AND state = 'available' AND expires_at > ?`).bind(owner,path[1],now).first();
  if (!job) return new Response(null,{status:404});
  const playback = await signedLink(env,url.origin,job,now);
  if (!playback) return new Response(null,{status:503});
  const video = new URL(playback);
  const source = video.pathname + video.search.replaceAll('&','&amp;');
  return new Response(request.method === 'HEAD' ? null : `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Saved video</title><style>
html { color-scheme: dark; font: 1rem system-ui; }
body { margin: 0; min-height: 100dvh; display: grid; place-items: center; background: #101113; }
main { width: min(96vw, 64rem); text-align: center; }
video { display: block; width: 100%; max-height: 83dvh; background: black; }
a { display: inline-block; margin: 0.9rem; color: #b6d2ff; }
</style><main><video src="${source}" controls playsinline preload="metadata" aria-label="Saved video"></video>
<a href="${source}" download="video.mp4">Download MP4</a></main></html>`,{headers:{
    'content-type':'text/html; charset=utf-8','cache-control':'private, no-store',
    'content-security-policy':"default-src 'none'; media-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'",
    'referrer-policy':'no-referrer','x-content-type-options':'nosniff'
  }});
}

async function storedVideo(request, env, job, now) {
  const headers = {'content-type':'video/mp4', 'cache-control':'private, no-store',
    'accept-ranges':'bytes','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
  const requested = request.headers.get('range');
  const range = requested ? parseRange(requested, job.asset_bytes) : null;
  if (requested && !range) return new Response(null, {status:416,headers:{'content-range':`bytes */${job.asset_bytes}`}});
  headers['content-length'] = String(range?.length ?? job.asset_bytes);
  if (range) headers['content-range'] = `bytes ${range.offset}-${range.offset+range.length-1}/${job.asset_bytes}`;
  if (request.method === 'HEAD') return new Response(null, {status:range ? 206 : 200,headers});
  let file;
  try { file = await counted(env, 'class_b', now, () => env.BUCKET.get(outputKey(job), range ? {range} : undefined)); }
  catch { return new Response(null, {status:503}); }
  if (!file) return new Response(null, {status:404});
  return new Response(file.body, {status:range ? 206 : 200,headers});
}
