# Spec: Release Batch v1-shared-service

**Status:** Approved Spec. Written by the Solutions Architect on 7 December 2026, corrected after Rounds 1 to 8 on 7 December 2026.

**Approval:** approved by the owner on 7 December 2026 (20:27 UTC), with an explicit "yes". The Manager asked the owner in its session: "do you approve the spec? Reply 'yes', or say what to change", with the spec as it stood at commit e9d7731, and the owner answered "yes". Recorded by the Manager, to which the answer was given. The approver is the owner (Feature Request path).

**Spec Approval Rounds:** Round 1 started on 7 December 2026, written by the Manager when it started the Round's Reviewer. Round 1 ended on findings: [spec-review-round-1.md](spec-review-round-1.md). Round 2 started on 7 December 2026, on the corrected Draft Spec. Round 2 ended on findings: [spec-review-round-2.md](spec-review-round-2.md). Round 3 started on 7 December 2026, on the Draft Spec corrected for the batch without DRAFT-7. Round 3 ended on findings: [spec-review-round-3.md](spec-review-round-3.md). The Manager gave the Stage a fourth Round ([decision 8](manager-decisions.md)). Round 4 started on 7 December 2026. Round 4 ended on findings: [spec-review-round-4.md](spec-review-round-4.md). Round 5 started on 7 December 2026. Round 5 ended on findings: [spec-review-round-5.md](spec-review-round-5.md). Round 6 started on 7 December 2026. Round 6 ended on one finding: [spec-review-round-6.md](spec-review-round-6.md). Round 7 started on 7 December 2026, as a verification Round on what changed since Round 6. Round 7 ended on two findings: [spec-review-round-7.md](spec-review-round-7.md). Round 8 started on 7 December 2026, on the diff since Round 7. Round 8's verdict is APPROVE, and the Manager's Draft Spec Examination found nothing to send back: [spec-review-round-8.md](spec-review-round-8.md). The Approval Round Limit is 3; the Manager grants further Rounds by decisions 8, 13, 16, 17, 19 and 22 of [the decision log](manager-decisions.md).

## 1. Where this comes from

| Source | What it gives | File |
|---|---|---|
| Statement of Intent | The outcome, user, success, constraints and scope, with the owner's yes, and the change of 7 December 2026: DRAFT-7 left the batch | [statement-of-intent.md](statement-of-intent.md) |
| Chosen Option | Stack Choice A (Actions builds the image, Northflank runs that exact image), the Library Choices, the Northflank API calls | [chosen-option.md](chosen-option.md) |
| Assumptions Check | 17 assumptions, with the owner's answers of 7 December 2026 | [assumptions.md](assumptions.md) |
| V1 specification | The accepted decisions, cited below by number ("D13" is Decision 13) | [V1-SPEC.md](../../V1-SPEC.md) |
| Work Requests | DRAFT-11 (TASK-13), DRAFT-12 (TASK-15) | `backlog/` |
| The Manager's decisions | Decisions the Manager took on the owner's behalf | [manager-decisions.md](manager-decisions.md) |

**What changes against the Statement of Intent and the confirmed assumptions:**

| Was | This spec says | Why |
|---|---|---|
| Statement of Intent: the batch holds DRAFT-7, "accepts generate-video jobs safely", product option A | **DRAFT-7 left the batch** (owner's choice, 7 December 2026). The live service has the nine tools that exist today: `get_service_info`, `get_account`, `get_openrouter_key_status`, `set_openrouter_key`, `replace_openrouter_key`, `clear_openrouter_key`, `create_upload_link`, `inspect_upload`, `mobile_fixture`. No video job is accepted. Option A stands for the batch that takes DRAFT-7 | Spec Review Round 2, F14: the batch was at 10 against the Batch Size Cap of 8 |
| Assumption 2 (option D, the fixture completer) and assumption 3 (smoke tests of retry and capacity) | **Leave with DRAFT-7**, not asked again | They describe job admission |
| Assumption 5: the smoke tests check `generate_video` and the tool list "with `generate_video` and `list_video_models`" | The smoke checks cover today's tools (section 4.2), and add the admin boundary (V1 section 5) | DRAFT-7 left; Round 2, O5 |
| Assumption 5: the upload "proves private B2 write and read through the service" | **B2 write is proven live; B2 read is not**, in this batch. No tool reads an upload's bytes back until `generate_video` does, so the live read returns with DRAFT-7. Instead, the service refuses to start in production without storage settings, and a smoke check asserts it runs on S3 | DRAFT-7 left; Round 3, N3; the Manager's decision 11 |
| Assumption 7: the deploy's restart; a fake job from before it is completed after it (narrowed on 7 December 2026, option A) | The job half leaves with DRAFT-7. What stays: **a `mobile_fixture` job saved before a restart or a deploy is found after it** (smoke check 10) | DRAFT-7 left; the Manager asked to keep a live persistence proof that can fail |
| Assumption 9: the deploy starts on a push to `main`; the `production` Environment lets only `main` deploy; a manual run from `main` is allowed | **Only `workflow_dispatch` on a version tag deploys.** The Environment admits only version tags. No push deploys | Round 1, R3: `main` also receives records, Machinery changes and reverts, which must never deploy; the factory deploys the tagged commit the owner approved |
| Assumption 9: the Manager gives the deploy's yes | **Takes effect only when the Machinery change in [the Friction Report](../../machinery-friction-inbox/2026-12-07-factory-release-keeps-every-deploy-for-the-owner.md) lands**: the factory's Release says "No role deploys on an earlier yes". Until then the owner's Deploy Approval holds for every deploy | The Manager's note to Round 1 |
| Assumption 13: `OPENROUTER_KEY_ENCRYPTION_KEY`; the `production` Environment limited to `main` | `OPENROUTER_KEY_ENCRYPTION_SECRET`, the name `shared/src/config.ts` reads; the Environment limited to version tags | Round 1, R2 and R3 |
| Assumption 13: the owner creates the service and the job before the first deploy | Kept, and placed in the Pre-launch Checklist: the service is created **paused** (section 4.2) | Round 2, F1 |
| Assumptions 6 and 11: production refuses a `DATABASE_URL` without TLS | **Stronger:** in production the connection is always TLS with full verification, whatever the URL says; the URL's `ssl*` parameters are removed, so there is nothing to refuse. Only `DATABASE_ALLOW_PLAINTEXT=true`, set only in `compose.yaml`, turns it off | Round 2, F10; Round 3, N4: a parsed URL can override the explicit options, and the linked addon URL cannot be edited |

**Where this spec departs from [the factory's Release](../../../jz-software-factory/phases/release.md)**, because this batch creates its own deploy target (the open Friction Report [2026-12-06-release-assumes-a-deploy-target-exists](../../machinery-friction-inbox/2026-12-06-release-assumes-a-deploy-target-exists.md)). The Manager records them there. D-1 to D-4 come from that report; D-5 is this pipeline's record of `expected_commit`:

| # | Departure | Step |
|---|---|---|
| D-1 | The owner is part of the smoke Proof Walk: the owner creates the users (only the owner holds the admin token), enters the smoke user's token, runs the phone check (L7) and reads the spend. Release needs the owner in Deploy and Verify only when a rollback fails | Smoke Proof Walk Run |
| D-2 | The smoke Proof Walk is four runs of the release workflow, not one script run: the deploy run's basic checks, then a full smoke run, a restart, and a full smoke run after it | Smoke Proof Walk Run |
| D-3 | The rollback has no last live version to go back to: it pauses the service | Rollback |
| D-4 | The owner does more than set values. In Delivery, during the first pipeline Milestone (one visit): creates the rulesets and the `production` Environment without secrets, and reads the installed GitHub Apps (T14). In the Pre-launch Checklist: confirms the GHCR package is public, creates the Northflank service, job, role and token, runs the connection-check job, and only then enters the Environment's secrets (the runbook, section 4.2). Release has the owner set only values such as secrets, and the factory has no owner step in Delivery for this | Delivery; Pre-launch Checklist |
| D-5 | Each Release's `expected_commit` and L8's numbers are kept in `docs/RELEASES.md` on `main`, added by the Manager's records pull request within Release Reporting. Release's records on `main` do not include such a file | Release Reporting |

D-5 holds for every Release. D-1 to D-4 hold **until a Release has passed its full smoke Proof Walk.** If this batch's Release is rolled back (paused), the next Release follows the same path, since there is still no live version, no persistence job and perhaps no smoke user (Round 3, O4). After the first passing Release, every Release follows Release as written, apart from D-5: the deploy run's smoke script is the whole smoke Proof Walk, and the owner takes no part in it.

## 2. Objective

The shared service runs on Northflank in fixture mode, deployed through a gated pipeline. It does not yet accept generate-video jobs.

- **User:** the owner alone, through one test user, on Claude Android and Claude web.
- **Why now:** every later batch needs a live service and a working pipeline, and deploy problems should show up early.

## 3. Capability Map

| Module id | Responsibility | Work Request | Depends on |
|---|---|---|---|
| `release-pipeline` | The release workflow and the deploy script: the checks, the image build, the migration job run, the deploy, the rollback, the pause, the restart, the smoke-only run and the log watch | DRAFT-11 | The existing CI checks |
| `live-service` | Deployment hardening, B2 storage in fixture mode, the live smoke script, and the setup runbook | DRAFT-12 | `release-pipeline` runs its smoke script |

Build order: `release-pipeline` first (its workflow, then its deploy script and the smoke step that calls `live-service`'s smoke script), then `live-service`. The first deploy is not a Milestone's work: it is this batch's Release (section 5).

## 4. Behaviour

### 4.1 `release-pipeline` (DRAFT-11)

#### What starts a run (R3, F2, F3, N1, N2)

`.github/workflows/release.yml` has two triggers.

| Trigger | What it does | Environment, secrets |
|---|---|---|
| `push` to a Batch Branch (`batch/**`) | **Checked build only:** calls `ci.yml` through `workflow_call`; the build `needs:` it, so an image exists only for a commit whose checks passed (D13). Pushes the image tagged `build-<commit SHA>`, attests it, verifies that attestation with the same command `rollback` uses (with `--source-ref` set to the Batch Branch's ref), and prints the digest in the run's summary. So the attestation mechanism is proven live, first on the probe Batch Branch of P14 (Milestone 1's evidence), then on every Batch Branch push once Milestone 1 has merged. To keep the package small, the push run's build job then deletes `build-<SHA>` versions older than the newest five (O7); it never deletes a version-tagged image, which P6 checks. Never pushes a version tag, never calls Northflank. This is how the Release Candidate's image exists before Release (section 4.2, runbook) | None |
| `workflow_dispatch` **on a version tag** (the run's ref is the tag), with the inputs below | Every Northflank action | `production` |

- The run's ref is the version. There is no `version` input.
- **Every dispatch carries `expected_commit`** (R4-3, R5-2): the full SHA of the Release Candidate commit that Version Tagging tags. The Release Engineer has it in hand when it tags, and uses it for every dispatch of that Release. No commit is made after the tag to record it: it is recorded in the Release's closing report and, through the Manager's records pull request within Release Reporting, in **`docs/RELEASES.md` on `main`** (D-5): one row per Release, with the version, its `expected_commit`, the date, its outcome (live, rolled back or paused) and L8's numbers. A later rollback reads the last live version's `expected_commit` there.
- A first job, **`validate`**, refuses the run unless:
  - `github.ref_type` is `tag` and `github.ref_name` matches `^v[0-9]+\.[0-9]+\.[0-9]+$`;
  - `github.sha` equals `expected_commit`, so a tag moved after Version Tagging is refused;
  - the tag's commit is on `main` (`git merge-base --is-ancestor`);
  - **both `github.actor` and `github.triggering_actor` are on the allow-list** in `RELEASE_ACTORS`, a non-secret variable of the `production` Environment holding one name: the owner's own GitHub user (O2). Any bot or app token, `github-actions[bot]` included, is refused, and an unset or empty `RELEASE_ACTORS` refuses every actor;
  - every input matches its pattern: `persist_from` and `rolled_back_from` empty or a version tag, `since` an ISO 8601 time, `expected_commit` 40 hex characters (O8).
  - The actor checks run first, then the others. It prints which check refused, by name only.
- **Every other job of a dispatched run `needs:` `validate`**, the build included, **and repeats the actor, triggering-actor and commit checks itself** as its first steps: a checkout of the tag's commit, then `release-validate.mjs` (R4-1). A re-run of one job, or of the failed jobs, skips `validate` but not its own first steps, which run again on every attempt, with that attempt's `triggering_actor`. These jobs use the `production` Environment (so they can read `RELEASE_ACTORS`); its secrets are referenced only in the deploy-script steps.
- **One job is exempt: the one that calls `ci.yml`** (`uses:` a reusable workflow cannot have `steps:`). It holds no secret, no Environment and no write permission, and every job after it repeats the checks on its own (O1).
- The logic lives in `scripts/release-validate.mjs` (Node built-ins only), called by `validate` and by each job's first step, and tested by `tests/release-validate.test.mjs`.
- A run on a tag uses **that tag's** `release.yml` and scripts. A rollback is dispatched on the tag of the version it goes back to, with that version's `expected_commit`, and so runs that version's own workflow.
- The `production` Environment admits only refs matching `v*.*.*` tags, and has no required reviewer.
- **Rulesets** (R4-2, R5-3), created by the owner **in Delivery**, during the first pipeline Milestone (section 5):
  - **Tags `v*`:** creating, moving and deleting a tag is blocked outside the bypass list.
  - **Branches `main` and `batch/**`:** creating, updating and deleting are blocked outside the bypass list.
  - **The bypass list is the Repository admin role, always, in bypass mode "always", and no app.** The repository activity shows that every push, branch creation, force push and pull request merge of the cloud sessions is made as the owner's own user, which holds that role; so the factory's own work goes on (cutting and deleting Batch Branches, Milestone merges into the Batch Branch, records pull requests into `main`, tagging). **No app is ever added**, the GitHub Actions app least of all. If a session is ever found pushing, merging or tagging as an app, it goes to the Manager.
  - So a workflow token can neither create or move a version tag nor push to `main` or a Batch Branch. **The rulesets do not stop the push identity itself**, which every session holds (see "Left as accepted").
- **No version-like tag may exist from before the rulesets** (R5-1). Rulesets stop new refs; they remove none. So, in this order: (1) the owner creates the rulesets; (2) every ref under `refs/tags/v` is listed through the API and none may exist (from the second Release on: each must be a version tag recorded in an earlier closing report), once when the rulesets are created and again in the Pre-launch Checklist; (3) only then does the owner enter the `production` Environment's secrets.
- **At Release Candidate Cut**, the Release Engineer reads the repository activity (`GET /repos/{owner}/{repo}/activity`) for `main`, the Batch Branch, and every branch merged into either since the last Release Candidate Cut (for this first Release, every branch merged in this batch, and into `main` as far back as the API returns), and confirms that no push, force push, branch creation or deletion was made by any actor other than the owner's user. For this first Release the read of `main` goes **as far back as the API returns**, because no ruleset stood on `main` before this batch and that history ships in `v1.0.0`; the Release Engineer records how far back it reached (R5-4). From the second Release on, the window since the last Release Candidate Cut is enough. A push by another actor is a finding for the Manager, and the Release Candidate is not cut.
- Inputs reach steps only through `env:`, never interpolated into a `run:` line.
- Every action `release.yml` uses is pinned by commit SHA, as in `ci.yml`.
- **Every merge into a Batch Branch or `main` in this batch**, a Milestone's, a records pull request or the Batch Branch Merge, **passes the head SHA the merging Manager last read** (for a Milestone, at Pull Request Merge, after Result Recording's commit; for a pull request nobody examines, the head the Manager pushed) (`gh pr merge --match-head-commit`, or the merge API's `sha`), so a push after the examination makes the merge fail (R7-2, T9).
- **Only `release.yml` may hold an `environment:` key.** A check in CI fails on any `environment:` key in any other workflow file, whatever its value, shown failing on a fixture; it is part of Task 5 of DRAFT-11 (T15, T18; O4).
- Every later Milestone that changes `release.yml` checks P6 and P10 again in its Review.
- No push or pull request ever reaches the `production` Environment.

| Input | Values | Used by |
|---|---|---|
| `mode` | `deploy`, `rollback`, `pause`, `restart`, `smoke`, `logs` | All |
| `expected_commit` | The tag's commit, 40 hex characters | All |
| `checks` | `basic` or `full` (default `full`) | `deploy`, `rollback`, `smoke` |
| `persist_from` | Empty, or a version tag: the version whose persistence job smoke check 10 must find | `deploy`, `rollback`, `smoke` |
| `rolled_back_from` | The version tag being rolled back from | `rollback` |
| `since` | A time (ISO 8601): the start of the deploy run being watched | `logs` |

`checks: full` with no smoke token in the Environment fails at once; it never falls back to `basic`.

#### The security bar (the Manager's decision 14)

**A workflow token is not trusted.** Nothing a workflow file on any branch can do with `GITHUB_TOKEN`, with any permissions it asks for, may run in the `production` Environment, change what a later deploy or rollback runs, or put code on `main` or a Batch Branch.

**The repository's push identity is trusted.** It is the owner's, and every agent session uses it. Against its mistakes the spec keeps cheap checks (`expected_commit`, the activity read at Release Candidate Cut, the rulesets), and says below what they do not stop.

**How the bar is proven: by experiment, not by review** (the Manager's decision 17). The table below is the list of the token-path Task in the first pipeline Milestone (P14). A path found later is added to the table and tried in that Task, and does not reopen the spec, unless the design itself cannot meet the bar.

#### What a workflow on any branch can do, and why production does not trust it (N1, R4-1 to R5-5)

Anyone who can push a branch can run that branch's own workflow files, with any `permissions:` they declare.

| # | It can | Why production does not trust it |
|---|---|---|
| T1 | Push any image to GHCR, with any labels and any tag, or re-point an existing GHCR tag (O3) | `deploy` uses only the digest its own build job returned in the same run. `rollback` trusts no GHCR tag or label alone: it requires a build provenance attestation signed by `release.yml` on the version tag (below); a re-pointed tag makes the rollback refuse before any change, which costs availability only. The Pre-launch image is named by digest, read from the checked push run of the Batch Branch |
| T2 | Make its own attestation | Its signer is that branch's workflow on a branch ref, which the verification refuses |
| T3 | Create, move or delete a version tag | The tag ruleset refuses `GITHUB_TOKEN`. A tag made before the rulesets is found by the tag listing before any secret is entered. Without the tag, the `production` Environment refuses the run |
| T4 | Push to `main` or a Batch Branch, or create or delete one, so that the scripts `release.yml` runs change | The branch rulesets refuse `GITHUB_TOKEN`. The activity read at Release Candidate Cut shows any push by another actor, back as far as the API returns on the first Release |
| T5 | Dispatch `release.yml` on an existing version tag | `validate` and each job's first steps, in the tag's own approved file, refuse an actor not on `RELEASE_ACTORS` |
| T6 | Re-run an earlier production run, or one job of it, or its failed jobs | Each job's own first steps run again on the new attempt and refuse a triggering actor not on `RELEASE_ACTORS` |
| T7 | Write a build cache the tag's build would import (R5-5) | **The build jobs import no cache any other ref's run can write:** no registry cache, and no cache outside GitHub's ref-scoped Actions cache |
| T8 | Cancel a running production run, disable `release.yml`, or delete an old image version | Not stopped. Availability only: the run fails or a rollback fails before any change, and it reaches the owner as a failed run or a failed rollback |
| T9 | Push to an unprotected Milestone or records branch after its pull request was examined, so that the owner's identity merges unexamined code | Every merge passes the examined head SHA (the merge API's `sha`), so a later push makes it fail; the activity read at Release Candidate Cut covers pushes by other actors to every branch merged into the Batch Branch or `main` |
| T10 | Run a job that declares `environment: production` on a branch, on a non-version tag, or on a branch named like a version | The Environment admits only tag refs matching `v*.*.*`; such a job is refused before it starts; a non-version tag that matches it still meets `validate` |
| T11 | Save its own workflow as `.github/workflows/release.yml` on a branch, so that its attestation's signer path matches; or re-tag a real Batch Branch build as a version | The verification's `--source-ref refs/tags/<version>` and `--source-digest <the tag's commit>` refuse both |
| T12 | Create a `v*` tag through the Releases API | The tag ruleset refuses it, as for a `git push` |
| T13 | Write `RELEASE_ACTORS` or the Environment's settings | `GITHUB_TOKEN` has no permission over Environments or their variables |
| T14 | Exchange its OIDC token for an installed app's token, then try T3 to T5 and T13 with it | No app is on any bypass list. The Claude app's Action does make the exchange; its token has no write to Administration, Environments, Secrets or Variables, and `validate` refuses a `[bot]` actor, so T14 holds (the Manager's decision 39). None of the other installed apps' official Actions makes the exchange. A new app, or a permission update that adds any of those writes, reopens T14 |
| T15 | Dispatch another workflow that has `workflow_dispatch`, at an approved tag | Only `release.yml` may hold an `environment:` key, checked in CI (section 4.1) |
| T16 | Start a run in group `release` with `cancel-in-progress: true`, or delete the logs of production runs | Availability and audit only, as T8: accepted. A production run cancelled this way fails and reaches the owner |
| T17 | Push a forged `build-<SHA>` image, so that the owner creates the Pre-launch job and service from it and the connection check runs it with `DATABASE_URL` | The Release Engineer verifies the Release Candidate's digest against the Batch Branch's ref and the Release Candidate commit before the owner uses it (the runbook) |
| T18 | Dispatch another workflow, at an approved tag, that sets `environment: ${{ inputs.<x> }}` | The CI check refuses any `environment:` key outside `release.yml`, whatever its value (section 4.1) |
| T19 | Create an unprotected branch named exactly like a version, for example `v1.0.0`, so that a dispatch with the short ref resolves to the branch | Every dispatch passes the full ref `refs/tags/<version>`; the Environment would refuse a branch anyway, so it costs availability only |

**Left as accepted** (the Manager's decision 14), in plain words:

- **Any session that pushes with the owner's identity can do what the owner can do in the repository.** It can move a version tag, push to `main` or a Batch Branch, change a workflow file, and dispatch `release.yml`, which then runs in `production` with the Northflank token. The rulesets do not stop it, because that identity is on the bypass list so that the factory can work.
- **What the cheap checks catch:** a tag moved after Version Tagging (the Release Engineer's routine dispatches carry `expected_commit`, so they refuse it); a push by a workflow token (the rulesets and the activity read). **What they do not catch:** a session that, on purpose or by mistake, changes `expected_commit` along with the tag, edits a workflow, or dispatches a run nobody asked for.
- **Why it is accepted for this batch:** the live service runs in fixture mode, holds no real OpenRouter key, makes no paid generation, and has no user but the owner.
- **It is looked at again before real users or real keys** reach the live service.

#### `mode: deploy`

```mermaid
flowchart LR
    Tag["Dispatch on the version tag"] --> Validate["validate"]
    Validate --> Checks["CI checks on the tag's commit"]
    Checks --> Build["Build, attest, verify, push, take the digest"]
    Build --> Read["Read calls: service, job, runs"]
    Read --> Migrate["Migration job on the new digest"]
    Migrate -->|SUCCESS| Patch["Point media-mcp at the digest; resume"]
    Patch -->|COMPLETED| Smoke["Smoke script"]
    Read -->|unexpected answer| Stop["Stop: nothing changed"]
    Migrate -->|other| Stop
    Patch -->|FAILED or timeout| Fail["Fail the run"]
    Smoke -->|fail| Fail
```

1. **Checks** on the tag's commit (`github.sha`): the CI jobs, reused through `workflow_call`, after `validate`.
2. **Build** one image from `shared/Dockerfile`, with the label `org.opencontainers.image.revision` set to the commit SHA; push it to GHCR tagged with the version; take the digest from the build's own output; make a **build provenance attestation** for that digest (`actions/attest-build-provenance`); then **verify it with `rollback`'s exact command** (below) before any Northflank call (O1). A failed verification stops the run with nothing changed. **The build imports no cache any other ref's run can write:** no registry cache, and no cache outside GitHub's ref-scoped Actions cache (R5-5, T7). Only the build jobs have `packages: write`, `id-token: write` and `attestations: write`.
3. **Deploy job**, in the `production` Environment, `contents: read`. The Northflank secrets reach the deploy-script steps only. The script `scripts/northflank-deploy.mjs` (Node's `fetch`):
   1. **Read calls first** (R5, F1): get the service and its current image, get the job, list the job's runs. A missing field or an unexpected status stops the run before anything changes.
   2. Refuses to go on while a migration job run is still active.
   3. Prints the digest the service runs now: the rollback target. The service's image is always named by digest, from the first Release on (the runbook creates it so), so this is a digest.
   4. Runs the migration job on the new digest with the command `node dist/db/migrate.js`; polls until `SUCCESS` or `FAILED`, for at most 10 minutes. Anything but `SUCCESS` stops the run; the service is not touched.
   5. Points `media-mcp` at the new digest (`PATCH .../services/deployment/{s}`), then resumes it (`POST .../services/{s}/resume`); a 409 "not paused" answer is success. Polls until the deployment is `COMPLETED`, for at most 10 minutes. `FAILED` or a timeout fails the run.
4. **Smoke**: `shared/scripts/smoke-live.mjs` with the `checks` and `persist_from` inputs and the smoke secrets only (section 4.2).
5. **Summary**: the version, the new and the previous digest, the run's start time (the `since` of the log watch), the schema state, and each smoke check's pass or fail. **The schema state** is the tag of the last entry in `shared/migrations/meta/_journal.json` at the deployed commit, read from the checkout (F8). Nothing is read from the job's logs.

#### `mode: rollback` (F3, N1, O5)

- Dispatched on the tag of the last live version, with `rolled_back_from` set to the failed version.
- No checks, no build and **no migration**: the schema stays where the later migrations left it, and the older image must accept it (D13: migrations keep compatibility with the preceding version; no automatic database rollback).
- Resolves the GHCR image tagged with that version to its digest, then **verifies its attestation**: `gh attestation verify oci://<image>@<digest> --repo <this repository> --signer-workflow <this repository>/.github/workflows/release.yml --source-ref refs/tags/<version> --source-digest <the tag's commit>`. No valid attestation, or any mismatch: the run refuses before any change. The revision label must also equal the tag's commit; the label alone is never enough. The rollback job has `contents: read`, `packages: read` (the registry sign-in that `oci://` needs) and `attestations: read` (O2).
- Then the read calls, steps 3.3 and 3.5 of `deploy`, and the smoke script with `checks: full, persist_from: <the version rolled back to>`.
- **Summary:** the digests; the schema state as the journal tag of `rolled_back_from` (read with `git show <rolled_back_from>:shared/migrations/meta/_journal.json`), since the database keeps the later migrations; each smoke check.
- **Fallback, only if the attestation cannot be made to work in Delivery** (the probe Batch Branch's push run shows it: P14): rollback rebuilds the image from the tag's commit instead of pulling it, with the same build job; the deploy run and the push runs drop their verification, and so does that clause of Release Candidate Cut and the runbook's verification of the Pre-launch digest (O6). The Team lead records why in the Milestone's evidence; the Manager is told.

#### `mode: pause` (F4)

- The rollback of a Release while no live version exists to go back to. Dispatched on the failed version's tag.
- Pauses `media-mcp` (`POST .../services/{s}/pause`). An answer that it is already paused (for example a 409) is not a failure: the `/healthz` check below decides (O7). The schema stays.
- Done when the public `/healthz` stops answering 200 within 2 minutes; otherwise the run fails, and the rollback has failed.

#### `mode: restart`, `mode: smoke`, `mode: logs` (F5, O2)

| Mode | What it does |
|---|---|
| `restart` | Restarts `media-mcp` (`POST .../services/{s}/restart`), then polls until the deployment is `COMPLETED` and the public `/readyz` answers ready, for at most 5 minutes; otherwise the run fails |
| `smoke` | Runs only the smoke script, with `checks` and `persist_from` |
| `logs` | **The log watch.** Waits the Release Log Watch Window (15 minutes) from its own start, then reads the service's runtime logs (`GET .../services/{s}/logs`, paged) and its memory (`GET .../services/{s}/metrics`) **from `since`** (the deploy run's start) to the end of the wait, so the smoke runs' traffic is inside the window. It prints only: the number of log lines at level `error` or above, the time of each, and the peak memory use in percent. Never a log line's text |

The `logs` run ends in one of three ways, each named in its summary:

| Ending | Meaning | What follows |
|---|---|---|
| Passed | Zero error lines | The Log Watch is done |
| **Errors found** | One or more error lines | A failure of the Release: Rollback |
| **Watch could not run** | A logs or metrics call failed or answered unexpectedly | Goes to the Manager. No rollback: nothing shows the service is at fault. The Log Watch is then done by the owner, through the Manager: the owner reads Northflank's log view over the same window and says whether any error line appears; the Release Engineer records the answer as the watch's result (O6) |

#### What the deploy script prints (O4)

Only its own messages, HTTP status codes, digests, statuses, times and counts. **Never** a Northflank response body or error body, a token, or a project, service or job ID.

#### CI coexistence (R4, O1)

- `ci.yml` keeps its pull-request and push triggers and gains `workflow_call`.
- Its concurrency group becomes `ci-${{ github.workflow }}-${{ github.ref }}`, so a run called from `release.yml` never shares a group with a CI run; `cancel-in-progress` is true only for pull requests.
- `release.yml`'s concurrency group is keyed by the event: `release` for a dispatched run, `build-<ref>` for a push run, both with `cancel-in-progress: false`. Two production runs never run at once, a running one is never cancelled, and a Batch Branch's build runs never touch the production queue. GitHub keeps one pending run per group, so a further dispatch replaces the pending one; the Release Engineer dispatches one run at a time and waits for it.

#### The Northflank token

- Entered by the owner as a `production` Environment secret. It takes a team role (Northflank has no per-project token) limited to: view and update the service, pause, resume and restart it, view its logs and metrics, view and run the job.
- Only the `production` Environment's runs use it. No role holds it outside GitHub.

#### Rules

- **Never** a paid OpenRouter call (D13): the live service runs with `MEDIA_PROVIDER=fake`, and the workflow holds no OpenRouter key.
- **Secrets** of the `production` Environment, entered by the owner: the Northflank token, the project, service and job IDs, the service's public origin, the smoke user's MCP token. None is printed.

### 4.2 `live-service` (DRAFT-12)

#### B2 storage in fixture mode (R1, N3)

- `loadConfig` builds the upload storage settings whenever the S3 variables are present, in either provider mode (today only with `MEDIA_PROVIDER=openrouter`).
- `createUploadObjectStore` uses the S3 store whenever storage settings exist. Without them: in fixture mode, the in-memory store (refused in production, below); in OpenRouter mode, a store that refuses every call, as today.
- **In production the in-memory store is refused.** With `NODE_ENV=production` and no storage settings, startup fails, unless `UPLOAD_STORAGE_ALLOW_MEMORY=true`, which is set only in `compose.yaml` and which the runbook forbids on Northflank. So a missing, misnamed or unattached storage secret group stops the service instead of storing uploads in memory.
- **`get_service_info` reports the store:** `upload_storage: "s3"` or `"memory"`, beside `provider_mode`. Smoke check 6 asserts `s3` live.
- So the live service, in fixture mode with the storage secret group attached, **writes** uploads to private B2 (assumption 5, TASK-15's criterion 1, V1 section 5). **Reading them back is not exercised live in this batch:** no tool reads an upload's bytes until `generate_video` (DRAFT-7), so the live B2 read returns with DRAFT-7 (section 1).

#### Deployment hardening

| Change | Detail |
|---|---|
| TLS-only database in production (F10, N4) | In the shared base config, so the service's `loadConfig` and the migration entry point's `loadMigrationConfig` both apply it. **With `NODE_ENV=production`, the connection is always TLS with full verification, whatever the URL says:** the `ssl*` parameters are removed from `DATABASE_URL` before it reaches `pg.Pool`, and the pool gets `ssl: { rejectUnauthorized: true }` (certificate chain and host name both checked), plus `ca` when the optional secret `DATABASE_CA_CERT` (PEM) is set. So `DATABASE_URL` is the addon's linked connection string as Northflank gives it; nobody edits it, and a parsed URL can never drop the CA or weaken the mode. The only way out is `DATABASE_ALLOW_PLAINTEXT=true`, set only in `compose.yaml` and forbidden on Northflank by the runbook. Outside production the URL is used as it is |
| Connection check (N4) | `node dist/db/migrate.js --check`: connects with the same options, reads how many migrations are applied (0 when the migrations table does not exist yet) inside a read-only transaction, prints only "connected" and that number, and changes nothing. A failure prints only the error's class (for example a certificate error), never the URL or the server's message. It runs once in the Pre-launch Checklist, before the yes |
| Pinned base images | Every `FROM` in `shared/Dockerfile` that names an image names it by digest; a `FROM` that names an earlier stage (`FROM base AS build`) is not an image. The `# syntax=` line is dropped, so no frontend image is pulled by a moving tag (O5) |
| `/readyz` | Answers ready or not ready, with no reason in the public body; the reason goes to the log |

**If full verification cannot be met** (the connection check fails on the certificate and no CA or host name fixes it), it shows in the Pre-launch Checklist, before the yes. The Manager decides then. Only a connection without encryption would go to the owner.

**Note for the Team lead (Round 3, FYI 3):** `NODE_ENV` defaults to `production` in `config.ts`. Every existing test that calls a config loader without setting `NODE_ENV` meets the TLS rule and the storage rule. Expect to set `NODE_ENV=test` in those tests, or give them the opt-outs.

Not in scope: an app rate limiter (assumption 12).

#### The live smoke script, `shared/scripts/smoke-live.mjs`

Run by `release.yml` against the public HTTPS address, as the smoke user. It **prints only each check's name and pass or fail**: never a reply body, a URL or an assertion diff, and every link it receives is masked (`::add-mask::`) before anything else happens (R15). It uses only Node's built-ins. It refuses an origin that is not HTTPS, except `http://127.0.0.1:<port>` when `SMOKE_ALLOW_LOOPBACK_HTTP=1`, which only its test sets (O3).

| # | Check | `basic` | `full` |
|---|---|---|---|
| 1 | `/healthz` and `/readyz` answer OK over HTTPS; the `/readyz` body has no reason | Yes | Yes |
| 2 | A missing or wrong `x-api-key` on `/mcp` is refused | Yes | Yes |
| 3 | `/admin/users` refuses a request with no token | Yes | Yes |
| 4 | `/admin/users` refuses the smoke user's MCP token (O5) | | Yes |
| 5 | MCP handshake; the tool list is exactly the nine tools named in section 1 | | Yes |
| 6 | `get_service_info` reports `provider_mode: "fake"` and `upload_storage: "s3"` | | Yes |
| 7 | `get_account` answers for the smoke user | | Yes |
| 8 | `get_openrouter_key_status` answers, with the settings link | | Yes |
| 9 | `create_upload_link`, then an upload of a synthetic PNG through the upload page; `inspect_upload` sees it with its size and type (B2 write, with check 6) | | Yes |
| 10 | **Persistence.** When `persist_from` is set, `mobile_fixture` `lookup` of `smoke-persist-<persist_from>` must return the job with the fixed smoke prompt; an unknown request ID fails the check. Then `submit` of `smoke-persist-<this version>` with the fixed prompt (a rerun of the same version gets the same job back) | | Yes |
| 11 | `mobile_fixture` `submit` under `smoke-run-<run ID>`; its playback link answers a byte-range request with 206 | | Yes |

- A request ID holds no dots (`^[A-Za-z0-9_-]{1,80}$`), so a version is written with underscores: `smoke-persist-v1_0_0`.
- `persist_from` is the last live version, which passed its own full smoke run, so its job exists. A wiped or wrong database fails check 10.

Not checked live: **reading an upload back from B2** (returns with DRAFT-7), real job completion, real playback, the storage deletion done by the cleanup pass (the integration tests prove it), B2 version deletion (proved by hand in TASK-14), real-generation cost.

#### The setup runbook, `docs/DEPLOY.md`

What the owner sets up, and in which Step. No identifier, address or secret goes into the repository; they live in `.local/DEPLOYMENT.md`. The Manager takes each owner step to the owner; the Release Engineer records each Pre-launch item as passed when the owner says it is done, and checks what it can see itself through the GitHub API (the Environment's rule, its secret names, the two rulesets; never a value).

"The Release Candidate's image" is the image of the **latest `build-<SHA>` on the Batch Branch**: the one the `release.yml` push run of the Batch Branch's last checked commit built, **named by the digest** that run's summary prints (N2, O6). Never by tag.

| Step of Release | Who | What |
|---|---|---|
| Delivery, first pipeline Milestone (one visit; D-4) | The owner | **GitHub, before the token-path experiment (P14):** create the rulesets of section 4.1 (tags `v*`; branches `main` and `batch/**`; each blocks creation, update and deletion; bypass list: the Repository admin role, mode "always", no app). Create the `production` Environment (refs matching `v*.*.*` tags only, no reviewer) **with no secret**, and its non-secret variable `RELEASE_ACTORS` set to the owner's own GitHub user. Read the repository's installed GitHub Apps and say whether any exchanges this repository's Actions OIDC tokens (T14). The Team lead then lists every ref under `refs/tags/v` through the API and confirms none exists |
| Pre-launch Checklist (item 3) | The owner | **GitHub:** confirm the GHCR package is public. A package a workflow creates with `GITHUB_TOKEN` takes the repository's visibility, so in this public repository it is public from its first push (Spec Correction, the Manager's decision 37) |
| Pre-launch Checklist (item 3), before the Northflank row | Release Engineer | **Verify the Release Candidate's image** (T17): run `rollback`'s exact verification on its digest, with `--source-ref` set to the Batch Branch's ref and `--source-digest` to the Release Candidate commit. Only a verified digest is given to the owner, because the connection check runs that image with `DATABASE_URL` |
| Pre-launch Checklist (item 3) | The owner | **Northflank:** create the team role and the API token (section 4.1). Create the job `media-mcp-migrate` (manual runs only) and the service `media-mcp`, both from the Release Candidate's image by digest; the service with its port, health check (`/healthz`) and readiness check (`/readyz`), and **paused at once**, before anything is linked to it. Nothing is served before the deploy |
| Pre-launch Checklist (item 3) | The owner | **Database and secrets, on both the service and the job:** link the PostgreSQL addon's connection string as `DATABASE_URL`, unedited (the code enforces full verification, section 4.2). Find out whether the addon's certificate chains to a public authority and names the host in that string. If it does not chain to a public authority, set the addon's CA as `DATABASE_CA_CERT`; if it does, record that in `.local/DEPLOYMENT.md` and leave it unset. **On the service only:** attach the storage secret group; enter `ADMIN_BEARER_TOKEN`, `OPENROUTER_KEY_ENCRYPTION_SECRET` (32 bytes, standard base64) and `PLAYBACK_SIGNING_SECRET` through a private flow; set `MEDIA_PROVIDER=fake` and `PUBLIC_ORIGIN`. Never `DATABASE_ALLOW_PLAINTEXT` or `UPLOAD_STORAGE_ALLOW_MEMORY` |
| Pre-launch Checklist (item 3) | The owner | **Connection check (N4):** one manual run of `media-mcp-migrate` with the command `node dist/db/migrate.js --check`. It must end `SUCCESS` and print "connected" and 0 applied. The owner tells the Manager the result (no log text beyond those two) |
| Pre-launch Checklist (item 3), **last** | The owner | **After** the Release Engineer has listed every ref under `refs/tags/v` again and found none (R5-1): enter the `production` Environment's secrets: the Northflank token, the project, service and job IDs, and the public origin |
| Smoke Proof Walk Run, until a Release has passed (D-1) | The owner | Create the owner's own user and the smoke user with `POST /admin/users`, from the owner's machine; enter the smoke user's MCP token as an Environment secret; then the phone check (L7) and the spend reading (L8) |

The smoke user needs no OpenRouter key: no check stores or uses one.

## 5. The Release of this batch, Step by Step (F1, F5, F6)

Every action has a role that may do it, the credential it uses, and the Step it sits in. **"Dispatch"** means the Release Engineer starts `release.yml` on the version tag with the given inputs and `expected_commit` (the commit it tagged at Version Tagging), through the GitHub API with the full ref `refs/tags/<version>` (T19), with its own GitHub token (which may start workflows); the run then gets the `production` Environment. The Release Engineer holds no Northflank or admin credential.

| Step | Who | Action | Credential |
|---|---|---|---|
| Delivery, first pipeline Milestone | The owner, through the Manager; the Team lead | The owner creates the rulesets and the secret-less `production` Environment with `RELEASE_ACTORS`, and reads the installed GitHub Apps (T14); the Team lead lists the `v*` tags (none), then runs the token-path experiment (P14) | The owner's account; the Team lead's GitHub token |
| Delivery, `release-pipeline` Milestones merged | (automatic) | Each Batch Branch push runs the checks, then the build of `build-<SHA>` | The run's `GITHUB_TOKEN`, `packages: write` in the build job |
| Release Candidate Cut | Release Engineer | The checks are green on the last commit; the latest `build-<SHA>` push run passed, its attestation verified; the repository activity on `main` (as far back as the API returns, recorded), the Batch Branch, and every branch merged into either since the last Release Candidate Cut (for this first Release, every branch merged in this batch, and into `main` as far back as the API returns) shows no push, force push, branch creation or deletion by any actor but the owner's user (R4-2, R5-4) | Its GitHub token, read only |
| Pre-launch Checklist | The owner, through the Manager | The runbook's Pre-launch rows in order: the package, Northflank, the database, the connection check, and the Environment's secrets last | The owner's accounts |
| Pre-launch Checklist | Release Engineer | Items 1 to 5. Item 2: the six existing migrations and nothing else run on an empty database (the connection check showed 0 applied); the rollback plan says the schema stays. Item 3: the owner's rows done, the Release Candidate's image verified (T17) before the owner's Northflank row; **before the owner enters the secrets**, every ref under `refs/tags/v` listed and none found (R5-1); the Environment's rule, `RELEASE_ACTORS`, secret names and the two rulesets read through the API (P6). Item 4: the smoke script, whose proofs L5 showed able to fail. Item 5: no version tag exists yet, so no live version | Its GitHub token, read only |
| Release Notes, Rollback Plan Writing | Release Engineer | The release notes list every run the yes covers: the deploy, the smoke, restart and logs runs of this section, and the rollback plan's `pause`. The rollback plan: its triggers, `pause`, "done when `/healthz` stops answering", the schema stays, the Bug Report | none |
| Release Candidate Examination | Manager | As Release says | none |
| Deploy Decision | The owner (until the Machinery change; section 1) | The yes, covering the runs the release notes list | none |
| Version Tagging | Release Engineer | Tags the Release Candidate's last commit `v1.0.0` (the version the owner approved), as the ruleset's bypass actor. It keeps the commit's full SHA as `expected_commit` for this Release's dispatches; no commit is made after the tag (R5-2) | Its GitHub token |
| Batch Branch Merge | Manager | As Release says, passing the tagged commit's SHA as the merge's head SHA (section 4.1, "Every merge") | Pre-approved merge after the yes |
| Deploy | Release Engineer | Dispatch `mode: deploy, checks: basic` (no smoke user exists yet) | Dispatch |
| Smoke Proof Walk Run (D-1, D-2) | The owner, through the Manager | Creates the users, enters the smoke token, runs the phone check (L7), reads the spend (L8) | The owner's admin token and accounts |
| Smoke Proof Walk Run | Release Engineer | Dispatch `mode: smoke, checks: full`; then `mode: restart`; then `mode: smoke, checks: full, persist_from: v1.0.0`. A failing run, or a failing phone check, is a failing proof | Dispatch |
| Log Watch | Release Engineer | Dispatch `mode: logs, since: <the deploy run's start>`. "Errors found" is a failure of the Release; "watch could not run" goes to the Manager | Dispatch |
| Rollback (D-3), only on a listed failure | Release Engineer | Dispatch `mode: pause` on `v1.0.0`; the run passes once `/healthz` stops answering. The Bug Report as Release says. A failing `pause` goes to the Manager, which takes it to the owner | Dispatch |
| Release Reporting | Manager | The closing report, with L8's numbers (the peak memory from the logs run and the spend the owner read) and `v1.0.0`'s `expected_commit`; then the Manager's records pull request adds them as a row of `docs/RELEASES.md` on `main` (D-5), merged with its examined head SHA (section 4.1, "Every merge") | The Manager's pre-approved records merge |

**Every Release after the first passing one:** the deploy run is `mode: deploy, checks: full, persist_from: <last live version>`, which is the whole smoke Proof Walk; the log watch is `mode: logs`; the rollback is `mode: rollback, rolled_back_from: <the failed version>`, dispatched on the last live version's tag with that version's `expected_commit`, read from `docs/RELEASES.md` on `main`.

## 6. Success criteria

"Integration" means Vitest against a real PostgreSQL 18 (CI's "Shared service" job); "unit" means Vitest without a database (the same job); `node --test` is the repository root's test runner, which CI's "Sites Worker" job runs through the root's `npm test`. **D**: proven in Delivery, in a Milestone's tests and review. **R**: proven in Release, by the run or step named.

### `release-pipeline`

| ID | Criterion | How it is tested | Where |
|---|---|---|---|
| P1 | No push or pull request reaches the `production` Environment. A Batch Branch push runs the checks and only then builds `build-<SHA>`. A dispatched run goes past `validate`, and each of its jobs (but the one that calls CI) past its first steps, only on a valid version tag whose commit equals `expected_commit` and is on `main`, with valid inputs, and when both the actor and the triggering actor are on `RELEASE_ACTORS`. A workflow token cannot create, move or delete a version tag, nor push to `main` or a Batch Branch. The push identity can (section 4.1, "Left as accepted") | The workflow's triggers and `needs:`; `node --test` of `release-validate.mjs` (a branch ref, a branch named like a version, a bad pattern, a commit other than `expected_commit`, a tag not on `main`, an actor or triggering actor not on the allow-list, `github-actions[bot]` among them, each bad input, an unset or empty `RELEASE_ACTORS`); the two rulesets read through the API in the Pre-launch Checklist; the `v*` tag listings; the activity read at Release Candidate Cut; P14 | D, R |
| P2 | The image is built only after every check passes on the tag's commit, carries that commit in its revision label and a provenance attestation that passes `rollback`'s exact verification before any Northflank call, and is deployed by the digest the build returned | The workflow's `needs:` and `workflow_call` inputs; the probe Batch Branch's push run in P14 (Milestone 1's evidence), then each Batch Branch push run's verification (Delivery); the deploy run's verification step and summary (Release evidence) | D, R |
| P3 | A migration run that does not end in `SUCCESS` stops the run before the service changes; a run still active blocks a new one | `node --test` with a mocked API returning `FAILED`, a timeout, and an active run: no service update call is made | D |
| P4 | The read calls come first, and an unexpected answer stops the run before any change; the previous digest is printed before the service changes; a rollout that ends `FAILED` or times out fails the run; a paused service is resumed after the image change, and a 409 "not paused" counts as success | `node --test` with a mocked API; the call order is asserted | D |
| P5 | Two production runs never run at once and a running one is never cancelled; a Batch Branch build run never shares a group with a production run; a release's called checks never share a group with a CI run | The workflow files' `concurrency` settings | D |
| P6 | Least privilege: `contents: read` by default; `packages: write`, `id-token: write` and `attestations: write` in the build jobs only; `packages: read` and `attestations: read` in the rollback job only; no build imports a cache another ref's run can write; the Northflank token only in the deploy-script steps; only version tags may use the `production` Environment; the two rulesets are in place, their bypass list the Repository admin role alone; `RELEASE_ACTORS` holds the owner's user alone; the pruning keeps every version-tagged image | The workflow file, the pruning shown on a fixture listing (or on the action's settings); the Environment's rule and the rulesets, read through the GitHub API in the Pre-launch Checklist | D, R |
| P7 | No step can make a paid OpenRouter call | The workflow holds no OpenRouter key; smoke check 6 shows fixture mode live | D, R |
| P8 | `mode: rollback` deploys the earlier version's image by digest, without checks, build or migration, and only after verifying its attestation against `release.yml` on that version's tag and that tag's commit. It refuses an image with no attestation, an attestation from another workflow or ref, or a mismatched label. **A matching label without a valid attestation is refused** | `node --test` of the rollback path with a mocked API, registry and attestation verifier, one case each | D |
| P9 | The read calls the script makes answer as it expects on the live API | The deploy run's read calls, which stop the run before any change otherwise | R |
| P10 | Inputs reach steps only through `env:`; an invalid ref, commit, input or actor stops the run before any image is pushed or any secret is used, **on every attempt, a re-run of a single job included** | The workflow file: every job of a dispatched run `needs:` `validate`, and every one but the job that calls CI (which holds no secret, Environment or write permission) runs a checkout and then `release-validate.mjs` as its first steps; `node --test` of the validation; the Review of every later Milestone that changes `release.yml` | D |
| P11 | `pause` passes only once `/healthz` stops answering; `restart` waits for the rollout and readiness; `logs` reads from `since`, prints only counts, times and memory percent, and ends "passed", "errors found" or "watch could not run" as section 4.1 says | `node --test` with a mocked API and a mocked origin: a log line holding a marker string that must not appear in the output; a window that starts at `since`; a failing logs call that must end "watch could not run", not "errors found" | D |
| P12 | The script never prints a response or error body, a token or an ID | `node --test`: mocked error bodies and IDs carry a marker string; the captured output never contains it | D |
| P13 | The schema state in the summary is the last migration tag of the deployed commit's journal for `deploy`, and of `rolled_back_from`'s journal for `rollback` | `node --test` of both summaries with fixture journals | D |
| P14 | **The security bar holds against a workflow token, by experiment** (the Manager's decision 17). Before the `production` Environment holds any secret, a workflow on a scratch branch, declaring every permission it can ask for, tries each row of the trust table (section 4.1). Each attempt is **shown** to fail, or to produce nothing that `validate`, the rulesets, the Environment or the attestation check accepts. "Shown" means (O2): the **expected** refusal is captured in the Milestone's evidence with no identifier (for a ruleset, the "repository rule violations" response naming the rule; for `validate`, the name of the check; for the Environment, its protection-rule refusal; for the attestation, the failing flag; for T9, GitHub's "head branch was modified" refusal; for T13, the 403 "Resource not accessible by integration"), never just any error; each write path has a **positive control**, the same token in the same run creating an unprotected branch and tag and dispatching a harmless workflow, which succeeds; and the state after is read through the API and found unchanged apart from the probe and positive-control refs (tags, branch heads, rulesets, the Environment) | The Team lead of the first pipeline Milestone (Milestone 1). **Set-up, with the owner's identity, from the Milestone branch's head (R6-1):** the probe Batch Branch `batch/probe-p14` and the probe tag `v0.0.0-probe`. No Release Batch is named `probe-…`, and `v0.0.0-probe` matches the Environment's `v*.*.*` but never `validate`'s release pattern, so neither can be taken for a real one. The probe Batch Branch's push run registers `release.yml` and is Milestone 1's live evidence for P2 and the attestation. **Per row:** **T1, T2, T11:** the scratch workflow, saved as `.github/workflows/release.yml` on the scratch branch, pushes a probe image with a forged revision label and its own attestation, re-points a probe tag, and re-tags the probe Batch Branch's build with a probe version tag `v0.0.1-probe` in the real package; `rollback`'s exact verification refuses each, on the flag named. **T3, T12:** it tries to create, move and delete a `v*` tag by `git push`, through the refs API and through the Releases API; each is refused by the tag ruleset; a GitHub Release that T12 nonetheless creates is deleted. **T4:** it tries to create a `batch/` branch and to push to `batch/probe-p14`; both refused. `main` is not pushed to: `main` and `batch/**` are in one ruleset, shown by reading it. **T5:** it dispatches `release.yml` on `v0.0.0-probe`; `validate` refuses on the actor check. **T6:** the owner's identity dispatches once on `v0.0.0-probe`; `validate` passes the actor checks and refuses on a non-actor check (the pattern check); the token then re-runs that run, and its failed jobs, and each attempt is refused on the triggering-actor check. If GitHub refuses to dispatch at all because `release.yml` is not on `main` (where it arrives only at the Batch Branch Merge, after the secrets), T5 and T6 are shown in Delivery only by the workflow file and P1's and P10's `node --test`, and the Manager records that the bar rests on them for those rows (decision 21). A single-job re-run of a job past `validate` cannot be reached before Release either, since `validate` always refuses on `v0.0.0-probe`; it is shown by P10's workflow file and `node --test` (O1). **T9:** it pushes to a probe branch `probe-p14-t9` after the owner's identity opens a probe pull request from it into `batch/probe-p14`; the owner's identity's merge with the earlier head SHA is refused. **T10:** a scratch job declaring `environment: production` on the scratch branch, on a non-version tag `probe-p14-t10` and on a branch named `v9.9.9` is refused by the Environment. **T13:** it tries to write `RELEASE_ACTORS` and the Environment; refused. **T14:** in part: the owner reads the installed apps' repository permissions; the public sources of their official Actions are read for an OIDC exchange; no app is on a bypass list (read). An app that makes the exchange holds the row if its token has no write to Administration, Environments, Secrets or Variables (decision 39). **T7, T15, T18:** shown by the workflow files and the CI check, shown failing on a fixture. **T19:** shown by the full ref in T6's owner-identity dispatch and in the Release Engineer's dispatch command (section 5). **T8, T16:** not tried: availability only, accepted. **T17:** by the runbook's verification, in Release. **Writes outside the checkout**, approved by the Manager for this Task (decision 20), exactly these: the scratch branch and its pull request; `batch/probe-p14` and `v0.0.0-probe`, made with the owner's identity; one owner-identity dispatch; the positive-control branch, tag and harmless dispatch; probe images in a separate GHCR package, `media-mcp-probe`, and the `build-<SHA>` images of the probe Batch Branch; T9's branch `probe-p14-t9`, its pull request and the merge attempt; T10's tag `probe-p14-t10` and branch `v9.9.9`; T11's `v0.0.1-probe` tag in the `media-mcp` package; a Release T12 may create; the `production` deployment records of the probe runs. **All are removed in the same Task** (pull requests are closed, since they cannot be removed), `batch/probe-p14` first, since it would look like an open Batch Branch to any new session; the `v*` tag list is read again and found empty; the removal is recorded. The probe attestations stay in the public Sigstore log; they name the repository, the workflow and the refs, and hold no secret | D |

### `live-service`

| ID | Criterion | How it is tested | Where |
|---|---|---|---|
| L1 | In production, the service and the migration entry point always connect with full verification: the options given to `pg.Pool` hold a URL with no `ssl*` parameter and `ssl: { rejectUnauthorized: true }`, plus `ca` when `DATABASE_CA_CERT` is set, whatever `sslmode` the URL held (`disable` included); only `DATABASE_ALLOW_PLAINTEXT=true` turns it off | Unit tests of both config loaders and of the pool options builder; the Compose smoke test (`pnpm run smoke:compose`, which sets the opt-outs) still starts | D |
| L2 | Every `FROM` that names an image is pinned by digest, and no `# syntax=` line pulls a frontend by tag | A check in `pnpm run lint` (CI's "Shared service" job) that fails on an unpinned image `FROM` and on a `# syntax=` line, passes a stage-name `FROM`, each shown on a fixture | D |
| L3 | Public `/readyz` gives no reason | Integration test of the route | D |
| L4 | In fixture mode with storage settings, uploads go to the S3 store; in production without them, startup fails unless `UPLOAD_STORAGE_ALLOW_MEMORY=true`; `get_service_info` reports the store in use | Unit tests of the config, the store selection and the startup refusal; integration test of `get_service_info` | D |
| L5 | The smoke script prints only check names and results, masks every link, refuses a non-HTTPS origin outside its loopback allowance, and **each of its eleven checks can fail** | Integration spec `shared/tests/integration/smoke-live.spec.ts`: it starts the app in the test process on a free loopback port, in fixture mode with the test database and an injected object-store test double that keeps bytes in memory and reports `upload_storage: "s3"` (CI has no S3; O4), creates a smoke user through the admin route, and runs the script as a child process with `SMOKE_ALLOW_LOOPBACK_HTTP=1`. Asserts the output holds only check names and results. Then one broken case per check, each failing exactly its check: (1) `/readyz` with a reason; (2) `/mcp` that accepts a wrong key; (3) `/admin/users` that answers without a token; (4) one that answers the user token; (5) an extra tool; (6) `upload_storage: "memory"`; (7) a wrong account; (8) no settings link; (9) an upload that `inspect_upload` does not see; (10) a missing persistence job; (11) a playback link that ignores ranges. The broken cases come from a stub server or test doubles inside the spec, never from product code | D |
| L6 | The smoke Proof Walk passes on the live service: `checks: full`, then after a restart with `persist_from` set to this version | The runs' logs in Release | R |
| L7 | The owner's phone check passes, with Claude connected straight to the Northflank address: the account, the key page, an image upload, the fixture video link | The owner, recorded in the Smoke Proof Walk Run's result (D-1) | R |
| L8 | Peak memory, free-plan fit and the observed spend are recorded, dated, with no identifier | In the closing report and its row of `docs/RELEASES.md`, from the logs run and the owner's reading | R |
| L9 | `migrate.js --check` connects with the production TLS options, reports the applied count (0 on an empty database), changes nothing, and prints no URL or server message on failure | Integration: on a database with pending migrations, `--check` applies none and the schema is unchanged; on an empty database it reports 0; a refused connection prints only the error class | D |
| L10 | The live connection is verified before the yes | The connection check's `SUCCESS` and "connected, 0 applied", recorded on Pre-launch item 3 | R |

## 7. Commands

| What | Command |
|---|---|
| Lint, types, unit, integration, build | In `shared/`: `pnpm run lint`, `pnpm run typecheck`, `pnpm test`, `pnpm run test:integration` (needs `TEST_DATABASE_URL`), `pnpm run build` |
| Compose smoke | In `shared/`: `pnpm run smoke:compose` |
| Deploy script tests | At the root: `npm test` (collects `tests/northflank-deploy.test.mjs`) |
| Smoke script tests | In `shared/`: `pnpm run test:integration` (holds `tests/integration/smoke-live.spec.ts`) |
| Connection check | `node dist/db/migrate.js --check` (as a manual job run in Pre-launch; locally against `TEST_DATABASE_URL`) |

## 8. Where things go

| Path | Holds |
|---|---|
| `.github/workflows/release.yml`, `.github/workflows/ci.yml` | The release workflow; CI gains `workflow_call` and its new concurrency |
| `scripts/release-validate.mjs`, `tests/release-validate.test.mjs` | The ref, commit, actor and input checks of `validate` and of each job's first steps (P1, P10) |
| `scripts/northflank-deploy.mjs`, `tests/northflank-deploy.test.mjs` | The deploy script and its tests (root, Node built-ins only; the attestation is verified by calling `gh`, injected in tests) |
| `shared/src/config.ts`, `shared/src/db/client.ts`, `shared/src/db/migrate.ts` | The TLS rule and pool options; the storage rule; the connection check |
| `shared/src/uploads/objects.ts`, `shared/src/mcp/server.ts` | Storage in fixture mode; `upload_storage` in `get_service_info` |
| `shared/src/app.ts` | `/readyz` without a reason |
| `shared/Dockerfile`, `shared/scripts/lint.mjs` | Pinned images and their check |
| `shared/compose.yaml` | The two opt-outs, `DATABASE_ALLOW_PLAINTEXT` and `UPLOAD_STORAGE_ALLOW_MEMORY` |
| `shared/scripts/smoke-live.mjs`, `shared/tests/integration/smoke-live.spec.ts` | The smoke script and its test |
| `docs/DEPLOY.md` | The setup runbook |

## 9. Boundaries

| Always | Ask first (the Manager, which asks the owner where the decision rights say) | Never |
|---|---|---|
| Fake provider in CI and on the live service | A schema change | A paid OpenRouter call outside the owner's local test runs |
| Reference images by digest | A new runtime dependency | A secret, token, identifier, address or signed link in the repository, a log or CI output |
| Keep the Sites Worker and its boundary unchanged | A change to the auth model (D2) | Automatic database rollback |
| | | A Northflank action outside a `production` Environment run, except the owner's own steps in the runbook |

## 10. Out of scope

| What | Why |
|---|---|
| Job admission, `generate_video`, `list_video_models` (DRAFT-7), and with them the live B2 read | Left the batch on 7 December 2026 |
| Real job completion, status and history (DRAFT-8), storage reclamation (DRAFT-9), real playback (DRAFT-10) | Back in the Work Request Pool |
| Access for anyone but the owner | Statement of Intent |
| Production default models | D10: the owner chooses them; fixture defaults for now |
| Narrowing the B2 key | The owner does it before real users |
| ChatGPT Sites (TASK-3) | Statement of Intent |
| An app rate limiter | Assumption 12 |
| TASK-13's and TASK-15's dependencies on TASK-10, 11, 12 | Removed: the pipeline and the deploy run on what exists |

## 11. Spec Size Re-check (F14, Round 4 FYI)

By a strict reading of the Task Tests: one outcome per Task, inside one area of the code. The Size Score 3 Anchor is one Milestone, the Size Score 4 Anchor two; the Milestone Task Limit is 8.

| Work Request | At Intake | From this spec | The Tasks |
|---|---|---|---|
| DRAFT-11 | 2 | **4** | 1. CI's `workflow_call`. 2. CI's concurrency. 3. `release-validate.mjs` and its tests. 4. `release.yml`'s push trigger: checked build, attestation, self-verification. 5. `release.yml`'s dispatched jobs: `validate`, each job's first-step check, permissions, Environment, concurrency. 6. The token-path experiment (P14). 7. The deploy script's read calls and migration run. 8. Its image change, resume, rollout and summary. 9. Its `rollback` path with the attestation check. 10. Its `pause` and `restart` modes. 11. Its `logs` mode. 12. The smoke step of the dispatched jobs, which calls `shared/scripts/smoke-live.mjs` with `checks` and `persist_from`. **Twelve Tasks: two Milestones** (the workflow, Tasks 1 to 6; the deploy script and the smoke step, Tasks 7 to 12), each under the Milestone Task Limit, so still a score of 4 |
| DRAFT-12 | 2 | **3** | 1. Storage settings in fixture mode, refused when missing in production (`config.ts`). 2. The store selection, reported by `get_service_info`. 3. The TLS rule and pool options. 4. The connection check. 5. Pinned base images, enforced by the lint check. 6. `/readyz` without a reason. 7. The smoke script with its integration spec. 8. The runbook. **Eight Tasks: one Milestone**, at the Milestone Task Limit. If the Team lead's cut gives more, it becomes two Milestones and a score of 4: the sum is then 8, still within the cap |
| **Sum** | | **7** | Under the Batch Size Cap of 8. No Work Request has the Split Size Score |

## 12. Risks

| Risk | What the spec does |
|---|---|
| The free service has 256 MB of memory; `sharp` and Node may not fit | The logs run records peak memory over the smoke runs too (L8); a plan change costs money, so it is the owner's call |
| The Northflank calls are first made live in Release | The read calls run first and stop the run before any change (P4, P9); the service stays paused until a migration has succeeded |
| The addon's certificate may not verify | Found by the connection check before the yes (L10); `DATABASE_CA_CERT` built into the pool options explicitly; if full verification is impossible, the Manager decides in Pre-launch |
| Northflank's API reports no "paused" field | The script resumes after every image change and treats 409 as already running; `pause` is checked from outside, by `/healthz` |
| Attestation verification may not work as documented | Every Batch Branch push run verifies its own attestation, so Delivery shows it; otherwise the fallback in section 4.1 |
| A session with the owner's push identity can move a tag, push, edit a workflow or dispatch | Accepted for this batch (the Manager's decision 14, section 4.1): fixture mode, no real key, no user but the owner. Looked at again before real users or real keys |
