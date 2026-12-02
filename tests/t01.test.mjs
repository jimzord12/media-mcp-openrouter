import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import worker from '../dist/server/index.js';

const origin = 'https://fixture.example';
const png = await readFile('fixtures/reference.png'), mp4 = await readFile('fixtures/sample.mp4');
const digest = data => createHash('sha256').update(data).digest('hex');
const migration = await readFile('drizzle/0000_fixture_jobs.sql','utf8');
function database(file = ':memory:') {
  const sqlite = new DatabaseSync(file);
  return {sqlite, DB:{prepare(sql) {
    const statement = sqlite.prepare(sql);
    return {bind(...args) {return {run: () => statement.run(...args), first: () => statement.get(...args)}}};
  }}};
}
function request(env, path, init) {
  return worker.fetch(new Request(origin+path,init),env);
}
async function rpc(env,method,params,path='/claude/mcp') {
  const res = await request(env,path,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  assert.equal(res.status,200);
  return res.json();
}
const call = async (env,args) => (await rpc(env,'tools/call',{name:'mobile_fixture',arguments:args})).result;
const base = {action:'submit',request_id:'t01',prompt:'Exact prompt \n Δ  '};

test('both MCP routes negotiate and the native route also exposes generation',async () => {
  for (const path of ['/mcp','/claude/mcp']) {
    assert.equal((await rpc({},'initialize',{protocolVersion:'2025-11-25'},path)).result.protocolVersion,'2025-11-25');
    assert.ok((await rpc({},'server/discover',{},path)).result.supportedVersions.includes('2026-07-28'));
    const names = (await rpc({},'tools/list',{},path)).result.tools.map(t=>t.name);
    assert.deepEqual(names,path === '/mcp' ? ['mobile_fixture','generate_video','get_video_status','preview_video','get_budget',
      'list_recent_videos','delete_record','get_openrouter_key_status','set_openrouter_key','replace_openrouter_key','clear_openrouter_key']
      : ['mobile_fixture']);
  }
});
for (const [mode, input] of Object.entries({
  url:{image_url:origin+'/fixtures/reference.png'},
  'upload-base64':{upload_base64:png.toString('base64')},
  'upload-data-uri':{upload_base64:'data:image/png;base64,'+png.toString('base64')}
})) {
  test('exact reference bytes via '+mode,async () => {
    const env=database(); env.sqlite.exec(migration);
    try {
      const row=(await call(env,{...base,...input})).structuredContent;
      assert.equal(row.representation,mode); assert.equal(row.image_sha256,digest(png)); assert.equal(row.prompt,base.prompt);
      assert.equal(row.status,'available');
      const asset=await worker.fetch(new Request(row.mp4_url),env);
      assert.equal(digest(Buffer.from(await asset.arrayBuffer())),row.mp4_sha256);
    } finally {env.sqlite.close();}
  });
}
test('saved job survives closing and reopening the database; replay and conflict',async () => {
  const dir=await mkdtemp(join(tmpdir(),'fixture-'));
  let env=database(join(dir,'jobs')); env.sqlite.exec(migration);
  try {
    const original=(await call(env,base)).structuredContent;
    env.sqlite.close(); env=database(join(dir,'jobs'));
    const later=(await call(env,{action:'lookup',request_id:'t01'})).structuredContent;
    assert.deepEqual(later,original); assert.deepEqual((await call(env,base)).structuredContent,original);
    assert.ok((await call(env,{...base,prompt:'different'})).isError);
  } finally {env.sqlite.close(); await rm(dir,{recursive:true});}
});
test('input errors report mismatch or refusal and never create jobs',async () => {
  const env=database(); env.sqlite.exec(migration);
  try {
    for (const args of [{...base,image_url:origin+'/fixtures/reference.png',upload_base64:'QQ=='},
      {...base,image_url:'https://elsewhere.example/foo.png'},{...base,upload_base64:'file-name.png'},
      {...base,upload_base64:'QQ=='},{...base,prompt:' '},{action:'lookup',request_id:'missing'}]) {
      assert.equal((await call(env,args)).isError,true);
    }
    assert.equal(env.sqlite.prepare('select count(*) as n from fixture_jobs').get().n,0);
  } finally {env.sqlite.close();}
});
test('independent file requests return the known MP4, MIME, byte ranges, HEAD and PNG',async () => {
  const path='/fixtures/sample.mp4';
  const full=await request({},path); assert.equal(full.headers.get('content-type'),'video/mp4');
  assert.deepEqual(Buffer.from(await full.arrayBuffer()),mp4);
  const part=await request({},path,{headers:{range:'bytes=3-9'}});
  assert.equal(part.status,206); assert.deepEqual(Buffer.from(await part.arrayBuffer()),mp4.subarray(3,10));
  assert.equal((await request({},path,{headers:{range:'bytes=9000000-'}})).status,416);
  assert.equal((await request({},path,{method:'HEAD'})).headers.get('content-length'),String(mp4.length));
  assert.deepEqual(Buffer.from(await (await request({},'/fixtures/reference.png')).arrayBuffer()),png);
});
test('malformed and oversized requests are rejected',async () => {
  const post=body=>request({},'/mcp',{method:'POST',headers:{'content-type':'application/json'},body});
  assert.equal((await (await post('{')).json()).error.code,-32700);
  assert.equal((await post(' '.repeat(33000))).status,413);
});

test('the tool advertises a readable inline player with origin-limited media access', async () => {
  const descriptor = (await rpc({},'tools/list',{})).result.tools[0];
  const uri = descriptor._meta.ui.resourceUri;
  const listed = (await rpc({},'resources/list',{})).result.resources;
  assert.equal(listed[0].uri,uri);
  const [resource] = (await rpc({},'resources/read',{uri})).result.contents;
  assert.equal(resource.mimeType,'text/html;profile=mcp-app');
  assert.deepEqual(resource._meta.ui.csp.resourceDomains,[origin]);
  assert.match(resource.text,/<video hidden controls playsinline/);
  assert.match(resource.text,/ui\/notifications\/tool-result/);
  assert.ok(resource.text.includes('data:video/mp4;base64,'+mp4.toString('base64')));
  assert.doesNotMatch(resource.text,/__MEDIA_ORIGIN_JSON__|__FIXTURE_MP4_BASE64__|Bearer |OAI-Sites-Authorization/i);
  assert.ok((await rpc({},'resources/read',{uri:'ui://unknown'})).error);
});

test('ChatGPT file parameters accept original PNG and re-encoded WebP under a PNG filename',async t => {
  const env = database(); env.sqlite.exec(migration);
  const webp = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64');
  let body = png;
  const get = t.mock.method(globalThis,'fetch',async () => new Response(body));
  try {
    const tool = (await rpc({},'tools/list',{})).result.tools[0];
    assert.deepEqual(tool._meta['openai/fileParams'],['image_file']);
    const file = {file_id:'file-test',download_url:'https://files.oaiusercontent.com/example',file_name:'reference.png'};
    for (const [type,bytes] of [['png',png],['webp',webp]]) {
      body = bytes;
      const args = {...base,request_id:type,image_file:file};
      const saved = (await call(env,args)).structuredContent;
      assert.equal(saved.representation,'chatgpt-file-'+type);
      assert.equal(saved.image_sha256,digest(bytes));
      assert.equal(saved.fixture_bytes_match,type==='png');
      assert.deepEqual((await call(env,{action:'lookup',request_id:type})).structuredContent,saved);
    }
    assert.ok((await call(env,{...base,image_file:{...file,download_url:'https://unrelated.example/file'}})).isError);
    assert.ok((await call(env,{...base,image_file:file,image_url:'other'})).isError);
    assert.equal(get.mock.callCount(),2);
    body = Buffer.from('bad file');
    assert.ok((await call(env,{...base,image_file:file})).isError);
  } finally {env.sqlite.close();}
});
