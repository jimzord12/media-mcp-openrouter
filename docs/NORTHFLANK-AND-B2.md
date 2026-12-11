# Northflank and Backblaze B2: what TASK-14 found

What the TASK-14 spike learned about the shared target's hosting (Northflank) and private storage (Backblaze B2), so an agent reproducing the project on a fresh clone need not run the spike again. Each finding carries the date it was observed; dashboards and plans change, so recheck anything a decision depends on. Team, project and key identifiers, endpoints and links are not here: they live in the ignored `.local/DEPLOYMENT.md`. No credential value was opened or recorded during the spike.

## Northflank

### Plan, slots and resources (2026-12-03, read-only in the owner's signed-in dashboard)

- **Plan:** Developer Sandbox. One free project in Europe West (London). The project allows 2 services and had 0, so the planned single `media-mcp` service has its slot. No jobs or deployments existed.
- **PostgreSQL addon:** PostgreSQL 18, running, 1 instance at 0.2 vCPU / 512 MB, 6 GB NVMe (47 MB used), **TLS on**, **private networking only**, high availability off. Found under the project's Addons.
- **Runtime secret group** for storage: runtime only, restricted to 0 resources, 0 tags, 0 environments and 0 linked addons. Its values were not opened. The spec attaches it to the `media-mcp` service only.
- **Spikes used no service slot.** Every check was read-only; nothing was created.
- **CLI:** `@northflank/cli` (0.17.0 installed globally on 2026-12-06) has no signed-in context; `northflank context ls` reports none. The dashboard was enough for every check. A context needs the owner's browser login (`northflank login`), which the owner may do when a task needs the CLI.

### Spend and caps

- **2026-12-03:** 0.00 USD used this period, 0.00 credits, billing health Healthy, an active payment method. Under the team's Billing pages.
- **Billing limit:** 50.00 USD (2026-12-03, unchanged on 2026-12-06). It is a spending limit, not a zero cap, so metered use up to 50 USD a month is possible.
- **Owner's decision (2026-12-06):** lower the limit to the smallest value Northflank allows until TASK-15 shows the real monthly cost, then set it just above that. The owner changes it; an agent only records the value.
- **2026-12-06:** the dashboard's Billing Overview, Usage and Alerts pages showed no control for the limit, and no alerts existed. The owner confirmed it: Northflank offers no way to block spending, so the 50 USD limit stays.
- **Workaround (owner, 2026-12-06):** the payment method on the team is now a separate card that holds only about 10 USD and is kept for this purpose, so a charge can never exceed that balance. For a fresh setup, use a prepaid or virtual card with a small balance (a few USD) instead of a main card. Recheck the real monthly cost after TASK-15 deploys.

### What the service GET answers (2026-12-11, API reads during the `v1.0.0` Release's failure)

Reads of the `media-mcp` service with the cloud environment's Northflank token, while the service was paused, resumed on `v1.0.0`'s image with no migration run, and paused again. No field names the paused state. Under `status.deployment` only `status`, `reason` (`SCALING`, `DEPLOYING`) and `lastTransitionTime` were ever seen.

| # | State | `data.status` | `data.deployment.instances` | Seen (UTC) |
|---|---|---|---|---|
| S1 | Paused and settled: since creation (the runbook's state), or from about 15 s after pausing a service that ran | `{}` | `0` | 15:55 and 16:11; after the second pause (run of 16:27 to 16:35), from +15 s, stable for 2 minutes |
| S2 | Just after a resume Northflank refused (`nf-external-image-not-found`), nothing rolling out | `{}` | `1` | 16:18, for at least 15 s |
| S3 | A pause under way | `{"deployment": {"status": "PENDING", "reason": "SCALING", ...}}` | `0` | About 15 s after the second pause, then S1. At 16:18, after S2 (no container ever started), it stayed over 2 minutes |
| S4 | Just after a resume that starts a rollout | `{"deployment": {"status": "PENDING", "reason": "DEPLOYING", ...}}` | `1` | +1 s after the resume (run of 16:27 to 16:35) |
| S5 | A rollout under way | `{"deployment": {"status": "IN_PROGRESS", "reason": "DEPLOYING", ...}}` | `1` | From +16 s, for the whole 5 minutes watched |
| — | Image changed on a paused service (`PATCH` of the image path alone, set to `ghcr.io/<owner>/media-mcp@sha256:<digest>`) | unchanged | `0` | Nothing starts until the resume |

- **`COMPLETED` was not yet seen.** The service's `/readyz` cannot pass on an unmigrated database, so the rollout stayed `IN_PROGRESS` and never ended: a rollout that never gets ready stays `IN_PROGRESS`, and the deploy's 10-minute limit ends it. `COMPLETED` is first seen in the `v1.0.1` Release, where the migration runs first; its Release Engineer adds the running shapes seen there, dated.
- **GHCR pruned a Release Candidate's image.** The push chain's "keep the newest five build images" step pruned the `v1.0.0` Release Candidate's build image, so the resume Northflank was given answered `nf-external-image-not-found` (HTTP 404). That is its own Bug Report.
- **How the deploy script reads these.** `scripts/northflank-deploy.mjs` reads every answer into paused (S1, S3), waiting (S2), one of the four deployment statuses, or unknown, which stops the run; [section 4 of the `v1-deploy-fix` spec](specs/v1-deploy-fix/spec.md#4-behaviour-actual-against-expected) says what each mode does with each.

## Backblaze B2

### Bucket settings (2026-12-03 dashboard; 2026-12-06 rechecked with the app key)

| Setting | Value | How it was seen |
|---|---|---|
| Visibility | Private (`allPrivate`) | Dashboard; `b2 bucket get` |
| Region / S3 endpoint | `eu-central-003` | Dashboard; in `.local/DEPLOYMENT.md` |
| Versioning | Enabled | S3 `GetBucketVersioning` |
| Lifecycle | Keep all versions (no rules) | Dashboard; `b2 bucket get` shows `lifecycleRules: []`; S3 `GetBucketLifecycleConfiguration` returns `NoSuchLifecycleConfiguration` |
| Encryption | SSE-B2, AES256 | Dashboard; S3 `GetBucketEncryption` |
| Object Lock | Off | Dashboard; `b2 bucket get`. S3 `GetObjectLockConfiguration` is refused (403) for the app key. |
| ACL | Owner full control only | S3 `GetBucketAcl` |
| Bucket policy | Not readable with the app key (S3 `GetBucketPolicy` 403); B2 buckets are governed by the private setting above | S3 |
| Contents | 0 files, 0 bytes (2026-12-03); 0 versions under any test prefix after the proof (2026-12-06) | Dashboard; `ListObjectVersions` |

With "keep all versions", deleting an object without a version ID only adds a delete marker and the bytes stay billed. The service must delete each version by its ID, as TASK-11 plans.

### Caps (2026-12-03, account Caps & Alerts page)

Daily storage cap 0.00 USD (the free 10 GB), daily download cap 0.00 USD (the free 1 GB), Class B and Class C transactions capped at 2,500 a day each, all at 0 used, alerts to the owner. So B2 cannot spend money: past a cap, requests fail instead.

### The app key

- **Scope (2026-12-03 dashboard):** restricted to the one bucket, no name prefix, no expiry.
- **Capabilities (2026-12-06, `b2_authorize_account`):** list, read, write and delete files, and also `writeBuckets`, `writeBucketLifecycleRules`, `shareFiles` and other bucket-setting writes. The service needs only `listBuckets`/`listFiles`, `readFiles`, `writeFiles` and `deleteFiles` (versions included).
- **Owner's decision (2026-12-03):** keep the key as it is for now; narrow it before real users are let in. That needs a new key and a new secret, entered by the owner.
- `b2_authorize_account` (v3) for this key returns no `allowed.buckets` field, and S3 `ListBuckets` is refused (403), even though the dashboard shows the bucket restriction. Use the bucket name directly; do not expect a key to list its bucket.

### Proof: versions can be deleted (2026-12-06)

Run with the app key's values loaded from an ignored env file into the one test process only (`node --env-file=<file> <script>`), using `@aws-sdk/client-s3` from `shared/` with the same client options as `shared/src/uploads/objects.ts` (`forcePathStyle: true`, request and response checksums `WHEN_REQUIRED`). The script printed only statuses and counts, never a credential or version ID.

1. Under a new prefix `zz-task-14-version-proof-<UTC timestamp>/`, `PutObject probe.txt` twice ("version one", "version two"): 200 each, two distinct version IDs.
2. `ListObjectVersions` on the prefix: 2 versions, 0 delete markers.
3. `GetObject` with each `VersionId`: 200, contents match.
4. `DeleteObject` with each `VersionId`: 204 each.
5. `ListObjectVersions` again: **0 versions, 0 delete markers**. `HeadObject probe.txt`: 404.

No step was refused, so the key can delete versions.

### Egress and storage headroom (2026-12-06)

- Storage: 10 GB free, at 0 used. A 3-second test clip is about 10 KB to 1 MB.
- Download: 1 GB free a day. Playback is served through the service (TASK-12), so every byte a user plays also leaves Northflank; both sides need metering, as the spec says.
- Transactions: 2,500 Class B and 2,500 Class C a day; a playback range request against B2 counts as a Class B call.

### Tools

- **b2 CLI** 5.0.4 (installed with `uv tool install b2` on 2026-12-06). Set `B2_APPLICATION_KEY_ID` and `B2_APPLICATION_KEY` for one process only, and `B2_ACCOUNT_INFO` to a scratch file; it still once wrote `~/.b2_account_info`, which holds an auth token, so check for that file and delete it after each use. `b2 bucket get <bucket>` shows type, lifecycle, encryption and lock settings.
- **Environment names:** the service reads `S3_BUCKET`, `S3_ENDPOINT`, `AWS_REGION`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` (see `shared/.env.example`). The owner's local key file uses `BACKBLAZE_B2_*` names; map them when needed, without printing values.

## Approved release path (from the spec, unchanged by this spike)

- A gated GitHub Actions workflow (TASK-13) separates the test pipeline from the stage allowed to deploy, with a release image tied to the tested commit and no overlapping releases.
- Migrations run in a supported Northflank job inside the project, so PostgreSQL stays private.
- One `media-mcp` service in the existing project; the storage secret group attached to it only; health checks set.
- Deployment in fixture mode first (TASK-15), with the post-deployment smoke tests the spec lists, including a private B2 put, read and delete on disposable data, then a cost check.

## Gaps

| Gap | Owner's decision |
|---|---|
| Northflank billing limit is 50 USD, not a zero cap | Lower it to the minimum until TASK-15 (2026-12-06). It cannot be lowered, so the owner capped exposure with a low-balance card on the account instead (2026-12-06). |
| App key can change bucket settings and share files | Keep for now; narrow before real users (2026-12-03). |
| Storage grows forever unless versions are deleted by ID | Built into TASK-11's reclamation. |
| Deployment hardening (rate limits, TLS-only `DATABASE_URL` in production, pinned base images, `/readyz` detail) | Settle in TASK-15 (TASK-14 notes, 2026-12-02). Settled in TASK-25: production connects to the database only with verified TLS, the Dockerfile pins its base images by digest, and `/readyz` keeps its reason out of the public body. An app rate limiter is out of scope ([the shared service spec's assumption 12](specs/v1-shared-service/assumptions.md)). |
