# Media MCP V1 implementation specification

**Handoff for the local implementation agent · 2 December 2026**

> **Current decision record.** The owner approved the V1 scope after the readiness review. Read [HANDOFF.md](HANDOFF.md) for what has already been checked and where to resume. The implementation requirements below retain the original scope. Deployment-specific identifiers are in the local operator notes.
>
> - Production default model IDs are pending the owner’s research. Gemini Omni 1.2 Flash is a candidate. Implement configuration and catalog validation with fixture defaults. No user request triggers model substitution.
> - Keep Claude’s `x-api-key` design and include the user-bound mobile upload page in V1. Bring a confirmed header incompatibility to the owner before changing auth. Keep the existing owner-private Sites target and test fresh Plus provisioning separately. Gemini acceptance is deferred in Greece while Google lists U.S. eligibility.
> - Block OpenRouter key changes while active jobs need the key. MCP token revocation takes effect immediately, and accepted jobs can finish in the background. Use short-lived, app-signed playback URLs with metered range streaming. Verify both Northflank and B2 egress headroom. Keep the existing B2 lifecycle and prove version-aware reclamation on disposable objects.
> - OpenRouter controls spending in both targets. The owner-private Worker fix has already shipped. Preserve reported allowance and recorded job costs, storage reservations, and at-most-once submission protections.

Build a private, mobile-first MCP for generating short OpenRouter videos. The owner operates one shared server for friends and colleagues. Users generate videos with their own OpenRouter keys, can leave the conversation while a job runs, and can retrieve or download the result later. Target $0 in shared infrastructure spend and support personal client plans. The repository and provider accounts already exist. The shared deployment and its live acceptance tests are pending.

The 13 decisions below define the implementation scope. Verify changed assumptions against official documentation and experiments. Bring any actual conflict with an accepted decision to the owner. Use this repository as the starting point. [Verified GitHub baseline](https://github.com/jimzord12/media-mcp-openrouter/commit/a05fa11a7d464202f0a5b62702af00f743d685ae)

## 1. Accepted architectural decisions

### Decision 1 — Shared hosting and individual deployments

Run one owner-operated remote MCP for approved users. Claude on personal plans, including Free where supported, is the primary integration. Prioritize a practical end-to-end mobile experience for a small private group. Support individual owner-only ChatGPT Sites deployments from the same repository as a separate deployment target, subject to a fresh Plus account test. Preserve the current Sites target and owner boundary while developing the Northflank target. Document any target-specific differences and prove that another owner can configure their own instance. If independent owner-only provisioning fails at the Plus tier, defer ChatGPT support and keep the shared Claude release moving. Gemini is a compatibility target when custom MCP is available in the user's region and on a suitable personal plan. Keep the core MCP interoperable and negotiate capabilities and protocol versions. Public signup, marketplace publication, commercial features, video editing, and requiring a client subscription above ChatGPT Plus are outside V1. [Claude remote connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) · [ChatGPT custom MCP](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) · [ChatGPT Sites plugins](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites) · [Gemini MCP standards](https://developers.google.com/connected-apps/mcp/server-optimization)

### Decision 2 — User access and identity

The admin provisions users manually. Each active account has a unique, revocable MCP token, given to its user privately. Store a token hash and account status, use HTTPS, and enforce user ownership on every job, upload, download, history query, and settings action. The provisioned accounts are the allowlist. The Claude design uses `x-api-key` on the remote `/mcp` endpoint. Verify custom headers on the real personal account and mobile flow before relying on them. Bring an incompatibility to the owner before changing the authentication model. Public registration, a separate allowlist, passwords, Google sign-in and OAuth are outside the initial design. [Claude custom connector authentication](https://claude.com/docs/connectors/custom/add-unlisted)

### Decision 3 — Owner administration

Use dedicated `/admin/*` endpoints guarded by a separate cryptographically random 256-bit bearer token stored as a runtime secret. Support user creation, access-token issuance and rotation, and revocation. Return a new user token once and invalidate the old token on rotation. Document operation with cURL or Postman using placeholders or private credential input. The admin has no dedicated web UI. Use standard cryptographic primitives and make user and admin credentials independent.

### Decision 4 — Per-user OpenRouter setup

Each user manually creates an OpenRouter API key, funds their own account, and enters the key on an authenticated private HTTPS settings page. Verify it against OpenRouter before switching credentials. Store it encrypted and isolated per user, with the wrapping key in runtime secrets. Allow replacement and revocation. MCP tools surface only masked status and provider-reported allowance. Key setup tools may return a settings link. Use a short-lived first-party session or a scoped setup grant for a mobile browser opened from the chat, with CSRF protection on form submissions. Keep long-lived tokens out of URLs and never accept OpenRouter keys as MCP arguments or chat input. Define what happens to active jobs during key replacement or revocation before changing the baseline's active-job protections. OpenRouter OAuth is deferred. [OpenRouter key information API](https://openrouter.ai/docs/api/api-reference/api-keys/get-current-api-key)

### Decision 5 — Media storage and retention

Store media in private S3-compatible object storage. Give each authorized user an inline player where supported and a temporary signed playback/download URL fallback. Support manual deletion. Keep job metadata and an appropriate deletion or idempotency record after removing media. Videos have no time-based expiration by default. Check projected storage before writing and reconcile usage periodically. At 90% or more of the configured storage budget, reclaim oldest videos first until usage is at or below 70%. Account for uploads in flight, transient inputs, incomplete multipart uploads, and retained object versions. Verify space was reclaimed before treating it as available. Clean up transient uploads when their owning job no longer needs them. Apply separate safeguards to download bandwidth because deleting files does not restore consumed egress quota. Make operational limits and cleanup intervals environment-configurable.

### Decision 6 — Infrastructure limits and duplicate requests

Default to **one concurrent generation per user** and **five globally**, configurable through environment variables. Reject new work at capacity with a clear response. V1 has no queue, daily per-user generation count limit, or app-enforced financial spending limit. Users manage currency budgets through OpenRouter. Persist a scoped client request ID and request fingerprint before submitting. Make the limit check and submission reservation atomic in PostgreSQL so concurrent calls cannot oversubscribe. Return the existing job for an identical retry and reject reuse of an ID with different inputs. An ambiguous submission stays durable for reconciliation. Never automatically resubmit a generation when the provider may already have accepted it. Test races, timeouts, lost responses, restarts, and concurrent duplicate calls.

### Decision 7 — Technology stack

Use Node.js 26 LTS, TypeScript 7 in strict mode, pnpm, the official MCP TypeScript SDK, Hono, PostgreSQL, Drizzle ORM and Drizzle Kit, Zod 4, Pino with `pino-pretty` for local output, typed application errors, an S3-compatible SDK, vanilla HTML/CSS/JS, Vitest, and Docker. Use structured production logs, credential redaction and request correlation. Validate configuration, HTTP/API boundaries, MCP inputs, and provider responses. Use stable compatible dependencies, version the lockfile, and test the actual dependency combination, including Drizzle's Zod integration and tooling that uses the TypeScript compiler API. Confirm any stack deviation with the owner. [Node.js LTS](https://nodejs.org/en/about/previous-releases) · [TypeScript 7](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) · [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)

### Decision 8 — Code architecture

Build a feature-based modular monolith with `admin`, `auth`, `users`, `openrouter`, `videos`, and `storage` modules. Keep transport, database, config, and shared logging and error handling at clear boundaries. Use small adapters for runtime and storage differences between shared Northflank and owner-only Sites. Retain proven business logic and fixtures, porting it behind the new interfaces as needed. Keep one deployable application and in-process background execution. Microservices, dependency-injection frameworks, and CQRS are out of scope.

### Decision 9 — Video capabilities

Support text-to-video, image-to-video with first and/or last frame where supported, and multiple image references in V1. Reference images can complement a prompt or frames where the chosen model supports that combination. Discover capabilities dynamically through OpenRouter's video model catalog (`GET /api/v1/videos/models`) and expose relevant model, duration, resolution, aspect ratio, and audio options. Validate formats, counts, roles, and model-specific combinations before creating a paid request. Map frame inputs to OpenRouter `frame_images` and visual guidance to `input_references`. Document evidence for any compatibility exceptions that the catalog cannot express. Give a clear error or list compatible models if a combination would be rejected or silently ignored. Never discard an input silently. Confirm cache lifetime and exact schemas against the live provider contract. [OpenRouter video guide and model catalog](https://openrouter.ai/blog/video-generation-api/) · [Submission API](https://openrouter.ai/docs/api/api-reference/video-generation/create-videos)

### Decision 10 — Model selection

Honor an explicit model selection. Otherwise use an environment-configured default for the generation input mode. If the selection or default fails validation, explain the issue and suggest compatible models. The user must choose a replacement before submission. Automatic substitution and an intelligent ranking engine are outside V1. Record verified candidates in the backlog. The owner selects the actual production defaults.

### Decision 11 — Mobile attachments and fallback

Prefer native attachment transfer. Before freezing the tool interface, run an interoperability spike on Claude and ChatGPT, prioritizing real Android and checking iOS when available. Test one and multiple images, start/end/reference roles, actual bytes reaching the server, data shape and conversion, MIME type and size limits, and full playback. Use official docs and reputable examples to design the experiments. Implement a small mobile upload page if native transfer is insufficient. Use a short-lived, authenticated, user-bound link, allow assigning image roles, validate content, return attachment references usable from the chat, and clean up unused inputs. Use direct authenticated or signed MP4 playback and download when embedded playback fails.

### Decision 12 — Background processing

Persist asynchronous jobs in PostgreSQL. The shared service polls unfinished jobs in the background, at a configurable interval defaulting to **30 seconds**. When OpenRouter completes a job, copy the media to private B2 and update durable status and history. Restart safely and resume pending work with leases or equivalent transactional claims. Store idempotently and retry recoverable status reads and copies with bounded backoff. Handle expired provider URLs, temporary storage failures, and interrupted uploads explicitly. The user's chat may be closed for the entire polling and transfer phase. The status tool reads durable state. An independently hosted worker is outside the initial design.

### Decision 13 — Deployment and migrations

Use Docker locally and on Northflank, with Docker Compose for development, managed PostgreSQL, B2 behind an S3 interface, environment-based configuration, and GitHub Actions. Mandatory CI covers lint, types, unit and integration tests, and versioned migrations against fresh and populated temporary PostgreSQL 18 databases. Build the image only after checks pass. The release runs the validated migrations before promoting the new app, then runs smoke tests. Stop the release on any failure. Preserve compatibility with the preceding app version during migrations, back up before any approved destructive change, and avoid automatic database rollback. No automated test or release should generate paid OpenRouter videos. [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

## 2. Existing code and migration boundaries

- Read the baseline `README.md`, `docs/HANDOFF.md`, `.openai/hosting.json`, `src/worker.js`, `src/video-service.js`, `src/openrouter.js`, `src/key-store.js`, the migration journal and both tests. The verified public `main` baseline is commit `a05fa11a7d464202f0a5b62702af00f743d685ae`. It builds a ChatGPT Sites Worker, uses D1/SQLite and private R2, currently advances polling during status lookups, and has no Dockerfile or Actions workflows. Actions is enabled with read-only default token permissions. Refresh these observations in the local clone. [Engineering handoff](https://github.com/jimzord12/media-mcp-openrouter/blob/a05fa11a7d464202f0a5b62702af00f743d685ae/docs/HANDOFF.md)
- Run the existing `npm ci` and `npm test` baseline as documented before switching the new workflow to pnpm. Capture the actual result. Preserve or deliberately map existing tool contracts for generation, status, history, deletion, key status, key setup, and playback. Reuse the fake provider, fixture media, leases, request fingerprints, the uncertain-submission behavior, and guarded media fetches where applicable. Preserve the shipped removal of spending checks. Use infrastructure reservations and provider-reported allowance as required by Decision 6.
- Preserve the current trust boundary in the Sites target. ChatGPT Sites ingress authenticates its owner before providing `oai-authenticated-user-id`. The public Northflank app must reject caller-asserted identities and authenticate shared users itself. Keep inbound credentials separate from the outbound OpenRouter bearer key. Keep setup and media ownership checks, safe outbound URL handling, bounded streaming, MIME checks, and log redaction. Avoid buffering whole videos in memory on the small free service.
- Build new PostgreSQL migrations, with a journal separate from the existing SQLite migrations. The owner-only Sites database and media are a separate existing deployment. If the owner wants history or videos transferred, agree on scope, export access and a migration plan before moving data. Preserve existing user-visible behavior and test both targets. The baseline reports that native Android could play the fallback MP4 in a Chrome Custom Tab, while its inline widget failed to mount. Treat this as a test lead. [Baseline Android and Windows observations](https://github.com/jimzord12/media-mcp-openrouter/blob/a05fa11a7d464202f0a5b62702af00f743d685ae/docs/HANDOFF.md#verification-and-known-limits)

## 3. Provisioned infrastructure and configuration

The resource snapshot below came from the owner’s original handoff. Recheck live resources before a release. Local target identifiers are in the ignored operator notes described in [HANDOFF.md](HANDOFF.md).

```mermaid
flowchart LR
  U[Claude or another verified MCP client] -->|HTTPS and user MCP token| S[media-mcp on Northflank]
  A[Owner administration] -->|Separate admin credentials| S
  S -->|Private network and TLS| P[Private PostgreSQL addon]
  S -->|Per-user OpenRouter key| O[OpenRouter video API]
  S -->|Bucket-scoped S3 credentials| B[Private Backblaze B2 bucket]
  S -->|Short-lived signed playback URL| U
  G[GitHub Actions] -->|Test, migrate, deploy, smoke test| S
```

| Resource | Verified status or proposed setting |
| --- | --- |
| GitHub | Public `jimzord12/media-mcp-openrouter`, default branch `main`. Northflank is linked to GitHub. No CI workflow at the verified commit. |
| Northflank team and project | See the local operator notes for the team and project identifiers. Northflank-managed Developer Sandbox in Europe West, London (`europe-west`). Account verified by card. Dashboard showed one free managed project, two services, two jobs, and one addon. |
| PostgreSQL addon | `<POSTGRES_ADDON>`, running PostgreSQL 18 with private networking and TLS. One instance, 0.2 vCPU, 512 MB RAM, 6 GB NVMe as displayed. Free plan, no costs accrued at verification. Keep it private. |
| Always-on service | Proposed name `media-mcp`, one instance in the existing project. No service or public URL was created. The free form showed `nf-compute-10` (0.1 shared vCPU, 256 MB RAM), no autoscaling, and 1 GB default ephemeral storage. Recheck resource eligibility and actual headroom before choosing deployment settings. |
| Northflank billing | Metered spend was $0 at verification. The displayed $50 is an invoicing threshold. No billing alerts were configured. Verify current limits, networking, registry/build costs and any hard cap before release. |
| Backblaze B2 | `<B2_BUCKET>`, private, EU Central (Amsterdam), `eu-central-003`. SSE-B2 encryption on, Object Lock off, lifecycle `Keep all versions`. The account showed daily $0 caps for both storage and download bandwidth, rendered as 10 GB of storage and 1 GB of download bandwidth. |
| Backblaze application key | `<B2_APP_KEY_NAME>`, scoped to `<B2_BUCKET>`, can list, read, write and delete files. Account-wide bucket listing is disabled. User created and stored the key privately. |
| Northflank storage secret group | `<STORAGE_SECRET_GROUP>`, runtime-only, restricted to zero resources at handoff. Attach it explicitly to `media-mcp` after the service exists. |

### Verified storage environment

| Variable | Value or source |
| --- | --- |
| `S3_BUCKET` | `<B2_BUCKET>` |
| `S3_ENDPOINT` | `https://s3.eu-central-003.backblazeb2.com` |
| `AWS_REGION` | `eu-central-003` |
| `AWS_ACCESS_KEY_ID` | Stored in `<STORAGE_SECRET_GROUP>`, masked |
| `AWS_SECRET_ACCESS_KEY` | Stored in `<STORAGE_SECRET_GROUP>`, masked |

Northflank should inject a TLS-enabled private `DATABASE_URL` from `<POSTGRES_ADDON>` into the service and approved migration job using an addon-linked runtime secret group or equivalent supported linkage. Verify any CA and hostname requirements in the live addon. Provision separate runtime secrets for the admin token and OpenRouter-key encryption material during the approved release setup. The owner uses a private input flow for those values and any live test user credentials. Keep secret values, signed URLs, access tokens, private logs and user data out of source, backlog files, GitHub comments and CI artifacts. `.env.example` contains placeholders and documented non-secret defaults only. Suggested names for new configuration include `DATABASE_URL`, `ADMIN_BEARER_TOKEN`, `OPENROUTER_KEY_ENCRYPTION_KEY`, `POLL_INTERVAL_SECONDS=30`, `MAX_CONCURRENT_PER_USER=1`, `MAX_CONCURRENT_GLOBAL=5`, `STORAGE_HIGH_WATERMARK_PERCENT=90`, and `STORAGE_LOW_WATERMARK_PERCENT=70`. Name any remaining settings during plan review and document them in the repository.

The provider publishes 10 GB of included B2 storage and a monthly free egress formula of three times average stored bytes. Reconfirm how this interacts with the account's displayed daily caps, and treat both types of constraints separately. Account for B2 versions in reclamation because keeping all versions can retain bytes after a normal delete. Test version-aware reclamation on app-owned disposable objects. Bring any proposed bucket-wide lifecycle change to the owner. Keep public file access disabled. [Northflank scaling and pricing](https://northflank.com/pricing) · [Backblaze buckets](https://secure.backblaze.com/b2_buckets.htm) · [B2 pricing](https://www.backblaze.com/cloud-storage/pricing) · [B2 data caps](https://www.backblaze.com/docs/cloud-storage-data-caps-and-alerts)

## 4. Local agent bootstrap and readiness review

This section records the original bootstrap requirements. The owner has reviewed the results and approved the scope, with production default models deferred. Use the current handoff for verification evidence and open access checks.

### Install Addy Osmani's skills in the clone

Identify the actual Media MCP clone, correct Git remote and agent host. Respect its `AGENTS.md` and worktree changes. From the clone root, use the Skills CLI from skills.sh. For Codex, the following installs into the current project. Use the relevant agent target if the local agent is running elsewhere.

```powershell
npx skills add addyosmani/agent-skills --list
npx skills add addyosmani/agent-skills --agent codex
npx skills list
```

Select the relevant upstream skills and the project scope. Leave off `--global` and `-g`. Verify the installed files are discoverable from the clone, and start a fresh agent session if discovery requires it. Record the upstream revision if available and include the generated `skills-lock.json` in the reviewed repository change so project installs can be restored. Use the installed skills by name if the local agent lacks the upstream slash commands.

Apply `using-agent-skills`, `spec-driven-development` and `source-driven-development` to review this spec, the repository, and the sources. Use `interview-me` for genuine gaps during the consolidated readiness review. Once aligned, apply `planning-and-task-breakdown` and turn the units into Backlog.md tasks. Apply `incremental-implementation`, `test-driven-development`, `browser-testing-with-devtools` where available, and `code-review-and-quality` to build and verify against the plan. Review the release with `shipping-and-launch` if present in the installed pack, or its current upstream equivalent. Keep this workflow grounded in the approved spec and actual verification evidence. [Addy Osmani's skills](https://github.com/addyosmani/agent-skills) · [Skills CLI project install and lockfile](https://github.com/vercel-labs/skills)

### Check and use Backlog.md locally and on GitHub

Check the executable and package installed on the actual implementation machine against the registry's current stable npm tag. The upstream npm listing showed `1.57.4` at handoff. Use the live result when the local agent starts. If missing or stale, install/update the official package globally using the owner's approved machine permissions, then verify the version and that the correct executable is first in `PATH`.

```powershell
backlog --version
npm ls -g backlog.md --depth=0
npm view backlog.md dist-tags.latest
# Run when missing or out of date
npm install -g backlog.md@latest
backlog --version
```

Run `backlog instructions overview` in the clone. Reuse any existing Backlog.md setup. Otherwise initialize in Git mode with `backlog init "Media MCP"` and inspect generated changes. Decompose work into tasks with dependencies, acceptance criteria, verification evidence and status. Update through the CLI as work progresses. Track the project's Backlog.md config and task files in the implementation branch and include approved changes in the GitHub PR so the GitHub clone has the same backlog. Include task IDs in PR descriptions. Keep explicit control of commits and remote writes. Confirm any separate GitHub Issues mirroring with the owner if their existing workflow calls for it. [Backlog.md npm](https://www.npmjs.com/package/backlog.md?activeTab=versions) · [Backlog.md CLI instructions](https://github.com/MrLesk/Backlog.md/blob/main/CLI-INSTRUCTIONS.md)

### Verify capabilities before asking the owner

1. **Local and GitHub.** Check versions and permissions for Git, `gh`, Node, pnpm, Docker and Compose. Inspect the worktree and baseline tests. Check whether the implementation agent can write the clone, install dependencies, create a branch, run Actions, and push or open a PR under the intended authorization. Use `gh auth status`, `gh repo view jimzord12/media-mcp-openrouter` and `gh workflow list -R jimzord12/media-mcp-openrouter` where available. Establish which remote actions and deployment actions the owner actually authorizes.
2. **Northflank.** Prefer the official `@northflank/cli`. It can run through `npx` and use browser login with `npx @northflank/cli login`. Have the owner handle any private sign-in. Select and verify the team and project IDs shown in the local operator notes. Use installed command help for read-only project, service and addon checks, such as `get project`, `list services` and `get addon` via `npx @northflank/cli`. Check existing resources before creating anything. Use the browser for billing controls or settings the CLI cannot verify safely. Check the lowest free service, jobs/build storage and egress, regional networking, and support for continuous execution. If CI needs a separate token, agree the minimum scope and private injection path before creating one. Avoid dumping addons' credentials or secret-group values. [Northflank CLI](https://northflank.com/docs/v1/api/use-the-cli)
3. **Backblaze.** Use the dashboard for account region, bucket privacy, key scope, current usage, caps and lifecycle. Use the official B2 CLI or AWS CLI with the configured S3 endpoint for a bucket-scoped check. For example, with a privately populated profile, run `aws s3api list-objects-v2 --profile media-mcp-b2 --bucket BUCKET_NAME --max-keys 1 --endpoint-url https://s3.eu-central-003.backblazeb2.com --region eu-central-003` and suppress object names in evidence. The existing app key is stored in Northflank. Prefer validating with injected credentials from the app or an approved workload rather than extracting the production key to make a local profile. Keep account-wide `ListBuckets` out of the acceptance check. Verify writes, reads and version deletion using a small, isolated, disposable fixture at release. [Backblaze AWS CLI](https://www.backblaze.com/docs/cloud-storage-use-the-aws-cli-with-backblaze-b2) · [B2 key capabilities](https://www.backblaze.com/docs/cloud-storage-application-key-capabilities)
4. **Clients and hardware.** Check if Chrome automation, computer use, network/log inspection, real Android over USB/ADB and an iOS device are actually available. Verify `adb devices` only if a device is offered, without recording serials in public artifacts. Confirm the owner can privately sign into ChatGPT on the web and mobile, access Sites, sign into Claude on web and mobile, and use OpenRouter. Record client app version, platform, personal plan, region, account-level features and the official source/date, separating what docs say from what was observed. Verify Claude custom headers and mobile attachments, ChatGPT Plus owner-only provisioning from the repo, media rendering, and native or fallback transfers. Verify current Gemini regional eligibility and required auth before scheduling tests. Test with synthetic media first.
5. **Decisions, access and fixtures.** List verified versus missing tools, logins, networks, development/test identities, device access, repository privileges, release permissions, secret provisioning, generation defaults, and any requested migration of existing data. Identify owner action needed for protected steps. For a live OpenRouter probe, request a dedicated limited key through a private channel only if necessary. Any real generation requires the owner's approved model and spend limit. Use a fake provider or mocked responses for routine checks. Review the free-tier blast radius of any test fixture.

The initial consolidated readiness review is complete. Record changed evidence and ask the owner only about material blockers, changed scope, protected credential input, or applicable approvals. Use the existing fixture paths or an approved local test harness when a spike needs a running endpoint. Keep Northflank's free service slots available for the real app. Proceed autonomously on independent, authorized work once the review is settled and recontact the owner only for material blockers, changed scope, protected credential input, or applicable approvals.

## 5. Implementation order and release evidence

Create the actual dependency-ordered backlog after inspecting the checkout. Use the following work as its starting boundary.

| Slice | Evidence to record |
| --- | --- |
| 1. Baseline and compatibility spikes | Current tests and fixture flow reproduced. Claude web-to-mobile token and attachment tests answered. ChatGPT Sites owner-only feasibility and native/fallback playback tested. Decide client-specific attachment shapes from evidence. |
| 2. Server, identity and persistence | Node container and local Compose stack run. MCP initializes and lists tools. Valid users work, invalid/revoked access fails, and cross-user media/history/settings access is rejected. PostgreSQL schema supports identity, encrypted keys, requests, jobs and media. |
| 3. Generation and storage | Fake-provider requests cover text, frames, multiple references and incompatible model options. No submission takes place for an unsupported request. Signed playback, manual deletion, projected limits, oldest-first reclamation and B2 version handling have tests. |
| 4. Background reliability | Persistent job state, atomic concurrency and idempotency survive duplicate calls, timeouts, restarts and worker overlap. A test job completes and becomes retrievable with no client requests. |
| 5. CI and release | Repo contains and runs the GitHub Actions workflow. CI checks the PostgreSQL migrations on clean and representative populated data, runs tests, and builds the container. A migration failure blocks promotion. After the approved deployment, repeat smoke tests against the live app and record Northflank resource, cost and health data. |

For deployment, separate the test pipeline from the stage authorized to deploy. Use standard hosted Linux runners, minimal workflow permissions, frozen dependencies and a release image tied to the tested commit. Use a supported Northflank job or equivalent approved in-project mechanism for production migrations so PostgreSQL stays private. Prevent overlapping releases. Verify the exact free build, artifact, registry, egress and migration job usage, and check cost after deployment. Deploy the real app as a single `media-mcp` service in the existing project. Attach the storage secret group to that service only. Set health checks and record the actual HTTPS endpoint once available.

Post-deployment smoke tests cover health and readiness, TLS to PostgreSQL, MCP handshake and tool discovery, owner/admin and user auth boundaries, preserved history, private B2 put/read/delete with disposable data, and restart/background progress during a period with no client calls. Keep the fake test path isolated from user data and real generation. Observe resource limits, logs, and cost without recording credentials. If rollout fails, stop promotion or recover to the previous compatible image and report schema state before remedial work.

Finish by delivering reviewed code and tests, project-local skills and tracked backlog, the PR or branch authorized by the owner, local run instructions, migration and deployment instructions, and a concise verification report. The report lists each live resource and endpoint, checks with evidence, costs observed, client limitations, and anything deferred or needing an owner action.
