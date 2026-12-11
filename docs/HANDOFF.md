# Media MCP OpenRouter engineering handoff

Since the Switch to the JZ Software Factory (TASK-22), the project works by [the JZ Software Factory](../jz-software-factory/README.md), with its choices in [the Project Choices](project/project-choices.md) and its decision rights in [project/decision-rights.md](project/decision-rights.md). What this file says below about the Company protocol, its manager, its team leads and its task lifecycle is history, kept for the record. The Company protocol's files are in Git history.

The remaining V1 work entered the factory as Work Requests DRAFT-7 to DRAFT-12, one for each of TASK-9, TASK-10, TASK-11, TASK-12, TASK-13 and TASK-15. Release Batch `v1-shared-service` took DRAFT-11 (TASK-13, the gated CI workflow) and DRAFT-12 (TASK-15, the first deploy in fixture mode); DRAFT-7 to DRAFT-10 wait in the Work Request Pool. The V1 specification is an Owner-approved Spec, as [the Project Choices](project/project-choices.md) say under Specs Approved Outside Planning. TASK-3 still waits on the owner's access, as below.

Current as of 2 December 2026. The `media-mcp-v1` branch was merged into `main` on 2 December 2026 and deleted. Work from a task branch cut from `main`, as the Company protocol describes. `main` carries the owner-private spending-limit fix published as Sites version 12. The shared service scaffold from TASK-4 is in [`shared/`](../shared): a Node 26 pnpm package with Hono, the MCP SDK v2, Drizzle, PostgreSQL migrations, a Dockerfile, and a Compose stack. TASK-5 added manually provisioned users, the [admin endpoints](ADMIN.md), `x-api-key` authentication on `/mcp`, and a user-scoped `mobile_fixture` tool. TASK-6 added per-user OpenRouter keys, entered on private [settings pages](SETTINGS.md) and managed through four MCP key tools. TASK-7 added the cached OpenRouter video model catalog and the capability validation described in [the model notes](MODELS.md), not yet wired into a tool, and a shared mutation runner (`pnpm run mutate`). TASK-2 added a fixture playback path: `mobile_fixture` returns a 10-minute signed link that plays the synthetic MP4 without a key, for the Android test; TASK-12 replaces or extends it with real playback. The remaining video features, the CI workflow, and the release are pending.

The owner approved [the V1 scope](V1-SPEC.md) after the readiness review. Production model default IDs are open. Gemini Omni 1.2 Flash is a candidate. The existing Worker model choices below are the Sites integration’s current behavior.

## Start here

1. Read [the V1 spec](V1-SPEC.md), [implementation plan](../tasks/plan.md), and `backlog task list --plain`. Use [the continuation prompt](NEXT-AGENT-PROMPT.md) to start from a fresh conversation.
2. Run `npm ci` and `npm test` on Node.js 26 to recheck the Sites baseline. Read [the Worker router](../src/worker.js), [the video service](../src/video-service.js), [the key store](../src/key-store.js), and [the hosting manifest](../.openai/hosting.json) before porting behavior.
3. TASK-4 is done after four review rounds, including the later switch to oxlint. TASK-5 is done after three review rounds. The owner narrowed its third criterion to rotation and job ownership, and moved the settings and media ownership checks to TASK-6 and TASK-12 as their fourth criteria. Every task goes through the review loop in the Company protocol before it is marked Done. TASK-6 is done after two review rounds, with its criterion 3 left for TASK-9 and TASK-10. TASK-7 is done after three review rounds, with the production default models and the verified reference models left to the owner. Continue with TASK-8 in `shared/`, and run `pnpm run smoke:compose` there to recheck the service. TASK-2, TASK-3, and TASK-14 still wait on the owner: the Northflank CLI has no login context and no Android device is attached. Claude authentication and attachment findings gate the shared tool contract. Fresh Plus Sites provisioning is a separate compatibility check.
4. Use synthetic media, `mobile_fixture`, `MEDIA_PROVIDER=fake`, and mocked OpenRouter responses. Reserve real generation for an explicitly approved model and spend limit.

## Manager's note

Written by the outgoing manager on 2 December 2026 for the first manager handover under the Company protocol. The incoming manager records the date it takes over at the end of this section.

**State of the work**

- `main` holds everything. There are no open pull requests, no task branches, and no team lead is running.
- Done: TASK-1, TASK-4, TASK-5, TASK-6, TASK-7. TASK-6's criterion 3 stays unchecked until TASK-9 and TASK-10 prove its job parts end to end. TASK-13 has its first slice merged (the pull-request checks) and stays To Do for the image build and release gating.
- Next: TASK-8.
- Waiting on the owner's access: TASK-2 (Android device and a personal Claude account), TASK-3 (a separate Plus account), TASK-14 (a private `npx --yes @northflank/cli@0.16.0 login --name media-mcp`).
- Deferred hardening is recorded in the notes of TASK-6, TASK-9, TASK-10 and TASK-14.

**What has run, and what has not**

TASK-6 was the first task under the protocol. The team lead and engineer flow, the conversation between team lead and manager, a task worktree, the retrospective reports and the manager handover all worked, with the gaps recorded in `docs/improvements/`. Not yet run: two team leads at the same time, and a team lead on the Fable model. Fix the protocol through a proposal in `docs/improvements/`, and take protocol changes to the owner, except as [decision rights](project/decision-rights.md#how-the-lists-change) allows.

**Decisions taken on the owner's behalf that the owner can still reverse**

- oxlint lints and Biome formats. The choice was delegated and made from a comparison on planted bugs.
- Fixture job refusals are thrown as exposed `AppError`, the same pattern as the user service. New features follow it.
- Admin request bodies are limited to 16 KiB.
- Shutdown gives in-flight requests five seconds before open MCP streams are ended.
- The first merge kept its four commits. Every later pull request is squash-merged.
- The pull-request checks do not run the Compose smoke test, because it builds the image. Run `pnpm run smoke:compose` locally before a task that touches the Dockerfile, Compose, migrations or startup is merged.

**Standing permissions and limits**

- Since 2 December 2026 the owner allows real OpenRouter calls in local test runs on a test-only key with a $5 limit set at OpenRouter, where they replace complex mocking. [The owner preferences](OWNER-PREFERENCES.md#testing-with-real-money) give the rules. The owner approved the matching line in `AGENTS.md` the same day. The `team-lead` profile still forbids calling OpenRouter, so a team lead needs that lifted by the owner, or the manager makes the real calls.
- What is still the owner's alone, and what the owner has pre-approved (the pull-request flow among it), is in [decision rights](project/decision-rights.md).
- The repository is public. Commits use the owner's GitHub noreply address. [The conventions](CONVENTIONS.md#local-setup-checks) say how to check it before the first commit.

**How the owner works**

- Wants an honest opinion and a recommendation, including disagreement with the owner's own proposals, each with a reason.
- Wants the manager to decide and keep working, and to report at milestones: a merged task, a real problem, or a decision only the owner can take.
- Prefers plain language and a concrete example when something technical needs a decision.
- Engineering rigor is balanced, for a hobby service with a few trusted users. Money, other users' data, secrets and saved work stay at full depth.
- Reads short replies only, one subject each, with any decision made eye-catching. [The owner preferences](OWNER-PREFERENCES.md) give the rules.
- On 4 December 2026 the owner agreed a new design for how the agents work (units of work, the Delivery Cycle, proof), not yet written into the protocol. Its record and its open questions are in [the machinery design draft](drafts/machinery-design-2026-12-04.md), and two pages show it: [the Delivery Cycle Three-Minute Overview HTML](explain/delivery-cycle-overview.html), read first, and [the Delivery Cycle Explainer HTML](explain/delivery-cycle.html), one level deeper.
- Asked for the "tech lead" to be called "team lead". Done on 2 December 2026 in the protocol, the instruction files and the profiles. Older task notes and improvement records still say "tech lead", which is the same role.
- May use the protocol's earlier names. "First mate" means manager, "captain" means team lead, and "sailor" means engineer.

**Known traps**

- On the owner's Windows machine, `node` may be missing from PATH in tool shells, and AGENTS.md gives the prefix; there Claude Code uses the PowerShell tool, not Bash, as [CLAUDE.md's Shell section](../CLAUDE.md#shell) says.
- oxlint skips dot folders and ignored folders, so a lint probe must live in a visible folder.
- CI does not run for a change that touches only Markdown files, by the owner's decision of 2 December 2026, so such a pull request shows no checks and is merged on the manager's reading of the diff. A change to code waits for CI. When no run appears within five minutes, read GitHub's status page before anything else: on 2 December 2026 Actions was in an outage for hours. Merge code without CI only with the owner's OK.
- The MCP handler ends every open exchange when it is closed, which is why shutdown has a grace period.
- A subagent's report can be confidently wrong. Three review rounds on the health refactor each found behavior that no test pinned, including a bug the manager had introduced.
- Local-only details are in the ignored `.local/DEPLOYMENT.md`: deployment identifiers, the disposable review database, and one leftover cleanup item.

**Problems and improvements**

Two proposals are filed in [`docs/improvements/`](improvements/README.md): automated checks on pull requests (done) and shared test helpers (accepted, first slice of TASK-6). Nothing else is open from this manager.

**Change of manager**

The owner approved the incoming manager on 2 December 2026, and it took over on that date. The handover raised one proposal, which waits on the owner: [the handover can archive the incoming manager](improvements/2026-12-02-handover-can-archive-the-incoming-manager.md). On the same day the owner stated how replies and decisions must be presented: see [the owner preferences](OWNER-PREFERENCES.md).

## What is verified

| Area | Evidence and remaining work |
|---|---|
| Local development | Node 26.10.0, npm 12.2.3, pnpm 12.25.1 and Backlog.md 1.57.4 are available. `npm ci` and all 23 Worker tests passed on this branch. pnpm worked on PATH on 2 December. On 3 December 2026 its shim was broken: check it as [the conventions](CONVENTIONS.md#local-setup-checks) say. In `shared/`, lint, typecheck, and build are clean, with 529 unit tests and 87 integration tests on PostgreSQL 18 passing. The Compose smoke run now has 25 checks. |
| Docker and PostgreSQL | Docker engine 29.10.1 and Compose 5.8.1 work. A disposable PostgreSQL 18.7 container ran and rolled back a fixture transaction. The shared migrations in `shared/migrations` and the stack in `shared/compose.yaml` pass the Compose smoke run. |
| GitHub and skills | The authenticated CLI reported repository admin and push access. Actions is enabled with read-only default workflow permissions. `.github/workflows/ci.yml` runs the Worker tests and the shared service's lint, typecheck, unit, integration and build checks on every pull request and on `main`. The ten project-local skills restored from the tracked `skills-lock.json` at upstream release `0.6.18`. Use `npx --yes skills@1.5.0 experimental_install` in another checkout if the skills are absent. Backlog tasks are already initialized in Git mode. |
| Northflank and B2 | The official Northflank CLI `0.16.0` works with `npx`. Its local context list was empty at handoff. The owner must finish a private login before authenticated resource checks. The bucket endpoint rejected anonymous access. Live billing, private database TLS, the storage secret group and authenticated object operations still need verification. See `.local/DEPLOYMENT.md` for the existing resources. |
| Devices and browser | Native Windows Computer Use opened Docker Desktop. Chrome’s browser connection reported its host unavailable. Chrome is optional for CLI checks. ADB works, with no Android device connected during verification. Check scrcpy and use actual Android for TASK-2 once the owner connects the device. |
| Provider | The public catalog request returned 30 records, including Gemini Omni 1.2 Flash with first and last frame support. Verify current per-model combinations and cache behavior during TASK-7. The live Sites key check and budget tool reported provider allowance only after the cap change. All current-session provider checks used metadata or fixtures and cost $0. |

Use the official Northflank CLI for read-only inspection after `npx --yes @northflank/cli@0.16.0 login --name media-mcp`, the version checked at handoff, as [the conventions](CONVENTIONS.md#checks-by-part-of-the-repository) pin a tool the project does not install. The owner completes authorization privately. Use signed-in dashboard access for account limits when needed. For B2, prefer injected bucket-scoped credentials in an approved fixture workload, and verify exact object versions before counting space as reclaimed. No data migration from the existing Sites deployment is in scope. [Northflank CLI](https://northflank.com/docs/v1/api/use-the-cli) · [B2 version deletion](https://www.backblaze.com/apidocs/s3-delete-object)

Claude Free supports one custom connector. Anthropic documents request headers as a limited beta and says custom connectors lack its native file transfer feature. Test the actual personal account and use the approved mobile upload fallback. Google describes a U.S. eligibility requirement for Gemini custom apps. Defer Gemini acceptance in Greece. [Claude connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) · [Claude custom headers](https://claude.com/docs/connectors/custom/add-unlisted) · [Gemini eligibility](https://support.google.com/gemini/answer/17209137)

TASK-4 pinned and verified the shared stack: TypeScript 7.0.2, Hono 4.13.23, `@hono/node-server` 2.1.11, `@modelcontextprotocol/server` 2.4.0, Drizzle ORM 0.45.4, Drizzle Kit 0.31.11, drizzle-zod 0.8.3, Zod 4.6.7, Pino 10.4.0, pg 8.23.1, and Vitest 5.1.2. Linting is oxlint 1.96.0 with its type-aware engine `oxlint-tsgolint` 7.0.2009, which runs on the TypeScript 7 checker. Biome 2.6.9 does formatting and import sorting only. The owner delegated the choice on 2 December 2026, and it was made from a comparison on planted bugs: both tools caught unawaited promises, but only oxlint, with `checkThenables`, caught an unawaited Drizzle query, which never runs. `pnpm run lint` runs `shared/scripts/lint.mjs`, which lints the whole package in one oxlint run and fails unless three things hold: `.oxlintrc.json` still has type-aware linting, the correctness category, the expected ignore list and no overrides; every violation planted in `shared/tests/lint-canary/violations.ts` is reported; and nothing else is reported while every source file is covered. Turning type-aware linting off, removing a rule option, ignoring `src`, or emptying the configuration each fails the run. Change the script’s expectations in the same commit as any deliberate lint configuration change. Drizzle Kit generates migrations under TypeScript 7 without the compatibility package. `shared/pnpm-workspace.yaml` denies esbuild’s install script, and Drizzle Kit still runs. Source files import with `.ts` extensions so Node runs them directly in development and `tsc` rewrites them for the image. Name shared specs `*.spec.ts`, because the root `node --test` run collects `*.test.*` files from every folder. The shared `/mcp` route answers both `initialize` and `server/discover` through the SDK’s `createMcpHandler`. It returns a plain `401` with no `WWW-Authenticate` challenge when `x-api-key` is missing or wrong, so connector clients are not sent into an OAuth flow the service does not offer. Confirm on the real Claude account in TASK-2 that this is what the client expects. The migration job reads only the database settings and never receives `ADMIN_BEARER_TOKEN` or `OPENROUTER_KEY_ENCRYPTION_SECRET`.

The preflight ran a strict schema inference and runtime test with TypeScript 7.0.2, Drizzle ORM 0.45.3, drizzle-zod 0.8.3, and Zod 4.6.7. Those were probe versions. TASK-4 verified the pinned stack above, including migrations and lint tooling. TypeScript 7.0 lacks the legacy JavaScript compiler API. Use Microsoft’s TypeScript 6 compatibility package for a tool only if a dependency check shows it is needed. The stable MCP SDK v2 supports both the legacy `initialize` handshake and newer `server/discover` negotiation. Test both on the shared endpoint. [TypeScript compatibility](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) · [SDK protocol versions](https://ts.sdk.modelcontextprotocol.io/v2/protocol-versions)

## Current behavior

- `generate_video` accepts a request ID, exact prompt, mode, and duration. Text uses `alibaba/wan-3.0`. Image uses `tbc/mischief-1` with one first-frame image from a public HTTPS URL or ChatGPT attachment. The release allows silent 3- or 5-second, 480p, 16:9 videos.
- `get_video_status` returns the saved prompt and state. Looking up an unfinished job advances provider polling and can copy a completed result to private storage. `list_recent_videos` reads history, `delete_record` removes content and retains a request ID tombstone, and `get_budget` reports the current OpenRouter key’s allowance.
- `get_openrouter_key_status` returns masked status and allowance. `set_openrouter_key`, `replace_openrouter_key`, and `clear_openrouter_key` lead to the private setup page for owner action. The server verifies a submitted key with OpenRouter before switching. Active jobs block key changes. The UI shows distinct errors for invalid input, stale forms, active jobs, and temporary verification failures.
- `mobile_fixture` saves a deterministic request and returns a two-second color-bars MP4. `preview_video` opts into the experimental inline widget. The standard video status response includes a link to the owner-only player.

## Runtime and trust boundaries

```mermaid
flowchart LR
    Chat["ChatGPT Work"] -->|"MCP over HTTPS"| Ingress["Trusted ingress"]
    Owner["Owner browser"] -->|"Setup and playback over HTTPS"| Ingress
    Client["Authorized download client"] -->|"GET and byte ranges over HTTPS"| Ingress
    Ingress -->|"Verified identity or service authorization"| Worker["Media MCP Worker"]
    Worker --> D1["D1 job, key and quota records"]
    Worker --> R2["Private R2 inputs and MP4s"]
    Worker -->|"Key checks, generation and results"| OR["OpenRouter API"]
```

ChatGPT Sites currently owns TLS, browser sign-in, MCP routing, and the Site service credential. Its ingress authenticates requests and supplies `oai-authenticated-user-id` for owner/browser and native plugin calls. The Worker trusts that header. An alternate host must verify user identity and service access at its own trusted boundary, strip caller-supplied identity headers, and attach its own verified identity. The optional `MEDIA_OWNER_ID` further restricts the allowed identity.

The Sites service header is `OAI-Sites-Authorization: Bearer …`. Sites consumes and verifies it before forwarding. It does not create a browser or MCP user identity. The OpenRouter bearer key is a separate outbound credential sent only to OpenRouter. The existing `/agent/video` and `/claude/mcp` routes rely on ingress access control.

| Route | Request and use |
|---|---|
| `POST /mcp` | Stateless JSON-RPC endpoint used by the native ChatGPT connection. Supports tool discovery, calls, and widget resources. The video and key tools require the verified owner identity. |
| `POST /claude/mcp` | Legacy fixture-only endpoint for authorized transport diagnostics. The project’s main client is ChatGPT Work. |
| `GET /setup` and `POST /setup?action=…` | Owner-only settings and form submission. Form POSTs require the exact same `Origin`. Keep `Referrer-Policy: same-origin` on this page so legitimate browser form submissions carry the origin. |
| `GET /watch/:request_id` | Stable owner playback link. Creates a fresh, short-lived URL for the player’s video source. |
| `GET /video/:asset_key.mp4` | Signed MP4 stream. Signature binds the asset and expiry. Links expire after 15 minutes or at asset expiry, whichever is earlier. |
| `GET /agent/video/:request_id.mp4` | Independent media retrieval by an authorized owner or service client. Uses the private ingress and does not require the signed playback URL. |
| `GET /fixtures/reference.png` and `GET /fixtures/sample.mp4` | Built-in synthetic fixtures served by the Worker. |

Media endpoints support `HEAD`, full reads, and single byte ranges with `206` or `416` as appropriate. Record the actual authentication and range behavior on any replacement host. An HTTPS signing URL is a temporary credential and should be handled as private.

Outbound connections are HTTPS to `openrouter.ai/api/v1` for key metadata and video operations, and to an allowlisted ChatGPT attachment host or a caller-supplied public HTTPS image host for approved input reads. Image fetches omit credentials, check redirects, bound input size, and verify PNG, JPEG, or WebP magic bytes. Preserve outbound restrictions when porting to a new host.

## State and storage

| Storage | Purpose |
|---|---|
| `fixture_jobs` | Deterministic transport jobs from `mobile_fixture`. |
| `video_jobs` | Owner and request ID, normalized input fingerprint, prompt, effective settings, provider ID, state, lease, and storage accounting. |
| `video_charges` | Historical and current provider-reported job costs in integer microdollars. The legacy reservation column receives zero for new jobs. |
| `media_usage` | R2 operation counts by UTC month. |
| `openrouter_keys` | Per-owner encrypted API key slot, revision, and masked suffix. A cleared slot suppresses fallback to the legacy runtime secret. |
| R2 `input/<asset key>` and `video/<asset key>.mp4` | Transient first-frame objects and completed MP4s respectively. |

Apply the SQL migrations in [journal order](../drizzle/meta/_journal.json). The app expects the D1 `DB` and private R2 `BUCKET` binding names used in the manifest. The test harness mirrors the D1 statement and batch interfaces and the R2 operations used by the Worker.

The service writes the submission intent and reserves storage before contacting OpenRouter. It uses leases and request fingerprints to prevent duplicate paid submits. A missing provider acknowledgement leaves a `submission_uncertain` record. The same request ID never submits the job a second time. OpenRouter renders independently. Later lookup polls, copies the MP4 and records cost and bytes. Cleanup and deletion retries run during tool activity.

OpenRouter enforces spending. The Worker verifies the key is active and records provider costs for jobs. For storage it reserves up to 24 MiB per output, bounds image inputs to 8 MiB, and budgets 9 GB of storage, 900,000 Class A operations, and 9 million Class B operations per UTC month. Clips normally expire after 30 days. Under storage pressure, completed clips seven days old or older can be reclaimed. The shared target uses the different retention and cleanup rules in the V1 spec.

## Settings and deployment

| Name | Purpose |
|---|---|
| `MEDIA_PROVIDER` | Set to `fake` for zero-cost operation, or `openrouter` for live generation. |
| `OPENROUTER_KEY_ENCRYPTION_SECRET` | A server-only base64 value containing 32 random bytes. It wraps managed credentials with AES-GCM. Keep it associated with the encrypted key store. |
| `MEDIA_LINK_SECRET` | Independent server-only secret for signing MP4 URLs. |
| `PLAYBACK_SIGNING_SECRET` | The shared service's server-only base64url value containing 32 random bytes. It signs 10-minute playback links and must differ from the admin token and the encryption secret. |
| `OPENROUTER_API_KEY` | Optional existing Sites secret used when no managed key has been set or explicitly cleared. |
| `MEDIA_OWNER_ID` | Optional Site-scoped owner restriction in addition to the verified ingress identity. |
| `MEDIA_R2_OTHER_BYTES`, `MEDIA_R2_OTHER_CLASS_A`, `MEDIA_R2_OTHER_CLASS_B` | Optional deductions for other usage sharing the same storage allowance. |

This checkout contains a generic hosting manifest with the binding declarations. A Sites deployment supplies its own `project_id`. `scripts/build.mjs` bundles both fixtures and the player HTML into the Worker and copies the manifest to `dist/.openai/hosting.json`. Sites applies tracked D1 migrations during the publication workflow. The shared service has its own PostgreSQL migrations.

The key form’s existing deployment has owner-only access. Any proposal to distribute an app to a public marketplace must evaluate that platform’s credential and account-linking requirements separately.

### Checklist for the shared deployment

- Use the approved Northflank Node target, the existing private PostgreSQL addon, and private Backblaze B2 storage. Verify the resources and apply the shared migrations before serving traffic.
- Use independent shared identities, jobs, credentials, and media. Discuss scope and export access with the owner before any future import from Sites.
- Use the new host’s secrets mechanism, keep inbound user or service authorization separate from outbound OpenRouter credentials, and start with the fake provider.
- Verify anonymous denial, authorized discovery and download, byte ranges, signed-link expiry, and a zero-cost Claude mobile round trip. Test the independent Plus Sites deployment separately.

## Verification and known limits

| Surface or check | Evidence |
|---|---|
| Local tests | All 23 tests pass with the live spending-cap fix, including provider payment refusal, admission past the former cap, idempotency, ownership, quotas, media, and retention. |
| Shared service | In `shared/`: lint, typecheck, and build are clean, and 529 unit tests and 87 integration tests pass on PostgreSQL 18. The Compose smoke run now has 25 checks. The Worker tests are unchanged. |
| Shared upload fallback | TASK-8 exercised the upload page in desktop Chromium at a 390 by 844 viewport. A synthetic PNG uploaded as `last_frame` returned a reference that authenticated MCP inspection resolved. The Android native attachment path for the shared connector is still pending in TASK-2. |
| Sites v12 | Owner-only visibility was confirmed. A synthetic PNG arrived byte-for-byte, and a separate lookup returned the expected MP4 digest. This proves hosted fixture transport on the existing connector. |
| Native Android | Earlier testing on the existing Work plugin started text and first-frame image videos and looked them up later. ChatGPT re-encoded a PNG attachment as WebP. Both clips played to the end in a Chrome Custom Tab. |
| Desktop web | An earlier inline-player attempt reported “Couldn't open app.” The host-side cause was not established. |
| Native Windows | Work delivered a fixture PNG and later read the same job status. The key-status card and private setup page were also observed. Native Windows inline playback has yet to be verified. |
| Independent retrieval | An authorized client retrieved full MP4s and exact byte ranges. Anonymous requests returned `401` at the private Sites ingress. |

The Android inline widget failed to mount even with a small MP4 bundled into the widget HTML. See [the resource descriptor](../src/worker.js) and [the widget](../src/player.html). Start with a text-only widget, then test delivery of the tool result, then a known-good public MP4, and finally a signed private MP4. Use the same app version, account, and test inputs on each client where practical. Record component load, media request, loaded media, play start, and time advancing separately.

Use Python 3 and curl for hosted diagnostics. Supply the origin of the Site that issued the service credential. The script prompts privately unless `SITE_SERVICE_TOKEN` is already available in its environment.

```sh
python scripts/check-hosted.py --origin https://your-site.chatgpt.site --player
python scripts/check-hosted.py --origin https://your-site.chatgpt.site --download REQUEST_ID
```

On the current Sites setup the service header authenticated the fixture resource through `/claude/mcp` and the MP4 reads. Canonical `/mcp` returned an OAuth challenge for that service client, so test native tool and widget behavior through the connected ChatGPT plugin. The diagnostic’s `--player` mode can report that individual check as failed while the media checks pass. Running without a mode creates synthetic fixture records.
