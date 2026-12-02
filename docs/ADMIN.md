# Administering shared users

The shared service has no sign-up. The owner creates each account through `/admin/*` and hands the user their access token privately. The accounts are the allowlist.

## Credentials

| Credential | Sent as | Reaches |
|---|---|---|
| Admin token | `Authorization: Bearer <ADMIN_TOKEN>` | `/admin/*` only |
| User token | `x-api-key: <USER_TOKEN>` | `/mcp` only |

The admin token is the `ADMIN_BEARER_TOKEN` runtime secret: 32 random bytes as base64url or hex. Generate it locally and enter it through the host’s secret flow.

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

A user token starts with `mmcp_` and carries 256 random bits. The service stores its SHA-256 hash and the last four characters. The token appears once, in the response that issues it. If a user loses it, rotate it.

Neither credential works in the other’s place. Requests that carry an identity header such as `oai-authenticated-user-id` are refused with `400`, with or without a valid token.

## Operations

Set the origin and read the admin token without echoing it or saving it to shell history.

```sh
ORIGIN=https://<SERVICE_HOST>
read -rs ADMIN_TOKEN
```

Create a user. The label is 1 to 80 letters, digits, spaces, or `._@-`, and must be unique.

```sh
curl -sS -X POST "$ORIGIN/admin/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"label":"<USER_LABEL>"}'
```

The `201` response holds `user.id` and `token`. Copy the token to the user now.

List users. The response shows status and the token hint, never a token or hash.

```sh
curl -sS "$ORIGIN/admin/users" -H "Authorization: Bearer $ADMIN_TOKEN"
```

Rotate a token. The old token stops working in the same instant, and the new one is shown once.

```sh
curl -sS -X POST "$ORIGIN/admin/users/<USER_ID>/rotate-token" -H "Authorization: Bearer $ADMIN_TOKEN"
```

Revoke a user. Their next request fails with `401`, including the next request from a client that was already connected.

```sh
curl -sS -X POST "$ORIGIN/admin/users/<USER_ID>/revoke" -H "Authorization: Bearer $ADMIN_TOKEN"
```

A revoked user cannot be rotated back in (`409`). Create a new account under a different label instead.

| Status | Meaning |
|---|---|
| `400` | The body is not `{"label": "..."}`, or the request carried an identity header |
| `401` | Missing or wrong credential |
| `404` | No user has this ID |
| `409` | The label is taken, or the user is revoked |
| `413` | The request body is over 16 KiB |
