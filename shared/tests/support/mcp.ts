import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { type TestApp, testOrigin } from './app.ts';

/**
 * How the client opens the session: `legacy` sends the 2025-era `initialize`,
 * and `auto` negotiates the 2026 revision through `server/discover`.
 */
export type ConnectMode = 'legacy' | 'auto';

/** The raw JSON-RPC `initialize` body of a 2025-era client. */
export const initializeRequest = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'raw', version: '0' } },
};

/**
 * A real SDK client signed in with `token`. Given the app, its HTTP calls go straight into the app's fetch.
 * Given a URL, they go over the network to a running server. `methods` lists the JSON-RPC methods it posted.
 */
export async function connectClient(
  target: Pick<TestApp, 'fetch'> | URL,
  token: string,
  mode: ConnectMode,
  headers: Record<string, string> = {},
) {
  const methods: string[] = [];
  const url = target instanceof URL ? target : new URL('/mcp', testOrigin);
  const transport = new StreamableHTTPClientTransport(url, {
    requestInit: { headers: { 'x-api-key': token, ...headers } },
    fetch: async (input, init) => {
      const request = new Request(input, init);
      if (request.method === 'POST') {
        const body: unknown = await request.clone().json();
        if (body && typeof body === 'object' && 'method' in body) methods.push(String(body.method));
      }
      return target instanceof URL ? fetch(request) : target.fetch(request);
    },
  });
  const client = new Client({ name: 'synthetic-client', version: '0.0.0' }, { versionNegotiation: { mode } });
  await client.connect(transport);
  return { client, methods };
}

/** Posts a JSON body, by default `initializeRequest`, to the app's /mcp route. */
export function postMcp(app: TestApp, headers: Record<string, string>, body: unknown = initializeRequest) {
  return app.request('/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}
