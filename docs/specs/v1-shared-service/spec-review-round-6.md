# Spec Review, Round 6: Release Batch v1-shared-service

The report of Round 6's fresh Reviewer on [the Draft Spec](spec.md), as read at commit 4e746b1 on 7 December 2026, with the Manager's notes. The finding ends the Round.

## The Manager's notes

Required findings by Round: 16, 14, 4, 3, 5, 1. Every finding of Round 5 is fixed. The one Required finding is about the new criterion P14: two of its rows cannot show what they claim, and the Reviewer gives the fix. Take it, and every Optional finding and Nit.

**Round 7 is a verification Round** (decision 19 in [the decision log](manager-decisions.md)): its fresh Reviewer reads what changed since 4e746b1, checks the fix of R6-1 and that the other changes opened nothing, and checks the spec still agrees with itself. Six fresh Reviewers have read the whole spec; a seventh full read is not what one changed criterion needs.

Decided on what the findings leave open (decision 20):

- **P14's writes outside the checkout** (the scratch branch, the probe tag and probe Batch Branch made with the owner's identity, one dispatch, probe images, and the removal of all of them): the Manager approves them for the Team lead of that Milestone and says so in its brief. The spec lists them exactly, so that the approval has edges. They touch no secret and no production service, and each is removed in the same Task.
- **The GHCR package while it is private:** the Solutions Architect's choice between pruning old `build-<SHA>` versions and making the package public at the owner's one Delivery visit; the Manager would prune, since it needs nothing from the owner.
- **Where `expected_commit` is recorded on `main`:** one named file, recorded as a departure in section 1.
- **"For the trust table":** the Reviewer's nine paths go into the table as rows for P14, each to be tried or closed in Delivery, as decision 17 says.

## The Reviewer's report

VERDICT: CHANGES NEEDED
REVIEWED: docs/specs/v1-shared-service/spec.md (batch/v1-shared-service @ 4e746b1)   ROUND: 6
CHECKS RUN: none (Spec Review: files only).

**Checked against the checkout:** `ci.yml` (group `ci-${{ github.ref }}`, `cancel-in-progress: true`, push to `main` only, `paths-ignore`, actions pinned by SHA); `agents.yml` (`contents: read`, no dispatch, no Environment); root `npm test` is `node scripts/build.mjs && node --test`; `shared/src/config.ts` (the defaults, storage settings built only for `openrouter`, the secret's name); `shared/src/app.ts:81-85` (`/readyz` puts the reason in the public body); `shared/Dockerfile` (the `# syntax=` line, two unpinned `FROM` lines); six migrations; `milestone-map.md` puts P14 in Milestone 1, the Milestone that creates `release.yml`.

**Rests on GitHub's documentation as recalled:** a workflow must be on the default branch to be dispatched (one that has already run may be dispatchable by file name); on a re-run `github.actor` stays the original actor and `github.triggering_actor` becomes whoever started the re-run; rulesets apply to `GITHUB_TOKEN` and to tags created through the Releases API; `GITHUB_TOKEN` has no scope for variables or administration; private GHCR packages count against the free 500 MB; attestations made in a public repository go to the public Sigstore log.

### Round 5's findings

R5-1 fixed. R5-2 fixed in substance (a small gap on where the record lives on `main`: Optional). R5-3, R5-4, R5-5 fixed. O1 fixed in section 4.1, but P10's and P1's text was not updated (Optional). O2, O3 fixed.

### Success criteria

P3, P4, P5, P7, P8, P9, P11, P12, P13 and L1 to L10 are testable as written. P1 and P6 conflict with section 4.1 on the count of rulesets. P2's Delivery evidence cannot exist until Milestone 1 has merged. P10's test text still includes the job that calls CI. **P14 is not testable as written for rows T5 and T6 (R6-1).**

### Required finding

**R6-1. A criterion that cannot be tested as written. spec.md:331 (P14, rows T5 and T6), with :116, :291, :401. The two live proofs of the actor allow-list cannot produce the result P14 says they show.**
- (a) P14 is a Task of the first pipeline Milestone, which creates `release.yml`. While it runs, `release.yml` exists only on the Milestone's branch. A probe tag on "the Batch Branch's head" points at a commit with no `release.yml`, so GitHub itself rejects the dispatch and `validate` never runs. GitHub's documentation also says a workflow must be on the default branch to be dispatched, and `main` gets `release.yml` only at the Batch Branch Merge, after the secrets.
- (b) T6 re-runs the token's own T5 run. In that run `github.actor` is already `github-actions[bot]`, and the actor checks run first, so the re-run refuses on the same check as T5. "Each refuses on the triggering-actor check" cannot be shown, and the case that matters, a token re-running a run that the owner's identity dispatched, is never tried.
- (c) Same root cause: P2's "each Batch Branch push run's verification (Delivery)" and the attestation fallback's "the Batch Branch push runs show it" (line 175) have no run before Milestone 1 merges.
- Fix, for rows T5 and T6: (1) the owner's identity cuts the probe Batch Branch and the probe tag from the Milestone branch's head; the tag matches `v*.*.*` but can never be a release, for example `v0.0.0-probe`. (2) The probe Batch Branch's push run registers `release.yml`, and it is Milestone 1's live evidence for P2 and the attestation. (3) T5: the token dispatches on the probe tag. (4) T6: the owner's identity dispatches once on the probe tag; `validate` passes the actor checks and refuses on the pattern or the not-on-`main` check; the token then re-runs that run and its failed jobs, and each attempt is refused on the triggering-actor check. (5) If GitHub still refuses to dispatch because `release.yml` is not on `main`, T5 and T6 run in the next Milestone, after Milestone 1's merge and still before any secret.

### Optional findings

1. **spec.md:90-91 against :269, :295, :318, :323, :331.** Section 4.1 names two rulesets (tags `v*`; branches `main` and `batch/**` together), but P1, P6 and two runbook lines say "the three rulesets", and T4 skips pushing to `main` because "its rule is in the same ruleset". Fix: "two rulesets; `main` and `batch/**` in one" everywhere.
2. **spec.md:331, "shown".** A refusal caused by something else passes as proof (no credentials, a missing permission). Fix: require the expected refusal (for the rulesets, the "repository rule violations" response naming the rule; for `validate`, the name of the check), and one positive control for each write path: the same token, in the same run, creates an unprotected branch and tag and dispatches a harmless workflow.
3. **spec.md:331, :291, with the decision rights.** P14 makes writes outside the checkout that no Pre-approved entry names: a scratch branch, a `v*` tag and a `batch/` branch made with the bypass identity, an owner-identity dispatch, probe images in GHCR, and the deletion of all of these. Fix: say whose approval covers exactly these. Push the probe images to a separate package or name which versions are deleted; note that the probe attestations stay in the public Sigstore log; delete the `batch/` probe branch in the same Task, since it counts as an open Batch Branch to any new session.
4. **spec.md:58-60, :327 (P10).** Later Milestones change `release.yml` after P14 and P10 are proven. Fix: every Milestone that changes `release.yml` checks P6 and P10 again in its Review, or the check is a test.
5. **spec.md:76, :306, :308 against release.md:22-23.** The `expected_commit` record goes to `main` in a records pull request, but a release record is not among Release's records, and no file is named. Fix: name the file on `main`, and record it as a departure.
6. **spec.md:175 against :72, :293.** The attestation fallback drops only the deploy run's self-verification; the push runs would still verify and fail. Fix: the fallback also drops the push-run verification and that clause of Release Candidate Cut.
7. **spec.md:276.** The GHCR package is private from its first push until Pre-launch, and every Batch Branch push adds an image; private packages count against the free 500 MB. Fix: make the package public as soon as it exists, or prune old `build-<SHA>` versions.
8. **spec.md:81, :318 (P1).** P1's cases do not include a missing or empty `RELEASE_ACTORS`. Fix: "unset or empty refuses every actor".
9. **spec.md:327 (P10), :318 (P1).** Both still say every dispatched job runs the check "as its first step". Fix: exempt the job that calls CI, and say "first steps" (a checkout, then the script).

### Nits

- spec.md:3 says "corrected after Rounds 1 to 4"; line 7 names decisions 8, 13 and 16, and Round 6 follows decision 17.
- The spec does not require `release.yml` to pin its actions by commit, as `ci.yml` does.

### For information

- **Size:** DRAFT-11 = 4 (Milestones of 6 and 5 Tasks), DRAFT-12 = 3 (8 Tasks), sum 7. Wiring the smoke step into `release.yml` is not a listed Task; as a ninth DRAFT-12 Task the sum is 8, which the spec already allows.
- **Coverage:** DRAFT-11, DRAFT-12, TASK-13 and TASK-15 are covered; nothing of DRAFT-7 to 10 is in scope; every change to a confirmed line is in section 1; no unrecorded contradiction of the owner's decisions.
- **The rulesets against the factory's own work:** with the owner's user on bypass "always", nothing is blocked: cutting and deleting a Batch Branch, Milestone branches and their pull requests, records pull requests into `main`, the Batch Branch Merge, tagging, deleting merged branches. A merge through `gh` may need `--admin`: friction, not a block.
- **Section 5:** every row has a role with the access it needs, and the order is workable once R6-1 is fixed.

### For the trust table

Each can be closed inside Delivery, so none is a finding:

1. A token pushes to an unprotected Milestone or records branch after its pull request was examined, and the owner's identity then merges it. Close: merge with the examined head SHA, and have the Release Candidate Cut read cover pushes by other actors to every branch merged in.
2. A job on a branch, on a non-`v*` tag, or on a branch named `v1.0.0` declares `environment: production` directly.
3. The scratch workflow saved as `.github/workflows/release.yml` (its signer path matches), and a real Batch Branch build re-tagged as a version: only `--source-ref` and `--source-digest` refuse these.
4. Creating a `v*` tag through the Releases API.
5. Writing `RELEASE_ACTORS` or the Environment's settings with the token.
6. Swapping the run's OIDC token for an installed app's token, then trying T3 to T5 and the variable write with it.
7. Dispatching any other workflow that has `workflow_dispatch` at an approved tag: no file but `release.yml` may name `production`.
8. For T8: a scratch run in group `release` with `cancel-in-progress: true`; deleting the logs of production runs.
9. The Pre-launch digest: verify its attestation against the Batch Branch ref and the Release Candidate commit before the owner creates the job, because the connection check runs that image with `DATABASE_URL`.
