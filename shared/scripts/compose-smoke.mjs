// Builds the Compose stack under a disposable project, then checks migration, readiness,
// the credential boundaries, the MCP handshake, the OpenRouter settings pages, that the fixture
// job's signed playback link serves the fixture MP4 without a key and refuses an altered signature,
// and that data survives a container restart and a full down/up cycle. Uses fixtures and the fake
// provider only. Pass --keep to leave the stack running.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const cwd = path.resolve(import.meta.dirname, '..');
const project = 'media-mcp-smoke';
const appPort = process.env.SMOKE_APP_PORT ?? '18080';
// A throwaway admin credential, key-wrapping secret and playback signing secret that live only for this run.
const adminToken = randomBytes(32).toString('base64url');
const origin = `http://127.0.0.1:${appPort}`;
const env = {
  ...process.env,
  APP_PORT: appPort,
  POSTGRES_PORT: process.env.SMOKE_POSTGRES_PORT ?? '54339',
  ADMIN_BEARER_TOKEN: adminToken,
  OPENROUTER_KEY_ENCRYPTION_SECRET: randomBytes(32).toString('base64'),
  PLAYBACK_SIGNING_SECRET: randomBytes(32).toString('base64url'),
  PUBLIC_ORIGIN: origin,
};
const journal = JSON.parse(readFileSync(path.join(cwd, 'migrations/meta/_journal.json'), 'utf8'));
const keep = process.argv.includes('--keep');
const requestId = `smoke_${Date.now()}`;

function compose(...args) {
  return execFileSync('docker', ['compose', '-p', project, ...args], { cwd, env, encoding: 'utf8', stdio: 'pipe' });
}
const psql = (statement) =>
  compose('exec', '-T', 'postgres', 'psql', '-U', 'media', '-d', 'media', '-At', '-c', statement).trim();
const migrations = () => psql('select count(*) from drizzle.__drizzle_migrations');

function check(name, condition, detail = '') {
  console.log(`${condition ? 'ok  ' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
  if (!condition) throw new Error(`Smoke check failed: ${name}`);
}

async function waitForReady() {
  let last = 'no response';
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(`${origin}/readyz`);
      if (response.ok) return;
      last = `${response.status} ${await response.text()}`;
    } catch (error) {
      last = error.cause?.code ?? error.message;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Service did not become ready: ${last}`);
}

async function admin(pathname, body) {
  const response = await fetch(`${origin}/admin${pathname}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${adminToken}`, 'content-type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { status: response.status, body: await response.json() };
}

async function rpc(token, body) {
  const response = await fetch(`${origin}/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      ...(token ? { 'x-api-key': token } : {}),
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, ...body }),
  });
  const text = await response.text();
  const payload = JSON.parse(text.startsWith('{') ? text : (/^data: (.+)$/m.exec(text)?.[1] ?? 'null'));
  return { status: response.status, payload };
}

const initialize = {
  method: 'initialize',
  params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'smoke', version: '0' } },
};
const fixture = (args) => ({ method: 'tools/call', params: { name: 'mobile_fixture', arguments: args } });
const toolCall = (name) => ({ method: 'tools/call', params: { name, arguments: {} } });
const formBody = (fields) => new URLSearchParams(fields).toString();
const hidden = (page, name) => new RegExp(`<input type="hidden" name="${name}" value="([^"]*)">`).exec(page)?.[1];

// Sets a synthetic key through the settings pages, as a browser would, against the fake provider.
// No grant, session or key is ever printed: checks report only whether they passed.
async function settingsFlow(token) {
  const apiKey = `sk-or-v1-${randomBytes(18).toString('hex')}`;
  const answers = [];
  const page = async (url, init = {}) => {
    const response = await fetch(url, { redirect: 'manual', ...init });
    const text = await response.text();
    answers.push(text, response.headers.get('location') ?? '');
    return { response, text };
  };
  const formPost = (cookie, fields, headers = { origin }) => ({
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', ...(cookie ? { cookie } : {}), ...headers },
    body: formBody(fields),
  });

  const started = await rpc(token, toolCall('set_openrouter_key'));
  const link = new URL(started.payload?.result?.structuredContent?.settings_url ?? '/', origin);
  check('key tool returns a settings link', link.origin === origin && link.pathname === '/settings/open');
  const grant = link.searchParams.get('grant') ?? '';

  const confirm = await page(link);
  check(
    'settings link opens a confirm page',
    confirm.response.status === 200 && hidden(confirm.text, 'grant') === grant,
  );
  const opened = await page(
    `${origin}/settings/open`,
    formPost(null, { grant, action: hidden(confirm.text, 'action') ?? '' }),
  );
  const session = /^__Host-mmcp_settings=([^;]+);/.exec(opened.response.headers.get('set-cookie') ?? '')?.[1] ?? '';
  check('confirming the link opens a settings session', opened.response.status === 303 && session.length > 0);
  const cookie = `__Host-mmcp_settings=${session}`;
  const location = opened.response.headers.get('location') ?? '';

  const form = await page(`${origin}${location}`, { headers: { cookie } });
  const fields = { revision: hidden(form.text, 'revision') ?? '', csrf: hidden(form.text, 'csrf') ?? '', key: apiKey };
  check('settings form loads', form.response.status === 200 && fields.csrf.length > 0);
  const forged = await page(`${origin}${location}`, formPost(cookie, fields, {}));
  check('settings POST without Origin is refused', forged.response.status === 403, String(forged.response.status));
  const saved = await page(`${origin}${location}`, formPost(cookie, fields));
  check('settings page stores the key', saved.response.status === 200 && saved.text.includes('OpenRouter connected'));

  const status = (await rpc(token, toolCall('get_openrouter_key_status'))).payload?.result?.structuredContent;
  check(
    'key status reports the key connected',
    status?.status === 'connected' && status?.last_four === apiKey.slice(-4),
    status?.status,
  );
  check('no settings answer echoes the key', !answers.join('\n').includes(apiKey));
  const logs = compose('logs', 'app');
  check(
    'app logs hold no key, grant or session',
    logs.length > 0 && ![apiKey, grant, session].some((secret) => logs.includes(secret)),
  );
}

// Plays the fixture job's signed link as a phone would, with no key. The link is never printed.
async function playbackFlow(playbackUrl) {
  const sample = readFileSync(path.join(cwd, 'fixtures/fixture-rgb-3s.mp4'));
  const link = new URL(playbackUrl ?? '/', origin);
  check(
    'fixture job returns a playback link',
    link.origin === origin && link.pathname.startsWith('/playback/fixture/'),
  );
  const sig = link.searchParams.get('sig') ?? '';

  const played = await fetch(link);
  const body = Buffer.from(await played.arrayBuffer());
  check(
    'playback link serves the fixture MP4 without a key',
    played.status === 200 &&
      played.headers.get('content-type') === 'video/mp4' &&
      body.length === sample.length &&
      body.equals(sample),
    `${played.status}, ${body.length} of ${sample.length} bytes`,
  );
  const ranged = await fetch(link, { headers: { range: 'bytes=0-99' } });
  const head = Buffer.from(await ranged.arrayBuffer());
  check(
    'playback link serves a byte range',
    ranged.status === 206 && head.length === 100 && head.equals(sample.subarray(0, 100)),
    `${ranged.status}, ${head.length} bytes`,
  );
  // The clip keeps moov at its end, so a player reads the tail by range before it can play.
  const tailed = await fetch(link, { headers: { range: 'bytes=-1000' } });
  const tail = Buffer.from(await tailed.arrayBuffer());
  check(
    'playback link serves the last 1,000 bytes by range',
    tailed.status === 206 && tail.length === 1000 && tail.equals(sample.subarray(sample.length - 1000)),
    `${tailed.status}, ${tail.length} bytes`,
  );

  const altered = new URL(link);
  altered.searchParams.set('sig', `${sig.startsWith('A') ? 'B' : 'A'}${sig.slice(1)}`);
  const refused = await fetch(altered);
  await refused.body?.cancel();
  check('playback link with an altered signature is refused', refused.status === 404, String(refused.status));
  const logs = compose('logs', 'app');
  check('app logs hold no playback signature', sig.length > 0 && logs.length > 0 && !logs.includes(sig));
}

async function run() {
  compose('up', '--build', '--detach');
  await waitForReady();
  check('readiness after first start', true);
  check('liveness', (await fetch(`${origin}/healthz`)).ok);
  check('PostgreSQL major version', psql('show server_version').startsWith('18'), psql('show server_version'));
  check('every versioned migration recorded', migrations() === String(journal.entries.length), migrations());

  check('anonymous MCP request denied', (await rpc(null, initialize)).status === 401);
  check('anonymous admin request denied', (await fetch(`${origin}/admin/users`)).status === 401);

  const created = await admin('/users', { label: `Smoke ${requestId}` });
  check('admin creates a user', created.status === 201 && typeof created.body.token === 'string');
  const { token } = created.body;
  const userId = created.body.user.id;

  const initialized = await rpc(token, initialize);
  check('MCP initialize with x-api-key', initialized.payload?.result?.serverInfo?.name === 'media-mcp-shared');
  const listed = await rpc(token, { method: 'tools/list', params: {} });
  const tools = listed.payload?.result?.tools ?? [];
  check(
    'MCP tool discovery',
    tools.some((tool) => tool.name === 'mobile_fixture'),
  );
  // Before any restart, so the app container's logs still cover the whole flow.
  await settingsFlow(token);

  const submitted = await rpc(token, fixture({ action: 'submit', request_id: requestId, prompt: 'smoke' }));
  check('fixture job saved', submitted.payload?.result?.structuredContent?.status === 'available');
  await playbackFlow(submitted.payload?.result?.structuredContent?.playback_url);
  const lookup = async () =>
    (await rpc(token, fixture({ action: 'lookup', request_id: requestId }))).payload?.result?.structuredContent;

  compose('restart', 'postgres', 'app');
  await waitForReady();
  check('job and token survive container restart', (await lookup())?.prompt === 'smoke');

  compose('down');
  compose('up', '--detach');
  await waitForReady();
  check('job and token survive down and up', (await lookup())?.prompt === 'smoke');
  check('migrations are not reapplied', migrations() === String(journal.entries.length));

  const rotated = await admin(`/users/${userId}/rotate-token`);
  check('rotation invalidates the old token', (await rpc(token, initialize)).status === 401);
  check('rotated token works', (await rpc(rotated.body.token, initialize)).status === 200);
  await admin(`/users/${userId}/revoke`);
  check('revocation takes effect immediately', (await rpc(rotated.body.token, initialize)).status === 401);
  console.log('Compose smoke passed.');
}

try {
  await run();
} catch (error) {
  console.error(error.stderr?.toString().trim() || error.message);
  try {
    console.error(compose('logs', '--tail', '40', 'migrate', 'app'));
  } catch {}
  process.exitCode = 1;
} finally {
  if (!keep) {
    try {
      // Removes only this smoke project's containers and volume.
      compose('down', '--volumes', '--remove-orphans');
    } catch {}
  }
}
