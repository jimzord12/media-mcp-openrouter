# Spec Review, Round 4: Release Batch v1-shared-service

The report of Round 4's fresh Reviewer on [the Draft Spec](spec.md), as read at commit c5b9d80 on 7 December 2026, with the Manager's notes. The findings end the Round.

## The Manager's notes

Required findings by Round: 16, 14, 4, 3. All three of Round 4 are about one thing, how far the release pipeline trusts what a workflow or a session in this repository can do, and each has a concrete fix. The Manager gives the Stage Round 5 (decisions 8 and 13 in [the decision log](manager-decisions.md)).

**The security bar, so that the next Round reviews against a stated line and not an open one** (decision 14):

- **Not trusted:** a workflow token. Nothing that a workflow file on any branch can do with `GITHUB_TOKEN`, with any `permissions:` it asks for, may run in the `production` Environment, change what a later deploy or rollback runs, or put code on `main` or a Batch Branch.
- **Trusted:** the repository's push identity, which is the owner's, and which the owner's agent sessions use. A session that holds it can push code and dispatch a run; that is how every role of the factory works, and no pipeline design inside the repository can take it away. Against its mistakes the spec keeps cheap checks (the `expected_commit` input, the Release Engineer's read of the repository activity), and says honestly what they do not stop.
- **The residual is accepted by the Manager** for this batch: the live service runs in fixture mode, with no paid generation and no user but the owner. The Manager tells the owner in its report. It is to be looked at again before real users or real keys are let in.

On the findings (decisions 15 and 16):

- **R4-1:** take the fix. Every job that uses the `production` Environment repeats the actor check itself.
- **R4-2:** take the fix: branch rulesets on `main` and `batch/**` in the owner's Pre-launch row, with the GitHub Actions app never a bypass actor, read by the Release Engineer through the API; and the Release Engineer's read of the repository activity at Release Candidate Cut.
- **R4-3:** take (a) and (b). For (c), the residual is accepted as above and written into the spec's "Left as accepted" lines, in plain words.
- **O1 to O8 and the two Nits:** take them. O1 matters most: the deploy run verifies its own attestation with rollback's exact command, so the check is proven at every deploy and not first met in an incident.
- **O3:** the Manager adds D-4 to the Friction Report on the deploy target.

## The Reviewer's report

VERDICT: CHANGES NEEDED
REVIEWED: docs/specs/v1-shared-service/spec.md (batch/v1-shared-service @ c5b9d80)   ROUND: 4
CHECKS RUN: none (Spec Review). `gh attestation verify --help` on the local gh 2.89.0, offline, to check the flags the rollback uses.

### Round 3's Required findings

| Finding | Status |
|---|---|
| N1 | Not fully fixed. Fixed: the build needs `validate`; rollback verifies the attestation and not the label (the flags `--signer-workflow`, `--source-ref`, `--source-digest`, `--repo` exist, and only a run of the tag's own release.yml can make an attestation that passes); the tag ruleset stops `GITHUB_TOKEN` creating a tag; P1, P8, P10 restated. Still open: R4-1, R4-2, R4-3 |
| N2 | Fixed |
| N3 | Fixed |
| N4 | Fixed. Stripping the `ssl*` parameters is right: pg merges what it parses from the connection string over the `ssl` option |

Round 3's Optional findings, Nits and FYI 2 are fixed.

### What could be verified

- **Checked locally:** the gh attestation flags and their format, and gh's note that verifying an `oci://` image requires being signed in to its registry.
- **From GitHub's documentation, not checked against the live repository:** `permissions:` can raise `GITHUB_TOKEN` above the repository default in a run that is not from a fork. A `workflow_dispatch` sent with `GITHUB_TOKEN` creates a run whose actor is `github-actions[bot]`. On a re-run, `github.triggering_actor` is whoever started the re-run. Re-running one job, or the failed jobs, runs only that job and the jobs after it, and reuses the earlier attempt's `needs` results. Pushes made with `GITHUB_TOKEN` start no workflow runs, and `GITHUB_TOKEN` cannot change `.github/workflows/*`. Rulesets apply to `GITHUB_TOKEN`; a ruleset's bypass actors are roles, teams, apps or deploy keys, never a single user or session. An attestation's certificate carries the run's `github.ref` as its source ref and the signing workflow's ref as its signer.
- **Not verified:** the repository's current rulesets or branch protection; which GitHub identity agent sessions push and dispatch with, and whether the push path accepts tags; Northflank's behaviour.

### Success criteria

P2, P3, P4, P5, P7, P9, P11, P12, P13 and L1 to L4, L6 to L10 are testable as written. With a problem: P1 (not proven as a boundary: R4-1, R4-3), P6 (the job permissions it lists would break rollback's attestation check: O2), P8 (mocks only: O1), P10 (covers a run's first attempt only: R4-1), L2 (scope gap: O5), L5 (the passing case needs an S3 stand-in: O4).

### Required findings

**R4-1. Gap, security. spec.md:73, :99, P1 (:279), P10 (:288). Re-running one job of a production run skips `validate`.**
- The actor check lives only in the `validate` job. A workflow on any branch can declare `actions: write` and call `POST /actions/jobs/{job_id}/rerun` or `/runs/{id}/rerun-failed-jobs` on an earlier production run, within GitHub's 30-day re-run window. That re-runs the chosen job and the jobs after it, not `validate`, whose earlier success still satisfies `needs:`. The ref is still the tag, so the Environment admits the job.
- With no yes, this can put an older approved deploy's digest live, against a schema possibly more than one version ahead (Decision 13 promises compatibility with the preceding version only); re-run a `pause` and take production down; or re-run a rollback. The row at :99 says the opposite, and the `node --test` of the validation cannot catch it.
- Fix: every job of a dispatched run that uses the `production` Environment repeats the check itself: a job-level `if:`, or a first step, refusing when `github.actor` or `github.triggering_actor` is `github-actions[bot]`. A job-level check runs again on every attempt. Restate :99, P1 and P10 to match, and check it in the workflow file under P10.

**R4-2. Gap, security. spec.md:100 (the row "Push commits to a Batch Branch"). Commits pushed by a branch's workflow reach the tagged commit without checks or review.**
- A workflow on any branch can declare `contents: write` and push to `batch/v1-shared-service`, or to `main`, which the Manager merges into the Batch Branch. The spec requires no ruleset on either.
- `GITHUB_TOKEN` cannot touch workflow files, but it can change `scripts/northflank-deploy.mjs`, `shared/scripts/smoke-live.mjs` or `shared/package.json`, which release.yml runs with the Northflank token.
- The row's two defences do not hold. A `GITHUB_TOKEN` push starts no push run, so that commit is never checked. And no Step of Release looks at which commits are on the Batch Branch: Version Tagging only compares commits since Release Candidate Cut, and a Milestone's Review sees only its own diff. Git's author and committer fields can be set to anything, so `git log` cannot reveal such a commit.
- Fix: in the same Pre-launch row as the tag ruleset, the owner creates branch rulesets on `main` and `batch/**` that block updates, creation and deletion by anyone outside the bypass list, and the GitHub Actions app is never on that list. The Release Engineer reads them through the API beside P6. At Release Candidate Cut, the Release Engineer also reads the repository activity (`GET /repos/{o}/{r}/activity`) for `main` and the Batch Branch since the batch began, and confirms no push by `github-actions[bot]`. Rewrite the row at :100.

**R4-3. Gap, security, and an unsafe claim. spec.md:76, :102, :239, :260, P1 (:279). The tag ruleset's bypass actor is not the Release Engineer alone.**
- A ruleset cannot name a session. Its bypass actor will be the Repository admin role, an app or a deploy key. The Release Engineer is a sub-agent of the Manager's session and tags with the same GitHub identity every agent and session pushes with. So any actor who can push a branch through that identity can also create or move a `v*` tag, unless its push path refuses tags. The claim at :76, "a tag ... exists only where the Release Engineer put it", does not hold.
- The concrete path: the actor moves `v1.0.0` onto a commit on `main` that carries changed scripts. The Release Engineer's own next routine dispatch on `v1.0.0` (a `smoke` or `logs` run, or a later rollback) then runs that commit with the Northflank token. `validate` passes: the actor is not the bot, and the commit is on `main`. The attestation check comes too late, because the moved tag's own workflow already holds the token. The "Left as accepted" line at :102 ("it runs only code the owner approved") is therefore false.
- Fix: (a) every dispatch carries an `expected_commit` input, the SHA recorded at Version Tagging, and `validate` refuses unless `github.sha` equals it. (b) Restate :76 and P1 honestly: the ruleset stops workflow tokens, not a session that holds the repository's push identity. (c) Put what remains to the owner for explicit acceptance with the spec's yes.

### Optional findings

- **O1. spec.md:136, :139, :372.** Nothing in this batch runs the real attestation verification: it would first run at the first real rollback, and the fallback's trigger cannot be judged in Delivery, because no tag run exists before Release. Fix: right after attesting, the deploy run runs rollback's exact verification command on its own digest, before any Northflank call. Add it to P2 as Release evidence.
- **O2. P6 (:284) against :136.** P6 grants `contents: read` to every job but the build, but an `oci://` image needs registry sign-in and the attestation lookup goes through the GitHub API. Fix: give the rollback job `packages: read` and `attestations: read`, and list them in P6.
- **O3. spec.md:34-40 against release.md, Pre-launch Checklist.** An unrecorded departure: in this Release the owner does more than set values (creates the Northflank service and job, the Environment, the rulesets, the package's visibility, and runs the connection-check job). Fix: add D-4.
- **O4. L5 (:301) with check 6 (:219).** The passing case needs `upload_storage: "s3"` and a working upload, but CI's "Shared service" job has no S3. Fix: name the S3 stand-in (a stub server, an injected store reporting `s3`, or an S3-compatible service in CI).
- **O5. spec.md:199, L2 (:298); shared/Dockerfile:1.** `# syntax=docker/dockerfile:1` pulls the BuildKit frontend by a moving tag, and `FROM base AS build` names a stage, not an image. Fix: pin the syntax image by digest or drop the line; have L2 skip stage names.
- **O6. spec.md:161.** After "watch could not run", nothing says how Log Watch can still be done. Fix: name the alternative, for example the owner reads Northflank's log view over the same window, and the result is recorded.
- **O7. spec.md:143-145.** On the first Release, `pause` may hit a service that is still paused, and Northflank may answer 409. Fix: treat "already paused" as success, and let the `/healthz` check decide.
- **O8. spec.md:73, :80-86.** `validate` checks the ref and the actor but not the inputs; `rolled_back_from` reaches `git show`, where a value starting with `-` would be read as an option. Fix: `validate` also checks `persist_from` and `rolled_back_from` against the version pattern, and `since` as ISO 8601.

### Nits

- **spec.md:20-32 against assumptions.md #6, #11.** The confirmed line says to refuse a production `DATABASE_URL` without TLS; the spec instead forces full verification whatever the URL says. Add a row to section 1.
- **spec.md:318-330.** Section 8 does not say where the `validate` logic and its `node --test` (P1, P10) live.

### For information

- **Size.** By a strict reading of the Task Tests, DRAFT-11's Tasks 3 and 4 each hold several outcomes, so it may cut into 9 or 10 Tasks and two Milestones (score 4). The Re-check holds anyway: even 4 + 4 is 8, at the cap.
- A branch workflow with `actions: write` can also cancel a running production run or disable release.yml. That costs availability only and reaches the owner as a failed run. It could join the "Left as accepted" line.

### The Reviewer's friction

- GitHub's re-run, ruleset-bypass and token-permission behaviour can only be checked from documentation. The repository's real rulesets and the identity agent sessions push with are recorded nowhere in the repository, and R4-3 depends on them.
