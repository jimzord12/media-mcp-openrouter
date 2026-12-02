import { expect } from 'vitest';
import type { AppDependencies } from '../../src/app.ts';
import { adminToken } from './app.ts';

/** An https origin, as production uses, for tests that drive the pages like a browser. */
export const secureOrigin = 'https://media.example.test';

/** `buildTestApp` config with `secureOrigin` as the public origin. */
export const secureConfig: AppDependencies['config'] = {
  mediaProvider: 'fake',
  adminBearerToken: adminToken,
  publicOrigin: secureOrigin,
};

export const settingsCookie = '__Host-mmcp_settings';

const pagePolicy =
  "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

/** The value of a page's hidden form field, or undefined when the page has none of that name. */
export const hiddenField = (body: string, name: string) =>
  new RegExp(`<input type="hidden" name="${name}" value="([^"]*)">`).exec(body)?.[1];

/** Every settings page, refusals included, is private, uncacheable, unframeable and script-free. */
export function expectSettingsPageHeaders(response: Response) {
  expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(response.headers.get('content-security-policy')).toBe(pagePolicy);
  expect(response.headers.get('x-frame-options')).toBe('DENY');
  expect(response.headers.get('referrer-policy')).toBe('same-origin');
  expect(response.headers.get('x-content-type-options')).toBe('nosniff');
}
