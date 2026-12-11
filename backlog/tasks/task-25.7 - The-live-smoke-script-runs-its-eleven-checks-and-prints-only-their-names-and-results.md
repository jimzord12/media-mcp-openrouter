---
id: TASK-25.7
title: >-
  The live smoke script runs its eleven checks and prints only their names and
  results
status: Done
assignee: []
created_date: '2026-12-10T23:08:57Z'
updated_date: '2026-12-11T00:29:27Z'
labels: []
dependencies: []
parent_task_id: TASK-25
type: feature
ordinal: 105000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 7 of Milestone 3 (TASK-25). Spec 4.2 'The live smoke script'. Criterion L5 (and L6's Delivery part). Files: shared/scripts/smoke-live.mjs (new); tests: a new shared/tests/integration/smoke-live.spec.ts and support modules in shared/tests/support/. Cites TASK-24.3's C26 (output and exit codes) and TASK-24.4's S6 (command and env). Depends on Tasks 2 and 6. Broken cases come from a stub server or test doubles inside the spec, never product code.
Way: Contract First. Way Signals: 1 yes (release.yml's smoke step and the deploy summary read its env and output); 2 yes (it carries the smoke user's token and checks the admin refusals); 3 yes (its refusals and exit codes); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Run as S6 invokes it (no argument, the six env names, SMOKE_ALLOW_LOOPBACK_HTTP=1 only in the test) against the app started in the test process with an injected s3 double: full prints the eleven C26 check lines then smoke: passed and exits 0; basic runs checks 1 to 3. Proof: shared/tests/integration/smoke-live.spec.ts
- [x] #2 Each of the eleven broken cases of L5 fails exactly its check: that line says fail, every other check passes, smoke: failed, exit 1. Proof: the same spec
- [x] #3 An origin that is not HTTPS (outside the loopback allowance), an empty origin, a bad version or run ID, or full with no token: exit 2, smoke: refused: <word>, no request made. Proof: the same spec
- [x] #4 Every link it receives is masked with ::add-mask:: before anything else about it is printed, and stdout and stderr never hold the origin, the token, a link or a reply body. Proof: the same spec, marker strings
- [x] #5 It imports only node: built-ins and uses no API newer than Node 20. Proof: the same spec reads the file
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
# Task Contract: TASK-25.7, the live smoke script
Approved by the Team lead on 2026-12-11.

Task: "The live smoke script runs its eleven checks and prints only their names and results" (Milestone 3, TASK-25). Spec 4.2 "The live smoke script" and L5 (spec section 6). Draft by the Implementer, for the Team lead's examination.

## Earlier clauses this contract builds to (cited, not restated)

- **TASK-24.3, C26**: the stdout format (check lines, final line, refusal line), `basic` = checks 1 to 3, `full` = 1 to 11, exit codes 0/1/2, and that other lines such as `::add-mask::` may appear. This contract does not change it.
- **TASK-24.4, S6**: the command `node shared/scripts/smoke-live.mjs` with no argument, run from the repository root; the runner's own Node, built-ins only, no API newer than Node 20, no file read but its own modules; the six env names and their forms; `SMOKE_ALLOW_LOOPBACK_HTTP` as the one other name; stderr never parsed; 10 minutes. This contract does not change it.
- **TASK-25.2, C3 and C4**: `createService(config, { logger, database, uploadObjects })` uses the injected store, and `get_service_info` reports `upload_storage` from that store's `kind`. Context for the harness (H1) and check 6.
- **TASK-25.6, C1 and C2**: `/readyz` answers 200 `{"status":"ready"}` or 503 `{"status":"not_ready"}`, one key, no reason. Context for check 1.

Cited clauses are context: they get no new test here. Every clause below (C1 to C16, H1 to H4) is this Task's own. C1 to C9 are the script's interface; H1 to H4 and C10 to C16 are the outcomes the tests pin.

## Interface

**C1. The file and its form.**
- One new file, `shared/scripts/smoke-live.mjs`: an ES module that runs on load and exports nothing. It is driven only as S6 invokes it, as a child process; it is not importable as a library. (Reason: S6 is the only interface `release.yml` uses, the tests drive it the same way, and an importable form would need a main-module guard and an API nothing else calls.)
- It imports only `node:` built-ins, through static `import` statements. It has no dynamic `import(`, no `require(`, and imports none of `node:fs`, `node:fs/promises`, `node:child_process`, `node:worker_threads`, `node:module`, `node:net`, `node:http`, `node:https`, `node:zlib` (C9). Requests go through the global `fetch`.
- No API newer than Node 20. In particular its text holds none of these strings: `URL.parse(`, `Promise.withResolvers`, `Promise.try`, `Array.fromAsync`, `Object.groupBy`, `Map.groupBy`, `import.meta.main`, `RegExp.escape`, `Error.isError`, `navigator`, `WebSocket`, `Iterator.from`, `Float16Array`, `.union(`, `.intersection(`, `.difference(`, `.symmetricDifference(`, `.isSubsetOf(`, `.isSupersetOf(`, `.isDisjointFrom(`, `getOrInsert`.
- The env names it reads are exactly the seven of S6 (the six plus `SMOKE_ALLOW_LOOPBACK_HTTP`). So the set of distinct matches of `/SMOKE_[A-Z_]+/g` in its text is exactly `SMOKE_ORIGIN`, `SMOKE_MCP_TOKEN`, `SMOKE_CHECKS`, `SMOKE_PERSIST_FROM`, `SMOKE_VERSION`, `SMOKE_RUN_ID`, `SMOKE_ALLOW_LOOPBACK_HTTP`.
- It passes `pnpm run format` and `pnpm run lint` in `shared/` (both already cover `scripts/`).

**C2. Reading the env, and the refusals.** Unset counts as `''`. Values are used as given, with no trimming. The rules are checked in this order; the first that fails refuses. A refusal prints exactly one stdout line, `smoke: refused: <word>`, nothing on stderr, makes no request, and exits 2.

| Order | Name | Rule | Word when it fails |
|---|---|---|---|
| 1 | `SMOKE_CHECKS` | `basic` or `full` | `bad-checks` |
| 2 | `SMOKE_ORIGIN` | `''` | `no-origin` |
| 3 | `SMOKE_ORIGIN` | Only characters 0x21 to 0x7e; `new URL(value)` does not throw; no username or password; with one trailing `/` removed (if present), the value equals the parsed URL's `origin`, compared case-insensitively. So no path, query, fragment or default port | `bad-origin` |
| 4 | `SMOKE_ORIGIN` | The protocol is `https:`, or the loopback allowance holds: `SMOKE_ALLOW_LOOPBACK_HTTP` is exactly `1` and the value matches `^http://127\.0\.0\.1:[0-9]{1,5}/?$` with a port from 1 to 65535. Nothing else gets the allowance: not `localhost`, not another address, not another value of the variable | `origin-not-https` |
| 5 | `SMOKE_VERSION` | `^v[0-9]+\.[0-9]+\.[0-9]+$` and at most 32 characters | `bad-version` |
| 6 | `SMOKE_PERSIST_FROM` | `''`, or the rule of row 5 | `bad-persist-from` |
| 7 | `SMOKE_RUN_ID` | `^[0-9]{1,20}$` | `bad-run-id` |
| 8 | `SMOKE_MCP_TOKEN`, `full` only | not `''` | `no-smoke-token` |
| 9 | `SMOKE_MCP_TOKEN`, `full` only | `^mmcp_[A-Za-z0-9_-]{43}$` (the form `issueToken` gives) | `bad-smoke-token` |

- In `basic` the token is never read or checked: `basic` with an empty or malformed token runs.
- `ORIGIN` below is the parsed URL's `origin` (lower-case, no trailing slash). Every request goes to `ORIGIN` plus a path, or to a link that has passed the link rule (C5).

**C3. The run.**
- `basic` runs checks 1 to 3, `full` runs 1 to 11, one at a time, in order (C26).
- **No check depends on another.** Each check makes its own requests, and every check runs whatever the earlier ones gave. So a failed check is one `fail` line and the run continues; every check line of the mode always appears. (Checks 6 to 11 call tools without the initialize of check 5: the server is stateless, `legacy: 'stateless'` in `shared/src/mcp/server.ts`, and issues no session ID.)
- Inside one check, the requests are made in the order C7 lists, and the first failure ends that check as `fail`. The one exception: check 10's `submit` is made even when its `lookup` failed (C7, check 10).
- After the last check line it prints `smoke: passed` when every check run passed, else `smoke: failed`, and exits 0 or 1 (C26).

**C4. What it prints.**
- **Stdout holds only these lines**, each ended by `\n`, no blank line:
  - `::add-mask::<link>` lines (C5);
  - the C26 check lines `smoke: check <n> <name>: pass|fail`, with the names of C7;
  - the C26 final line; or, alone, the refusal line (C2).
- **The token** (`SMOKE_MCP_TOKEN`) appears in no stdout or stderr line, ever. **The origin** (the `SMOKE_ORIGIN` value and `ORIGIN`) appears in stdout only inside `::add-mask::` lines (as the start of a masked link), and never in stderr. The script does not `::add-mask::` the origin or the token itself: both are `secrets.` values the runner already masks (S7), and echoing them would write them into `smoke-output.txt`, which `release.yml` keeps through `tee`.
- **Stderr holds only**, for each failed check, exactly one line `smoke-live: check <n> <reason>`, with `<reason>` one of: `timeout` (a request passed its time, C6), `network` (`fetch` rejected otherwise), `status` (an HTTP status other than the expected one), `reply` (a body or reply that is too large, cannot be parsed, has the wrong shape, is a JSON-RPC error, or is a tool result with `isError: true`), `value` (a field differs from its expected value), `link` (a link fails the link rule). Prefix `smoke-live:`, not `smoke:`, so no stderr line can be mistaken for a C26 line. A passing check and a refusal print nothing on stderr.
- **Never printed**, on either stream: a reply body or any part of one other than a masked link, an HTTP header, a URL other than in an `::add-mask::` line, an error's message, stack or cause, an assertion diff. The script catches every error itself; nothing it does lets Node print an uncaught error.
- The process ends by itself after the final line with the exit code (it may call `process.exit` only once its stdout writes have completed).

**C5. Links: masking and the link rule.**
- **Which values are links:** `upload_url` in `create_upload_link`'s reply, `settings_url` in `get_openrouter_key_status`'s reply, and `playback_url` in every `mobile_fixture` reply (check 10's lookup and submit, check 11's submit). A field counts whenever the reply's `structuredContent` holds it as a string, whether or not the check passes.
- **Masking:** a link that is 1 to 2048 characters with none in 0x00 to 0x20 or equal to 0x7f is printed as `::add-mask::<link>` (the exact string received) as soon as its reply is parsed: before its check's result line, before any request to it, and before anything else about it. A link that breaks this character rule is never printed or masked (printing it would leak its parts); it fails its check with `link`. A link already masked earlier in the run may be masked again.
- **The link rule** (checks 8, 9 and 11 judge their link by it; check 10's links are only masked): the masking condition holds; `new URL(link)` does not throw; its `origin` equals `ORIGIN`; no username or password; plus the check's own path rule in C7. A link whose origin differs from `ORIGIN` fails its check with `link`, and **no request is ever sent to it**, so no grant, key or token goes to another host.

**C6. Requests.**
- Every request is sent with `redirect: 'manual'`: a 3xx is an unexpected status (`status`), never followed, so no header (the `x-api-key` above all) goes to a redirect target.
- Each request, body read included, has 15 seconds (`AbortSignal.timeout(15000)`); past it the check fails with `timeout`. A response body over 1 MiB fails with `reply`.
- At most 20 requests in a `full` run (C7's counts), so at most 300 s of request time: within S6's 10 minutes.
- Every request's body is read or cancelled before the next request.
- The script sends no identity header of `callerIdentityHeaders` and no `mcp-session-id`.

**C7. The eleven checks.** `TOKEN` is `SMOKE_MCP_TOKEN`. "Status `s`, JSON `X`" means: the status is exactly `s`, and the body parses as JSON and deep-equals `X` (same keys, no extra key).

MCP requests (checks 2, 5 to 11) are `POST ORIGIN/mcp` with `content-type: application/json` and `accept: application/json, text/event-stream`; `x-api-key: TOKEN` unless the check says otherwise; and `mcp-protocol-version: 2025-06-18` on every MCP request except `initialize`. The body is one JSON-RPC 2.0 message; requests carry a numeric `id`, unique within the run. A tool call is `{"jsonrpc":"2.0","id":<id>,"method":"tools/call","params":{"name":<tool>,"arguments":<args>}}`. **Reading an MCP reply** (to a request with an `id`; the notification of check 5 has its own rule): status 200; when the `content-type` starts with `application/json`, the body is the message; when it starts with `text/event-stream`, the body is split into events at blank lines, each event's `data:` lines are joined with `\n` and parsed as JSON, and the message is the first whose `id` equals the request's. No such message, or any other content type, is `reply`. The message must have `result` and no `error`. For a tool call, `result.isError` must not be `true` and `result.structuredContent` must be a plain object, called the **payload** below. The fixed values: protocol version `2025-06-18`; `clientInfo` `{"name":"media-mcp-smoke","version":"1"}`; `capabilities` `{}`.

| n | `<name>` | `basic` | Requests, in order (count) | Passes when |
|---|---|---|---|---|
| 1 | `health-and-readiness` | yes | `GET ORIGIN/healthz`; `GET ORIGIN/readyz` (2) | `/healthz`: status 200, JSON `{"status":"ok"}`. `/readyz`: status 200, JSON `{"status":"ready"}`, so a `reason` key, or any other key, fails it |
| 2 | `mcp-refuses-bad-key` | yes | An `initialize` request (body as in check 5) with no `x-api-key`; the same with `x-api-key` set to a wrong key: `mmcp_` followed by `randomBytes(32).toString('base64url')`, made fresh for the run (2) | Both answer status 401 |
| 3 | `admin-refuses-no-token` | yes | `GET ORIGIN/admin/users` with no `authorization` and no `x-api-key` (1) | Status 401 |
| 4 | `admin-refuses-user-token` | no | `GET ORIGIN/admin/users` with `authorization: Bearer TOKEN` (1). A GET only: a wrongly accepted request must not create anything | Status 401 |
| 5 | `mcp-tool-list` | no | `initialize` with `params` `{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"media-mcp-smoke","version":"1"}}`; the notification `{"jsonrpc":"2.0","method":"notifications/initialized"}` (no `id`); `tools/list` (3) | `initialize`: `result.protocolVersion` is `2025-06-18` and `result.serverInfo.name` is `media-mcp-shared`. The notification: status 202. `tools/list`: no `nextCursor`, and the `name`s of `result.tools` are exactly, as a set with no duplicate, the nine `get_service_info`, `get_account`, `get_openrouter_key_status`, `set_openrouter_key`, `replace_openrouter_key`, `clear_openrouter_key`, `create_upload_link`, `inspect_upload`, `mobile_fixture`. An extra, a missing or a repeated tool fails it |
| 6 | `service-info` | no | `get_service_info` with `{}` (1) | Payload `provider_mode` is `fake` and `upload_storage` is `s3` |
| 7 | `account` | no | `get_account` with `{}` (1) | Payload `label` is exactly `smoke` (C8) and `user_id` matches `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$` |
| 8 | `openrouter-key-status` | no | `get_openrouter_key_status` with `{}` (1). The settings link is masked and judged, never opened | Payload `settings_url` passes the link rule, with pathname `/settings/open` and a non-empty `grant` search parameter. Its `status` is not judged (the smoke user needs no key, spec 4.2) |
| 9 | `upload` | no | `create_upload_link` with `{}`; `GET ORIGIN/uploads/open` (no fragment: the page); `POST ORIGIN/uploads/open` with headers `origin: ORIGIN`, `x-upload-grant: <grant>`, `x-upload-role: reference`, `content-type: image/png`, and the C9 PNG as body; `inspect_upload` with `{"reference": <reference>}` (4) | `upload_url` passes the link rule, with pathname `/uploads/open`, empty search, and a fragment whose `grant` (`new URLSearchParams(hash.slice(1)).get('grant')`) matches `^[A-Za-z0-9_-]{1,128}$`. The page: status 200, `content-type` starting `text/html`. The POST: status 201, JSON object whose `reference` is a string of 1 to 512 characters. `inspect_upload`'s payload: `reference` equals that reference, `role` is `reference`, `content_type` is `image/png`, `byte_length` is 107, `width` 4, `height` 3 |
| 10 | `persistence` | no | When `SMOKE_PERSIST_FROM` is set: `mobile_fixture` `{"action":"lookup","request_id":"smoke-persist-<SMOKE_PERSIST_FROM>"}`. Then always: `mobile_fixture` `{"action":"submit","request_id":"smoke-persist-<SMOKE_VERSION>","prompt":<SMOKE_PROMPT>}` (2, or 1 when unset). In both IDs every `.` of the version is written `_` (`v1.0.0` gives `smoke-persist-v1_0_0`) | The lookup (when made): payload `request_id` is the looked-up ID and `prompt` is exactly `SMOKE_PROMPT`; an unknown ID (an `isError` reply) or another prompt fails it. The submit: payload `request_id` is the submitted ID and `prompt` is `SMOKE_PROMPT`. Both must hold. The lookup comes first, so this run's own submit can never satisfy it, and the submit is made even when the lookup failed, so the next run finds this version's job. With `SMOKE_VERSION` equal to `SMOKE_PERSIST_FROM` (a rollback, or a rerun), the lookup finds the job and the submit returns the same job |
| 11 | `fixture-playback-range` | no | `mobile_fixture` `{"action":"submit","request_id":"smoke-run-<SMOKE_RUN_ID>","prompt":<SMOKE_PROMPT>}`; `GET <playback_url>` exactly as received, with `range: bytes=0-1` (2) | The submit's payload `request_id` and `prompt` as sent; `playback_url` passes the link rule, with pathname `/playback/fixture/smoke-run-<SMOKE_RUN_ID>` and non-empty `exp` and `sig` search parameters. The GET: status 206, `content-range` matching `^bytes 0-1/[0-9]+$`, body exactly 2 bytes. A 200 (ranges ignored) fails it. A rerun of the same run ID gets the same job back and passes |

**C8. The fixed values.**
- `SMOKE_PROMPT` is exactly `Media MCP live smoke check`. It never changes from one version of the script to the next: check 10 of a later version looks up the job an earlier version submitted, and compares this prompt.
- The smoke user's label is exactly `smoke`. Check 7 can only tell the right account from another by a value the script knows, and S6 gives it no seventh name. So the smoke user is created with `POST /admin/users` `{"label":"smoke"}`; TASK-25.8's runbook must say so (see Decisions).

**C9. The synthetic PNG.** Built in memory by the script, with no file read and no `node:zlib` (so its bytes do not depend on the runner's zlib): 4 by 3 pixels, 8-bit RGB (colour type 2), every pixel `#2a6b9c`, filter byte 0 on each row; the image data is one zlib stream of a single stored (uncompressed) deflate block: header `78 01`, then `01`, then LEN 39 and its one's complement as little-endian 16-bit numbers, then the 39 raw bytes, then the Adler-32 of those bytes, big-endian; chunks `IHDR`, `IDAT`, `IEND`, each with its CRC-32 computed by the script. The result is exactly these 107 bytes (hex):

```
89504e470d0a1a0a0000000d49484452000000040000000308020000003b963991
00000032494441547801012700d8ff002a6b9c2a6b9c2a6b9c2a6b9c002a6b9c2a
6b9c2a6b9c2a6b9c002a6b9c2a6b9c2a6b9c2a6b9c11a80e4d37a211ac00000000
49454e44ae426082
```

(Proved in the Implementer's probe: the service's `validateUploadImage` accepts it as `image/png`, 4 by 3, and `inspect_upload` reports `byte_length` 107.) The script may hold the bytes as this constant or build them; either way they are these bytes.

## The tests: harness and cases

The spec `shared/tests/integration/smoke-live.spec.ts`; shared harness code, the stub server and its doubles in `shared/tests/support/` (for example `shared/tests/support/smoke.ts`), never in `shared/src/`.

**H1. The service under test.** Started in the test process: a migrated database from `createTestDatabase` and `runMigrations`; `loadConfig({ ...required, PUBLIC_ORIGIN: origin })` (fixture mode, `NODE_ENV: 'test'`); `createService(config, { logger: captureLog().logger, database, uploadObjects })` with an s3-kind double that keeps bytes in memory, `{ ...createFakeUploadObjectStore(), kind: 's3', namespace: 's3:' + 64 hex characters }` (TASK-25.2 C3, C4). It is served by `serve` from `@hono/node-server` on `127.0.0.1` at a free port, and `origin` is `http://127.0.0.1:<that port>`, the same value the child gets as `SMOKE_ORIGIN`, so the links the service builds point back at it. The server's `fetch` handler is the app's, or the **stub**: a wrapper that answers some requests itself or rewrites a request or an answer of the app, as each broken case says, and forwards all else unchanged.

**H2. The smoke user.** Created through the app's own route: `POST /admin/users` with `authorization: Bearer <ADMIN_BEARER_TOKEN>` and `{"label":"smoke"}`, status 201; its `token` is `TOKEN`.

**H3. Running the script.** As S6 does: `process.execPath` with the single argument `shared/scripts/smoke-live.mjs`, `cwd` the repository root (the parent of `shared/`), and an env holding exactly `SMOKE_ORIGIN`, `SMOKE_MCP_TOKEN`, `SMOKE_CHECKS`, `SMOKE_PERSIST_FROM`, `SMOKE_VERSION`, `SMOKE_RUN_ID` and `SMOKE_ALLOW_LOOPBACK_HTTP=1` (plus `SystemRoot` copied from the parent on Windows only), nothing inherited. It must be spawned **asynchronously** (`spawn`/`execFile`, never `spawnSync`): the service answers from the same process. The run gives stdout, stderr and the exit code.

**H4. Reading the output.** Every case asserts C4 on its run: each stdout line is a C26 line or `::add-mask::` followed by a link; each stderr line matches `^smoke-live: check ([1-9]|1[01]) (timeout|network|status|reply|value|link)$`; `TOKEN` appears in neither stream; `origin` appears in no stderr line and only in `::add-mask::` lines of stdout.

**Cases.** Each is an outcome the tests pin. Unless it says otherwise, a case runs `full` against the H1 service with `TOKEN`, `SMOKE_PERSIST_FROM` `''`, and its own `SMOKE_VERSION` and `SMOKE_RUN_ID`.

**C10. Passing runs** (criterion 1).
- a. `full`, version `v1.0.0`, persist_from `''`: stdout's C26 lines are exactly `smoke: check 1 health-and-readiness: pass` to `smoke: check 11 fixture-playback-range: pass` with the C7 names, then `smoke: passed`; exit 0; stderr empty.
- b. Then `full`, version `v1.0.1`, persist_from `v1.0.0`: the same, exit 0 (the lookup finds a's job).
- c. Then `full`, version `v1.0.1`, persist_from `v1.0.1` (a rollback's or rerun's values) and the run ID of a: the same, exit 0.
- d. `basic`, with `SMOKE_MCP_TOKEN` `''`: exactly checks 1 to 3 pass, then `smoke: passed`, exit 0.

**C11. Masking** (criterion 4), on runs a and b of C10.
- The `::add-mask::` lines are exactly one per link received: in run a four (check 8's settings link, check 9's upload link, check 10's submit, check 11's submit), in run b five (check 10's lookup too).
- Each masked value starts with `origin + '/'`, and has the path of its kind (`/settings/open`, `/uploads/open`, `/playback/fixture/`).
- Each `::add-mask::` line comes before the check line of the check whose reply held it.
- No other stdout line holds `origin`, `/uploads/open`, `/settings/open`, `/playback/`, `grant=`, `sig=`, the account's `user_id`, `SMOKE_PROMPT`'s text, or the upload reference prefix `mmup_`; H4 holds.

**C12. Each broken case fails exactly its check** (criterion 2). In each: the C26 lines show check `n` as `fail` and the ten others as `pass`, then `smoke: failed`; exit 1; stderr is exactly one line, `smoke-live: check <n> <reason>` with any reason of C4. The double or stub that produces it:

| n | Broken case (L5) | Produced by |
|---|---|---|
| 1 | `/readyz` with a reason | The stub answers `GET /readyz` with 200 `{"status":"ready","reason":"migrations_pending"}` |
| 2 | `/mcp` that accepts a wrong key | The stub forwards a `/mcp` request whose `x-api-key` is missing or is not `TOKEN` with `x-api-key: TOKEN` |
| 3 | `/admin/users` that answers without a token | The stub answers `GET /admin/users` that has no `authorization` header with 200 `{"users":[]}` |
| 4 | `/admin/users` that answers the user token | The stub answers `GET /admin/users` with `authorization: Bearer TOKEN` with 200 `{"users":[]}` |
| 5 | An extra tool | The stub adds `{"name":"extra_tool","inputSchema":{"type":"object"}}` to the `result.tools` of the app's answer to a `tools/list` request |
| 6 | `upload_storage: "memory"` | A service built without the injected store (TASK-25.2 C4: `memory`), otherwise as H1; or the stub setting `upload_storage` to `memory` in `get_service_info`'s payload. Either gives the outcome |
| 7 | A wrong account | `SMOKE_MCP_TOKEN` is the token of a second user created through `/admin/users` with another label (for example `smoke-other`) |
| 8 | No settings link | The stub removes `settings_url` from `get_openrouter_key_status`'s payload |
| 9 | An upload that `inspect_upload` does not see | The stub replaces the `reference` in the app's 201 answer to `POST /uploads/open` with a well-formed reference of no upload (`mmup_` and a fresh UUID) |
| 10 | A missing persistence job | `SMOKE_PERSIST_FROM` names a version never submitted (for example `v9.9.9`); no stub |
| 11 | A playback link that ignores ranges | The stub forwards `GET /playback/...` without its `range` header, so the app answers 200 |

When the stub rewrites a tool payload (cases 5, 6 if so chosen, 8) it changes both `structuredContent` and the JSON text content, keeping the answer's content type (event stream).

**C13. Check 10's other outcomes** (criterion 2, the persistence rules).
- a. After C12's case 10 (persist_from `v9.9.9`, version `v2.0.0`), a run with persist_from `v2.0.0` passes check 10: the failed run still submitted its own job.
- b. A job `smoke-persist-v8_8_8` submitted for the smoke user with a prompt other than `SMOKE_PROMPT` (through `connectClient` from `shared/tests/support/mcp.ts`), then a run with persist_from `v8.8.8`: only check 10 fails.

**C14. No request leaves the origin** (criterion 4, C5's link rule). A service whose `PUBLIC_ORIGIN` is the origin of a second loopback server that counts the requests it gets, while the child's `SMOKE_ORIGIN` is the service's own origin: checks 8, 9 and 11 fail (each with `link` on stderr), the eight others pass, `smoke: failed`, exit 1, and the counting server gets no request.

**C15. Refusals** (criterion 3). For each row: exit 2, stdout exactly `smoke: refused: <word>\n`, stderr empty, and a loopback server that counts requests gets none: in the rows that do not change the origin it is the `SMOKE_ORIGIN` (with the allowance set); in the two loopback origin rows it listens on the port they name. One value is wrong; the others are those of C10 a.

| Input | Word |
|---|---|
| `SMOKE_CHECKS` `all` | `bad-checks` |
| `SMOKE_ORIGIN` `''` | `no-origin` |
| `SMOKE_ORIGIN` `https://media.example.test/path` | `bad-origin` |
| `SMOKE_ORIGIN` `http://127.0.0.1:<port>` with `SMOKE_ALLOW_LOOPBACK_HTTP` unset | `origin-not-https` |
| `SMOKE_ORIGIN` `http://localhost:<port>`, allowance set | `origin-not-https` |
| `SMOKE_ORIGIN` `http://media.example.test`, allowance set | `origin-not-https` |
| `SMOKE_VERSION` `1.0.0` | `bad-version` |
| `SMOKE_PERSIST_FROM` `v1.0` | `bad-persist-from` |
| `SMOKE_RUN_ID` `12a` | `bad-run-id` |
| `full`, `SMOKE_MCP_TOKEN` `''` | `no-smoke-token` |
| `full`, `SMOKE_MCP_TOKEN` `not-a-token` | `bad-smoke-token` |

**C16. The file's text** (criterion 5). The spec reads `shared/scripts/smoke-live.mjs` and asserts C1: every import specifier starts with `node:` and is none of the forbidden ones; no `require(` and no `import(`; none of C1's newer-API strings; the set of `SMOKE_[A-Z_]+` names is exactly the seven.

## Notes for the Implementer (rules of C4 to C7 that no case above is asked to pin)

- The 15-second timeout, the 1 MiB cap, `redirect: 'manual'` and the character rule for links are in C5 and C6; the cases above exercise them only through their outcomes (C14). Edge-case Search may add more.
- The script writes each line with one write call; the final line and exit code come after every check line.

## Decisions taken in this contract

1. **Child process only, no exports** (C1), for the reason given there.
2. **The MCP dialect is the 2025-06-18 stateless handshake**, raw JSON-RPC over `fetch`: what `createMcpHandler(..., { legacy: 'stateless' })` serves and what Claude's connectors use. The probe showed: answers come as `text/event-stream` with one `event: message`; `accept` must name both types (else 406); the notification gets 202; no session ID. The script also accepts a plain JSON answer, so a server change to JSON answers does not break it.
3. **No check depends on another**, so every broken case fails exactly its check (criterion 2) and a live failure shows every independent result. Checks 6 to 11 each call their tool directly, relying on the stateless server.
4. **The origin and the token are not echoed in `::add-mask::`**, against the brief's recommendation: the runner already masks both as secrets, the script never prints them, and an `::add-mask::` line would write them, the long-lived token above all, into the `tee`'d output file. Links are masked whole, so the origin appears in stdout only inside masked links (C4).
5. **The smoke user's label is fixed to `smoke`** (C8), the only way check 7 can fail for a wrong account without a seventh env name. TASK-25.8's runbook must tell the owner to create the smoke user with exactly that label. The Team lead should carry this to TASK-25.8's brief.
6. **A link must be on `ORIGIN`** (C5): no request goes to a host the workflow did not name, and a service whose `PUBLIC_ORIGIN` differs from `SERVICE_PUBLIC_ORIGIN` fails live at checks 8, 9 and 11 instead of passing.
7. **Check 8 does not open the settings link**: it would redeem a grant and adds nothing the phone check (L7) does not cover. Check 9 does open the upload page (one GET) and posts as the page does.
8. **The PNG uses a stored deflate block** (C9), so its size, 107 bytes, is fixed whatever zlib the runner has, and `zlib.crc32` (newer than Node 20.0) is not needed.
9. **Check 4 is a GET**, so a broken admin boundary cannot make the live smoke run create a user.
10. **Refusal words**: `no-smoke-token` as S6 recommends; the others are C2's. The env order puts `SMOKE_CHECKS` first, since the token rules depend on it. `basic` never reads the token.
11. **Stderr words** are fixed (C4) and prefixed `smoke-live:`, so a merged log never holds a line the summary's C26 patterns could match.

## Criteria to clauses

- **Criterion 1** (S6 invocation; `full` passes eleven checks and exits 0; `basic` runs 1 to 3): C1, C2, C3, C6, C7, C8, C9; harness H1 to H3; tests C10.
- **Criterion 2** (each of the eleven broken cases fails exactly its check): C3, C7, C8; tests C12, C13.
- **Criterion 3** (refusals: non-HTTPS outside the loopback allowance, empty origin, bad version or run ID, `full` with no token): C2; tests C15.
- **Criterion 4** (every link masked first; no origin, token, link or reply body printed): C4, C5, C6; tests C11, C14, and H4 on every run.
- **Criterion 5** (only `node:` built-ins, nothing newer than Node 20): C1; tests C16.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit f4c4657933f3c70a97b3add9c77b9f696d103ede, 2026-12-11T00:05Z (UTC).

Referee Rounds: 1 (green, joined at 12dbef9; integration twice, no scratch database left). Tests shown failing at f4c4657: all 34 (no script); against a stand-in, 6 planted faults each caught. Run on Node 22.23.5 by the Team lead: the script loads and refuses (origin-not-https, exit 2); the no-newer-than-Node-20 rule is otherwise shown by C16's text scan.
<!-- SECTION:NOTES:END -->
