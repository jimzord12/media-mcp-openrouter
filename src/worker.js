// The private Sites gateway authenticates every route before dispatching to this Worker.
import { InputError, decode, digest, imageFileSchema, readChatImage } from './video-input.js';
import { ownerIdentity } from './owner.js';
import { keyCall, keyTools, setup } from './key-settings.js';
import { videoCall, videoTools } from './video-service.js';
import { serveAgentVideo, serveVideo, watchVideo } from './media.js';

const versions = ['2026-07-28', '2025-11-25', '2025-06-18', '2025-03-26'];
const playerResource = {
  uri: 'ui://widget/media-fixture-player-v2.html',
  name: 'Saved video player',
  mimeType: 'text/html;profile=mcp-app'
};
const tool = {
  _meta: {'openai/fileParams':['image_file'], ui:{resourceUri:playerResource.uri}, 'openai/outputTemplate':playerResource.uri},
  name: 'mobile_fixture',
  description: 'Submit an exact prompt with an optional reference fixture or look up a saved test job. Returns a known MP4. For a chat attachment pass the selected file in image_file. PNG, JPEG and WebP are accepted, including re-encoded images. Report the received representation and digest.',
  inputSchema: {
    type: 'object', additionalProperties: false, required: ['action', 'request_id'],
    properties: {
      action: { type: 'string', enum: ['submit', 'lookup'] },
      request_id: { type: 'string', pattern: '^[A-Za-z0-9_-]{1,80}$' },
      prompt: { type: 'string', minLength: 1, maxLength: 4000 },
      image_file: imageFileSchema,
      image_url: { type: 'string', description: 'Exact reference.png URL supplied for the test.' },
      upload_base64: { type: 'string', maxLength: 16384, description: 'Original attached reference.png bytes as base64, or a PNG data URI. Never pass a filename or a description.' }
    }
  }
};
const bytesFor = name => decode(fixtures[name].base64);
const reply = (id, result) => Response.json({jsonrpc:'2.0', id, result});
const fault = (id, code, message) => Response.json({jsonrpc:'2.0', id, error:{code, message}});

function media(request, name) {
  const bytes = bytesFor(name);
  const headers = { 'content-type': name.endsWith('.png') ? 'image/png' : 'video/mp4',
    'cache-control': 'private, no-store', 'accept-ranges':'bytes', 'x-content-type-options':'nosniff' };
  const range = request.headers.get('range');
  let start = 0, end = bytes.length - 1;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match && (match[1] || match[2])) {
      start = match[1] ? Number(match[1]) : Math.max(0, bytes.length - Number(match[2]));
      end = match[1] && match[2] ? Math.min(Number(match[2]), end) : end;
    } else start = bytes.length;
    if (start > end || start >= bytes.length) return new Response(null, {status:416,headers:{'content-range':'bytes */'+bytes.length}});
    headers['content-range'] = 'bytes '+start+'-'+end+'/'+bytes.length;
  }
  headers['content-length'] = String(end - start + 1);
  return new Response(request.method === 'HEAD' ? null : bytes.subarray(start, end+1), {status:range ? 206 : 200, headers});
}

async function reference(args, origin) {
  if (['image_file','image_url','upload_base64'].filter(key => key in args).length > 1) throw new InputError('Supply one image representation per run.');
  if ('image_file' in args) {
    const {format,bytes} = await readChatImage(args.image_file);
    return {representation:'chatgpt-file-'+format,bytes};
  }
  if ('image_url' in args) {
    if (args.image_url !== origin + '/fixtures/reference.png') throw new InputError('Expected the exact T01 reference.png URL.');
    // Resolve only the first-party immutable fixture, via its serving code. No external fetch.
    const response = media(new Request(args.image_url), 'reference.png');
    return {representation:'url', bytes:new Uint8Array(await response.arrayBuffer())};
  }
  if ('upload_base64' in args) {
    const data = args.upload_base64;
    if (typeof data !== 'string' || !data.length || data.length > 16384) throw new InputError('Expected a bounded base64 image upload.');
    const uri = data.startsWith('data:image/png;base64,');
    try {
      return {representation:uri ? 'upload-data-uri' : 'upload-base64',
        bytes:decode(uri ? data.slice(22) : data)};
    } catch { throw new InputError('Invalid base64 upload.'); }
  }
  return {representation:'none',bytes:null};
}

async function job(args, db, origin) {
  if (!args || typeof args !== 'object' || Object.keys(args).some(k => !(Object.hasOwn(tool.inputSchema.properties,k))))
    throw new InputError('Unexpected fixture arguments.');
  if (typeof args.request_id !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(args.request_id)) throw new InputError('Invalid request ID.');
  const {request_id, action, prompt} = args;
  const read = () => db.prepare('SELECT * FROM fixture_jobs WHERE request_id = ?').bind(request_id).first();
  let row;
  if (action === 'lookup') {
    if (Object.keys(args).length !== 2) throw new InputError('Lookup takes just a request ID.');
    row = await read();
    if (!row) throw new InputError('Unknown request ID.');
  } else if (action === 'submit') {
    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 4000) throw new InputError('Expected a non-empty prompt up to 4000 characters.');
    const {representation,bytes} = await reference(args, origin);
    const imageDigest = bytes ? await digest(bytes) : null;
    if (bytes && !('image_file' in args) && imageDigest !== fixtures['reference.png'].sha256) throw new InputError('Fixture mismatch ('+representation+'). Received SHA-256 '+imageDigest);
    await db.prepare('INSERT INTO fixture_jobs(request_id,prompt,representation,image_sha256) VALUES(?,?,?,?) ON CONFLICT(request_id) DO NOTHING')
      .bind(request_id,prompt,representation,imageDigest).run();
    row = await read();
    if (row.prompt !== prompt || row.representation !== representation || row.image_sha256 !== imageDigest) throw new InputError('Request ID already has different inputs.');
  } else throw new InputError('Expected submit or lookup.');
  return {...row, fixture_bytes_match: row.image_sha256 ? row.image_sha256 === fixtures['reference.png'].sha256 : null, status:'available', creator_client:'unknown', mp4_url:origin+'/fixtures/sample.mp4', mp4_sha256:fixtures['sample.mp4'].sha256};
}

async function readMessage(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new InputError();
  const chunks = [];
  let size = 0;
  while (true) {
    const {value,done} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 32768) { await reader.cancel(); throw new RangeError(); }
    chunks.push(value);
  }
  return JSON.parse(await new Blob(chunks).text());
}

async function mcp(request, env, origin, ctx) {
  if (request.method !== 'POST') return new Response(null,{status:405,headers:{allow:'POST'}});
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return new Response(null,{status:415});
  let msg;
  try { msg = await readMessage(request); } catch (e) { return e instanceof RangeError ? new Response(null,{status:413}) : fault(null,-32700,'Parse error'); }
  if (msg?.jsonrpc !== '2.0' || typeof msg.method !== 'string') return fault(null,-32600,'Invalid request');
  const {id,method,params} = msg;
  if (id === undefined) return new Response(null,{status:202});
  const capabilities = {tools:{},resources:{}}, serverInfo = {name:'media-mcp-openrouter',version:'0.1.0'};
  const native = new URL(request.url).pathname === '/mcp';
  switch (method) {
    case 'initialize': return reply(id,{protocolVersion:versions.includes(params?.protocolVersion) ? params.protocolVersion : versions[1],capabilities,serverInfo});
    case 'server/discover': return reply(id,{supportedVersions:versions,capabilities,serverInfo});
    case 'ping': return reply(id,{});
    case 'resources/list': return reply(id,{resources:[playerResource]});
    case 'resources/templates/list': return reply(id,{resourceTemplates:[]});
    case 'resources/read': {
      if (params?.uri !== playerResource.uri) return fault(id,-32002,'Resource not found');
      const html = player.replace('__MEDIA_ORIGIN_JSON__',JSON.stringify(origin))
        .replace('__FIXTURE_MP4_BASE64__',fixtures['sample.mp4'].base64);
      return reply(id,{contents:[{...playerResource,text:html,
        _meta:{ui:{csp:{resourceDomains:[origin],connectDomains:[]}},
          'openai/ui':{availableDisplayModes:['inline']}}}]});
    }
    case 'tools/list': return reply(id,{tools:native ? [tool,...videoTools.map(descriptor => descriptor.name === 'preview_video'
      ? {...descriptor,_meta:{ui:{resourceUri:playerResource.uri},'openai/outputTemplate':playerResource.uri}} : descriptor),...keyTools] : [tool]});
    case 'tools/call': {
      const fixture = params?.name === tool.name;
      const keyTool = keyTools.some(descriptor => descriptor.name === params?.name);
      if (!fixture && (!native || !(keyTool || videoTools.some(descriptor => descriptor.name === params?.name)))) {
        return fault(id,-32602,'Unknown tool');
      }
      try {
        const owner = fixture ? null : ownerIdentity(request,env);
        if (!fixture && !owner) throw new InputError('Sign in as the ChatGPT Sites owner.');
        const now = Date.now();
        let result;
        if (fixture) result = await job(params.arguments,env.DB,origin);
        else if (keyTool) result = await keyCall(params.name,params.arguments ?? {},env,owner,origin,now);
        else result = await videoCall(params.name,params.arguments ?? {},env,owner,origin,
          {mp4:bytesFor('sample.mp4'),png:bytesFor('reference.png')},now,ctx);
        const content = [{type:'text',text:JSON.stringify(result)}];
        if (keyTool) content.push({type:'text',text:'[Open private OpenRouter settings]('+result.setup_url+')'});
        const playback = result.playback_url ?? result.mp4_url;
        if (playback) content.push({type:'text',text:'[Open video]('+playback+')'});
        return reply(id,{content,structuredContent:result});
      } catch (error) {
        if (!(error instanceof InputError)) return fault(id,-32603,'Media service unavailable');
        return reply(id,{isError:true,content:[{type:'text',text:error.message}]});
      }
    }
    default: return fault(id,-32601,'Method not found');
  }
}

export default {
  async fetch(request,env,ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/mcp' || url.pathname === '/claude/mcp') return mcp(request,env,url.origin,ctx);
    if (url.pathname === '/setup' && ['GET','HEAD','POST'].includes(request.method)) return setup(request,env,Date.now());
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405});
    if (url.pathname.startsWith('/watch/')) return watchVideo(request,env,Date.now());
    if (url.pathname.startsWith('/agent/video/')) return serveAgentVideo(request,env,Date.now());
    if (url.pathname.startsWith('/video/')) return serveVideo(request,env,Date.now());
    for (const name of ['reference.png','sample.mp4']) {
      if (url.pathname === '/fixtures/'+name) return media(request,name);
    }
    if (url.pathname === '/') return new Response('Media MCP OpenRouter · T01\n\nTool: mobile_fixture\nClaude connector: '+url.origin+'/claude/mcp\nReference PNG: '+url.origin+'/fixtures/reference.png\nKnown MP4: '+url.origin+'/fixtures/sample.mp4\n',{headers:{'content-type':'text/plain; charset=utf-8'}});
    return new Response(null,{status:404});
  }
};
