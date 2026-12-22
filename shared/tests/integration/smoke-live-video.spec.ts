import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { runMigrations } from '../../src/db/client.ts';
import { hiddenField, settingsCookie } from '../support/settings.ts';
import {
  type CallTarget,
  countingServer,
  createSmokeBench,
  expectAllPass,
  expectChecksFail,
  type FailureReason,
  listen,
  marker,
  maskedPathsByCheck,
  maskedValues,
  mcpMethod,
  onCall,
  onReply,
  onRoute,
  type RecordedRun,
  rewriteMessages,
  type SmokeBench,
  type SmokeEnv,
  type SmokeService,
  type Stub,
  s3Double,
  smokePrompt,
  stubJson,
} from '../support/smoke.ts';
import { createTestCertificates } from '../support/tls.ts';
import { createTestDatabase } from './helpers.ts';

// Checks 12 to 17 of the live smoke script (TASK-67.5): the fake provider, the stored fake key, and one fake video
// job from its options to the slot it frees. Run as smoke-live.spec.ts runs checks 1 to 11, on a database of its own.

/** Check 12's own call: check 6 made the first. */
const check12: CallTarget = { tool: 'get_service_info', nth: 2 };
/** Check 13's status calls: check 8 made the first. */
const check13Status: CallTarget = { tool: 'get_openrouter_key_status', nth: 2 };
const check13LastStatus: CallTarget = { tool: 'get_openrouter_key_status', nth: 3 };
const price: CallTarget = { tool: 'generate_video', idEnds: '-price' };
const frame: CallTarget = { tool: 'generate_video', idEnds: '-frame' };
const capacity: CallTarget = { tool: 'generate_video', idEnds: '-capacity' };
const retry: CallTarget = { tool: 'generate_video', idEnds: '-frame', nth: 2 };
const after: CallTarget = { tool: 'generate_video', idEnds: '-after' };

const dependentOn15 = { 16: 'dependency', 17: 'dependency' } as const;
const dependentOn12 = { 13: 'dependency', 14: 'dependency', 15: 'dependency', ...dependentOn15 } as const;
/** What follows from a check 13 that stored no key: check 15 is refused for want of one. */
const withoutKey = { 15: 'reply', ...dependentOn15 } as const;

const atCapacity = 'At capacity: your limit of active video jobs (1) is reached. Nothing was reserved.';

/** A stub that answers one tool call with `result`, in the shape of the app's own answer. */
const withResult = (target: CallTarget, result: Record<string, unknown>): Stub =>
  onCall(target, async (request, app) =>
    rewriteMessages(await app(request), (message) => {
      message.result = result;
    }),
  );
const toolError = (text: string) => ({ isError: true, content: [{ type: 'text', text }] });

/** A stub that replaces `from` with `to` in the link `set_openrouter_key` gives. */
const settingsLinkWith = (from: string | RegExp, to: string): Stub =>
  onReply({ tool: 'set_openrouter_key' }, (payload) => ({
    ...payload,
    settings_url: String(payload.settings_url).replace(from, to),
  }));

/** The app's answer with its headers and its body changed. */
async function changed(
  response: Response,
  { headers: editHeaders, body: editBody }: { headers?: (headers: Headers) => void; body?: (body: string) => string },
): Promise<Response> {
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.set('x-smoke-marker', marker);
  editHeaders?.(headers);
  const body = await response.text();
  return new Response(editBody ? editBody(body) : body, { status: response.status, headers });
}

/** The requests of checks 12 to 17, in order. */
function newRequests(run: RecordedRun) {
  const calls = run.requests.filter(({ label }) => label === 'get_service_info');
  const check12Request = calls[1];
  return check12Request ? run.requests.slice(run.requests.indexOf(check12Request)) : [];
}
const newLabels = (run: RecordedRun) => newRequests(run).map(({ label }) => label);
const generateCalls = (run: RecordedRun) => run.requests.filter(({ label }) => label === 'generate_video');
/** The part of each generate_video request ID that names its request. */
const generateSuffixes = (run: RecordedRun) =>
  generateCalls(run).map(({ args }) => /-[a-z]+$/.exec(String(args?.request_id))?.[0]);

const storingKey = [
  'get_openrouter_key_status',
  'set_openrouter_key',
  'GET /settings/open',
  'POST /settings/open',
  'GET /settings',
  'POST /settings',
  'get_openrouter_key_status',
];
const uploadThenGenerate = ['create_upload_link', 'GET /uploads/open', 'POST /uploads/open', 'generate_video'];

describe('the live smoke script, checks 12 to 17', () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let bench: SmokeBench;
  let service: SmokeService;
  let env: SmokeBench['env'];
  let run: SmokeBench['run'];

  beforeAll(async () => {
    database = await createTestDatabase();
    await runMigrations(database.handle.db);
    bench = await createSmokeBench(database.handle);
    ({ service, env, run } = bench);
  });

  afterEach(() => {
    service?.serveApp();
  });

  afterAll(async () => {
    await bench?.close();
    await database?.drop();
  });

  /** A fast run's values without the clock skip: check 17 then waits its real 6 seconds. */
  function onRealClock(overrides: Partial<SmokeEnv> = {}): SmokeEnv {
    const values = env(overrides);
    delete values.SMOKE_TEST_CLOCK_SKIP_MS;
    return values;
  }

  describe('a passing run', () => {
    // The longest values the script takes, so the longest request IDs too.
    const runId = '12345678901234567890';
    const lastAttempt = '9999999999';

    describe('with no key stored, on the real clock', () => {
      let result: RecordedRun;

      beforeAll(async () => {
        await bench.clearKey();
        result = await run(onRealClock({ SMOKE_RUN_ID: runId }));
      });

      it('passes all seventeen checks, with exit 0 and an empty stderr', () => {
        expectAllPass(result);
      });

      it('makes the new checks’ requests in order, and at most 36 in all', () => {
        expect(newLabels(result)).toEqual([
          'get_service_info',
          ...storingKey,
          'generate_video',
          ...uploadThenGenerate,
          'generate_video',
          'generate_video',
          'generate_video',
        ]);
        expect(result.requests.length).toBeLessThanOrEqual(36);
      });

      it('stores a fresh fake key through the settings link and page, without the MCP token', () => {
        const [status, set, open, redeem, page, post, statusAgain] = newRequests(result).slice(1, 8);
        expect([status?.args, set?.args, statusAgain?.args]).toEqual([{}, {}, {}]);

        // Check 13's second masked link is the one `set_openrouter_key` gave; it is opened exactly as received.
        const settingsLinks = maskedValues(result).filter((link) => new URL(link).pathname === '/settings/open');
        const link = new URL(settingsLinks[2] ?? 'http://no.link.test');
        expect(open?.path).toBe(link.pathname + link.search);
        expect(redeem?.form).toEqual({ grant: link.searchParams.get('grant'), action: 'set' });

        expect([page?.path, post?.path]).toEqual(['/settings?action=set', '/settings?action=set']);
        const session = new RegExp(`^${settingsCookie}=mmss_[A-Za-z0-9_-]{43}$`);
        expect(page?.headers.get('cookie')).toMatch(session);
        expect(post?.headers.get('cookie')).toBe(page?.headers.get('cookie'));
        expect(post?.form).toEqual({
          revision: expect.stringMatching(/^[A-Za-z0-9_-]{1,128}$/),
          csrf: expect.stringMatching(/^[A-Za-z0-9_-]{43}$/),
          key: expect.stringMatching(/^sk-or-v1-[A-Za-z0-9]{16}$/),
        });

        for (const form of [redeem, post]) {
          expect(form?.headers.get('origin')).toBe(service.origin);
          expect(form?.headers.get('content-type')).toBe('application/x-www-form-urlencoded');
        }
        for (const request of [open, redeem, page, post]) {
          expect(JSON.stringify([...(request?.headers ?? [])])).not.toContain(bench.token);
        }
      });

      it('sends five generate_video calls, with the run’s own request IDs and no images but check 15’s', () => {
        const id = (suffix: string) => `smoke-video-${runId}-1-${suffix}`;
        const settings = { prompt: smokePrompt, duration: 3, resolution: '480p' };
        const withFrame = {
          ...settings,
          request_id: id('frame'),
          model: 'fixture/frame-video',
          images: [expect.stringMatching(/^mmup_/)],
        };
        const calls = generateCalls(result).map(({ args }) => args);
        expect(calls).toEqual([
          { request_id: id('price'), prompt: smokePrompt, resolution: '480p' },
          withFrame,
          { ...settings, request_id: id('capacity') },
          withFrame,
          { ...settings, request_id: id('after') },
        ]);
        expect(calls[3]).toEqual(calls[1]);
      });

      it('uploads check 15’s image as a first frame', () => {
        const uploads = result.requests.filter(({ label }) => label === 'POST /uploads/open');
        expect(uploads.map(({ headers }) => headers.get('x-upload-role'))).toEqual(['reference', 'first_frame']);
      });

      it('sends check 17’s request 6 seconds after check 15’s acceptance', () => {
        const calls = generateCalls(result);
        const accepted = calls[1]?.answeredAt ?? Number.NaN;
        expect((calls[4]?.arrivedAt ?? Number.NaN) - accepted).toBeGreaterThanOrEqual(5_900);
      });

      it('masks eight links, each before the line of the check that received it', () => {
        expect(maskedPathsByCheck(result)).toEqual({
          8: ['/settings/open'],
          9: ['/uploads/open'],
          10: ['/playback/fixture/smoke-persist-v1_0_0'],
          11: [`/playback/fixture/smoke-run-${runId}`],
          13: ['/settings/open', '/settings/open', '/settings/open'],
          15: ['/uploads/open'],
        });
      });
    });

    it('passes again as a re-run: the same run ID, another attempt, and only a status call for the key', async () => {
      await bench.storeKey();
      const result = await run(
        env({ SMOKE_RUN_ID: runId, SMOKE_RUN_ATTEMPT: lastAttempt, SMOKE_TEST_CLOCK_SKIP_MS: '3000,6000' }),
      );
      expectAllPass(result);
      expect(newLabels(result).slice(0, 3)).toEqual([
        'get_service_info',
        'get_openrouter_key_status',
        'generate_video',
      ]);
      expect(generateCalls(result).map(({ args }) => args?.request_id)).toEqual(
        ['price', 'frame', 'capacity', 'frame', 'after'].map(
          (suffix) => `smoke-video-${runId}-${lastAttempt}-${suffix}`,
        ),
      );
    });

    it('passes when check 16’s retry finds the job completed', async () => {
      await bench.storeKey();
      service.serveStub(onReply(retry, (payload) => ({ ...payload, status: 'completed' })));
      expectAllPass(await run(env()));
    });
  });

  // Read as 4001 or 6000, either half would show: check 16 would send nothing, or check 17 would not wait. The run
  // is stopped a second after check 16, so that no case but one waits the 6 seconds.
  it.each(['4001,6000ms', '004001,006000'])('ignores the clock skip %s, which has not its form', async (value) => {
    await bench.storeKey();
    const stop = new AbortController();
    service.serveStub(
      onCall(retry, async (request, app) => {
        setTimeout(() => stop.abort(), 1_000);
        return app(request);
      }),
    );
    const result = await run(env({ SMOKE_TEST_CLOCK_SKIP_MS: value }), [], stop.signal);
    expect(generateSuffixes(result)).toEqual(['-price', '-frame', '-capacity', '-frame']);
    expect(result.stderr).toBe('');
  });

  // Counted, it would have check 16 send nothing. The run is stopped at check 16's first request.
  it('ignores the clock skip on an HTTPS origin, as a live one is, even with the loopback setting', async () => {
    await bench.storeKey();
    const { caPem, loopback } = createTestCertificates();
    const folder = await mkdtemp(path.join(tmpdir(), 'smoke-live-ca-'));
    const listener = await listen(undefined, loopback);
    try {
      const caFile = path.join(folder, 'ca.pem');
      await writeFile(caFile, caPem);
      const secure = await bench.startService({ publicOrigin: listener.origin });
      const stop = new AbortController();
      const asked: string[] = [];
      listener.setHandler(async (request) => {
        const { tool, args } = await mcpMethod(request);
        if (tool === 'generate_video') asked.push(String(args?.request_id).replace(/^.*-/, '-'));
        if (asked.at(-1) === '-capacity') stop.abort();
        return secure.app.fetch(request);
      });
      const values = {
        ...env({ SMOKE_ORIGIN: listener.origin, SMOKE_TEST_CLOCK_SKIP_MS: '4001,0' }),
        NODE_EXTRA_CA_CERTS: caFile,
      };

      const result = await bench.runUnchecked(values, stop.signal);

      expect(asked.slice(0, 3)).toEqual(['-price', '-frame', '-capacity']);
      expect(result.stderr).toBe('');
    } finally {
      await listener.close();
      await rm(folder, { recursive: true, force: true });
    }
  });

  describe('check 12 failing', () => {
    it('on another provider, fails checks 13 to 17 too, which send nothing and wait for nothing', async () => {
      await bench.storeKey();
      service.serveStub(onReply(check12, (payload) => ({ ...payload, provider_mode: 'openrouter' })));
      const result = await run(onRealClock());
      expectChecksFail(result, { 12: 'value', ...dependentOn12 });
      expect(newLabels(result)).toEqual(['get_service_info']);
      expect(result.endedAt - (result.requests.at(-1)?.answeredAt ?? 0)).toBeLessThan(4_000);
    });

    it('without a provider_mode, fails with value', async () => {
      await bench.storeKey();
      service.serveStub(onReply(check12, ({ provider_mode: _removed, ...rest }) => rest));
      expectChecksFail(await run(env()), { 12: 'value', ...dependentOn12 });
    });
  });

  describe('check 13 failing, with no key stored', () => {
    beforeEach(() => bench.clearKey());

    it('when the key is not kept, fails alone', async () => {
      service.serveStub(onReply(check13LastStatus, (payload) => ({ ...payload, configured: false })));
      const result = await run(env());
      expectChecksFail(result, { 13: 'value' });
      expect(newLabels(result).slice(1, 8)).toEqual(storingKey);
    });

    it('on a settings link off the origin, fails with link and sends nothing there', async () => {
      const elsewhere = await countingServer();
      try {
        service.serveStub(settingsLinkWith(service.origin, elsewhere.origin));
        const result = await run(env());
        expectChecksFail(result, { 13: 'link', ...withoutKey });
        expect(elsewhere.count()).toBe(0);
        expect(newLabels(result).filter((label) => label.includes('/settings'))).toEqual([]);
      } finally {
        await elsewhere.close();
      }
    });

    it.each(['csrf', 'revision'])(
      'on a settings page without its %s field, fails with reply and posts no key',
      async (name) => {
        const field = new RegExp(`<input type="hidden" name="${name}"[^>]*>`);
        let removed: string | undefined;
        service.serveStub(
          onRoute('GET', '/settings', async (request, app) =>
            changed(await app(request), {
              body: (body) => {
                removed = hiddenField(body, name);
                return body.replace(field, '');
              },
            }),
          ),
        );
        const result = await run(env());
        expectChecksFail(result, { 13: 'reply', ...withoutKey });
        expect(removed).toBeTruthy();
        expect(newLabels(result)).not.toContain('POST /settings');
      },
    );

    it('when the key is refused, fails with status', async () => {
      service.serveStub(onRoute('POST', '/settings', () => stubJson(409, { error: 'refused' })));
      expectChecksFail(await run(env()), { 13: 'status', ...withoutKey });
    });

    const wrongReplies: [string, FailureReason, Stub][] = [
      [
        'a status that does not say whether a key is stored',
        'value',
        onReply(check13Status, (payload) => ({ ...payload, configured: 'no' })),
      ],
      [
        'set_openrouter_key asking for no action',
        'value',
        onReply({ tool: 'set_openrouter_key' }, (payload) => ({ ...payload, status: 'already_configured' })),
      ],
      // A path of another kind of link, which the masked-link rule admits.
      ['a settings link with another path', 'link', settingsLinkWith('/settings/open?', '/playback/fixture/other?')],
      ['a settings link for another action', 'link', settingsLinkWith('action=set', 'action=replace')],
      ['a settings link with a malformed grant', 'link', settingsLinkWith(/grant=[^&]+/, 'grant=a.b')],
      [
        'a redirect to another place',
        'value',
        onRoute('POST', '/settings/open', async (request, app) =>
          changed(await app(request), { headers: (headers) => headers.set('location', '/settings') }),
        ),
      ],
      [
        'no session cookie',
        'reply',
        onRoute('POST', '/settings/open', async (request, app) =>
          changed(await app(request), { headers: (headers) => headers.delete('set-cookie') }),
        ),
      ],
    ];
    it.each(wrongReplies)('on %s, fails with %s and stores no key', async (_name, reason, stub) => {
      service.serveStub(stub);
      const result = await run(env());
      expectChecksFail(result, { 13: reason, ...withoutKey });
      expect(newLabels(result)).not.toContain('POST /settings');
    });
  });

  describe('checks 13 to 17 failing, with a key stored', () => {
    beforeEach(() => bench.storeKey());

    it.each<[number, CallTarget, string, Record<number, FailureReason>]>([
      [13, check13Status, 'settings_url', { 13: 'link' }],
      [15, { tool: 'create_upload_link', nth: 2 }, 'upload_url', { 15: 'link', ...dependentOn15 }],
    ])('check %i, on a link holding a space: neither masked nor printed', async (n, target, field, reasons) => {
      service.serveStub(
        onReply(target, (payload) => ({ ...payload, [field]: `${String(payload[field])} smoke-injected` })),
      );
      const result = await run(env(), ['smoke-injected']);
      expectChecksFail(result, reasons);
      expect(maskedPathsByCheck(result)[n]).toBeUndefined();
    });

    // One wrong field each. The reply is otherwise the service's own.
    it.each<[number, string, CallTarget, Record<string, unknown>]>([
      [14, 'no options', price, { status: 'submitted' }],
      [14, 'silence about the reservation', price, { meaning: 'Choose a duration.' }],
      [14, 'another request ID', price, { request_id: 'smoke-other' }],
      [14, 'the resolution missing too', price, { missing: ['duration', 'resolution'] }],
      [14, 'no duration of 3 seconds', price, { durations: [5] }],
      [14, 'no resolution of 480p', price, { resolutions: ['720p'] }],
      [15, 'another request ID', frame, { request_id: 'smoke-other' }],
      [15, 'another provider', frame, { provider: 'openrouter' }],
      [15, 'another model', frame, { model: 'fixture/first-frame-video' }],
      [15, 'another mode', frame, { settings: { mode: 'text', duration: 3, resolution: '480p', audio: false } }],
      [16, 'a retry that is another job', retry, { created_at: '2020-01-01T00:00:00.000Z' }],
      [16, 'a retry with another request ID', retry, { request_id: 'smoke-other' }],
      [16, 'a retry that was rejected', retry, { status: 'rejected' }],
      [17, 'another request ID', after, { request_id: 'smoke-other' }],
      [17, 'another provider', after, { provider: 'openrouter' }],
      [17, 'a rejected job', after, { status: 'rejected' }],
    ])('check %i, on %s: value', async (n, _name, target, wrong) => {
      service.serveStub(onReply(target, (payload) => ({ ...payload, ...wrong })));
      expectChecksFail(await run(env()), { [n]: 'value', ...(n === 15 ? dependentOn15 : {}) });
    });

    it('check 15, on an image that cannot be read back: value, and nothing is sent after it', async () => {
      const unreadable = await bench.startService({
        uploadObjects: { ...s3Double(), read: () => Promise.reject(new Error('synthetic storage fault')) },
      });
      const result = await run(env({ SMOKE_ORIGIN: unreadable.origin }));
      expectChecksFail(result, { 15: 'value', ...dependentOn15 });
      expect(newLabels(result).slice(-4)).toEqual(uploadThenGenerate);
      expect(generateSuffixes(result)).toEqual(['-price', '-frame']);
    });

    it('check 16, more than 4 seconds after the acceptance: value, with neither of its requests sent', async () => {
      const result = await run(env({ SMOKE_TEST_CLOCK_SKIP_MS: '4001,6000' }));
      expectChecksFail(result, { 16: 'value' });
      expect(generateSuffixes(result)).toEqual(['-price', '-frame', '-after']);
    });

    const accepted = { status: 'submitted', provider: 'fake', model: 'fixture/text-video' };
    it.each<[string, FailureReason, Record<string, unknown>]>([
      [
        'no limit',
        'value',
        { content: [{ type: 'text', text: JSON.stringify(accepted) }], structuredContent: accepted },
      ],
      [
        'a refusal for another reason',
        'value',
        toolError("At capacity: the service's limit of active video jobs (5) is reached. Nothing was reserved."),
      ],
      ['a refusal without a text', 'reply', { isError: true, content: [] }],
    ])('check 16, on %s: %s, and no retry', async (_name, reason, answer) => {
      service.serveStub(withResult(capacity, answer));
      const result = await run(env());
      expectChecksFail(result, { 16: reason });
      expect(generateSuffixes(result)).toEqual(['-price', '-frame', '-capacity', '-after']);
    });

    it('check 17, on a slot that is still held: reply', async () => {
      service.serveStub(withResult(after, toolError(atCapacity)));
      expectChecksFail(await run(env()), { 17: 'reply' });
    });
  });
});
