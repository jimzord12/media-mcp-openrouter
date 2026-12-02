// Builds the Compose stack under a disposable project, then checks migration, readiness,
// the credential boundaries, the MCP handshake, and that data survives a container restart
// and a full down/up cycle. Uses fixtures only. Pass --keep to leave the stack running.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const cwd = path.resolve(import.meta.dirname, '..');
const project = 'media-mcp-smoke';
const appPort = process.env.SMOKE_APP_PORT ?? '18080';
// A throwaway admin credential and key-wrapping secret that live only for this run.
const adminToken = randomBytes(32).toString('base64url');
const origin = `http://127.0.0.1:${appPort}`;
const env = {
  ...process.env,
  APP_PORT: appPort,
  POSTGRES_PORT: process.env.SMOKE_POSTGRES_PORT ?? '54339',
  ADMIN_BEARER_TOKEN: adminToken,
  OPENROUTER_KEY_ENCRYPTION_SECRET: randomBytes(32).toString('base64'),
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

  const submitted = await rpc(token, fixture({ action: 'submit', request_id: requestId, prompt: 'smoke' }));
  check('fixture job saved', submitted.payload?.result?.structuredContent?.status === 'available');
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
