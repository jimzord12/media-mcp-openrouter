import { html, raw } from 'hono/html';
import type { KeyAllowance } from './client.ts';
import type { KeyStatus } from './key-store.ts';
import type { SettingsAction } from './tools.ts';

// The private settings pages, ported from the Sites Worker's `setup`. `html` escapes every
// interpolated value; only the constant CSS goes in raw. The pages carry no JavaScript.

export type Html = ReturnType<typeof html>;

const actionLabels: Record<SettingsAction, string> = { set: 'Set key', replace: 'Replace key', clear: 'Clear key' };

const actionExplanations: Record<SettingsAction, string> = {
  set: 'Enter a regular OpenRouter API key. The server verifies it before saving.',
  replace: 'OpenRouter will verify the new key before the MCP switches to it.',
  clear: 'This disconnects OpenRouter and stops new paid video requests. Saved videos remain available.',
};

/** A refusal or outcome shown in a notice. */
export interface PageMessage {
  title: string;
  detail: string;
}

const styles = raw(`<style>
  :root {
    color-scheme:light dark;font:1rem/1.55 system-ui,sans-serif;
    --bg:#f4f6fb;--card:#fff;--text:#172131;--muted:#4b5770;--line:#c8d0de;
    --accent:#234ab6;--on-accent:#fff;--danger:#a22337;--on-danger:#fff;--error-bg:#fff0f2;
    --success:#226448;--success-bg:#eef9f3;--warning:#775206;--warning-bg:#fff5da;
  }
  @media (prefers-color-scheme:dark) {
    :root {
      --bg:#11151e;--card:#1b2230;--text:#f2f5fc;--muted:#aebbd2;--line:#495775;
      --accent:#adc2ff;--on-accent:#131e3a;--danger:#ffacb7;--on-danger:#390e17;--error-bg:#351b26;
      --success:#9cdbbc;--success-bg:#172d26;--warning:#f8d48a;--warning-bg:#322818;
    }
  }
  * {box-sizing:border-box}
  body {margin:0;padding:clamp(1rem,5vw,4rem);background:var(--bg);color:var(--text)}
  main {max-width:37rem;margin:auto}
  .brand {color:var(--muted);font-size:.875rem;font-weight:700;margin:0 0 .35rem}
  h1 {font-size:clamp(1.7rem,5vw,2.4rem);line-height:1.15;letter-spacing:-.03em;margin:0 0 1.4rem}
  h2 {font-size:1.12rem;margin:0 0 .35rem}
  p {margin:0}
  .card {padding:clamp(1rem,4vw,1.65rem);background:var(--card);border:1px solid var(--line);border-radius:1rem}
  .muted,.intro,dt {color:var(--muted)}
  .intro + form,.intro + .notice,form .actions,.card > .actions {margin-top:1.25rem}
  .notice + form {margin-top:1.25rem}
  .actions {display:flex;flex-wrap:wrap;gap:.65rem}
  label {display:block;font-weight:650;margin-bottom:.45rem}
  input,.button {font:inherit;border:1px solid var(--line);border-radius:.55rem;min-height:2.75rem}
  input {display:block;width:100%;padding:.55rem .75rem;background:var(--bg);color:var(--text)}
  [aria-invalid=true] {border-color:var(--danger);box-shadow:0 0 0 1px var(--danger)}
  .button {display:inline-flex;align-items:center;padding:.5rem .85rem;background:var(--card);color:var(--text);font-weight:650;text-decoration:none;cursor:pointer}
  .button:hover {text-decoration:underline;text-underline-offset:.2em}
  .button.primary {background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
  .button.danger {border-color:var(--danger);color:var(--danger)}
  .button.danger.solid {background:var(--danger);color:var(--on-danger)}
  :focus-visible {outline:2px solid var(--accent);outline-offset:3px}
  .notice {display:flex;align-items:flex-start;gap:.65rem;padding:.75rem .85rem;border:1px solid currentColor;border-radius:.65rem}
  .notice.error {background:var(--error-bg);color:var(--danger)}
  .notice.success {background:var(--success-bg);color:var(--success)}
  .notice.warning {background:var(--warning-bg);color:var(--warning)}
  .notice strong {display:block}
  .notice p {margin-top:.15rem}
  .notice-icon {display:grid;place-items:center;flex:none;width:1.3rem;height:1.3rem;margin-top:.14rem;border:1px solid currentColor;border-radius:50%;font-weight:700;line-height:1}
  dl {margin:1rem 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:.8rem 1.2rem}
  dt,dd {margin:0;overflow-wrap:anywhere}
  dd {font-weight:650}
  @media (max-width:25rem) {
    .actions .button {justify-content:center;flex:1 1 100%}
  }
</style>`);

function page(title: string, body: Html): Html {
  return html`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} · Media MCP</title>
${styles}
<main><p class="brand">Media MCP</p><h1>${title}</h1><section class="card">${body}</section></main></html>`;
}

function notice(kind: 'error' | 'success' | 'warning', message: PageMessage, id?: string): Html {
  return html`<div class="notice ${kind}" role="${kind === 'error' ? 'alert' : 'status'}"${id ? html` id="${id}"` : ''}><span class="notice-icon" aria-hidden="true">${kind === 'success' ? raw('&#10003;') : '!'}</span><div><strong>${message.title}</strong><p>${message.detail}</p></div></div>`;
}

const settingsLink = html`<a class="button" href="/settings">Back to settings</a>`;

/** The page a settings link opens. Opening it spends nothing; only its form redeems the grant. */
export function confirmPage(grant: string, action: SettingsAction | null): Html {
  return page(
    'Open OpenRouter settings',
    html`<p class="intro">Continue to manage the OpenRouter key for your Media MCP account.</p><form method="post" action="/settings/open"><input type="hidden" name="grant" value="${grant}">${action ? html`<input type="hidden" name="action" value="${action}">` : ''}<div class="actions"><button class="button primary" type="submit">Open settings</button></div></form>`,
  );
}

// Names the account the session belongs to, so a user who was handed someone else's link can tell
// before entering a key that the key would be stored under that other account.
const signedInAs = (account: string) => html`<p class="muted">Signed in as <strong>${account}</strong>.</p>`;

export function settingsPage(account: string, status: KeyStatus, testMode: boolean): Html {
  const summary = status.configured
    ? html`Configured key${status.lastFour ? html` ends in <strong>${status.lastFour}</strong>` : ' is present'}.`
    : 'Add an OpenRouter key to enable video generation.';
  const links = status.configured
    ? html`<a class="button primary" href="/settings?action=replace">Replace key</a><a class="button danger" href="/settings?action=clear">Clear key</a>`
    : html`<a class="button primary" href="/settings?action=set">Set key</a>`;
  return page(
    'OpenRouter settings',
    html`${signedInAs(account)}<h2>API key</h2><p class="muted">${summary}</p>${testMode ? html`<p class="muted">Video generation is in test mode.</p>` : ''}<nav class="actions" aria-label="Key actions">${links}</nav>`,
  );
}

/** The form for one action. It never carries a key back: the key field always renders empty. */
export function actionPage(
  account: string,
  action: SettingsAction,
  form: { revision: string; csrf: string },
  error?: { message: PageMessage; invalidKey: boolean },
): Html {
  const field =
    action === 'clear'
      ? ''
      : html`<label for="key">OpenRouter API key</label><input id="key" name="key" type="password" maxlength="300" required autocomplete="off" spellcheck="false" autocapitalize="off"${error?.invalidKey ? raw(' aria-invalid="true"') : ''}${error ? raw(' aria-describedby="form-error"') : ''}>`;
  const button = action === 'clear' ? 'danger solid' : 'primary';
  return page(
    actionLabels[action],
    html`${signedInAs(account)}<p class="intro">${actionExplanations[action]}</p>${error ? notice('error', error.message, 'form-error') : ''}<form method="post" action="/settings?action=${action}"><input type="hidden" name="revision" value="${form.revision}"><input type="hidden" name="csrf" value="${form.csrf}">${field}<div class="actions"><button class="button ${button}" type="submit">${actionLabels[action]}</button><a class="button" href="/settings">Cancel</a></div></form>`,
  );
}

/** An outcome or refusal. `backLink` is off where the settings page itself would refuse the user. */
export function messagePage(message: PageMessage, isError: boolean, backLink = true): Html {
  return page(
    'OpenRouter settings',
    html`${notice(isError ? 'error' : 'success', message)}${backLink ? html`<nav class="actions">${settingsLink}</nav>` : ''}`,
  );
}

const money = (value: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 4 }).format(value);

/** The masked key and the allowance OpenRouter reported, after a successful set or replace. */
export function connectedPage(lastFour: string | null, allowance: KeyAllowance): Html {
  const rows: [string, string | null][] = [
    ['OpenRouter key', lastFour ? `Ending in ${lastFour}` : null],
    [
      'OpenRouter key allowance',
      allowance.remaining == null ? 'No key allowance reported' : money(allowance.remaining),
    ],
    ['Key spending limit', allowance.limit == null ? null : money(allowance.limit)],
    ['Key limit reset', allowance.limit == null ? null : (allowance.reset ?? 'No scheduled reset')],
    ['Key expires', allowance.expiresAt],
  ];
  const details = html`<dl>${rows
    .filter((row): row is [string, string] => row[1] !== null)
    .map(([label, value]) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`)}</dl>`;
  const noFunds =
    allowance.remaining === 0
      ? notice('warning', {
          title: 'No allowance available',
          detail: 'There is no available allowance for new videos.',
        })
      : '';
  return page('OpenRouter connected', html`${details}${noFunds}<nav class="actions">${settingsLink}</nav>`);
}
