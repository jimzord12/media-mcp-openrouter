import { maxImageBytes, normalizeVideo, digest, imageFileSchema, InputError, readImage, readChatImage, requestId } from './video-input.js';
import { readKey, readKeySlot } from './key-store.js';
import { keyBudget, openrouterProvider, pricePerSecond } from './openrouter.js';
import { fakeProvider } from './fake-provider.js';
import { counted, maxVideoBytes, spendCap, storageLimit, videoSpend } from './quota.js';
import { copyMp4, inputKey, outputKey, signedLink } from './media.js';

const day = 86_400_000;
const approvedRates = {text:50_000,image:5_000};
const lease = 60_000;
const id = {type:'string', pattern:requestId.source};
const schema = (properties, required = []) => ({type:'object', additionalProperties:false, properties, required});

export const videoTools = [
  {name:'generate_video', description:'Start a short 480p video. Use a new request ID for each distinct request and keep it for later lookup. Exact prompt, mode and duration are required.',
    _meta:{'openai/fileParams':['image_file']}, inputSchema:schema({request_id:id,
      mode:{type:'string',enum:['text','image']}, prompt:{type:'string',minLength:1,maxLength:4000},
      duration:{type:'integer',enum:[3,5]}, aspect_ratio:{type:'string',enum:['16:9']}, resolution:{type:'string',enum:['480p']},
      image_url:{type:'string',description:'An HTTPS reference image URL.'}, image_file:imageFileSchema},
    ['request_id','mode','prompt','duration'])},
  {name:'get_video_status', description:'Get the saved prompt and current state. When available use playback_url verbatim as the clickable Open video link in ChatGPT.',
    annotations:{readOnlyHint:true}, inputSchema:schema({request_id:id},['request_id'])},
  {name:'preview_video', description:'Try the inline player when the owner explicitly requests an inline preview. Use get_video_status for ordinary lookup and playback links.',
    annotations:{readOnlyHint:true}, inputSchema:schema({request_id:id},['request_id'])},
  {name:'get_budget', description:'Check video budget in USD and provider setup status.', annotations:{readOnlyHint:true}, inputSchema:schema({})},
  {name:'list_recent_videos', description:'List recent finished videos and optionally expired records.', annotations:{readOnlyHint:true},
    inputSchema:schema({include_expired:{type:'boolean'},limit:{type:'integer',minimum:1,maximum:30}})},
  {name:'delete_record', description:'Delete a generated video and its saved prompt. Ask the owner before deleting a real video.',
    annotations:{destructiveHint:true},inputSchema:schema({request_id:id},['request_id'])}
];

const run = (env, sql, ...values) => env.DB.prepare(sql).bind(...values).run();
const first = (env, sql, ...values) => env.DB.prepare(sql).bind(...values).first();
const read = (env, owner, id) => first(env, 'SELECT * FROM video_jobs WHERE owner_id = ? AND request_id = ?', owner, id);
const changed = result => result.meta.changes > 0;
const settle = (env, job, cost) => run(env, 'UPDATE video_charges SET charged_microusd = ? WHERE asset_key = ?', cost, job.asset_key);

function upstreamBudget(apiKey) {
  return apiKey ? keyBudget(apiKey).catch(() => null) : null;
}

async function getBudget(env, owner, origin, now) {
  const slot = env.MEDIA_PROVIDER === 'openrouter' ? await readKeySlot(env,owner) : null;
  const configured = env.MEDIA_PROVIDER === 'fake' ? 'fake' : slot?.source ? 'openrouter' : 'unconfigured';
  const apiKey = slot?.source ? await readKey(env,owner,slot).catch(() => null) : null;
  const observed = await upstreamBudget(apiKey);
  const {remaining:local,today} = await videoSpend(env,now);
  return {provider:configured, setup_url:`${origin}/setup`, currency:'USD', cap:spendCap / 1e6, cap_period:'lifetime',
    spent_today:observed?.usage ?? (configured === 'openrouter' ? null : today),
    remaining:observed?.remaining == null ? local : Math.min(local, observed.remaining),
    mcp_remaining:local,
    provider_remaining:observed?.remaining ?? null, provider_reset:observed?.reset ?? null,
    next_utc_day:new Date((Math.floor(now / day)+1)*day).toISOString(), observed_at:new Date(now).toISOString()};
}

async function reservedCost(apiKey, backend, settings, now) {
  if (backend === 'fake') return {cost:0, available:spendCap};
  const [rate, balance] = await Promise.all([pricePerSecond(settings.model).catch(() => null), upstreamBudget(apiKey)]);
  if (!rate || !balance || balance.privileged || (balance.expiresAt && Date.parse(balance.expiresAt) <= now)) {
    throw new InputError('OpenRouter pricing or key status is unavailable. No generation was submitted.');
  }
  if (rate > approvedRates[settings.mode]) throw new InputError('The current OpenRouter rate exceeds the configured spending limit.');
  const cost = rate * settings.duration;
  const available = balance.remaining == null ? spendCap : Math.min(spendCap, Math.floor(balance.remaining * 1e6));
  if (cost > available) throw new InputError('The OpenRouter key has insufficient remaining budget.');
  return {cost, available};
}

async function publicJob(env, origin, job, now) {
  if (!job || ['deleted','deleting'].includes(job.state)) return {status:'not_found'};
  const settings = JSON.parse(job.settings);
  const state = job.state === 'available' && job.expires_at <= now ? 'expired' : job.state;
  const data = {request_id:job.request_id, prompt:job.prompt, status:state,
    ...settings, creator_client:job.creator_client, created_at:new Date(job.created_at).toISOString(),
    image_format:job.image_format, image_sha256:job.image_sha256, failure:job.failure};
  const charge = await first(env,'SELECT charged_microusd FROM video_charges WHERE asset_key = ?', job.asset_key);
  data.cost_usd = charge?.charged_microusd == null ? null : charge.charged_microusd / 1e6;
  if (job.expires_at) data.expires_at = new Date(job.expires_at).toISOString();
  if (state === 'available') {
    data.mp4_url = await signedLink(env,origin,job,now);
    data.playback_url = `${origin}/watch/${job.request_id}`;
  }
  return data;
}

async function remove(env, job, now) {
  if (job.lease_until > now || !env.BUCKET) return;
  await counted(env,'class_a',now,() => env.BUCKET.delete([inputKey(job),outputKey(job)]));
  if (job.state === 'deleting') {
    await run(env,`UPDATE video_jobs SET state = 'deleted', fingerprint = NULL, prompt = NULL, settings = NULL,
      image_format = NULL, image_sha256 = NULL, provider_id = NULL, failure = NULL, asset_bytes = 0,
      reserved_bytes = 0, expires_at = NULL, updated_at = ? WHERE asset_key = ? AND state = 'deleting'`,now,job.asset_key);
  } else {
    await run(env,`UPDATE video_jobs SET asset_bytes = 0 WHERE asset_key = ? AND state = 'expired'`,job.asset_key);
  }
}

async function cleanup(env, now, pressure = false) {
  await env.DB.batch([
    env.DB.prepare(`UPDATE video_charges SET charged_microusd = 0 WHERE asset_key IN
      (SELECT asset_key FROM video_jobs WHERE state = 'preparing' AND lease_until <= ?)`).bind(now),
    env.DB.prepare(`UPDATE video_jobs SET state = 'deleting' WHERE state = 'preparing' AND lease_until <= ?`).bind(now)
  ]);
  const cutoff = pressure ? now + 23 * day : now;
  await run(env,`UPDATE video_jobs SET state = 'expired' WHERE state = 'available' AND expires_at <= ?`,cutoff);
  const expired = await env.DB.prepare(`SELECT * FROM video_jobs WHERE
    ((state = 'expired' AND asset_bytes > 0) OR state = 'deleting') AND lease_until <= ? LIMIT 12`).bind(now).all();
  for (const job of expired.results) await remove(env,job,now).catch(() => {});
}

async function advance(env, fixtures, job, now) {
  if (!job || !['queued','submitting','rendering','copying'].includes(job.state)) return job;
  if (job.lease_until > now) return job;
  if (job.state === 'submitting') {
    await run(env,`UPDATE video_jobs SET state = 'submission_uncertain', failure = 'Submission acknowledgement was lost. Reuse this request ID to check state.',
      updated_at = ? WHERE asset_key = ? AND state = 'submitting' AND lease_until <= ?`,now,job.asset_key,now);
    return read(env,job.owner_id,job.request_id);
  }
  let provider = fakeProvider(fixtures.mp4,now);
  if (job.backend === 'openrouter') {
    if (env.MEDIA_PROVIDER !== 'openrouter') return job;
    const slot = await readKeySlot(env,job.owner_id);
    const apiKey = await readKey(env,job.owner_id,slot).catch(() => null);
    if (!apiKey) return job;
    provider = openrouterProvider(apiKey);
  }
  const phase = job.state === 'queued' ? 'submitting' : 'copying';
  const deadline = now + lease;
  const claim = await run(env,`UPDATE video_jobs SET state = ?, lease_until = ?, updated_at = ?
    WHERE asset_key = ? AND state = ? AND lease_until <= ?`,phase,deadline,now,job.asset_key,job.state,now);
  if (!changed(claim)) return read(env,job.owner_id,job.request_id);
  const transition = (state, failure = null, providerId = job.provider_id, bytes = 0, expiry = null) => run(env,
    `UPDATE video_jobs SET state = ?, failure = ?, provider_id = ?, asset_bytes = ?, expires_at = ?,
     reserved_bytes = CASE WHEN ? IN ('failed','available') THEN 0 ELSE reserved_bytes END,
     lease_until = 0, updated_at = ? WHERE asset_key = ? AND state = ? AND lease_until = ?`,
    state,failure,providerId,bytes,expiry,state,now,job.asset_key,phase,deadline);

  if (phase === 'submitting') {
    let image = null;
    try {
      if (job.image_format) {
        image = await counted(env,'class_b',now,() => env.BUCKET.get(inputKey(job)));
        if (!image) throw new Error('Temporary image is unavailable.');
      }
    } catch (error) {
      await settle(env,job,0);
      await transition('failed','Temporary reference image is unavailable.');
      return read(env,job.owner_id,job.request_id);
    }
    try {
      const {id} = await provider.submit({...JSON.parse(job.settings),prompt:job.prompt},image);
      await transition('rendering',null,id);
    } catch (error) {
      if (error.rejected) await settle(env,job,0);
      await transition(error.rejected ? 'failed' : 'submission_uncertain',error.message);
    } finally {
      if (job.image_format) await counted(env,'class_a',now,() => env.BUCKET.delete(inputKey(job))).catch(() => {});
    }
  } else {
    try {
      const status = await provider.status(job.provider_id);
      if (status.cost != null) await settle(env,job,status.cost);
      if (status.state === 'completed') {
        const bytes = await copyMp4(env,job,await provider.download(job.provider_id),now);
        const result = await transition('available',null,job.provider_id,bytes,now+30*day);
        if (!changed(result)) await counted(env,'class_a',now,() => env.BUCKET.delete(outputKey(job))).catch(() => {});
      } else if (['failed','cancelled','expired'].includes(status.state)) {
        await transition('failed',`OpenRouter job ${status.state}.`);
      } else await transition('rendering');
    } catch {
      await transition('rendering','The result could not be copied yet. Check this request again.');
    }
  }
  return read(env,job.owner_id,job.request_id);
}

async function generate(args, env, owner, origin, fixtures, now, ctx) {
  const existing = await read(env,owner,args.request_id);
  const previousModel = existing?.settings ? JSON.parse(existing.settings).model : undefined;
  const {fingerprint,prompt,request_id,...settings} = await normalizeVideo(args,previousModel);
  if (existing) {
    if (['deleted','deleting'].includes(existing.state)) throw new InputError('This request ID was deleted. Use a new ID.');
    if (existing.fingerprint !== fingerprint) throw new InputError('Request ID already has different inputs.');
    return publicJob(env,origin,await advance(env,fixtures,existing,now),now);
  }
  const slot = env.MEDIA_PROVIDER === 'openrouter' ? await readKeySlot(env,owner) : null;
  const backend = env.MEDIA_PROVIDER === 'fake' ? 'fake' : slot?.source ? 'openrouter' : null;
  if (!backend || !env.BUCKET || !env.MEDIA_LINK_SECRET) {
    throw new InputError('Video service setup is incomplete. Check get_budget and /setup.');
  }
  const apiKey = slot ? await readKey(env,owner,slot).catch(() => null) : null;
  const {cost,available} = await reservedCost(apiKey,backend,settings,now);
  const job = {asset_key:crypto.randomUUID()};
  const reserved = maxVideoBytes + (settings.reference ? maxImageBytes : 0);
  const insert = () => env.DB.batch([
    env.DB.prepare(`INSERT INTO video_jobs(owner_id,request_id,asset_key,fingerprint,prompt,settings,creator_client,
      backend,state,created_at,updated_at,lease_until,reserved_bytes)
      SELECT ?,?,?,?,?,?,'chatgpt',?,'preparing',?,?,?,? WHERE
      (SELECT coalesce(sum(reserved_bytes+asset_bytes),0) FROM video_jobs) <= ? AND
      (SELECT coalesce(sum(coalesce(charged_microusd,reserved_microusd)),0) FROM video_charges) <= ? AND
      (SELECT coalesce(sum(reserved_microusd),0) FROM video_charges WHERE charged_microusd IS NULL) <= ? AND
      (? IS NULL OR coalesce((SELECT revision FROM openrouter_keys WHERE owner_id = ?),'initial') = ?)
      ON CONFLICT(owner_id,request_id) DO NOTHING`).bind(owner,request_id,job.asset_key,fingerprint,prompt,
        JSON.stringify(settings),backend,now,now,now+lease,reserved,storageLimit(env)-reserved,spendCap-cost,available-cost,
        slot?.revision ?? null,owner,slot?.revision ?? null),
    env.DB.prepare(`INSERT INTO video_charges(asset_key,reserved_microusd,created_at)
      SELECT asset_key,?,? FROM video_jobs WHERE asset_key = ?`).bind(cost,now,job.asset_key)
  ]);
  let [inserted] = await insert();
  if (!changed(inserted)) {
    const saved = await read(env,owner,request_id);
    if (saved) {
      if (saved.fingerprint !== fingerprint) throw new InputError('Request ID already has different inputs.');
      return publicJob(env,origin,saved,now);
    }
    if (slot && (await readKeySlot(env,owner)).revision !== slot.revision) {
      throw new InputError('The OpenRouter key changed. Check the key status and try again.');
    }
    const stored = await first(env,'SELECT coalesce(sum(reserved_bytes+asset_bytes),0) AS bytes FROM video_jobs');
    await cleanup(env,now,stored.bytes > storageLimit(env) - reserved);
    [inserted] = await insert();
    if (!changed(inserted)) throw new InputError('The spending or storage limit prevented admission.');
  }
  let image = null;
  try {
    if (settings.reference === 'url') {
      image = new URL(args.image_url).href === `${origin}/fixtures/reference.png`
        ? {format:'png',bytes:fixtures.png} : await readImage(args.image_url);
    }
    if (settings.reference === 'attachment') image = await readChatImage(args.image_file);
    if (image) await counted(env,'class_a',now,() => env.BUCKET.put(inputKey(job),image.bytes,{customMetadata:{format:image.format}}));
    const updated = await run(env,`UPDATE video_jobs SET state = 'queued', lease_until = 0, image_format = ?, image_sha256 = ?
      WHERE asset_key = ? AND state = 'preparing'`,image?.format ?? null,image ? await digest(image.bytes) : null,job.asset_key);
    if (!changed(updated)) throw new InputError('This request was deleted during preparation.');
  } catch (error) {
    await settle(env,job,0);
    await run(env,`UPDATE video_jobs SET state = 'failed', reserved_bytes = 0, lease_until = 0, failure = ?
      WHERE asset_key = ? AND state = 'preparing'`,error instanceof InputError ? error.message : 'Reference preparation failed.',job.asset_key);
    if (image) await counted(env,'class_a',now,() => env.BUCKET.delete(inputKey(job))).catch(() => {});
    if (error instanceof InputError) throw error;
    throw new InputError('Reference preparation failed.');
  }
  const saved = await read(env,owner,request_id);
  const work = advance(env,fixtures,saved,now);
  if (ctx?.waitUntil) {
    ctx.waitUntil(work.catch(() => {}));
    return publicJob(env,origin,saved,now);
  }
  return publicJob(env,origin,await work,now);
}

export async function videoCall(name, args, env, owner, origin, fixtures, now, ctx) {
  const descriptor = videoTools.find(tool => tool.name === name);
  if (!args || typeof args !== 'object' || Array.isArray(args) ||
      Object.keys(args).some(key => !Object.hasOwn(descriptor.inputSchema.properties,key))) throw new InputError('Invalid tool arguments.');
  if (descriptor.inputSchema.required.includes('request_id') &&
      (typeof args.request_id !== 'string' || !requestId.test(args.request_id))) throw new InputError('Supply a valid request ID.');
  switch (name) {
    case 'generate_video': return generate(args,env,owner,origin,fixtures,now,ctx);
    case 'get_budget': return getBudget(env,owner,origin,now);
    case 'preview_video':
    case 'get_video_status': {
      await cleanup(env,now);
      const job = await read(env,owner,args.request_id);
      return publicJob(env,origin,await advance(env,fixtures,job,now),now);
    }
    case 'list_recent_videos': {
      const limit = args.limit ?? 10;
      if (!Number.isInteger(limit) || limit < 1 || limit > 30 ||
          (args.include_expired !== undefined && typeof args.include_expired !== 'boolean')) throw new InputError('Invalid history filter.');
      await cleanup(env,now);
      const {results} = await env.DB.prepare(`SELECT * FROM video_jobs WHERE owner_id = ?
        AND (state = 'available' OR (? = 1 AND state = 'expired')) ORDER BY created_at DESC, request_id DESC LIMIT ?`)
        .bind(owner,Number(args.include_expired ?? false),limit).all();
      return {videos:await Promise.all(results.map(job => publicJob(env,origin,job,now)))};
    }
    case 'delete_record': {
      const job = await read(env,owner,args.request_id);
      if (!job || job.state === 'deleted') return {status:'deleted'};
      const operations = [env.DB.prepare(`UPDATE video_jobs SET state = 'deleting' WHERE asset_key = ? AND state <> 'deleted'`).bind(job.asset_key)];
      if (['preparing','queued'].includes(job.state)) operations.unshift(env.DB.prepare(`UPDATE video_charges SET charged_microusd = 0
        WHERE asset_key = ? AND EXISTS(SELECT 1 FROM video_jobs WHERE asset_key = ? AND state IN ('preparing','queued'))`).bind(job.asset_key,job.asset_key));
      await env.DB.batch(operations);
      const current = await read(env,owner,args.request_id);
      if (current?.state === 'deleting') await remove(env,current,now).catch(() => {});
      return {request_id:args.request_id,status:'deleted'};
    }
  }
}
