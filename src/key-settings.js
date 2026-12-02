import { ownerIdentity } from './owner.js';
import { changeKey, keyStorageReady, readKey, readKeySlot } from './key-store.js';
import { keyBudget } from './openrouter.js';
import { spendCap, videoSpend } from './quota.js';
import { InputError } from './video-input.js';

const noArguments = {type:'object', properties:{}, additionalProperties:false, required:[]};
const actions = {set:'Set key', replace:'Replace key', clear:'Clear key'};
const toolActions = {
  set_openrouter_key:'set',
  replace_openrouter_key:'replace',
  clear_openrouter_key:'clear'
};
export const keyTools = [
  {name:'get_openrouter_key_status', description:'Verify the configured OpenRouter key and return only masked details, the key allowance and the MCP budget.',
    annotations:{readOnlyHint:true,openWorldHint:true},inputSchema:noArguments},
  ...Object.entries(toolActions).map(([name,action]) => ({
    name, description:action === 'set'
      ? 'Open the private form for a new OpenRouter key. If a key already exists, report that and offer replacement. Never ask for a key in chat.'
      : 'Open the private owner confirmation page to ' + action + ' the OpenRouter key. Never ask for a key in chat.',
    annotations:{readOnlyHint:true},inputSchema:noArguments
  }))
];

const setupUrl = (origin,action) => origin + '/setup' + (action ? '?action=' + action : '');
const disposition = (action,slot) => {
  if (action === 'set' && slot.source) return 'already_configured';
  if (['clear','replace'].includes(action) && !slot.source) return 'not_configured';
  return 'action_required';
};

async function checkKey(apiKey,now) {
  let info;
  try { info = await keyBudget(apiKey); }
  catch (error) {
    return {status:[401,403].includes(error.status) ? 'invalid' : 'unavailable'};
  }
  if (info.privileged) return {status:'management_key'};
  if (info.expiresAt && Date.parse(info.expiresAt) <= now) return {status:'expired', info};
  return {status:'connected', info};
}

async function status(env, slot, verification, now) {
  const {remaining} = await videoSpend(env,now);
  const info = verification.info;
  return {status:verification.status, configured:!!slot.source, last_four:slot.last_four,
    provider:env.MEDIA_PROVIDER === 'fake' ? 'fake' : 'openrouter',
    key_limit_usd:info?.limit ?? null, key_remaining_usd:info?.remaining ?? null,
    key_limit_reset:info?.reset ?? null, key_expires_at:info?.expiresAt ?? null,
    mcp_remaining_usd:remaining, mcp_cap_usd:spendCap / 1e6,
    checked_at:slot.source ? new Date(now).toISOString() : null};
}

export async function keyCall(name,args,env,owner,origin,now) {
  if (!args || typeof args !== 'object' || Array.isArray(args) || Object.keys(args).length) {
    throw new InputError('This tool takes no arguments. Enter keys only on the private setup page.');
  }
  const slot = await readKeySlot(env,owner);
  if (name === 'get_openrouter_key_status') {
    let verification = {status:'not_configured'};
    if (slot.source) {
      const apiKey = await readKey(env,owner,slot).catch(() => null);
      verification = apiKey ? await checkKey(apiKey,now) : {status:'unavailable'};
    }
    return {...await status(env,slot,verification,now), setup_url:setupUrl(origin)};
  }
  const action = toolActions[name];
  const outcome = disposition(action,slot);
  const next = outcome === 'already_configured' ? 'replace' : outcome === 'not_configured' ? 'set' : action;
  return {status:outcome, configured:!!slot.source, setup_url:setupUrl(origin,next)};
}

const headers = {
  'content-type':'text/html; charset=utf-8', 'cache-control':'private, no-store',
  'x-content-type-options':'nosniff',
  // A no-referrer policy would serialize Origin as "null" on form navigation POSTs.
  'referrer-policy':'same-origin',
  'content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
};
const escape = value => String(value).replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const money = value => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:4}).format(value);

function details(result) {
  const allowance = result.key_remaining_usd == null
    ? 'No key allowance reported' : money(result.key_remaining_usd);
  const rows = [
    ['OpenRouter key', 'Ending in ' + result.last_four],
    ['OpenRouter key allowance', allowance],
    ['MCP lifetime budget remaining', money(result.mcp_remaining_usd)],
    ['Key spending limit', result.key_limit_usd == null ? null : money(result.key_limit_usd)],
    ['Key limit reset', result.key_limit_usd == null ? null : result.key_limit_reset ?? 'No scheduled reset'],
    ['Key expires', result.key_expires_at]
  ];
  return '<dl>' + rows.filter(([,value]) => value != null)
    .map(([label,value]) => '<div><dt>' + label + '</dt><dd>' + escape(value) + '</dd></div>').join('') + '</dl>';
}

function page(request, title, body, code = 200) {
  const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} · Media MCP</title>
<style>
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
</style>
<main><p class="brand">Media MCP</p><h1>${title}</h1><section class="card">${body}</section></main></html>`;
  return new Response(request.method === 'HEAD' ? null : html,{status:code,headers});
}

function notice(kind,title,detail,id = '') {
  const urgent = kind === 'error';
  return '<div class="notice ' + kind + '" role="' + (urgent ? 'alert' : 'status') + '"' +
    (id ? ' id="' + id + '"' : '') + '><span class="notice-icon" aria-hidden="true">' +
    (kind === 'success' ? '&#10003;' : '!') + '</span><div><strong>' +
    escape(title) + '</strong><p>' + escape(detail) + '</p></div></div>';
}

const settingsLink = '<a class="button" href="/setup">Back to settings</a>';

function settingsPage(request,env,slot) {
  const mode = env.MEDIA_PROVIDER === 'fake' ? '<p class="muted">Video generation is in test mode.</p>' : '';
  const summary = slot.source
    ? 'Configured key' + (slot.last_four ? ' ends in <strong>' + escape(slot.last_four) + '</strong>' : ' is present') + '.'
    : 'Add an OpenRouter key to enable video generation.';
  const links = slot.source
    ? '<a class="button primary" href="/setup?action=replace">Replace key</a><a class="button danger" href="/setup?action=clear">Clear key</a>'
    : '<a class="button primary" href="/setup?action=set">Set key</a>';
  return page(request,'OpenRouter settings','<h2>API key</h2><p class="muted">' + summary + '</p>' + mode +
    '<nav class="actions" aria-label="Key actions">' + links + '</nav>');
}

function actionPage(request,slot,action,error,code = 200) {
  const explanation = {
    set:'Enter a regular OpenRouter API key. The server verifies it before saving.',
    replace:'OpenRouter will verify the new key before the MCP switches to it.',
    clear:'This disconnects OpenRouter and stops new paid video requests. Saved videos remain available.'
  };
  const invalid = code === 400 ? ' aria-invalid="true"' : '';
  const errorLink = error ? ' aria-describedby="form-error"' : '';
  const field = action === 'clear' ? '' :
    '<label for="key">OpenRouter API key</label><input id="key" name="key" type="password" maxlength="300" required autocomplete="off" spellcheck="false" autocapitalize="off"' +
    invalid + errorLink + '>';
  const button = action === 'clear' ? 'danger solid' : 'primary';
  return page(request,actions[action],'<p class="intro">' + explanation[action] + '</p>' +
    (error ? notice('error',error.title,error.detail,'form-error') : '') +
    '<form method="post" action="/setup?action=' + action + '"><input type="hidden" name="revision" value="' +
    escape(slot.revision) + '">' + field + '<div class="actions"><button class="button ' + button +
    '" type="submit">' + actions[action] + '</button><a class="button" href="/setup">Cancel</a></div></form>',code);
}

function messagePage(request,title,message,code) {
  return page(request,'OpenRouter settings',notice(code >= 400 ? 'error' : 'success',title,message) +
    '<nav class="actions">' + settingsLink + '</nav>',code);
}

async function readForm(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Empty form');
  const bytes = new Uint8Array(2048);
  let size = 0;
  try {
    while (true) {
      const {value,done} = await reader.read();
      if (done) return new URLSearchParams(new TextDecoder().decode(bytes.subarray(0,size)));
      if (size + value.length > bytes.length) {
        await reader.cancel();
        throw new Error('Form is too large');
      }
      bytes.set(value,size);
      size += value.length;
    }
  } finally { reader.releaseLock(); }
}

export async function setup(request,env,now) {
  const owner = ownerIdentity(request,env);
  if (!owner) return new Response(null,{status:401,headers});
  const url = new URL(request.url);
  const action = url.searchParams.get('action');
  const post = request.method === 'POST';
  if (post && request.headers.get('origin') !== url.origin) {
    return messagePage(request,'Could not submit key settings',
      'Open the settings page again and submit the form from there.',403);
  }
  if (post && !/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('content-type') ?? '')) {
    return messagePage(request,'Form could not be read','Open the settings page and submit a fresh form.',415);
  }
  if ((action || post) && !Object.hasOwn(actions,action)) {
    return messagePage(request,'Action unavailable','Choose an action from OpenRouter settings.',400);
  }
  try {
    const slot = await readKeySlot(env,owner);
    if (!action) return settingsPage(request,env,slot);
    if (disposition(action,slot) !== 'action_required') {
      return slot.source
        ? messagePage(request,'A key is already configured','Choose Replace key from settings to switch to a different key.',409)
        : messagePage(request,'There is no configured key','Choose Set key from settings to connect OpenRouter.',409);
    }
    if (action !== 'clear' && !keyStorageReady(env)) {
      return messagePage(request,'Secure storage unavailable','Try opening settings again in a few minutes.',503);
    }
    if (!post) return actionPage(request,slot,action);

    const form = await readForm(request).catch(() => null);
    const fields = action === 'clear' ? ['revision'] : ['revision','key'];
    if (!form || [...form].length !== fields.length || fields.some(field => form.getAll(field).length !== 1)) {
      return messagePage(request,'Form could not be read','Open the settings page and submit a fresh form.',400);
    }
    if (form.get('revision') !== slot.revision) {
      return messagePage(request,'Settings changed','Open the latest settings before trying again.',409);
    }
    const apiKey = action === 'clear' ? null : form.get('key').trim();
    let result;
    if (action !== 'clear') {
      if (!/^sk-or-v1-[A-Za-z0-9_-]{16,256}$/.test(apiKey)) {
        return actionPage(request,slot,action,{
          title:'Key format looks incorrect',
          detail:'Copy the complete API key from OpenRouter and paste it into the field below.'
        },400);
      }
      const verification = await checkKey(apiKey,now);
      const errors = {
        invalid:{title:'OpenRouter rejected the key',detail:'Check that the key is active in OpenRouter, then paste it again.'},
        expired:{title:'This key has expired',detail:'Enter an active OpenRouter key.'},
        management_key:{title:'This key is for account management',detail:'Enter a regular OpenRouter API key that can generate videos.'},
        unavailable:{title:'OpenRouter verification is unavailable',detail:'Wait a moment, then re-enter the key and try again.'}
      };
      if (verification.status !== 'connected') {
        return actionPage(request,slot,action,errors[verification.status],verification.status === 'unavailable' ? 503 : 400);
      }
      result = await status(env,{source:'managed',last_four:apiKey.slice(-4)},verification,now);
    }
    if (!await changeKey(env,owner,slot.revision,apiKey,Date.now())) {
      if ((await readKeySlot(env,owner)).revision !== slot.revision) {
        return messagePage(request,'Settings changed','Open the latest settings before trying again.',409);
      }
      return messagePage(request,'A video is still in progress',
        'Check the pending video in ChatGPT and try again after it finishes.',409);
    }
    if (!apiKey) return messagePage(request,'OpenRouter disconnected','The key was cleared from the MCP.',200);
    const noFunds = result.key_remaining_usd === 0 || result.mcp_remaining_usd === 0
      ? notice('warning','No allowance available','There is no available allowance for new videos.') : '';
    return page(request,'OpenRouter connected',details(result) + noFunds + '<nav class="actions">' + settingsLink + '</nav>');
  } catch {
    return messagePage(request,'OpenRouter settings unavailable','Try again shortly.',503);
  }
}
