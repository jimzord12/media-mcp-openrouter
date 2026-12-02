import type { AddressInfo } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { serve } from '@hono/node-server';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app.ts';
import type { FixtureJob } from '../../src/db/schema.ts';
import { createLogger } from '../../src/logger.ts';
import { closeHttpServer, shutdownSequence } from '../../src/shutdown.ts';
import { issueToken } from '../../src/users/tokens.ts';
import type { FixtureJobService } from '../../src/videos/fixture-jobs.ts';

const userToken = issueToken().token;
const principal = { userId: '6f1c2f0e-9a53-4b0b-8d0e-0c7a5b1e2d3f', label: 'Synthetic user' };
const unused = () => Promise.reject(new Error('not used in this test'));
const job: FixtureJob = {
  userId: principal.userId,
  requestId: 'rid_1',
  prompt: 'slow prompt',
  representation: 'none',
  imageSha256: null,
  createdAt: new Date('2026-12-02T00:00:00Z'),
};

/** The real app on a real port, with a client speaking the 2026 revision, whose exchanges the handler ends on close. */
async function startService(submit: FixtureJobService['submit']) {
  const app = createApp({
    config: { mediaProvider: 'fake', adminBearerToken: 'A'.repeat(43) },
    logger: createLogger({ logLevel: 'silent', nodeEnv: 'test' }),
    checkReadiness: async () => ({ ready: true }),
    users: {
      create: unused,
      list: unused,
      rotateToken: unused,
      revoke: unused,
      authenticate: async (token) => (token === userToken ? principal : null),
    },
    fixtureJobs: { submit, lookup: unused },
  });
  const server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 0 });
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const client = new Client({ name: 'synthetic-client', version: '0.0.0' }, { versionNegotiation: { mode: 'auto' } });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`), {
      requestInit: { headers: { 'x-api-key': userToken } },
    }),
  );
  const cleanup = async () => {
    await client.close().catch(() => {});
    await app.closeMcp().catch(() => {});
    if ('closeAllConnections' in server) server.closeAllConnections();
    if (server.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
  };
  return { app, server, client, cleanup };
}

describe('shutdownSequence against the real server', () => {
  it('lets an in-flight tool call finish and return its result', async () => {
    let markReached = () => {};
    const reached = new Promise<void>((resolve) => {
      markReached = resolve;
    });
    const { app, server, client, cleanup } = await startService(async () => {
      markReached();
      return delay(400, job);
    });
    try {
      const steps: string[] = [];
      const call = client.callTool({
        name: 'mobile_fixture',
        arguments: { action: 'submit', request_id: 'rid_1', prompt: 'slow prompt' },
      });
      // Shutdown starts only once the call is inside its handler.
      await reached;
      const stopped = shutdownSequence({
        stopAccepting: () => closeHttpServer(server),
        closeMcp: async () => {
          steps.push('mcp');
          await app.closeMcp();
        },
        closeDatabase: async () => {
          steps.push('database');
        },
        graceMs: 3000,
      });

      const result = await call;
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent).toMatchObject({ request_id: 'rid_1', prompt: 'slow prompt' });
      // The client's keep-alive connection is idle now. It must not hold shutdown until the grace period ends.
      const answered = performance.now();
      await stopped;
      expect(performance.now() - answered).toBeLessThan(1500);
      expect(steps).toEqual(['mcp', 'database']);
    } finally {
      await cleanup();
    }
  });

  it('ends an open listen stream after the grace period, so the server can finish closing', async () => {
    const { app, server, client, cleanup } = await startService(unused);
    try {
      const subscription = await client.listen({ toolsListChanged: true });
      const started = performance.now();
      await shutdownSequence({
        stopAccepting: () => closeHttpServer(server),
        closeMcp: () => app.closeMcp(),
        closeDatabase: async () => {},
        graceMs: 200,
      });
      expect(performance.now() - started).toBeGreaterThanOrEqual(190);
      expect(await subscription.closed).toBe('graceful');
    } finally {
      await cleanup();
    }
  });
});

describe('shutdownSequence order', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('waits for the server to finish closing before it closes the database', async () => {
    const steps: string[] = [];
    let endStreams = () => {};
    // An open stream: the HTTP server cannot finish closing until the MCP handler has ended it.
    const streamsEnded = new Promise<void>((resolve) => {
      endStreams = resolve;
    });
    const started = performance.now();
    await shutdownSequence({
      stopAccepting: async () => {
        steps.push('stop accepting');
        await streamsEnded;
        // The last response still takes a moment to drain after its stream is ended.
        await delay(30);
        steps.push('server closed');
      },
      closeMcp: async () => {
        steps.push('mcp');
        endStreams();
      },
      closeDatabase: async () => {
        steps.push('database');
      },
      graceMs: 50,
    });
    expect(steps).toEqual(['stop accepting', 'mcp', 'server closed', 'database']);
    expect(performance.now() - started).toBeGreaterThanOrEqual(45);
  });

  it('sweeps idle connections until the server has closed, then stops sweeping', async () => {
    vi.useFakeTimers();
    let sweeps = 0;
    let finishClosing = () => {};
    const closed = closeHttpServer({
      close: (done) => {
        finishClosing = done;
      },
      closeIdleConnections: () => {
        sweeps += 1;
      },
    });
    await vi.advanceTimersByTimeAsync(250);
    expect(sweeps).toBe(2);
    finishClosing();
    await closed;
    // A sweep left running would keep the process alive after shutdown.
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not wait for the grace period when the server closes at once, and leaves no timer behind', async () => {
    vi.useFakeTimers();
    let finished = false;
    const stopped = shutdownSequence({
      stopAccepting: async () => {},
      closeMcp: async () => {},
      closeDatabase: async () => {},
      graceMs: 5000,
    }).then(() => {
      finished = true;
    });
    // No time passes: only the already-resolved steps run.
    await vi.advanceTimersByTimeAsync(0);
    expect(finished).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    await stopped;
  });
});
