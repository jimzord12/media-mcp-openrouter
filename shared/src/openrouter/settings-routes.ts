import { type Context, Hono, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { getCookie, setCookie } from 'hono/cookie';
import { csrf } from 'hono/csrf';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { csrfTokenFor, csrfTokenMatches, type SettingsAccess, sessionLifetimeMs } from '../auth/settings-access.ts';
import type { Config } from '../config.ts';
import { AppError } from '../errors.ts';
import type { AppEnv } from '../http/env.ts';
import type { Principal } from '../users/service.ts';
import type { KeyVerification, OpenRouterClient } from './client.ts';
import type { KeyStore } from './key-store.ts';
import {
  actionPage,
  confirmPage,
  connectedPage,
  type Html,
  messagePage,
  type PageMessage,
  settingsPage,
} from './settings-pages.ts';
import { disposition, type SettingsAction } from './tools.ts';

type SettingsEnv = { Variables: AppEnv['Variables'] & { principal: Principal; session: string } };

export interface SettingsRouteDependencies {
  config: Pick<Config, 'mediaProvider' | 'publicOrigin'>;
  keyStore: KeyStore;
  settingsAccess: SettingsAccess;
  openRouter: OpenRouterClient;
}

// Sent as `__Host-mmcp_settings`. The prefix binds the cookie to this exact origin: Secure, Path=/ and no Domain.
const cookieName = 'mmcp_settings';
const keyFormat = /^sk-or-v1-[A-Za-z0-9_-]{16,256}$/;
const formType = /^application\/x-www-form-urlencoded(?:;|$)/i;
const actions: readonly SettingsAction[] = ['set', 'replace', 'clear'];

const pageHeaders = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'private, no-store',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'X-Frame-Options': 'DENY',
  // Overrides the global no-referrer: under it a browser sends `Origin: null` on form POSTs,
  // which the origin check would refuse.
  'Referrer-Policy': 'same-origin',
};

const messages = {
  signedOut: {
    title: 'Settings link needed',
    detail: 'Open OpenRouter settings again from your chat to get a new link.',
  },
  linkUsed: {
    title: 'This settings link no longer works',
    detail: 'Ask your chat for a new settings link. Each link works once and expires after 10 minutes.',
  },
  foreignOrigin: {
    title: 'Could not submit key settings',
    detail: 'Open the settings page again and submit the form from there.',
  },
  unreadableForm: { title: 'Form could not be read', detail: 'Open the settings page and submit a fresh form.' },
  unknownAction: { title: 'Action unavailable', detail: 'Choose an action from OpenRouter settings.' },
  alreadyConfigured: {
    title: 'A key is already configured',
    detail: 'Choose Replace key from settings to switch to a different key.',
  },
  notConfigured: { title: 'There is no configured key', detail: 'Choose Set key from settings to connect OpenRouter.' },
  staleRevision: { title: 'Settings changed', detail: 'Open the latest settings before trying again.' },
  activeJobs: {
    title: 'A video is still in progress',
    detail: 'Check the pending video in your chat and try again after it finishes.',
  },
  disconnected: { title: 'OpenRouter disconnected', detail: 'The key was cleared from the MCP.' },
  unavailable: { title: 'OpenRouter settings unavailable', detail: 'Try again shortly.' },
  keyFormat: {
    title: 'Key format looks incorrect',
    detail: 'Copy the complete API key from OpenRouter and paste it into the field below.',
  },
} satisfies Record<string, PageMessage>;

const verificationErrors: Record<Exclude<KeyVerification['status'], 'connected'>, PageMessage> = {
  invalid: {
    title: 'OpenRouter rejected the key',
    detail: 'Check that the key is active in OpenRouter, then paste it again.',
  },
  expired: { title: 'This key has expired', detail: 'Enter an active OpenRouter key.' },
  management_key: {
    title: 'This key is for account management',
    detail: 'Enter a regular OpenRouter API key that can generate videos.',
  },
  unavailable: {
    title: 'OpenRouter verification is unavailable',
    detail: 'Wait a moment, then re-enter the key and try again.',
  },
};

function render(c: Context, content: Html, status: ContentfulStatusCode = 200) {
  return c.html(content, status, pageHeaders);
}

const refuse = (c: Context, message: PageMessage, status: ContentfulStatusCode, backLink = true) =>
  render(c, messagePage(message, true, backLink), status);

/** Why an action does not fit the key the user has now, or null when it fits. */
function mismatch(action: SettingsAction, configured: boolean): PageMessage | null {
  const outcome = disposition(action, configured);
  if (outcome === 'already_configured') return messages.alreadyConfigured;
  if (outcome === 'not_configured') return messages.notConfigured;
  return null;
}

/** The single known action in the query, `null` when there is none, or `undefined` when it is unusable. */
function queryAction(c: Context): SettingsAction | null | undefined {
  const values = c.req.queries('action') ?? [];
  if (values.length === 0) return null;
  const [value] = values;
  return values.length === 1 && actions.includes(value as SettingsAction) ? (value as SettingsAction) : undefined;
}

/** The form's fields, or null unless each expected field appears exactly once and nothing else does. */
function checkFields(form: URLSearchParams, required: string[], optional: string[] = []) {
  const names = [...form.keys()];
  const known = [...required, ...optional];
  if (names.some((name) => !known.includes(name))) return null;
  if (required.some((name) => form.getAll(name).length !== 1)) return null;
  if (optional.some((name) => form.getAll(name).length > 1)) return null;
  return form;
}

/**
 * The private settings pages. The user is always the one the session cookie belongs to:
 * no route takes a user ID, so no request can name another user's key.
 */
export function createSettingsRoutes(deps: SettingsRouteDependencies) {
  const { config, keyStore, settingsAccess, openRouter } = deps;
  const settings = new Hono<SettingsEnv>();

  // Every POST must come from a page of this origin. A missing, foreign or `null` Origin is refused.
  // Sec-Fetch-Site is not accepted in its place, as the Worker accepted only a matching Origin.
  // The middleware checks only the content types a cross-site form can send; every other type is
  // refused below as not a form, so no POST without the right Origin reaches a handler's work.
  const originCheck = csrf({ origin: config.publicOrigin, secFetchSite: () => false });

  const requireForm: MiddlewareHandler<SettingsEnv> = async (c, next) => {
    if (!formType.test(c.req.header('content-type') ?? '')) return refuse(c, messages.unreadableForm, 415);
    await next();
  };

  const limitBody = bodyLimit({ maxSize: 2 * 1024, onError: (c) => refuse(c, messages.unreadableForm, 413) });

  const requireSession: MiddlewareHandler<SettingsEnv> = async (c, next) => {
    const session = getCookie(c, cookieName, 'host');
    const principal = await settingsAccess.authenticateSession(session);
    // Never a redirect: the only way back in is a fresh link from the chat.
    if (!principal || !session) return refuse(c, messages.signedOut, 401, false);
    c.set('principal', principal);
    c.set('session', session);
    await next();
  };

  settings.onError((error, c) => {
    if (error instanceof HTTPException && error.status === 403) return refuse(c, messages.foreignOrigin, 403);
    if (error instanceof AppError && error.code === 'stale_revision') return refuse(c, messages.staleRevision, 409);
    if (error instanceof AppError && error.code === 'active_jobs') return refuse(c, messages.activeJobs, 409);
    if (error instanceof AppError && error.code === 'unauthorized') return refuse(c, messages.signedOut, 401, false);
    // The logger's serializer keeps a failed query's bind parameters out, and no error here carries a form value.
    c.get('logger').error({ err: error }, 'settings failed');
    return refuse(c, messages.unavailable, 503);
  });

  // A chat client may prefetch the link, so opening it only shows a form; the POST spends the grant.
  settings.get('/open', (c) => {
    const action = queryAction(c);
    return render(c, confirmPage(c.req.query('grant') ?? '', action ?? null));
  });

  settings.post('/open', originCheck, requireForm, limitBody, async (c) => {
    const form = checkFields(new URLSearchParams(await c.req.text()), ['grant'], ['action']);
    if (!form) return refuse(c, messages.linkUsed, 400, false);
    const redeemed = await settingsAccess.redeemGrant(form.get('grant') ?? undefined);
    if (!redeemed) return refuse(c, messages.linkUsed, 410, false);

    setCookie(c, cookieName, redeemed.session, {
      prefix: 'host',
      httpOnly: true,
      sameSite: 'Strict',
      maxAge: sessionLifetimeMs / 1000,
    });
    const action = form.get('action');
    const known = actions.find((candidate) => candidate === action);
    c.header('Cache-Control', 'private, no-store');
    c.header('Referrer-Policy', 'same-origin');
    return c.redirect(known ? `/settings?action=${known}` : '/settings', 303);
  });

  settings.get('/', requireSession, async (c) => {
    const action = queryAction(c);
    if (action === undefined) return refuse(c, messages.unknownAction, 400);
    const { userId, label } = c.get('principal');
    const status = await keyStore.status(userId);
    if (action === null) return render(c, settingsPage(label, status, config.mediaProvider === 'fake'));
    const conflict = mismatch(action, status.configured);
    if (conflict) return refuse(c, conflict, 409);
    return render(c, actionPage(label, action, { revision: status.revision, csrf: csrfTokenFor(c.get('session')) }));
  });

  settings.post('/', originCheck, requireSession, requireForm, limitBody, async (c) => {
    const action = queryAction(c);
    if (!action) return refuse(c, messages.unknownAction, 400);
    const body = new URLSearchParams(await c.req.text());
    // The token comes first, so a form without exactly one matching token is refused as forged.
    const session = c.get('session');
    const tokens = body.getAll('csrf');
    if (tokens.length !== 1 || !csrfTokenMatches(session, tokens[0] ?? '')) {
      return refuse(c, messages.foreignOrigin, 403);
    }
    const form = checkFields(body, action === 'clear' ? ['revision', 'csrf'] : ['revision', 'csrf', 'key']);
    if (!form) return refuse(c, messages.unreadableForm, 400);

    const { userId, label } = c.get('principal');
    const status = await keyStore.status(userId);
    const conflict = mismatch(action, status.configured);
    if (conflict) return refuse(c, conflict, 409);
    // As in the Worker, a stale form is refused before the key is sent anywhere. The key
    // store checks the revision again inside its transaction.
    const revision = form.get('revision') ?? '';
    if (revision !== status.revision) return refuse(c, messages.staleRevision, 409);

    if (action === 'clear') {
      await keyStore.change(userId, revision, null);
      return render(c, messagePage(messages.disconnected, false));
    }

    const apiKey = (form.get('key') ?? '').trim();
    const retry = (message: PageMessage, invalidKey: boolean, code: ContentfulStatusCode) =>
      render(c, actionPage(label, action, { revision, csrf: csrfTokenFor(session) }, { message, invalidKey }), code);
    if (!keyFormat.test(apiKey)) return retry(messages.keyFormat, true, 400);
    const verification = await openRouter.verifyKey(apiKey, new Date());
    if (verification.status !== 'connected') {
      const unavailable = verification.status === 'unavailable';
      return retry(verificationErrors[verification.status], !unavailable, unavailable ? 503 : 400);
    }

    const changed = await keyStore.change(userId, revision, apiKey);
    return render(c, connectedPage(changed.lastFour, verification.allowance));
  });

  return settings;
}
