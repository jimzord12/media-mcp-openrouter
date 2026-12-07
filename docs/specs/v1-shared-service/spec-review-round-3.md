# Spec Review, Round 3: Release Batch v1-shared-service

The report of Round 3's fresh Reviewer on [the Draft Spec](spec.md) for the batch without DRAFT-7, as read at commit f1aee4b on 7 December 2026, with the Manager's notes. The findings end the Round.

## The Manager's notes

Round 3 was the last Round inside the Approval Round Limit of 3. The findings fell from 16 to 14 to 4 Required, each of the 4 has a concrete fix, and none reopens what the owner decided. **The Manager gives the Stage one more Round, Round 4,** by the owner's working rule ([the owner preferences](../../OWNER-PREFERENCES.md#what-reaches-the-owner)): a Round is cheap and fully reversible. It is decision 8 in [the decision log](manager-decisions.md). If Round 4 also ends on a Required finding, the Manager takes what is open to the owner.

The Manager agrees with all four Required findings and decides what they leave open (decisions 9 to 12 in the log):

- **N1 (a branch's own workflow can reach production):** take (a), (b) and (d) as written. For (c), rollback verifies a build provenance attestation made by the deploy run, bound to release.yml and the version tag, and refuses an image without one. Rebuilding from the tag's commit is the fallback only if the attestation cannot be made to work in Delivery. The tag ruleset is a row of the owner's Pre-launch runbook.
- **N2 (an unchecked image is built and trusted):** the push run on a Batch Branch calls ci.yml first and the build needs it. No departure from Decision 13 of the V1 specification.
- **N3 (the B2 proof cannot fail; B2 read is no longer exercised):** the service refuses to start in production without storage settings, unless an explicit opt-in that only compose.yaml sets; `get_service_info` reports the storage kind and a smoke check asserts it. That live B2 read is not proven in this batch is recorded in section 1, in "Not checked live" and on assumption 5: it returns with DRAFT-7, because no tool reads an upload's bytes until then. The owner is not asked again: it follows from the split the owner chose.
- **N4 (the first database connection is met only after the yes):** take (a) and (b): the runbook sets the CA and the TLS mode on both the service and the job, and a read-only connection check runs in Pre-launch, before the yes. For (c): if `verify-full` cannot be met, it shows in Pre-launch, and the Manager decides then; only a connection without encryption would go to the owner.
- **Every Optional finding and Nit:** take them. The FYI on DRAFT-11's Task count is for Decomposition.

The Reviewer's second FYI is right: the Manager adds D-1 to D-3 to the Friction Report on the deploy target.

## The Reviewer's report

VERDICT: CHANGES NEEDED
REVIEWED: docs/specs/v1-shared-service/spec.md (batch/v1-shared-service @ f1aee4b)   ROUND: 3
CHECKS RUN: none (Spec Review). Read: the whole spec; spec-review-round-2.md; the spec's inputs and manager-decisions.md; planning.md, delivery.md (Task Tests, Milestone Task Limit), release.md in full, roles/release-engineer.md, decision-rights.md, V1-SPEC.md (Decision 13, section 5); DRAFT-11, DRAFT-12, TASK-13, TASK-15. Code spot-checked: ci.yml, both package.json files, shared/Dockerfile, shared/compose.yaml, and in shared/src: config.ts, db/client.ts, db/schema.ts, app.ts, mcp/server.ts, videos/tools.ts, videos/fixture-jobs.ts, videos/playback-routes.ts, uploads/routes.ts, uploads/tools.ts, uploads/service.ts, uploads/objects.ts. `git tag` shows no tags.

### Round 2's Required findings

| Finding | Status |
|---|---|
| F1 | Fixed. The new build trigger opens N2 |
| F2 | Fixed |
| F3 | Incomplete: see N1 |
| F4 | Fixed, by `mode: pause` and D-3 |
| F5 | Fixed. The logs mode has its own problem (O2) |
| F6 | Fixed: D-1 records the owner's steps |
| F7 | (a), (b) fixed; (c), (d) left with DRAFT-7 |
| F8 | Fixed for `deploy`; rollback's summary is undefined (O5) |
| F9 | Fixed |
| F10 | Fixed in the code design; the operational side is N4 |
| F11, F12 | No longer apply |
| F13 | Fixed. A new unrecorded change to assumption 5 is in N3 |
| F14 | Fixed: the sum is 6 |

### Success criteria with a problem

| Criterion | Problem |
|---|---|
| P1 | Not proven as a boundary: any branch's own workflow can create a tag that passes the Environment's rule (N1) |
| P5 | The `release` group also holds the batch-branch build runs (O1) |
| P6 | Add the tag ruleset (N1) |
| P8 | Its claim fails against a forged label (N1) |
| P9 | Overstated: read calls show only the read calls (O2) |
| P13 | Undefined for `rollback` (O5) |
| L1 | The live first connection is untested before the yes (N4) |
| L4, L6 | Live, check 9 cannot tell S3 from the in-memory fallback (N3) |
| L5 | Broken cases for 5 of 11 checks only (O3) |
| L8 | The peak memory comes from an idle window (O2) |

The others are proven as written.

### Required findings

**N1. Gap, security. spec.md:72, 117, 74, 204. The F3 fix does not close what F3 named, a branch's own edited release.yml.**
- (1) A push runs the pushed branch's own workflow files, with any `permissions:` it declares. A workflow on any branch can push `ghcr.io/...:v1.0.0` with `org.opencontainers.image.revision` set to v1.0.0's commit. That SHA is public, so the label check at :117 passes, and the next `mode: rollback` deploys the forged image into the service that holds the database, B2, admin and signing secrets.
- (2) The same branch workflow can ask for `contents: write` and `actions: write`, create a tag `v9.9.9` on its own commit, and dispatch release.yml on it. The run uses the tag's release.yml, which is the attacker's file. The ref and `merge-base` check at :72 lives in that file, and the Environment admits any `v*.*.*` tag (:74). So a branch push reaches the `production` secrets.
- (3) The ref validation still gates only "any job that uses a secret". The build job (`packages: write`) can run on a branch dispatch and push a GHCR tag named after `github.ref_name`; a branch may be named `v1.0.0`.
- Fix: (a) a Pre-launch row: the owner creates a tag ruleset on `v*` that blocks creation, update and deletion except for the actor the Release Engineer tags with; the GitHub Actions app is never a bypass actor; the Release Engineer checks the ruleset through the API, beside P6. (b) The build job `needs:` the ref-validation job. (c) Rollback stops trusting GHCR's tag: the deploy build attests provenance (`actions/attest-build-provenance`) and rollback verifies it with `--signer-workflow .../release.yml --source-ref refs/tags/<tag>`, or rollback rebuilds from the tag's commit. (d) Restate P1, P8 and P10 to match, with a `node --test` case for a label that matches but has no valid attestation.

**N2. Contradiction with a recorded decision. spec.md:69, 215-216 against V1-SPEC.md:68 (Decision 13, "Build the image only after checks pass") and TASK-13 #2.**
- The `push` trigger on `batch/**` builds and publishes `build-<SHA>` with no checks. The owner then creates the Northflank job `media-mcp-migrate` from that unchecked image and links the production `DATABASE_URL` to it (:202-203). A manual run of the job without the per-run override would run unchecked code against production data. The path filter also means the Release Candidate's last commit, a docs commit, may have no `build-<SHA>` at all, which contradicts :216 and :202.
- Fix: the push run calls ci.yml through `workflow_call` and the build `needs:` it, so `build-<SHA>` exists only for a checked commit. Say "the latest `build-<SHA>` on the Batch Branch" at :202 and :216. Otherwise record the departure in section 1 with its reason.

**N3. Untestable proof, and an unrecorded change to an owner-confirmed line. spec.md:158-160, 186 (check 9), 193; against assumptions.md:18 (#5), TASK-15 #1, V1-SPEC.md:174.**
- (1) `inspect_upload` reads only the database row (uploads/service.ts:243-250). `createUploadObjectStore` falls back to the in-memory store whenever no storage settings are present (objects.ts:245). If the storage secret group is missing, misnamed or not attached on Northflank, the live service silently stores uploads in memory, and check 9 still passes.
- (2) With DRAFT-7 gone, no tool reads an upload's bytes back, so B2 read is never exercised live. Section 4.2 still claims the service "writes and reads uploads in private B2" (:160), and neither section 1, "Not checked live" (:193) nor assumptions.md #5 says the read left.
- Fix: make the store observable or strict: `get_service_info` reports the upload storage kind and check 6 or 9 asserts S3, or production fixture mode refuses to start without storage settings unless an explicit opt-in that only compose.yaml sets. Add an L5 broken case. Add a section 1 row and a "Not checked live" entry for the B2 read, and annotate assumptions.md #5.

**N4. Gap. spec.md:166, 203, 327. The first database connection is the batch's riskiest unknown, and it is first met after the yes, where a failure is a failed Release.**
- The first connection is the migration job inside `mode: deploy`. If the addon's certificate is issued by Northflank's own authority, or its name does not match the private host, the job ends `FAILED`, and by release.md that is a failed Release for what is a configuration value.
- The runbook never sets `DATABASE_CA_CERT`. Both config loaders apply it, so the job needs it as much as the service, and row 3 gives the job only `DATABASE_URL`. Nor does the runbook say how a linked addon URL gets `sslmode=verify-full`. No decision is recorded for the case where `verify-full` cannot be met at all.
- Fix: (a) runbook row 3: the owner gets the addon's CA, or confirms the certificate chains to a public CA and names the private host, and sets `DATABASE_CA_CERT` on both the service and the job; say how `DATABASE_URL` carries `sslmode=verify-full`. (b) Make the connection provable before the yes, for example a read-only `node dist/db/migrate.js --check` (connect, report the applied count, change nothing) run once as a manual job run in Pre-launch item 3. (c) Record what happens if `verify-full` is impossible.

### Optional findings

- **O1. spec.md:142 with :69.** The workflow-level `release` concurrency group also holds the `push` build runs of every Batch Branch, so another batch's push can replace a pending production run, such as a `pause` rollback. Fix: put the group on the `production` jobs only, or key it by event.
- **O2. spec.md:132, 249, 266, 325.** The log watch and the memory reading start at the `logs` run, after every smoke run, so the upload peak and any error the smoke traffic caused fall outside the window. "More than zero errors fails the run" also fails when the logs or metrics call itself is wrong, and the Release Engineer would roll back a healthy service. Fix: the logs run reads from the deploy run's start through the end of the watch; split "errors found" from "the watch could not run", which goes to the Manager with no rollback; narrow P9 to the read calls.
- **O3. spec.md:263 (L5), 218.** L5 shows broken cases for checks 2, 4, 5, 10 and 11 only. release.md's Pre-launch item 4 needs every proof shown able to fail. The script also checks "over HTTPS" while L5 runs it against loopback HTTP. Fix: one broken case per check, and a test-only allowance for an `http://127.0.0.1` origin.
- **O4. spec.md:41, 231.** "Every later Release follows Release as written" breaks if this first Release is rolled back: no live version, no `persist_from`, perhaps no smoke user. Fix: until a Release has passed its full smoke Proof Walk, the next Release repeats this batch's path.
- **O5. spec.md:111, 116-118.** Rollback's summary and smoke inputs are undefined. After a rollback the database holds the later migrations, so the old commit's journal understates the schema state. Fix: the rollback summary reports the journal tag of the version rolled back from; its smoke run is `checks: full, persist_from: <the version rolled back to>`.
- **O6. spec.md:107, 202.** The first Release's "previous digest" is undefined: the owner creates the service from a `build-<SHA>` tag. Fix: create the service and the job by digest, or say the script accepts a tag path on the first Release.

### Nits

- **spec.md:26, 31.** "Section 4.3" does not exist; both mean section 4.2.
- **spec.md:24, 182 (check 5).** "The OpenRouter key tools" is plural, but there is one, `get_openrouter_key_status`. Check 5 asserts the list is exact, so name the six tools.
- **spec.md:224-228.** The "Credential" column says "`production` Environment" for the Release Engineer's dispatches. Its own credential is a GitHub token that can dispatch workflows; the Environment is what the run gets.

### For information

1. **Size.** DRAFT-12 at 3 matches: six Tasks. DRAFT-11 at 3 matches too, but by the Task Tests its Task 5 is three outcomes and Task 1 is two: about seven or eight Tasks, at the Milestone Task Limit of 8. Sum 6, cap 8. Nothing of DRAFT-7 to 10 remains in scope.
2. Section 1 says "The Manager records them there", but the Friction Report on the deploy target does not hold D-1 to D-3 yet.
3. `NODE_ENV` defaults to `production` in config.ts, so the TLS rule will apply to every existing test that calls the config loaders without `NODE_ENV`. The Team lead should expect to touch them.

### The Reviewer's friction

- GitHub's behaviour (tag-ref Environments, `workflow_dispatch` by GITHUB_TOKEN, `permissions:`, concurrency) rests on its documented rules; it cannot be checked without running Actions.
- Northflank's addon TLS details are not in the repository, and the Reviewer's session could not reach Northflank's docs. N4 states what is unknown, not what is wrong.
