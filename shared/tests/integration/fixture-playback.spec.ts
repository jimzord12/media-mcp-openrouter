import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Client } from '@modelcontextprotocol/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { createUserService } from '../../src/users/service.ts';
import { createFixtureJobService } from '../../src/videos/fixture-jobs.ts';
import { loadFixtureVideo } from '../../src/videos/fixture-video.ts';
import { fixturePlaybackUrl } from '../../src/videos/playback-links.ts';
import { buildTestApp, type TestApp, testOrigin, testPlaybackSigner } from '../support/app.ts';
import type { CapturedLog } from '../support/log.ts';
import { connectClient } from '../support/mcp.ts';
import { createTestDatabase } from './helpers.ts';

interface FixtureResult {
  request_id: string;
  prompt: string;
  playback_url: string;
  playback_expires_at: string;
}

describe('fixture playback through the real services', () => {
  let app: TestApp;
  let log: CapturedLog;
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let sample: Buffer;
  let ana: { userId: string; client: Client };
  let ben: { userId: string; client: Client };
  // The clock the tool issues links against and the route checks them against. Tests move it.
  let clock = new Date('2026-12-06T12:00:00.000Z');
  // Every signature a test saw, so the last test can check none reached the log.
  const signatures: string[] = [];

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    sample = await readFile(path.resolve(import.meta.dirname, '../../fixtures/sample.mp4'));
    const users = createUserService(database.handle.db);
    ({ app, log } = buildTestApp({
      users,
      fixtureJobs: createFixtureJobService(database.handle.db),
      fixtureVideo: await loadFixtureVideo(),
      now: () => clock,
    }));
    const signIn = async (label: string) => {
      const { user, token } = await users.create(label);
      return { userId: user.id, client: (await connectClient(app, token, 'auto')).client };
    };
    [ana, ben] = await Promise.all([signIn('Ana'), signIn('Ben')]);
  });
  afterAll(async () => {
    await Promise.all([ana?.client.close(), ben?.client.close()]);
    await database?.drop();
  });

  async function fixture(client: Client, args: Record<string, unknown>): Promise<FixtureResult> {
    const result = await client.callTool({ name: 'mobile_fixture', arguments: args });
    expect(result.isError).toBeFalsy();
    const reply = result.structuredContent as unknown as FixtureResult;
    signatures.push(new URL(reply.playback_url).searchParams.get('sig') ?? '');
    return reply;
  }

  /** Opens a link the way a phone would: no API key, just the path and its signed query. */
  function play(link: string, headers: Record<string, string> = {}) {
    const url = new URL(link);
    expect(url.origin).toBe(testOrigin);
    return app.request(`${url.pathname}${url.search}`, { headers });
  }

  async function expectPlays(link: string) {
    const response = await play(link);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('video/mp4');
    expect(Buffer.from(await response.arrayBuffer()).equals(sample)).toBe(true);
  }

  async function expectRefused(link: string) {
    const response = await play(link);
    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).not.toBe('video/mp4');
  }

  it('plays the sample MP4 from the link a submit returns, in full and by range', async () => {
    const submitted = await fixture(ana.client, { action: 'submit', request_id: 'play_1', prompt: 'ana prompt' });
    expect(submitted).toMatchObject({ request_id: 'play_1', prompt: 'ana prompt' });
    await expectPlays(submitted.playback_url);

    const ranged = await play(submitted.playback_url, { range: 'bytes=0-99' });
    expect(ranged.status).toBe(206);
    expect(ranged.headers.get('content-range')).toBe(`bytes 0-99/${sample.byteLength}`);
    expect(Buffer.from(await ranged.arrayBuffer()).equals(sample.subarray(0, 100))).toBe(true);
  });

  it('plays the link a lookup returns', async () => {
    const looked = await fixture(ana.client, { action: 'lookup', request_id: 'play_1' });
    await expectPlays(looked.playback_url);
  });

  it("refuses a link signed for a user who has no such job, and keeps each user's link to their own job", async () => {
    const anas = await fixture(ana.client, { action: 'submit', request_id: 'play_shared', prompt: 'ana prompt' });
    // Correctly signed, but for Ben, who has no job under this request ID.
    const forBen = (now: Date) => {
      const { exp, sig } = testPlaybackSigner.issue({ requestId: 'play_shared', userId: ben.userId }, now);
      signatures.push(sig);
      return fixturePlaybackUrl({ publicOrigin: testOrigin, requestId: 'play_shared', exp, sig });
    };
    await expectRefused(forBen(clock));

    const bens = await fixture(ben.client, { action: 'submit', request_id: 'play_shared', prompt: 'ben prompt' });
    expect(bens.prompt).toBe('ben prompt');
    await expectPlays(anas.playback_url);
    await expectPlays(bens.playback_url);

    // Ana's link verifies only against Ana's own job: without it, the unexpired link stops working.
    await database.handle.pool.query('delete from fixture_jobs where user_id = $1 and request_id = $2', [
      ana.userId,
      'play_shared',
    ]);
    await expectRefused(anas.playback_url);
    await expectPlays(bens.playback_url);
  });

  it('refuses a link once its time is up, and a lookup issues a fresh one', async () => {
    const issued = await fixture(ana.client, { action: 'submit', request_id: 'play_expiry', prompt: 'ana prompt' });
    const expiresAt = new Date(issued.playback_expires_at);
    expect(expiresAt.getTime() - clock.getTime()).toBe(600_000);

    clock = new Date(expiresAt.getTime() - 1000);
    await expectPlays(issued.playback_url);
    clock = expiresAt;
    await expectRefused(issued.playback_url);

    const fresh = await fixture(ana.client, { action: 'lookup', request_id: 'play_expiry' });
    expect(new Date(fresh.playback_expires_at).getTime()).toBe(expiresAt.getTime() + 600_000);
    await expectPlays(fresh.playback_url);
  });

  it('writes no signature to the application log', () => {
    expect(signatures.length).toBeGreaterThan(0);
    expect(log.records()).toContainEqual(expect.objectContaining({ msg: 'request', path: '/playback/fixture/play_1' }));
    const text = log.text();
    expect(text).not.toContain('sig=');
    for (const sig of signatures) {
      expect(sig).not.toBe('');
      expect(text).not.toContain(sig);
    }
  });
});
