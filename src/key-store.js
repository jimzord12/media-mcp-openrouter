import { decode } from './video-input.js';

const initialRevision = 'initial';
const encoder = new TextEncoder();

export async function readKeySlot(env, owner) {
  const row = await env.DB.prepare('SELECT revision, ciphertext, iv, last_four FROM openrouter_keys WHERE owner_id = ?')
    .bind(owner).first();
  if (row) return {...row, source:row.ciphertext ? 'managed' : null};
  const legacy = env.OPENROUTER_API_KEY;
  return {revision:initialRevision, source:legacy ? 'site_secret' : null, last_four:legacy?.length > 4 ? legacy.slice(-4) : null};
}

export function keyStorageReady(env) {
  return /^[A-Za-z0-9+/]{43}=$/.test(env.OPENROUTER_KEY_ENCRYPTION_SECRET ?? '');
}

function wrappingKey(env) {
  return crypto.subtle.importKey('raw', decode(env.OPENROUTER_KEY_ENCRYPTION_SECRET), 'AES-GCM', false, ['encrypt','decrypt']);
}

function encryptionParams(owner, revision, iv) {
  return {name:'AES-GCM', iv, additionalData:encoder.encode(JSON.stringify([owner,revision]))};
}

export async function readKey(env, owner, slot) {
  if (slot.source === 'site_secret') return env.OPENROUTER_API_KEY;
  if (!slot.source) return null;
  const plaintext = await crypto.subtle.decrypt(encryptionParams(owner,slot.revision,decode(slot.iv)),
    await wrappingKey(env), decode(slot.ciphertext));
  return new TextDecoder().decode(plaintext);
}

// A cleared row stays in the database to disable the legacy Sites secret fallback.
export async function changeKey(env, owner, revision, apiKey, now) {
  const next = crypto.randomUUID();
  const iv = apiKey ? crypto.getRandomValues(new Uint8Array(12)) : null;
  const ciphertext = apiKey ? new Uint8Array(await crypto.subtle.encrypt(
    encryptionParams(owner,next,iv), await wrappingKey(env), encoder.encode(apiKey))).toBase64() : null;
  const change = await env.DB.prepare(
    "INSERT INTO openrouter_keys(owner_id,revision,ciphertext,iv,last_four) " +
    "SELECT ?,?,?,?,? WHERE coalesce((SELECT revision FROM openrouter_keys WHERE owner_id = ?),'initial') = ? " +
    "AND NOT EXISTS (SELECT 1 FROM video_jobs WHERE owner_id = ? AND backend = 'openrouter' AND " +
    "(state IN ('preparing','queued','submitting','rendering','copying') OR (state = 'deleting' AND lease_until > ?))) " +
    "ON CONFLICT(owner_id) DO UPDATE SET revision=excluded.revision, ciphertext=excluded.ciphertext, " +
    "iv=excluded.iv, last_four=excluded.last_four")
    .bind(owner,next,ciphertext,iv?.toBase64() ?? null,apiKey?.slice(-4) ?? null,owner,revision,owner,now).run();
  return change.meta.changes > 0;
}
