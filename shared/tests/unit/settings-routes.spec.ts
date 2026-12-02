import { describe, expect, it } from 'vitest';
import type { SettingsAccess } from '../../src/auth/settings-access.ts';
import { csrfTokenFor } from '../../src/auth/settings-access.ts';
import type { KeyStore } from '../../src/openrouter/key-store.ts';
import { buildTestApp, principal, testOrigin, unused } from '../support/app.ts';

// A well-formed session value the stub below accepts. It is synthetic and never stored anywhere.
const session = `mmss_${'s'.repeat(43)}`;
const cookie = `__Host-mmcp_settings=${session}`;
const pagePolicy =
  "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

/** Counts every call, so a test can prove a refused request reached nothing. */
function stubs() {
  const calls: string[] = [];
  const settingsAccess: SettingsAccess = {
    issueGrant: unused,
    redeemGrant: async () => {
      calls.push('redeemGrant');
      return null;
    },
    authenticateSession: async (value) => {
      calls.push('authenticateSession');
      return value === session ? principal : null;
    },
  };
  const keyStore: KeyStore = {
    status: async () => {
      calls.push('status');
      return { configured: false, lastFour: null, revision: 'initial' };
    },
    readCurrent: unused,
    change: async () => {
      calls.push('change');
      throw new Error('not used in this test');
    },
    readForJob: unused,
  };
  const { app } = buildTestApp({ settingsAccess, keyStore });
  return { app, calls };
}

const form = (fields: Record<string, string> | string) =>
  typeof fields === 'string' ? fields : new URLSearchParams(fields).toString();

function post(
  app: ReturnType<typeof stubs>['app'],
  path: string,
  body: Record<string, string> | string,
  headers: Record<string, string> = {},
) {
  return app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', origin: testOrigin, cookie, ...headers },
    body: form(body),
  });
}

function expectPageHeaders(response: Response) {
  expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(response.headers.get('content-security-policy')).toBe(pagePolicy);
  expect(response.headers.get('x-frame-options')).toBe('DENY');
  expect(response.headers.get('referrer-policy')).toBe('same-origin');
  expect(response.headers.get('x-content-type-options')).toBe('nosniff');
}

describe('settings link confirmation', () => {
  it('renders a confirm form for the grant without spending it', async () => {
    const { app, calls } = stubs();
    const grant = `mmgr_${'g'.repeat(43)}`;
    const response = await app.request(`/settings/open?grant=${grant}&action=replace`);
    expect(response.status).toBe(200);
    expectPageHeaders(response);
    const page = await response.text();
    expect(page).toContain('Open OpenRouter settings');
    expect(page).toContain('<form method="post" action="/settings/open">');
    expect(page).toContain(`<input type="hidden" name="grant" value="${grant}">`);
    expect(page).toContain('<input type="hidden" name="action" value="replace">');
    expect(page).not.toContain('<script');
    expect(calls).toEqual([]);
  });

  it('carries only a known action', async () => {
    const { app } = stubs();
    const page = await (await app.request(`/settings/open?grant=x&action=delete`)).text();
    expect(page).not.toContain('name="action"');
  });

  it('escapes the grant it echoes', async () => {
    const { app } = stubs();
    const page = await (await app.request(`/settings/open?grant=${encodeURIComponent('"><b>x</b>')}`)).text();
    expect(page).toContain('value="&quot;&gt;&lt;b&gt;x&lt;/b&gt;"');
    expect(page).not.toContain('<b>x</b>');
  });

  it('answers HEAD without a body', async () => {
    const { app, calls } = stubs();
    const response = await app.request('/settings/open?grant=x', { method: 'HEAD' });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
    expect(calls).toEqual([]);
  });
});

describe('settings origin check', () => {
  it.each([
    ['no Origin', {}],
    ['a foreign Origin', { origin: 'https://evil.example' }],
    ['Origin null', { origin: 'null' }],
    ['the origin with a trailing slash', { origin: `${testOrigin}/` }],
    ['no Origin but a same-origin Sec-Fetch-Site', { 'sec-fetch-site': 'same-origin' }],
  ])('refuses a settings POST with %s before reading the session', async (_name, headers) => {
    const { app, calls } = stubs();
    for (const path of ['/settings?action=clear', '/settings/open']) {
      const response = await app.request(path, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', cookie, ...headers },
        body: form({ revision: 'initial', csrf: csrfTokenFor(session), grant: 'x' }),
      });
      expect(response.status).toBe(403);
      expectPageHeaders(response);
      expect(await response.text()).toContain('Could not submit key settings');
    }
    expect(calls).toEqual([]);
  });
});

describe('settings session', () => {
  it.each([
    // An empty header replaces the default cookie that `post` sends.
    ['no cookie', { cookie: '' }],
    ['a garbage cookie', { cookie: '__Host-mmcp_settings=garbage' }],
    ['the session under another cookie name', { cookie: `mmcp_settings=${session}` }],
  ])('answers GET and POST with %s with a 401 page', async (_name, headers) => {
    const { app, calls } = stubs();
    const got = await app.request('/settings', { headers });
    expect(got.status).toBe(401);
    expectPageHeaders(got);
    expect(got.headers.get('location')).toBeNull();
    expect(await got.text()).toContain('Open OpenRouter settings again from your chat');

    const posted = await post(app, '/settings?action=clear', { revision: 'initial', csrf: 'x' }, headers);
    expect(posted.status).toBe(401);
    expect(calls).not.toContain('status');
    expect(calls).not.toContain('change');
  });
});

describe('settings form checks', () => {
  const csrf = csrfTokenFor(session);

  it('refuses a form that is not URL-encoded', async () => {
    const { app, calls } = stubs();
    const response = await post(
      app,
      '/settings?action=clear',
      { revision: 'initial', csrf },
      {
        'content-type': 'multipart/form-data; boundary=x',
      },
    );
    expect(response.status).toBe(415);
    expect(calls).not.toContain('change');
  });

  it('refuses a body over 2 KiB', async () => {
    const { app, calls } = stubs();
    const response = await post(app, '/settings?action=set', { revision: 'initial', csrf, key: 'k'.repeat(2048) });
    expect(response.status).toBe(413);
    expectPageHeaders(response);
    expect(calls).not.toContain('status');
  });

  it.each([
    ['no action', '/settings'],
    ['an unknown action', '/settings?action=delete'],
    ['two actions', '/settings?action=clear&action=set'],
  ])('refuses %s', async (_name, path) => {
    const { app, calls } = stubs();
    const response = await post(app, path, { revision: 'initial', csrf });
    expect(response.status).toBe(400);
    expect(await response.text()).toContain('Action unavailable');
    expect(calls).not.toContain('change');
  });

  it.each([
    ['a missing field', `csrf=${csrf}`],
    ['a repeated field', `revision=initial&revision=initial&csrf=${csrf}`],
    ['an extra field', `revision=initial&csrf=${csrf}&user_id=${principal.userId}`],
    ['a key on clear', `revision=initial&csrf=${csrf}&key=sk-or-v1-${'a'.repeat(20)}`],
  ])('refuses %s', async (_name, body) => {
    const { app, calls } = stubs();
    const response = await post(app, '/settings?action=clear', body);
    expect(response.status).toBe(400);
    expect(await response.text()).toContain('Form could not be read');
    expect(calls).not.toContain('change');
  });

  it.each([
    ['a missing CSRF token', 'revision=initial'],
    ['an empty CSRF token', 'revision=initial&csrf='],
    ['a wrong CSRF token', `revision=initial&csrf=${csrfTokenFor(`mmss_${'t'.repeat(43)}`)}`],
    ['the right CSRF token twice', `revision=initial&csrf=${csrf}&csrf=${csrf}`],
  ])('refuses %s', async (_name, body) => {
    const { app, calls } = stubs();
    const response = await post(app, '/settings?action=clear', body);
    expect(response.status).toBe(403);
    expect(calls).not.toContain('status');
    expect(calls).not.toContain('change');
  });

  it('refuses an unknown action on GET', async () => {
    const { app } = stubs();
    const response = await app.request('/settings?action=delete', { headers: { cookie } });
    expect(response.status).toBe(400);
    expect(await response.text()).toContain('Action unavailable');
  });
});

describe('settings failures', () => {
  it('answers an unexpected failure with a generic page and logs it', async () => {
    const settingsAccess: SettingsAccess = {
      issueGrant: unused,
      redeemGrant: unused,
      authenticateSession: async () => principal,
    };
    const keyStore: KeyStore = {
      status: () => Promise.reject(new Error('connection terminated')),
      readCurrent: unused,
      change: unused,
      readForJob: unused,
    };
    const { app, log } = buildTestApp({ settingsAccess, keyStore });
    const response = await app.request('/settings', { headers: { cookie } });
    expect(response.status).toBe(503);
    expectPageHeaders(response);
    const page = await response.text();
    expect(page).toContain('OpenRouter settings unavailable');
    expect(page).not.toContain('connection terminated');
    expect(log.records()).toContainEqual(expect.objectContaining({ msg: 'settings failed', level: 50 }));
  });
});
