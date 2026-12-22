# OpenRouter key settings

Each user of the shared service brings their own OpenRouter API key. The key is entered on a private settings page, never in the chat. This page explains how users reach it and what the operator must provide.

## For users

### Reach the settings page

1. Ask the chat to check, set, replace or clear your OpenRouter key. The chat calls one of the four key tools below, and each answer carries a settings link.
2. Open the link. It works once and expires after 10 minutes. Opening it only shows a confirm page, so a chat app that previews the link does not use it up.
3. Press **Open settings**. This spends the link and signs this browser in to the settings page for 30 minutes.
4. The page shows which account you are signed in as, whether a key is set, and its last four characters. If the account is not yours, close the page: someone sent you their link, and a key you enter would be stored under their account. Choose **Set key**, **Replace key** or **Clear key**, and paste the key into the form.

When the 30 minutes are over, or the link has been used, ask the chat for a new link.

Never paste a key into the chat. The key tools take no arguments and refuse any, so a key cannot be passed through them.

### The MCP tools

| Tool | Returns |
|---|---|
| `get_openrouter_key_status` | Checks the stored key with OpenRouter. Returns `status`, `configured`, `last_four`, `provider`, `key_limit_usd`, `key_remaining_usd`, `key_limit_reset`, `key_expires_at`, `checked_at` and `settings_url`. |
| `set_openrouter_key` | `status`, `configured` and `settings_url`, a link to the form that sets a key. |
| `replace_openrouter_key` | The same, with a link to the form that replaces the key. |
| `clear_openrouter_key` | The same, with a link to the form that clears the key. |

`status` from `get_openrouter_key_status` is one of:

| Status | Meaning |
|---|---|
| `not_configured` | No key is stored. The allowance fields and `checked_at` are null. |
| `connected` | OpenRouter accepted the key. The allowance fields hold what OpenRouter reported, in USD. |
| `expired` | The key has passed its expiry date. |
| `invalid` | OpenRouter rejected the key. |
| `management_key` | The key is a management or provisioning key, which cannot generate videos. |
| `unavailable` | OpenRouter could not be reached, or the stored key could not be read. |

`status` from the set, replace and clear tools is `action_required` when the action fits, `already_configured` when a key exists and the user asked to set one, or `not_configured` when there is no key to replace or clear. In the last two cases the link leads to the action that fits: replace or set.

### Before a key is saved

The page checks the key's format first: `sk-or-v1-` followed by 16 to 256 letters, digits, `_` or `-`. It then verifies the key with OpenRouter. The stored key changes only after OpenRouter accepts the new one. A rejected key is never shown again: the form comes back with an empty key field.

A successful change shows **OpenRouter connected** with the last four characters and the allowance OpenRouter reported. When the allowance is zero, the page warns that new videos cannot start.

### Error pages

| HTTP status | Page title | What it means |
|---|---|---|
| `401` | Settings link needed | No session, or the session ended: 30 minutes passed, or the account was revoked or its MCP token rotated. Ask the chat for a new link. |
| `410` | This settings link no longer works | The link was used, is older than 10 minutes, or belongs to a revoked or rotated account. A malformed confirm form gets the same page with `400`. |
| `403` | Could not submit key settings | The form did not come from this site's own page, or its form token was missing or wrong. |
| `400`, `413`, `415` | Form could not be read | The form had missing, repeated or unexpected fields, was larger than 2 KiB, or was not a plain HTML form. |
| `400` | Action unavailable | The address named no known action. |
| `409` | A key is already configured | Set was chosen while a key exists. Use Replace key. |
| `409` | There is no configured key | Replace or clear was chosen with no key stored. Use Set key. |
| `409` | Settings changed | The form is older than the last change to the key. Open the settings page again. |
| `409` | A video is still in progress | The key cannot change while one of your videos is running. Try again when it finishes. |
| `503` | OpenRouter settings unavailable | An unexpected failure. The operator's log has the details. |

These come back on the key form itself, with the key field empty:

| HTTP status | Message | What it means |
|---|---|---|
| `400` | Key format looks incorrect | The value is not shaped like an OpenRouter API key. |
| `400` | OpenRouter rejected the key | OpenRouter does not recognize the key, or it is disabled. |
| `400` | This key has expired | Enter an active key. |
| `400` | This key is for account management | Enter a regular API key that can generate videos. |
| `503` | OpenRouter verification is unavailable | OpenRouter could not be reached. Try again shortly. |

## For the operator

### What the service needs

| Setting | Value |
|---|---|
| `OPENROUTER_KEY_ENCRYPTION_SECRET` | 32 random bytes in standard base64. It wraps every stored key. |
| `PUBLIC_ORIGIN` | The origin users reach the service on, such as `https://<SERVICE_HOST>`, with no path. `http` is accepted only for `localhost`, `127.0.0.1` and `[::1]`. |

Generate the secret locally and enter it through the host's secret flow:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

The service refuses to start when the secret is not exactly 32 bytes, or when it holds the same bytes as `ADMIN_BEARER_TOKEN`. The migration job never receives it.

Keep the secret with the database it protects. Losing or changing it makes every stored key unreadable: `get_openrouter_key_status` then reports `unavailable`, and each user must replace or clear their key. There is no re-encryption tool.

`PUBLIC_ORIGIN` builds the settings links and is the only origin the settings forms accept. Open the links on exactly that origin.

### How keys are kept

- Each key is encrypted with AES-256-GCM under `OPENROUTER_KEY_ENCRYPTION_SECRET` and bound to its user and revision, so a row copied to another user cannot be decrypted. Only the last four characters are stored in clear.
- Every set, replace and clear makes a new revision. A form carries the revision it was loaded with, and a stale form is refused before the key is sent to OpenRouter.
- Settings links and sessions are stored only as SHA-256 hashes. The session cookie is `__Host-` prefixed, `HttpOnly`, `Secure` and `SameSite=Strict`.
- A key is never accepted in chat, in tool arguments or in a URL, and never written to a log or sent back in a page or tool answer.
- The pages carry no JavaScript, cannot be framed, are never cached, and accept form posts only from `PUBLIC_ORIGIN` with a per-session form token.

### Revocation and token rotation

Revoking a user or rotating their MCP token ends every open settings session and every unused settings link of that user at once. Tool calls with a revoked or replaced token fail with `401`. A key change already in flight when the user is revoked is refused with the **Settings link needed** page.

The stored key is kept after revocation, so a video job accepted earlier can still finish with the key it started with.

### Active video jobs

A key change is refused while the user has active video jobs, so a running job keeps the key it was accepted with. A job is active while it is reserved, submitted, or sent with no answer known. The service does not follow a real job to its end yet, so a job that OpenRouter accepted stays active. In test mode a fixture job stops being active 5 seconds after it was submitted, or 60 seconds after it was reserved when it was never sent.

### Test mode

With `MEDIA_PROVIDER=fake` the service never contacts OpenRouter, and the settings page says that video generation is in test mode. A synthetic key of the form `sk-or-v1-<16 or more letters or digits>` is accepted with a fixed allowance. Ending it in `-invalid`, `-expired`, `-management` or `-unavailable` produces that outcome instead.
