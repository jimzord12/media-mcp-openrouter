import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { callerIdentityHeaders } from '../../src/auth/middleware.ts';
import type { FixtureJob } from '../../src/db/schema.ts';
import { loadFixtureVideo } from '../../src/videos/fixture-video.ts';
import { buildTestApp, stubFixtureJobs, type TestApp, testFixtureVideo, testPlaybackSigner } from '../support/app.ts';

describe('the fixture video', () => {
  it('is a byte-for-byte copy of the repository sample', async () => {
    // The Sites Worker owns the root copy; the shared service ships its own beside its sources.
    const original = await readFile(path.resolve(import.meta.dirname, '../../../fixtures/sample.mp4'));
    const video = await loadFixtureVideo();
    expect(video.byteLength).toBe(35_785);
    expect(Buffer.from(video).equals(original)).toBe(true);
  });
});

const alice = '7f1c2a9e-4b6d-4e8f-9a0b-1c2d3e4f5a6b';
const bob = '0b9e8d7c-6f5a-4b3c-8d2e-1f0a9b8c7d6e';
// Links issued now expire at exactly 1.8e9, so a numeric spelling of `exp` can carry a valid signature.
const issuedAt = new Date(1_799_999_400 * 1000);
const size = testFixtureVideo.byteLength;

const job = (userId: string, requestId: string): FixtureJob => ({
  userId,
  requestId,
  prompt: 'synthetic prompt',
  representation: 'none',
  imageSha256: null,
  createdAt: issuedAt,
});

/** An app whose job store holds exactly `jobs`, with its clock stopped at `now`. */
function appWith(jobs: FixtureJob[], now = issuedAt) {
  return buildTestApp({
    fixtureJobs: {
      ...stubFixtureJobs,
      findByRequestId: async (requestId) => jobs.filter((stored) => stored.requestId === requestId),
    },
    now: () => now,
  });
}

/** A correctly signed link for the user's job. */
function signed(userId: string, requestId: string) {
  return { requestId, ...testPlaybackSigner.issue({ requestId, userId }, issuedAt) };
}

const urlOf = (link: { requestId: string; exp: number | string; sig: string }) =>
  `/playback/fixture/${link.requestId}?exp=${link.exp}&sig=${link.sig}`;

const bytesOf = async (response: Response) => new Uint8Array(await response.arrayBuffer());

/** The refusal is the app's ordinary 404, indistinguishable from an unknown route. */
async function expectNotFound(app: TestApp, response: Response) {
  const unknown = await app.request('/no-such-route');
  expect(response.status).toBe(404);
  expect(response.headers.get('content-type')).toBe(unknown.headers.get('content-type'));
  expect(await response.text()).toBe(await unknown.text());
  expect(response.headers.get('content-range')).toBeNull();
}

describe('fixture playback links', () => {
  it('serve the whole video to a valid link, with no API key', async () => {
    const { app } = appWith([job(alice, 'req_1')]);
    const response = await app.request(urlOf(signed(alice, 'req_1')));
    expect(response.status).toBe(200);
    expect(await bytesOf(response)).toEqual(testFixtureVideo);
  });

  it('send the playback headers with the whole video', async () => {
    const { app } = appWith([job(alice, 'req_1')]);
    const response = await app.request(urlOf(signed(alice, 'req_1')));
    expect(Object.fromEntries(response.headers)).toMatchObject({
      'content-type': 'video/mp4',
      'accept-ranges': 'bytes',
      'content-length': String(size),
      'cache-control': 'private, no-store',
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
    });
  });

  it('refuse a link at its expiry', async () => {
    const link = signed(alice, 'req_1');
    const { app } = appWith([job(alice, 'req_1')], new Date(link.exp * 1000));
    await expectNotFound(app, await app.request(urlOf(link)));
  });

  it('refuse a link whose expiry was raised', async () => {
    const { app } = appWith([job(alice, 'req_1')]);
    const link = signed(alice, 'req_1');
    await expectNotFound(app, await app.request(urlOf({ ...link, exp: link.exp + 1 })));
  });

  it('refuse a link with an altered signature', async () => {
    const { app } = appWith([job(alice, 'req_1')]);
    const link = signed(alice, 'req_1');
    const sig = link.sig.slice(0, -2) + (link.sig.at(-2) === 'A' ? 'B' : 'A') + link.sig.slice(-1);
    await expectNotFound(app, await app.request(urlOf({ ...link, sig })));
  });

  it('refuse a link without a signature', async () => {
    const { app } = appWith([job(alice, 'req_1')]);
    const link = signed(alice, 'req_1');
    await expectNotFound(app, await app.request(`/playback/fixture/req_1?exp=${link.exp}`));
  });

  it('refuse a link without an expiry', async () => {
    const { app } = appWith([job(alice, 'req_1')]);
    const link = signed(alice, 'req_1');
    await expectNotFound(app, await app.request(`/playback/fixture/req_1?sig=${link.sig}`));
  });

  it.each([
    ['an exponent', '1.8e9'],
    ['a hexadecimal prefix', '0x6B49D200'],
    ['a leading zero', '01800000000'],
    ['a plus sign', '%2B1800000000'],
    ['a leading space', '%201800000000'],
    ['a decimal point', '1800000000.0'],
  ])('refuse an expiry written with %s, even when its value is signed', async (_name, exp) => {
    const { app } = appWith([job(alice, 'req_1')]);
    const link = signed(alice, 'req_1');
    expect(link.exp).toBe(1_800_000_000);
    await expectNotFound(app, await app.request(urlOf({ ...link, exp })));
  });

  it('refuse a malformed request ID without reading the job store', async () => {
    // The default job store fails any read, which would surface as a 500.
    const { app } = buildTestApp({ now: () => issuedAt });
    await expectNotFound(app, await app.request(urlOf(signed(alice, 'bad.id'))));
  });

  it('refuse a request ID that has no job', async () => {
    const { app } = appWith([]);
    await expectNotFound(app, await app.request(urlOf(signed(alice, 'req_1'))));
  });

  it('refuse a link signed for a user who has no such job while another user does', async () => {
    const { app } = appWith([job(alice, 'req_1')]);
    await expectNotFound(app, await app.request(urlOf(signed(bob, 'req_1'))));
  });

  it("serve each user's job with the same request ID to that user's link", async () => {
    const { app } = appWith([job(alice, 'req_1'), job(bob, 'req_1')]);
    expect((await app.request(urlOf(signed(bob, 'req_1')))).status).toBe(200);
  });

  it("refuse one request's link for another request of the same user", async () => {
    const { app } = appWith([job(alice, 'req_x'), job(alice, 'req_y')]);
    const link = signed(alice, 'req_x');
    await expectNotFound(app, await app.request(urlOf({ ...link, requestId: 'req_y' })));
  });

  it('return no video to a refused request that asks for a range', async () => {
    const { app } = appWith([job(alice, 'req_1')]);
    const link = signed(alice, 'req_1');
    const response = await app.request(urlOf({ ...link, sig: 'x' }), { headers: { range: 'bytes=0-9' } });
    await expectNotFound(app, response);
  });

  it('let a job store failure become the ordinary 500', async () => {
    const { app } = buildTestApp({
      fixtureJobs: { ...stubFixtureJobs, findByRequestId: () => Promise.reject(new Error('connection terminated')) },
      now: () => issuedAt,
    });
    const response = await app.request(urlOf(signed(alice, 'req_1')));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: { code: 'internal', message: 'Media service unavailable' } });
  });

  it('keep the signature and expiry out of the log, for served and refused links', async () => {
    const { app, log } = appWith([job(alice, 'req_1')]);
    const link = signed(alice, 'req_1');
    expect((await app.request(urlOf(link))).status).toBe(200);
    expect((await app.request(urlOf({ ...link, exp: link.exp + 1 }))).status).toBe(404);
    const text = log.text();
    expect(text).toContain('"path":"/playback/fixture/req_1"');
    expect(log.records().filter((record) => record.msg === 'request')).toHaveLength(2);
    expect(text).not.toContain(link.sig);
    expect(text).not.toContain('sig=');
    expect(text).not.toContain('exp=');
    expect(text).not.toContain(String(link.exp));
  });
});

describe('fixture playback ranges', () => {
  async function requestRange(range: string) {
    const { app } = appWith([job(alice, 'req_1')]);
    return app.request(urlOf(signed(alice, 'req_1')), { headers: { range } });
  }

  it.each([
    ['a closed range', 'bytes=10-19', 10, 19],
    ['an open range', 'bytes=90-', 90, size - 1],
    ['a suffix range', 'bytes=-5', size - 5, size - 1],
    ['a last position past the end, clamped', `bytes=95-${size + 50}`, 95, size - 1],
    ['a suffix longer than the file', `bytes=-${size + 50}`, 0, size - 1],
  ])('serve %s as 206 with exactly those bytes', async (_name, range, first, last) => {
    const response = await requestRange(range);
    expect(response.status).toBe(206);
    expect(response.headers.get('content-range')).toBe(`bytes ${first}-${last}/${size}`);
    expect(response.headers.get('content-length')).toBe(String(last - first + 1));
    expect(await bytesOf(response)).toEqual(testFixtureVideo.slice(first, last + 1));
  });

  it('send the playback headers with a partial response', async () => {
    const response = await requestRange('bytes=0-1');
    expect(Object.fromEntries(response.headers)).toMatchObject({
      'content-type': 'video/mp4',
      'accept-ranges': 'bytes',
      'cache-control': 'private, no-store',
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
    });
  });

  it.each([
    ['a first position at the end', `bytes=${size}-`],
    ['a first position past the end', `bytes=${size + 10}-${size + 20}`],
    ['an empty suffix', 'bytes=-0'],
  ])('answer %s with 416 and no video', async (_name, range) => {
    const response = await requestRange(range);
    expect(response.status).toBe(416);
    expect(response.headers.get('content-range')).toBe(`bytes */${size}`);
    expect((await bytesOf(response)).byteLength).toBe(0);
  });

  it.each([
    ['a reversed range', 'bytes=5-2'],
    ['a non-numeric range', 'bytes=abc'],
    ['another unit', 'items=0-1'],
    ['several ranges', 'bytes=0-1,5-6'],
    ['a bare dash', 'bytes=-'],
  ])('ignore %s and serve the whole video', async (_name, range) => {
    const response = await requestRange(range);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-range')).toBeNull();
    expect(await bytesOf(response)).toEqual(testFixtureVideo);
  });
});

describe('fixture playback edge ranges', () => {
  async function requestRange(range: string) {
    const { app } = appWith([job(alice, 'req_1')]);
    return app.request(urlOf(signed(alice, 'req_1')), { headers: { range } });
  }
  const huge = '9'.repeat(30);

  it.each([
    ['a single byte', 'bytes=5-5', 5, 5],
    ['a unit in another case', 'BYTES=0-1', 0, 1],
    ['an enormous last position, clamped', `bytes=3-${huge}`, 3, size - 1],
    ['an enormous suffix', `bytes=-${huge}`, 0, size - 1],
  ])('serve %s as 206 with exactly those bytes', async (_name, range, first, last) => {
    const response = await requestRange(range);
    expect(response.status).toBe(206);
    expect(response.headers.get('content-range')).toBe(`bytes ${first}-${last}/${size}`);
    expect(await bytesOf(response)).toEqual(testFixtureVideo.slice(first, last + 1));
  });

  it('answer an enormous first position with 416', async () => {
    const response = await requestRange(`bytes=${huge}-`);
    expect(response.status).toBe(416);
    expect(response.headers.get('content-range')).toBe(`bytes */${size}`);
  });
});

describe('fixture playback refusals of odd requests', () => {
  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('refuse %s on a valid link with the ordinary 404', async (method) => {
    const { app } = appWith([job(alice, 'req_1')]);
    await expectNotFound(app, await app.request(urlOf(signed(alice, 'req_1')), { method }));
  });

  it.each([
    [
      'a trailing slash',
      (link: { exp: number; sig: string }) => `/playback/fixture/req_1/?exp=${link.exp}&sig=${link.sig}`,
    ],
    ['no request ID', (link: { exp: number; sig: string }) => `/playback/fixture/?exp=${link.exp}&sig=${link.sig}`],
    [
      'an extra path segment',
      (link: { exp: number; sig: string }) => `/playback/fixture/req_1/x?exp=${link.exp}&sig=${link.sig}`,
    ],
  ])('refuse a valid link with %s', async (_name, url) => {
    const { app } = appWith([job(alice, 'req_1')]);
    await expectNotFound(app, await app.request(url(signed(alice, 'req_1'))));
  });

  it.each([
    ['an encoded slash', 'req%2F1'],
    ['an encoded newline', 'req%0A1'],
    ['an encoded space', 'req%201'],
    ['encoded dots', '%2E%2E'],
    ['81 characters', 'r'.repeat(81)],
  ])('refuse a request ID with %s without reading the job store', async (_name, requestId) => {
    // The default job store fails any read, which would surface as a 500.
    const { app } = buildTestApp({ now: () => issuedAt });
    const link = signed(alice, 'req_1');
    await expectNotFound(app, await app.request(urlOf({ ...link, requestId })));
  });

  it.each([
    ['an enormous signature', (link: { exp: number; sig: string }) => ({ ...link, sig: 'A'.repeat(100_000) })],
    ['an expiry past the safe integers', (link: { exp: number; sig: string }) => ({ ...link, exp: '9'.repeat(16) })],
    ['an enormous expiry', (link: { exp: number; sig: string }) => ({ ...link, exp: '9'.repeat(400) })],
  ])('refuse %s with the ordinary 404', async (_name, alter) => {
    const { app } = appWith([job(alice, 'req_1')]);
    await expectNotFound(app, await app.request(urlOf({ requestId: 'req_1', ...alter(signed(alice, 'req_1')) })));
  });

  it('refuse an expired link however a later expiry is added beside it', async () => {
    const link = signed(alice, 'req_1');
    const { app } = appWith([job(alice, 'req_1')], new Date(link.exp * 1000 + 1000));
    const later = link.exp + 3600;
    for (const query of [
      `exp=${link.exp}&sig=${link.sig}&exp=${later}`,
      `exp=${later}&exp=${link.exp}&sig=${link.sig}`,
    ]) {
      await expectNotFound(app, await app.request(`/playback/fixture/req_1?${query}`));
    }
  });

  it.each(callerIdentityHeaders)('refuse a valid link that carries a caller-asserted %s header', async (header) => {
    const { app } = appWith([job(alice, 'req_1')]);
    const response = await app.request(urlOf(signed(alice, 'req_1')), { headers: { [header]: alice } });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: 'identity_header_rejected' } });
  });
});

describe('fixture playback logs and error replies', () => {
  it('keep the signature out of the log and the reply when the job store fails', async () => {
    const { app, log } = buildTestApp({
      fixtureJobs: { ...stubFixtureJobs, findByRequestId: () => Promise.reject(new Error('connection terminated')) },
      now: () => issuedAt,
    });
    const link = signed(alice, 'req_1');
    const response = await app.request(urlOf(link));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain(link.sig);
    expect(log.records()).toContainEqual(expect.objectContaining({ msg: 'request failed' }));
    expect(log.text()).not.toContain(link.sig);
    expect(log.text()).not.toContain('sig=');
  });

  it('keep the signature out of the log and the reply when a request is refused by an error', async () => {
    const { app, log } = appWith([job(alice, 'req_1')]);
    const link = signed(alice, 'req_1');
    const response = await app.request(urlOf(link), { headers: { 'x-user-id': alice } });
    expect(response.status).toBe(400);
    expect(await response.text()).not.toContain(link.sig);
    expect(log.records()).toContainEqual(expect.objectContaining({ msg: 'request refused' }));
    expect(log.text()).not.toContain(link.sig);
    expect(log.text()).not.toContain('sig=');
  });
});

describe('fixture playback HEAD requests', () => {
  it('answer like GET, including the length, with no body', async () => {
    const { app } = appWith([job(alice, 'req_1')]);
    const url = urlOf(signed(alice, 'req_1'));
    const get = await app.request(url);
    const head = await app.request(url, { method: 'HEAD' });
    expect(head.status).toBe(200);
    const withoutRequestId = (response: Response) =>
      Object.fromEntries([...response.headers].filter(([name]) => name !== 'x-request-id'));
    expect(withoutRequestId(head)).toEqual(withoutRequestId(get));
    expect(head.headers.get('content-length')).toBe(String(size));
    expect((await bytesOf(head)).byteLength).toBe(0);
  });

  it('answer a ranged HEAD with the partial headers and no body', async () => {
    const { app } = appWith([job(alice, 'req_1')]);
    const head = await app.request(urlOf(signed(alice, 'req_1')), {
      method: 'HEAD',
      headers: { range: 'bytes=10-19' },
    });
    expect(head.status).toBe(206);
    expect(head.headers.get('content-range')).toBe(`bytes 10-19/${size}`);
    expect(head.headers.get('content-length')).toBe('10');
    expect((await bytesOf(head)).byteLength).toBe(0);
  });

  it('refuse a bad link with the ordinary 404 status and no body', async () => {
    const { app } = appWith([job(alice, 'req_1')]);
    const link = signed(bob, 'req_1');
    const head = await app.request(urlOf(link), { method: 'HEAD' });
    expect(head.status).toBe(404);
    expect((await bytesOf(head)).byteLength).toBe(0);
  });
});
