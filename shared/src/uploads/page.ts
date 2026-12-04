import { createHash } from 'node:crypto';
import { html, raw } from 'hono/html';
import { MAX_UPLOAD_IMAGE_BYTES, UPLOAD_IMAGE_MIME_TYPES } from './image.ts';

const styles = `
  :root {
    color-scheme:light dark;font:1rem/1.55 system-ui,sans-serif;
    --bg:#f4f6fb;--card:#fff;--text:#172131;--muted:#4b5770;--line:#c8d0de;
    --accent:#234ab6;--on-accent:#fff;
  }
  @media (prefers-color-scheme:dark) {
    :root {
      --bg:#11151e;--card:#1b2230;--text:#f2f5fc;--muted:#aebbd2;--line:#495775;
      --accent:#adc2ff;--on-accent:#131e3a;
    }
  }
  * {box-sizing:border-box}
  body {margin:0;padding:clamp(1rem,5vw,4rem);background:var(--bg);color:var(--text)}
  main {max-width:37rem;margin:auto}
  .brand {color:var(--muted);font-size:.875rem;font-weight:700;margin:0 0 .35rem}
  h1 {font-size:clamp(1.7rem,5vw,2.4rem);line-height:1.15;letter-spacing:-.03em;margin:0 0 1.4rem}
  p {margin:0}
  .card {padding:clamp(1rem,4vw,1.65rem);background:var(--card);border:1px solid var(--line);border-radius:1rem}
  .muted {color:var(--muted)}
  fieldset {border:0;margin:0;padding:0;min-inline-size:0}
  label {display:block;font-weight:650;margin-bottom:.45rem}
  .field {margin-top:1.15rem}
  input,select,button {font:inherit;border:1px solid var(--line);border-radius:.55rem;min-height:2.75rem;padding:.5rem .75rem}
  input,select {display:block;width:100%;background:var(--bg);color:var(--text)}
  button {margin-top:1rem;background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:650;cursor:pointer}
  button:disabled {opacity:.65;cursor:default}
  :focus-visible {outline:2px solid var(--accent);outline-offset:3px}
  #upload-status:not(:empty) {margin-top:1rem}
  @media (max-width:25rem) {button {width:100%}}
`;

const script = `
  const form = document.getElementById('upload-form');
  const fields = document.getElementById('upload-fields');
  const role = document.getElementById('upload-role');
  const image = document.getElementById('upload-image');
  const status = document.getElementById('upload-status');
  const receipt = document.getElementById('upload-receipt');
  const reference = document.getElementById('upload-reference');
  const linkNeeded = 'Ask your chat for a new upload link.';
  const grant = new URLSearchParams(location.hash.slice(1)).get('grant');
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  window.addEventListener('hashchange', () => location.reload());

  if (grant) fields.disabled = false;
  else status.textContent = linkNeeded;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const file = image.files[0];
    if (fields.disabled || !file) return;
    if (file.size > ${MAX_UPLOAD_IMAGE_BYTES}) {
      status.textContent = 'Choose an image up to 4 MiB.';
      return;
    }
    fields.disabled = true;
    status.textContent = 'Uploading image…';
    try {
      const response = await fetch(location.pathname, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        redirect: 'error',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
          'X-Upload-Grant': grant,
          'X-Upload-Role': role.value,
        },
        body: file,
      });
      const result = await response.json();
      if (!response.ok) {
        status.textContent = result.error.message + (response.status === 404 ? '. ' + linkNeeded : '');
        fields.disabled = response.status === 404;
        return;
      }
      reference.value = result.reference;
      form.hidden = true;
      receipt.hidden = false;
      status.textContent = 'Image uploaded.';
      reference.focus();
    } catch {
      status.textContent = 'Could not finish the upload. Try again.';
      fields.disabled = false;
    }
  });

  document.getElementById('copy-reference').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(reference.value);
      status.textContent = 'Reference copied.';
    } catch {
      reference.focus();
      reference.select();
      status.textContent = 'Copy the selected upload reference.';
    }
  });
`;

const sourceHash = (source: string) => `'sha256-${createHash('sha256').update(source).digest('base64')}'`;

export const uploadPagePolicy = [
  "default-src 'none'",
  `script-src ${sourceHash(script)}`,
  `style-src ${sourceHash(styles)}`,
  "connect-src 'self'",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ');

export const uploadPage = html`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Upload an image · Media MCP</title>
<style>${raw(styles)}</style>
<main><p class="brand">Media MCP</p><h1>Upload an image</h1><section class="card">
  <form id="upload-form">
    <p class="muted" id="upload-requirements">Choose one PNG, JPEG, or WebP up to 4 MiB. This link expires 10 minutes after creation.</p>
    <fieldset id="upload-fields" disabled>
      <div class="field"><label for="upload-role">Image role</label>
        <select id="upload-role" required>
          <option value="">Choose a role</option><option value="first_frame">First frame</option>
          <option value="last_frame">Last frame</option><option value="reference">Reference</option>
        </select></div>
      <div class="field"><label for="upload-image">Choose image</label>
        <input id="upload-image" type="file" accept="${UPLOAD_IMAGE_MIME_TYPES.join(',')}" aria-describedby="upload-requirements" required></div>
      <button type="submit">Upload image</button>
    </fieldset>
  </form>
  <div id="upload-receipt" hidden>
    <label for="upload-reference">Upload reference</label>
    <input id="upload-reference" readonly aria-describedby="reference-instructions">
    <p id="reference-instructions" class="muted">Paste this reference back into your chat.</p>
    <button id="copy-reference" type="button">Copy reference</button>
  </div>
  <p id="upload-status" role="status"></p>
  <noscript>Open this link in a browser with JavaScript enabled.</noscript>
</section></main><script>${raw(script)}</script></html>`;
