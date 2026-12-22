// The live smoke run: checks a deployed service from the release runner. Run it from the repository root as
// `node shared/scripts/smoke-live.mjs`, with no argument; it reads only these variables:
//   SMOKE_CHECKS        `basic` (checks 1 to 3, no token needed) or `full` (checks 1 to 11)
//   SMOKE_ORIGIN        the service's public HTTPS origin
//   SMOKE_MCP_TOKEN     the smoke user's MCP token (`full` only); the smoke user's label must be exactly `smoke`
//   SMOKE_VERSION       the version being released, such as v1.2.3
//   SMOKE_PERSIST_FROM  the version whose persistence job this run looks up, or empty for none
//   SMOKE_RUN_ID        the workflow run's numeric ID
//   SMOKE_ALLOW_LOOPBACK_HTTP  `1` lets the tests use http://127.0.0.1:<port>; nothing else does
// Stdout holds only `::add-mask::<link>` lines, one `smoke: check <n> <name>: pass|fail` line per check, and
// `smoke: passed` or `smoke: failed` (exit 0 or 1); or, alone, `smoke: refused: <word>` (exit 2).
// Stderr holds one `smoke-live: check <n> <reason>` line per failed check. Neither stream ever holds the token,
// the origin outside a masked link, a reply body, a header or an error message.
// Built-ins only, nothing newer than Node 20, and no file read: the runner's own Node runs it.
import { randomBytes } from 'node:crypto';

const PROTOCOL_VERSION = '2025-06-18';
const CLIENT_INFO = { name: 'media-mcp-smoke', version: '1' };
// Never changes between versions: a later version's check 10 looks up the job an earlier one submitted.
const FIXTURE_PROMPT = 'Media MCP live smoke check';
// Check 7 tells the smoke user from another account only by this label, so the smoke user is created with it.
const ACCOUNT_LABEL = 'smoke';
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_BODY_BYTES = 1024 * 1024;
const TOOL_NAMES = [
  'get_service_info',
  'get_account',
  'get_openrouter_key_status',
  'set_openrouter_key',
  'replace_openrouter_key',
  'clear_openrouter_key',
  'create_upload_link',
  'inspect_upload',
  'mobile_fixture',
  'generate_video',
  'list_video_models',
];
// A 4 by 3 PNG, 8-bit RGB, every pixel #2a6b9c, its image data one stored deflate block, so its 107 bytes do not
// depend on the runner's zlib.
const UPLOAD_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000040000000308020000003b963991' +
    '00000032494441547801012700d8ff002a6b9c2a6b9c2a6b9c2a6b9c002a6b9c2a' +
    '6b9c2a6b9c2a6b9c002a6b9c2a6b9c2a6b9c2a6b9c11a80e4d37a211ac00000000' +
    '49454e44ae426082',
  'hex',
);
const VERSION_PATTERN = /^v[0-9]+\.[0-9]+\.[0-9]+$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Ends a check as `fail`, with one of the stderr reasons: timeout, network, status, reply, value or link. */
class CheckFailure {
  constructor(reason) {
    this.reason = reason;
  }
}
const fail = (reason) => new CheckFailure(reason);

// Each line is one write. The process ends only after the last write has been handed to the stream.
const out = (line) => process.stdout.write(`${line}\n`);
const finish = (line, code) => {
  process.stdout.write(`${line}\n`, () => process.exit(code));
};

// --- The env and its refusals -----------------------------------------------------------------------------

const env = (name) => process.env[name] ?? '';

/** The parsed origin, or the refusal word for the first rule the env breaks. */
function readSettings() {
  const checks = env('SMOKE_CHECKS');
  if (checks !== 'basic' && checks !== 'full') return { refusal: 'bad-checks' };

  const originValue = env('SMOKE_ORIGIN');
  if (originValue === '') return { refusal: 'no-origin' };
  const origin = parseOrigin(originValue);
  if (!origin) return { refusal: 'bad-origin' };
  if (origin.protocol !== 'https:' && !loopbackAllowed(originValue)) return { refusal: 'origin-not-https' };

  const version = env('SMOKE_VERSION');
  if (!isVersion(version)) return { refusal: 'bad-version' };
  const persistFrom = env('SMOKE_PERSIST_FROM');
  if (persistFrom !== '' && !isVersion(persistFrom)) return { refusal: 'bad-persist-from' };
  const runId = env('SMOKE_RUN_ID');
  if (!/^[0-9]{1,20}$/.test(runId)) return { refusal: 'bad-run-id' };

  // `basic` never reads the token.
  let token = '';
  if (checks === 'full') {
    token = env('SMOKE_MCP_TOKEN');
    if (token === '') return { refusal: 'no-smoke-token' };
    if (!/^mmcp_[A-Za-z0-9_-]{43}$/.test(token)) return { refusal: 'bad-smoke-token' };
  }
  return { checks, origin: origin.origin, version, persistFrom, runId, token };
}

/** A bare origin: printable ASCII, no credentials, and nothing after the host and port but one optional `/`. */
function parseOrigin(value) {
  if (!/^[\x21-\x7e]+$/.test(value)) return undefined;
  let url;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }
  if (url.username !== '' || url.password !== '') return undefined;
  const bare = value.endsWith('/') ? value.slice(0, -1) : value;
  return bare.toLowerCase() === url.origin.toLowerCase() ? url : undefined;
}

function loopbackAllowed(value) {
  if (env('SMOKE_ALLOW_LOOPBACK_HTTP') !== '1') return false;
  const match = /^http:\/\/127\.0\.0\.1:([0-9]{1,5})\/?$/.exec(value);
  if (!match) return false;
  const port = Number(match[1]);
  return port >= 1 && port <= 65535;
}

const isVersion = (value) => value.length <= 32 && VERSION_PATTERN.test(value);

// --- Requests ---------------------------------------------------------------------------------------------

/**
 * Sends one request and answers its status, headers and body, read whole. A status other than `expected`
 * fails with `status`, its body cancelled unread. Redirects are never followed, so no header reaches another host.
 */
async function request(url, init, expected) {
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...init, redirect: 'manual', signal });
    if (response.status !== expected) {
      await response.body?.cancel().catch(() => {});
      throw fail('status');
    }
    return { headers: response.headers, body: await readBody(response) };
  } catch (error) {
    if (error instanceof CheckFailure) throw error;
    throw fail(signal.aborted ? 'timeout' : 'network');
  }
}

async function readBody(response) {
  if (!response.body) return Buffer.alloc(0);
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {});
      throw fail('reply');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

function parseJson(body) {
  try {
    return JSON.parse(body.toString('utf8'));
  } catch {
    throw fail('reply');
  }
}

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Deep equality of parsed JSON: the same keys, no extra one, and equal values. */
function sameJson(left, right) {
  if (Array.isArray(left) || Array.isArray(right)) {
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((item, index) => sameJson(item, right[index]))
    );
  }
  if (isPlainObject(left) && isPlainObject(right)) {
    const keys = Object.keys(left);
    return (
      keys.length === Object.keys(right).length &&
      keys.every((key) => Object.hasOwn(right, key) && sameJson(left[key], right[key]))
    );
  }
  return left === right;
}

// --- MCP ----------------------------------------------------------------------------------------------------

let nextId = 0;

/** `POST /mcp` with one JSON-RPC message. `token` null sends no key; `initialize` omits the protocol header. */
function postMcp(settings, message, { token = settings.token, initialize = false, expected = 200 } = {}) {
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
  if (token !== null) headers['x-api-key'] = token;
  if (!initialize) headers['mcp-protocol-version'] = PROTOCOL_VERSION;
  return request(`${settings.origin}/mcp`, { method: 'POST', headers, body: JSON.stringify(message) }, expected);
}

const initializeMessage = () => ({
  jsonrpc: '2.0',
  id: ++nextId,
  method: 'initialize',
  params: { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: CLIENT_INFO },
});

/** The reply to the request with `id`: the JSON body, or the first event-stream message carrying that `id`. */
function replyMessage({ headers, body }, id) {
  const contentType = (headers.get('content-type') ?? '').toLowerCase();
  let message;
  if (contentType.startsWith('application/json')) {
    message = parseJson(body);
  } else if (contentType.startsWith('text/event-stream')) {
    message = streamMessages(body.toString('utf8')).find((candidate) => candidate.id === id);
  }
  if (!isPlainObject(message)) throw fail('reply');
  return message;
}

/** Each event's `data:` lines joined with `\n` and parsed; events with no data or no JSON are skipped. */
function streamMessages(text) {
  const messages = [];
  for (const event of text.split(/\r\n\r\n|\n\n|\r\r/)) {
    const data = event
      .split(/\r\n|\r|\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(line.startsWith('data: ') ? 6 : 5));
    if (data.length === 0) continue;
    try {
      const message = JSON.parse(data.join('\n'));
      if (isPlainObject(message)) messages.push(message);
    } catch {
      // Not a message: another event in the stream may still be the reply.
    }
  }
  return messages;
}

/** A reply's `result`, failing with `reply` on an error reply. */
function resultOf(reply) {
  if (!Object.hasOwn(reply, 'result') || Object.hasOwn(reply, 'error') || !isPlainObject(reply.result)) {
    throw fail('reply');
  }
  return reply.result;
}

async function rpcResult(settings, message, options) {
  return resultOf(replyMessage(await postMcp(settings, message, options), message.id));
}

/**
 * Calls one tool and answers its payload, the reply's `structuredContent`. Each field named in `links` is
 * masked as soon as the reply is parsed, before anything else is judged.
 */
async function callTool(settings, name, args, links = []) {
  const message = { jsonrpc: '2.0', id: ++nextId, method: 'tools/call', params: { name, arguments: args } };
  const reply = replyMessage(await postMcp(settings, message), message.id);
  const payload = isPlainObject(reply.result) ? reply.result.structuredContent : undefined;
  if (isPlainObject(payload)) {
    for (const field of links) {
      if (typeof payload[field] === 'string') maskLink(payload[field]);
    }
  }
  if (resultOf(reply).isError === true || !isPlainObject(payload)) throw fail('reply');
  return payload;
}

// --- Links --------------------------------------------------------------------------------------------------

/** 1 to 2048 characters, none a control character or a space. Only such a link is ever printed. */
function maskable(link) {
  if (link.length < 1 || link.length > 2048) return false;
  for (let index = 0; index < link.length; index++) {
    const code = link.charCodeAt(index);
    if (code <= 0x20 || code === 0x7f) return false;
  }
  return true;
}

/** Masks a link in the runner's log. One that cannot be masked safely is never printed and fails its check. */
function maskLink(link) {
  if (!maskable(link)) throw fail('link');
  out(`::add-mask::${link}`);
}

/** The parsed link when it is on this run's origin, carries no credentials and passes `pathRule`. */
function judgeLink(settings, link, pathRule) {
  if (typeof link !== 'string' || !maskable(link)) throw fail('link');
  let url;
  try {
    url = new URL(link);
  } catch {
    throw fail('link');
  }
  if (url.origin !== settings.origin || url.username !== '' || url.password !== '' || !pathRule(url)) {
    throw fail('link');
  }
  return url;
}

const expectValue = (condition) => {
  if (!condition) throw fail('value');
};

// --- The checks ---------------------------------------------------------------------------------------------

async function getJson(settings, path) {
  return parseJson((await request(`${settings.origin}${path}`, { method: 'GET' }, 200)).body);
}

async function healthAndReadiness(settings) {
  expectValue(sameJson(await getJson(settings, '/healthz'), { status: 'ok' }));
  expectValue(sameJson(await getJson(settings, '/readyz'), { status: 'ready' }));
}

async function mcpRefusesBadKey(settings) {
  await postMcp(settings, initializeMessage(), { token: null, initialize: true, expected: 401 });
  const wrongKey = `mmcp_${randomBytes(32).toString('base64url')}`;
  await postMcp(settings, initializeMessage(), { token: wrongKey, initialize: true, expected: 401 });
}

async function adminRefusesNoToken(settings) {
  await request(`${settings.origin}/admin/users`, { method: 'GET' }, 401);
}

// A GET only, so a broken admin boundary cannot make this run create anything.
async function adminRefusesUserToken(settings) {
  const headers = { authorization: `Bearer ${settings.token}` };
  await request(`${settings.origin}/admin/users`, { method: 'GET', headers }, 401);
}

async function mcpToolList(settings) {
  const initialized = await rpcResult(settings, initializeMessage(), { initialize: true });
  expectValue(initialized.protocolVersion === PROTOCOL_VERSION);
  expectValue(isPlainObject(initialized.serverInfo) && initialized.serverInfo.name === 'media-mcp-shared');

  await postMcp(settings, { jsonrpc: '2.0', method: 'notifications/initialized' }, { expected: 202 });

  const listed = await rpcResult(settings, { jsonrpc: '2.0', id: ++nextId, method: 'tools/list' });
  if (!Array.isArray(listed.tools)) throw fail('reply');
  expectValue(!Object.hasOwn(listed, 'nextCursor'));
  const names = listed.tools.map((tool) => (isPlainObject(tool) ? tool.name : undefined));
  expectValue(names.length === TOOL_NAMES.length && TOOL_NAMES.every((name) => names.includes(name)));
}

async function serviceInfo(settings) {
  const payload = await callTool(settings, 'get_service_info', {});
  expectValue(payload.provider_mode === 'fake' && payload.upload_storage === 's3');
}

async function account(settings) {
  const payload = await callTool(settings, 'get_account', {});
  expectValue(
    payload.label === ACCOUNT_LABEL && typeof payload.user_id === 'string' && UUID_PATTERN.test(payload.user_id),
  );
}

// The settings link is judged, never opened: opening it would redeem its grant.
async function openRouterKeyStatus(settings) {
  const payload = await callTool(settings, 'get_openrouter_key_status', {}, ['settings_url']);
  judgeLink(
    settings,
    payload.settings_url,
    (url) => url.pathname === '/settings/open' && Boolean(url.searchParams.get('grant')),
  );
}

async function upload(settings) {
  const payload = await callTool(settings, 'create_upload_link', {}, ['upload_url']);
  const url = judgeLink(
    settings,
    payload.upload_url,
    (link) => link.pathname === '/uploads/open' && link.search === '',
  );
  const grant = new URLSearchParams(url.hash.slice(1)).get('grant');
  if (grant === null || !/^[A-Za-z0-9_-]{1,128}$/.test(grant)) throw fail('link');

  const page = await request(`${settings.origin}/uploads/open`, { method: 'GET' }, 200);
  expectValue((page.headers.get('content-type') ?? '').startsWith('text/html'));

  const headers = {
    origin: settings.origin,
    'x-upload-grant': grant,
    'x-upload-role': 'reference',
    'content-type': 'image/png',
  };
  const saved = parseJson(
    (await request(`${settings.origin}/uploads/open`, { method: 'POST', headers, body: UPLOAD_PNG }, 201)).body,
  );
  if (!isPlainObject(saved)) throw fail('reply');
  const { reference } = saved;
  expectValue(typeof reference === 'string' && reference.length >= 1 && reference.length <= 512);

  const inspected = await callTool(settings, 'inspect_upload', { reference });
  expectValue(
    inspected.reference === reference &&
      inspected.role === 'reference' &&
      inspected.content_type === 'image/png' &&
      inspected.byte_length === UPLOAD_PNG.length &&
      inspected.width === 4 &&
      inspected.height === 3,
  );
}

const persistId = (version) => `smoke-persist-${version.replaceAll('.', '_')}`;

// The lookup comes first, so this run's own submit cannot satisfy it; the submit is made even when the lookup
// failed, so the next release finds this version's job.
async function persistence(settings) {
  let lookupFailure;
  if (settings.persistFrom !== '') {
    const requestId = persistId(settings.persistFrom);
    try {
      const found = await callTool(settings, 'mobile_fixture', { action: 'lookup', request_id: requestId }, [
        'playback_url',
      ]);
      expectValue(found.request_id === requestId && found.prompt === FIXTURE_PROMPT);
    } catch (error) {
      lookupFailure = error;
    }
  }
  const requestId = persistId(settings.version);
  const submitted = await callTool(
    settings,
    'mobile_fixture',
    { action: 'submit', request_id: requestId, prompt: FIXTURE_PROMPT },
    ['playback_url'],
  ).catch((error) => {
    throw lookupFailure ?? error;
  });
  if (lookupFailure) throw lookupFailure;
  expectValue(submitted.request_id === requestId && submitted.prompt === FIXTURE_PROMPT);
}

async function fixturePlaybackRange(settings) {
  const requestId = `smoke-run-${settings.runId}`;
  const submitted = await callTool(
    settings,
    'mobile_fixture',
    { action: 'submit', request_id: requestId, prompt: FIXTURE_PROMPT },
    ['playback_url'],
  );
  expectValue(submitted.request_id === requestId && submitted.prompt === FIXTURE_PROMPT);
  judgeLink(
    settings,
    submitted.playback_url,
    (url) =>
      url.pathname === `/playback/fixture/${requestId}` &&
      Boolean(url.searchParams.get('exp')) &&
      Boolean(url.searchParams.get('sig')),
  );

  const played = await request(submitted.playback_url, { method: 'GET', headers: { range: 'bytes=0-1' } }, 206);
  expectValue(/^bytes 0-1\/[0-9]+$/.test(played.headers.get('content-range') ?? '') && played.body.length === 2);
}

const CHECKS = [
  { name: 'health-and-readiness', check: healthAndReadiness },
  { name: 'mcp-refuses-bad-key', check: mcpRefusesBadKey },
  { name: 'admin-refuses-no-token', check: adminRefusesNoToken },
  { name: 'admin-refuses-user-token', check: adminRefusesUserToken },
  { name: 'mcp-tool-list', check: mcpToolList },
  { name: 'service-info', check: serviceInfo },
  { name: 'account', check: account },
  { name: 'openrouter-key-status', check: openRouterKeyStatus },
  { name: 'upload', check: upload },
  { name: 'persistence', check: persistence },
  { name: 'fixture-playback-range', check: fixturePlaybackRange },
];

// --- The run ------------------------------------------------------------------------------------------------

/** Runs each check of the mode in order. No check depends on another, so a failure ends only its own check. */
async function run(settings) {
  const count = settings.checks === 'basic' ? 3 : CHECKS.length;
  let passed = true;
  for (let index = 0; index < count; index++) {
    const { name, check } = CHECKS[index];
    const number = index + 1;
    let reason;
    try {
      await check(settings);
    } catch (error) {
      reason = error instanceof CheckFailure ? error.reason : 'reply';
    }
    if (reason) {
      passed = false;
      process.stderr.write(`smoke-live: check ${number} ${reason}\n`);
    }
    out(`smoke: check ${number} ${name}: ${reason ? 'fail' : 'pass'}`);
  }
  return passed;
}

const settings = readSettings();
if (settings.refusal) {
  finish(`smoke: refused: ${settings.refusal}`, 2);
} else {
  run(settings).then(
    (passed) => finish(passed ? 'smoke: passed' : 'smoke: failed', passed ? 0 : 1),
    () => finish('smoke: failed', 1),
  );
}
