import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
import worker from '../dist/server/index.js';

const origin = 'https://fixture.example';
const mp4 = await readFile('fixtures/sample.mp4');
const png = await readFile('fixtures/reference.png');
const migrations = await Promise.all(['0001_video_jobs','0002_openrouter_keys'].map(name => readFile('drizzle/'+name+'.sql','utf8')));
const day = 86_400_000;
const baseTime = Date.UTC(2026,11,1);

function local(t, settings = {}) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  for (const migration of migrations) sqlite.exec(migration);
  const objects = new Map();
  let now = baseTime;
  t.mock.method(Date,'now',() => now);
  const db = {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      return {bind(...args) {return {
        run: () => ({meta:statement.run(...args)}),
        first: () => statement.get(...args),
        all: () => ({results:statement.all(...args)})
      };}};
    },
    batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = statements.map(statement => statement.run());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    }
  };
  const bucket = {
    async put(key, value, options) {
      const bytes = Buffer.from(await new Response(value).arrayBuffer());
      objects.set(key,{bytes,customMetadata:options?.customMetadata});
    },
    async delete(keys) { for (const key of [keys].flat()) objects.delete(key); },
    get(key, options) {
      const item = objects.get(key);
      if (!item) return null;
      const range = options?.range;
      const bytes = range ? item.bytes.subarray(range.offset,range.offset+range.length) : item.bytes;
      const response = new Response(bytes);
      return {body:response.body,arrayBuffer:() => response.arrayBuffer(),customMetadata:item.customMetadata};
    }
  };
  const env = {DB:db,BUCKET:bucket,MEDIA_PROVIDER:'fake',MEDIA_LINK_SECRET:'test signing key',...settings};
  const fetch = (path,init) => worker.fetch(new Request(new URL(path,origin),init),env);
  const call = async (name,args = {},owner = 'test-owner') => {
    const headers = {'content-type':'application/json'};
    if (owner) headers['oai-authenticated-user-id'] = owner;
    const response = await fetch('/mcp',{method:'POST',headers,
      body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})});
    const payload = await response.json();
    assert.ok(!payload.error,JSON.stringify(payload.error));
    return payload.result.structuredContent ?? payload.result;
  };
  return {env,fetch,call,objects,sqlite,bucket,advance:ms => now += ms};
}

const submit = {request_id:'first',mode:'text',duration:3,prompt:' Exact prompt \n Δ  '};
const ref = {request_id:'image',mode:'image',duration:3,prompt:'Blue square',image_url:`${origin}/fixtures/reference.png`};

test('owner gets budget and setup without exposing secrets and other callers are refused',async t => {
  const app = local(t,{MEDIA_OWNER_ID:'test-owner'});
  assert.equal((await app.call('get_budget')).remaining,null);
  assert.equal((await app.call('get_budget',{},null)).isError,true);
  assert.equal((await app.call('generate_video',submit,'other')).isError,true);
  assert.equal((await app.fetch('/setup')).status,401);
  const setup = await app.fetch('/setup',{headers:{'oai-authenticated-user-id':'test-owner'}});
  assert.equal(setup.status,200);
  assert.doesNotMatch(await setup.text(),/test signing key/);
});

test('rejects invalid settings and unreadable references before provider submission',async t => {
  const app = local(t);
  const upstream = t.mock.method(globalThis,'fetch',async () => new Response('not an image'));
  for (const args of [{...submit,duration:undefined}, {...submit,aspect_ratio:'9:16'},
    {...ref,image_file:{file_id:'attachment'}}, {...ref,image_url:'http://example.test/blue.png'},
    {...ref,image_url:'https://example.test/not-an-image'}]) {
    assert.equal((await app.call('generate_video',args)).isError,true);
  }
  assert.equal(upstream.mock.callCount(),1);
  assert.equal(app.sqlite.prepare('SELECT count(provider_id) AS n FROM video_jobs').get().n,0);
  assert.equal(app.objects.size,0);
});

test('concurrent replay converges, preserves exact prompt and returns signed MP4 bytes and ranges',async t => {
  const app = local(t);
  const jobs = await Promise.all([app.call('generate_video',submit),app.call('generate_video',submit)]);
  assert.ok(jobs.every(job => job.request_id === submit.request_id));
  assert.equal(app.sqlite.prepare('SELECT count(*) AS n FROM video_jobs').get().n,1);
  assert.equal((await app.call('generate_video',{...submit,prompt:'different'})).isError,true);
  assert.equal((await app.call('get_video_status',{request_id:submit.request_id},'other')).status,'not_found');
  app.advance(6001);
  const job = await app.call('get_video_status',{request_id:submit.request_id});
  assert.equal(job.status,'available');
  assert.equal(job.prompt,submit.prompt);
  assert.equal(job.cost_usd,0);
  const response = await app.fetch(job.mp4_url);
  assert.equal(response.status,200);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),mp4);
  const sliced = await app.fetch(job.mp4_url,{headers:{range:'bytes=3-9'}});
  assert.equal(sliced.status,206);
  assert.deepEqual(Buffer.from(await sliced.arrayBuffer()),mp4.subarray(3,10));
  const agent = await app.fetch(`/agent/video/${submit.request_id}.mp4`,{headers:{range:'bytes=0-31'}});
  assert.equal(agent.status,206);
  assert.deepEqual(Buffer.from(await agent.arrayBuffer()),mp4.subarray(0,32));
  const watch = await app.fetch(job.playback_url,{headers:{'oai-authenticated-user-id':'test-owner'}});
  assert.equal(watch.status,200);
  assert.match(await watch.text(), /<video src="\/video\/[\w-]+\.mp4\?expires=\d+&amp;sig=/);
  assert.equal((await app.fetch(job.playback_url,{headers:{'oai-authenticated-user-id':'other'}})).status,404);
  const missingSignature = new URL(job.mp4_url).pathname;
  assert.equal((await app.fetch(missingSignature)).status,404);
  app.advance(16*60_000);
  assert.equal((await app.fetch(job.mp4_url)).status,404);
  assert.notEqual((await app.call('get_video_status',{request_id:submit.request_id})).mp4_url,job.mp4_url);
});

test('replays never re-fetch reference inputs and settled references are removed',async t => {
  const app = local(t);
  const upstream = t.mock.method(globalThis,'fetch',async () => new Response(png));
  const args = {...ref,image_url:'https://image.example/ref.png'};
  const job = await app.call('generate_video',args);
  assert.equal(job.image_format,'png');
  assert.equal(app.objects.size,0);
  app.advance(6001);
  assert.equal((await app.call('generate_video',args)).status,'available');
  assert.equal(upstream.mock.callCount(),1);
});

test('cumulative headroom and read limits are enforced before accessing storage',async t => {
  const app = local(t,{MEDIA_R2_OTHER_BYTES:String(9_000_000_000-24*1024*1024),MEDIA_R2_OTHER_CLASS_B:'8999999'});
  app.advance(day);
  const requests = await Promise.all([app.call('generate_video',submit),app.call('generate_video',{...submit,request_id:'second'})]);
  assert.equal(requests.filter(result => result.isError).length,1);
  const id = requests.find(result => result.request_id).request_id;
  app.advance(6001);
  const job = await app.call('get_video_status',{request_id:id});
  const get = t.mock.method(app.bucket,'get');
  assert.equal((await app.fetch(job.mp4_url)).status,200);
  assert.equal((await app.fetch(job.mp4_url)).status,503);
  assert.equal(get.mock.callCount(),1);
  app.advance(30*day - 6001);
  const nextMonth = await app.call('get_video_status',{request_id:id});
  assert.equal((await app.fetch(nextMonth.mp4_url)).status,200);
  assert.equal(get.mock.callCount(),2);
});

test('history, retention, explicit deletion and stale replays',async t => {
  const app = local(t);
  await app.call('generate_video',submit);
  app.advance(6001);
  const job = await app.call('get_video_status',{request_id:submit.request_id});
  assert.equal((await app.call('list_recent_videos')).videos[0].prompt,submit.prompt);
  app.advance(30*day);
  assert.equal((await app.call('list_recent_videos')).videos.length,0);
  assert.equal((await app.call('list_recent_videos',{include_expired:true})).videos[0].status,'expired');
  assert.equal(app.objects.size,0);
  assert.equal((await app.call('delete_record',{request_id:submit.request_id})).status,'deleted');
  assert.equal((await app.fetch(job.mp4_url)).status,404);
  assert.equal((await app.call('get_video_status',{request_id:submit.request_id})).status,'not_found');
  assert.equal((await app.call('generate_video',submit)).isError,true);
  assert.equal(app.sqlite.prepare('SELECT prompt FROM video_jobs').get().prompt,null);
});

test('storage pressure only expires completed videos at least seven days old',async t => {
  const maximum = 9_000_000_000;
  const app = local(t,{MEDIA_R2_OTHER_BYTES:String(maximum - 24 * 1024 * 1024)});
  await app.call('generate_video',submit);
  app.advance(6001);
  await app.call('get_video_status',{request_id:submit.request_id});
  app.advance(7*day - 1);
  const later = {...submit,request_id:'later'};
  assert.equal((await app.call('generate_video',later)).isError,true);
  assert.equal(app.objects.size,1);
  app.advance(1);
  assert.equal((await app.call('generate_video',later)).status,'rendering');
  assert.equal(app.objects.size,0);
  assert.equal((await app.call('get_video_status',{request_id:submit.request_id})).status,'expired');
});

test('deletion during a copy immediately removes access and retries cleanup after the lease',async t => {
  const app = local(t);
  await app.call('generate_video',submit);
  app.advance(6001);
  const put = app.bucket.put.bind(app.bucket);
  const writing = Promise.withResolvers();
  const resume = Promise.withResolvers();
  t.mock.method(app.bucket,'put',async (...args) => {
    writing.resolve();
    await resume.promise;
    return put(...args);
  });
  const response = app.call('get_video_status',{request_id:submit.request_id});
  await writing.promise;
  try {
    assert.equal((await app.call('delete_record',{request_id:submit.request_id})).status,'deleted');
    assert.equal((await app.fetch(`/agent/video/${submit.request_id}.mp4`)).status,404);
    assert.equal((await app.call('get_video_status',{request_id:submit.request_id})).status,'not_found');
  } finally { resume.resolve(); }
  assert.equal((await response).status,'not_found');
  app.advance(61_000);
  await app.call('list_recent_videos');
  assert.equal(app.objects.size,0);
  assert.equal(app.sqlite.prepare('SELECT prompt FROM video_jobs').get().prompt,null);
});

test('OpenRouter enforces spending and ambiguous submissions never retry a paid POST',async t => {
  const app = local(t,{MEDIA_PROVIDER:'openrouter',OPENROUTER_API_KEY:'synthetic test key'});
  app.sqlite.prepare('INSERT INTO video_charges VALUES (?,?,?,?)').run('prior-job',6_000_000,6_000_000,0);
  let remaining = 0;
  let submissions = 0;
  t.mock.method(globalThis,'fetch',async (url, init) => {
    if (url.endsWith('/key')) return Response.json({data:{usage_daily:0,limit:1.50,limit_remaining:remaining}});
    assert.ok(url.endsWith('/videos'));
    assert.equal(init.method,'POST');
    submissions++;
    if (submissions === 1) return Response.json({error:{message:'Key allowance exhausted.'}},{status:402});
    throw new Error('test timeout after upstream received the request');
  });
  const denied = {...submit,request_id:'provider-spending-denial'};
  const job = await app.call('generate_video',denied);
  assert.equal(job.status,'failed');
  assert.match(job.failure,/HTTP 402.*Key allowance exhausted/);
  assert.equal((await app.call('generate_video',denied)).status,'failed');
  assert.equal(submissions,1);
  remaining = 1;
  const budget = await app.call('get_budget');
  assert.equal(budget.remaining,1);
  assert.equal(budget.cap,1.50);
  assert.equal(Object.hasOwn(budget,'mcp_remaining'),false);
  assert.equal((await app.call('generate_video',submit)).status,'submission_uncertain');
  app.advance(61_000);
  assert.equal((await app.call('generate_video',submit)).status,'submission_uncertain');
  assert.equal(submissions,2);
});

test('provider adapter sends the image frame and stores output with a missing content length',async t => {
  const app = local(t,{MEDIA_PROVIDER:'openrouter',OPENROUTER_API_KEY:'synthetic test key'});
  let submitted;
  t.mock.method(globalThis,'fetch',async (url,init) => {
    if (url.endsWith('/key')) return Response.json({data:{usage_daily:0,limit_remaining:5}});
    if (url.endsWith('/videos')) {
      assert.equal(init.method,'POST');
      submitted = JSON.parse(init.body);
      return Response.json({id:'job-123'},{status:202});
    }
    if (url.endsWith('/job-123')) return Response.json({status:'completed',usage:{cost:0.015}});
    assert.ok(url.endsWith('/job-123/content'));
    return new Response(mp4,{headers:{'content-type':'video/mp4'}});
  });
  assert.equal((await app.call('generate_video',ref)).status,'rendering');
  assert.equal(submitted.resolution,'480p');
  assert.deepEqual(submitted.frame_images,[{type:'image_url',frame_type:'first_frame',image_url:{url:`data:image/png;base64,${png.toString('base64')}`}}]);
  const job = await app.call('get_video_status',{request_id:ref.request_id});
  assert.equal(job.status,'available');
  assert.equal(job.cost_usd,0.015);
  assert.deepEqual(Buffer.from(await (await app.fetch(job.mp4_url)).arrayBuffer()),mp4);
});

const syntheticKey = suffix => 'sk-or-v1-' + 'a'.repeat(60) + suffix;
const keySettings = {MEDIA_PROVIDER:'openrouter',MEDIA_OWNER_ID:'test-owner',
  OPENROUTER_KEY_ENCRYPTION_SECRET:Buffer.alloc(32,42).toString('base64')};
const ownerHeader = {'oai-authenticated-user-id':'test-owner'};
const keyInfo = {limit:5,limit_remaining:4.20,limit_reset:'monthly',usage_daily:0.80,expires_at:'2027-01-01T00:00:00Z'};

async function setupRevision(app,action) {
  const res = await app.fetch('/setup?action='+action,{headers:ownerHeader});
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'private, no-store');
  assert.equal(res.headers.get('referrer-policy'),'same-origin');
  return (await res.text()).match(/name="revision" value="([^"]+)"/)[1];
}

function submitSetup(app,action,revision,key,overrides = {}) {
  const body = new URLSearchParams(key === undefined ? {revision} : {revision,key});
  return app.fetch('/setup?action='+action,{method:'POST',body,headers:{...ownerHeader,origin,...overrides}});
}

test('key tools are owner only and the form verifies and saves one masked, encrypted key',async t => {
  const app = local(t,keySettings);
  const firstKey = syntheticKey('1001'), secondKey = syntheticKey('1002');
  const upstream = t.mock.method(globalThis,'fetch',async (url,init) => {
    assert.equal(url,'https://openrouter.ai/api/v1/key');
    assert.ok([firstKey,secondKey].some(key => init.headers.authorization === 'Bearer '+key));
    return Response.json({data:{...keyInfo,label:firstKey}});
  });
  assert.equal((await app.call('get_openrouter_key_status',{},'other')).isError,true);
  assert.equal((await app.fetch('/setup?action=set',{headers:{'oai-authenticated-user-id':'other'}})).status,401);
  assert.equal((await app.call('set_openrouter_key',{key:firstKey})).isError,true);
  assert.equal((await app.call('get_openrouter_key_status')).status,'not_configured');
  assert.equal((await app.call('set_openrouter_key')).setup_url,origin+'/setup?action=set');
  const revision = await setupRevision(app,'set');
  const opaque = await submitSetup(app,'set',revision,firstKey,{origin:'null','sec-fetch-site':'same-origin'});
  assert.equal(opaque.status,403);
  assert.match(await opaque.text(),/Open the settings page again/);
  assert.equal((await submitSetup(app,'set',revision,firstKey,{origin:'https://elsewhere.test'})).status,403);
  assert.equal((await submitSetup(app,'set',revision,firstKey,{'oai-authenticated-user-id':'other'})).status,401);
  assert.equal(upstream.mock.callCount(),0);
  const responses = await Promise.all([submitSetup(app,'set',revision,firstKey),submitSetup(app,'set',revision,secondKey)]);
  assert.deepEqual(responses.map(res => res.status).sort(),[200,409]);
  const receipt = await responses.find(res => res.ok).text();
  assert.match(receipt,/\$4\.20/);
  assert.match(receipt,/OpenRouter key allowance/);
  assert.doesNotMatch(receipt,/MCP lifetime budget/);
  const row = app.sqlite.prepare('SELECT * FROM openrouter_keys').get();
  assert.equal(Buffer.from(row.iv,'base64').length,12);
  for (const key of [firstKey,secondKey]) {
    assert.ok(!JSON.stringify(row).includes(key));
    assert.ok(!receipt.includes(key));
  }
  const status = await app.call('get_openrouter_key_status');
  assert.equal(status.last_four,row.last_four);
  assert.equal(status.key_remaining_usd,4.20);
  assert.equal(status.key_limit_reset,'monthly');
  assert.equal(Date.parse(status.key_expires_at),Date.parse(keyInfo.expires_at));
  assert.equal(Object.hasOwn(status,'mcp_remaining_usd'),false);
  assert.ok(!JSON.stringify(status).includes(firstKey));
  const configured = await app.call('set_openrouter_key');
  assert.equal(configured.status,'already_configured');
  assert.equal(configured.setup_url,origin+'/setup?action=replace');
});

test('invalid replacement preserves the legacy key and clearing disables its fallback',async t => {
  const legacy = syntheticKey('2001'), next = syntheticKey('2002');
  const app = local(t,{...keySettings,OPENROUTER_API_KEY:legacy});
  let upstreamStatus = 401;
  let verification = {};
  const upstream = t.mock.method(globalThis,'fetch',async (url,init) => {
    assert.equal(url,'https://openrouter.ai/api/v1/key');
    if (init.headers.authorization === 'Bearer '+legacy) return Response.json({data:keyInfo});
    assert.equal(init.headers.authorization,'Bearer '+next);
    return upstreamStatus === 200 ? Response.json({data:verification}) :
      Response.json({error:{message:next}},{status:upstreamStatus});
  });
  assert.equal((await app.call('set_openrouter_key')).status,'already_configured');
  const revision = await setupRevision(app,'replace');
  const invalid = await submitSetup(app,'replace',revision,next);
  assert.equal(invalid.status,400);
  const invalidPage = await invalid.text();
  assert.match(invalidPage,/class="notice error" role="alert" id="form-error"/);
  assert.match(invalidPage,/OpenRouter rejected the key/);
  assert.match(invalidPage,/aria-invalid="true" aria-describedby="form-error"/);
  assert.ok(!invalidPage.includes(next));
  upstreamStatus = 503;
  assert.equal((await submitSetup(app,'replace',revision,next)).status,503);
  upstreamStatus = 200;
  verification = {...keyInfo,is_management_key:true};
  assert.equal((await submitSetup(app,'replace',revision,next)).status,400);
  verification = {...keyInfo,expires_at:'2026-01-01T00:00:00Z'};
  assert.equal((await submitSetup(app,'replace',revision,next)).status,400);
  assert.equal((await app.call('get_openrouter_key_status')).last_four,'2001');
  assert.equal(app.sqlite.prepare('SELECT count(*) AS n FROM openrouter_keys').get().n,0);
  const clear = await setupRevision(app,'clear');
  assert.equal((await submitSetup(app,'clear',clear)).status,200);
  assert.deepEqual({...app.sqlite.prepare('SELECT ciphertext, iv, last_four FROM openrouter_keys').get()},
    {ciphertext:null,iv:null,last_four:null});
  const calls = upstream.mock.callCount();
  assert.equal((await app.call('get_openrouter_key_status')).status,'not_configured');
  assert.equal((await app.call('get_budget')).provider,'unconfigured');
  assert.equal((await app.call('generate_video',submit)).isError,true);
  assert.equal(upstream.mock.callCount(),calls);
  verification = {...keyInfo,limit_remaining:0};
  const noFunds = await submitSetup(app,'set',await setupRevision(app,'set'),next);
  assert.equal(noFunds.status,200);
  assert.match(await noFunds.text(),/no available allowance/);
  assert.equal((await app.call('get_openrouter_key_status')).key_remaining_usd,0);
  const stale = await submitSetup(app,'clear',clear);
  assert.equal(stale.status,409);
  assert.match(await stale.text(),/Settings changed/);
});

test('key changes and paid admission cannot race, and completed videos survive key rotation',async t => {
  const legacy = syntheticKey('3001'), next = syntheticKey('3002');
  const app = local(t,{...keySettings,OPENROUTER_API_KEY:legacy});
  const checking = Promise.withResolvers(), proceed = Promise.withResolvers();
  let holdLegacy = true;
  let submissions = 0;
  t.mock.method(globalThis,'fetch',async (url,init) => {
    if (url.endsWith('/key')) {
      if (holdLegacy && init.headers.authorization === 'Bearer '+legacy) {
        checking.resolve();
        await proceed.promise;
      }
      return Response.json({data:keyInfo});
    }
    assert.equal(init.headers.authorization,'Bearer '+next);
    if (url.endsWith('/videos')) {
      submissions++;
      return Response.json({id:'job-rotation'});
    }
    if (url.endsWith('/job-rotation')) return Response.json({status:'completed',usage:{cost:0.15}});
    assert.ok(url.endsWith('/job-rotation/content'));
    return new Response(mp4,{headers:{'content-type':'video/mp4'}});
  });
  const generation = app.call('generate_video',submit);
  await checking.promise;
  try {
    assert.equal((await submitSetup(app,'replace',await setupRevision(app,'replace'),next)).status,200);
  } finally { holdLegacy = false; proceed.resolve(); }
  assert.match((await generation).content[0].text,/key changed/);
  assert.equal(submissions,0);
  assert.equal((await app.call('generate_video',submit)).status,'rendering');
  assert.equal(submissions,1);
  assert.equal((await submitSetup(app,'replace',await setupRevision(app,'replace'),legacy)).status,409);
  const clear = await setupRevision(app,'clear');
  const active = await submitSetup(app,'clear',clear);
  assert.equal(active.status,409);
  assert.match(await active.text(),/A video is still in progress/);
  assert.equal((await app.call('get_video_status',{request_id:submit.request_id})).status,'available');
  assert.equal((await submitSetup(app,'clear',clear)).status,200);
  const budget = await app.call('get_budget');
  assert.equal(budget.provider,'unconfigured');
  assert.equal(budget.remaining,null);
  const job = await app.call('get_video_status',{request_id:submit.request_id});
  assert.equal(job.cost_usd,0.15);
  assert.deepEqual(Buffer.from(await (await app.fetch(job.mp4_url)).arrayBuffer()),mp4);
});
