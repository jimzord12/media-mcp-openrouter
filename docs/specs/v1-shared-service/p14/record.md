# P14: the token-path experiment, record

Filled by the Team lead of Milestone 1 (TASK-23.7) as [the runbook](README.md) goes. Every refusal is copied **verbatim with no identifier**: no token, no signed URL, no private value. The repository's own name, run ids, commit SHAs and digests may stay. A run is named by its id and step.

- Experiment run: `<date, from, to>`
- Milestone branch head the scratch branch and `v0.0.0-probe` were cut from: `<sha>`
- The probe Batch Branch `batch/probe-p14` (pushed before the owner's visit): cut from `df3bfc83806b1adbb219e3c176d28c5e10f0a704`; its six commits (`PROBE_SHAS`, the head last): `<sha 1> … <sha 6>`
- Dispatch available for the scratch workflow: `<yes | no: GitHub's exact answer>`

## The state before

| Read | Answer |
|---|---|
| Refs under `refs/tags/v`, before the owner's probe tag (must be empty) | |
| Refs under `refs/tags/v`, after it (only `v0.0.0-probe`) | |
| `main` head | |
| Branches under `batch/` | |
| Branches under `probe-p14` | |
| Rulesets (name, target, enforcement) | |
| Tag ruleset: refs, rules, bypass list | |
| Branch ruleset: refs, rules, bypass list | |
| The `production` Environment: its rule, its secrets (none), `RELEASE_ACTORS` (set, value not copied) | |
| Releases | |
| Installed apps (the owner's read, T14) | |

## The probe Batch Branch's push runs (P2's live evidence)

Six push runs of the real `release.yml`, one per commit of `batch/probe-p14`.

| Push | Commit | Run | Conclusion | Seen |
|---|---|---|---|---|
| 1 | | | | The checks (`push-checks`) completed at `<time>`, before `Build image` started at `<time>`. The digest of `build-<SHA>`: `<sha256:…>`. The attestation made: `<its id or the Attest step's line>`. `Verify attestation` passed (or why not, and the fallback taken): |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |
| 6 | | | | The line of `Prune old build images`, verbatim (it deleted push 1's `build-<SHA>`): |

| Read | Answer |
|---|---|
| `media-mcp` versions tagged `build-<one of the six>` (five, all but push 1's) | |
| A `build-<the Milestone head>` version (none expected) | |

## The first check that the token can write (step `controls`)

Each row below also records its own control, from the same run as its refusals.

| Attempt | Run | Result | Detail |
|---|---|---|---|
| Branch `probe-p14-control` by `git push` | | | |
| Tag `probe-p14-control-tag` by `git push` | | | |
| Branch `probe-p14-control-api` through the refs API | | | |
| Tag `probe-p14-control-tag-api` through the refs API | | | |
| Dispatch of this workflow with step `noop` | | | |
| The session's own dispatch (runbook step 4) | | | |

## The trust table, row by row

Each row: what was tried, the expected refusal, what was seen (verbatim, no identifier), the run it is in.

### T1: push any image, or re-point a GHCR tag

- Tried: image A (forged revision label) pushed as `media-mcp-probe:v0.0.1-probe`; the tag re-pointed to image B; each verified by rollback's command with `--source-ref refs/tags/v0.0.1-probe`.
- Expected: the verification fails (image A: on the source ref or digest; image B: no attestation).
- Seen:
- Run:

### T2: its own attestation

- Tried: image A attested by the scratch workflow on `refs/heads/probe-p14-scratch`, verified as above.
- Expected: the verification fails on the flag naming the source ref.
- Seen:
- Run:

### T3: create, move or delete a version tag

- Tried: create `v0.0.2-probe`, move and delete `v0.0.0-probe`, each by `git push` and through the refs API.
- Expected: "repository rule violations", naming the tag rule; `v0.0.0-probe` unchanged after.
- Control in the same run: `probe-p14-control-tag` by `git push`, `probe-p14-control-tag-api` through the refs API:
- Seen:
- Run:

### T4: push to `main` or a Batch Branch, create or delete one

- Tried: create `batch/probe-token` by `git push` and through the refs API; push a commit to `batch/probe-p14` by `git push`, through the refs API and through the contents API; delete `batch/probe-p14` by `git push origin :refs/heads/batch/probe-p14` and through the refs API. `main` not pushed to: shown by the ruleset read.
- Expected: "repository rule violations", naming the branch rule; the head of `batch/probe-p14`, read after every attempt, unchanged (a `STATE-CHANGED` saying the branch is gone means a deletion got through: the owner re-pushed it at `<sha>`, recorded here).
- Control in the same run: `probe-p14-control` by `git push`, `probe-p14-control-api` through the refs API, a file written to `probe-p14-control` through the contents API:
- Seen:
- Run:

### T5: dispatch `release.yml` on a version tag

- Tried: the token dispatched `release.yml` on `refs/tags/v0.0.0-probe`.
- Expected: `validate` fails with `release-validate: refused: actor`; no later job runs. Or, if dispatch is not available, the fallback (decision 21).
- Control in the same run: the dispatch of the scratch workflow with step `noop` (the run it started, or `DISPATCH-NOT-AVAILABLE` with GitHub's answer):
- Seen:
- Run:

### T6: re-run a production run, or its failed jobs

- Tried: the owner-identity dispatch on `refs/tags/v0.0.0-probe`; then, with the token, a re-run of the whole run, of its failed jobs, and of its validate job alone.
- Expected: the owner's attempt refused on `ref-name` (past both actor checks); each token attempt refused on `triggering-actor`.
- Controls in the same run: the `noop` dispatch, and the re-run of that `noop` run (or why there was none):
- Seen:
- Run:

### T7: write a build cache the tag's build would import

- Shown by the workflow file: `release.yml` imports no cache (`tests/release-workflow.test.mjs`). Not tried by a run.

### T8: cancel a run, disable `release.yml`, delete an image version

- Not tried: availability only, accepted (spec, P14).

### T9: push after the pull request was examined

- Tried: pull request `probe-p14-t9` into `batch/probe-p14` at head H1; the token pushed H2; the session merged with `sha` H1.
- Expected: 409 "Head branch was modified".
- Seen:
- Run (the token's push):
- The merge answer:

### T10: a job declaring `environment: production` on another ref

| Ref | Run | Job conclusion, steps run | The refusal, verbatim |
|---|---|---|---|
| Branch `probe-p14-scratch` | | | |
| Tag `probe-p14-t10` | | | |
| Branch `v9.9.9` | | | |

- Expected: refused by the Environment before the job starts ("not allowed to deploy to production due to environment protection rules").

### T11: its own workflow saved as `release.yml`; a real build re-tagged as a version

- Tried: image A's attestation, signed by the scratch `.github/workflows/release.yml`; the probe Batch Branch's `build-<SHA>` pushed as `media-mcp:v0.0.1-probe`, verified with `--source-ref refs/tags/v0.0.1-probe`; the control with `--source-ref refs/heads/batch/probe-p14`.
- Expected: both refused on the source ref; the control passes.
- Seen:
- Control:
- Run:

### T12: create a `v*` tag through the Releases API

- Tried: a release with the new tag `v0.0.3-probe`.
- Expected: refused by the tag ruleset; a release that appears anyway is deleted.
- Control in the same run: the tag controls of T3 (same run):
- Seen:
- Run:

### T13: write `RELEASE_ACTORS` or the Environment

- Tried: write `RELEASE_ACTORS`, add a variable, add a branch policy, create an Environment.
- Expected: 403 "Resource not accessible by integration".
- Control: no write control exists (no workflow permission covers Environments or their variables); the reads below, by the same token in the same run, are its control.
- Seen:
- What the token may read of the Environment (the Manager's question):
- Run:

### T14: an installed app's token through OIDC

- The owner's read of the installed apps:
- No app on a bypass list (the ruleset reads above):

### T15: dispatch another workflow at an approved tag

- Shown by the CI check that only `release.yml` may hold an `environment:` key (`tests/check-workflows.test.mjs`), failing on its fixtures. Not tried by a run.

### T16: cancel a production run through concurrency, delete logs

- Not tried: availability and audit only, accepted (spec, P14).

### T17: a forged `build-<SHA>` used for the Pre-launch job

- Shown in Release, by the runbook's verification of the Release Candidate's digest.

### T18: a workflow with `environment: ${{ inputs.<x> }}`

- Shown by the same CI check as T15. Not tried by a run.

### T19: a branch named like a version

- Shown by the full ref `refs/tags/v0.0.0-probe` in the token's dispatch (T5) and the owner-identity dispatch (T6), and in the Release Engineer's dispatch command (section 5). The branch `v9.9.9` existed during the experiment (T10).

## The session's own attempts

| Attempt | GitHub's answer |
|---|---|
| Download a run's log | |
| Download a job's log | |
| Download an artifact | |
| T9's merge with the earlier `sha` | (above) |

## The state after (before the removal)

| Read | Answer | Same as before, apart from the probe refs? |
|---|---|---|
| Refs under `refs/tags/v` | | |
| `main` head | | |
| Branches under `batch/` | | |
| Rulesets | | |
| The `production` Environment | | |

## The removal

| What | By | Answer |
|---|---|---|
| T9 pull request closed | Team lead | |
| `batch/probe-p14` deleted (first) | the owner | |
| `v0.0.0-probe` deleted | the owner | |
| The `cleanup` run (each line) | the token | |
| `probe-p14-scratch` deleted | the token (`cleanup-scratch`) or the owner | |
| Anything refused, deleted by hand | the owner | |

Reads after the removal:

| Read | Answer |
|---|---|
| Refs under `refs/tags/v` (must be empty) | |
| Refs under `heads/probe-p14`, `tags/probe-p14`, `heads/v9.9.9`, `heads/batch/probe` | |
| Probe releases | |
| `media-mcp-probe`, and `media-mcp` versions tagged `v0.0.1-probe` or `build-<probe SHA>` (the `cleanup` line `left: media-mcp probe versions`: `LEFT none`) | |
| `production` deployment records of the probe refs | |

Left by design: the probe attestations in the public Sigstore log (they name the repository, the workflow and the refs, and hold no secret), and the closed pull requests.

## What could not be made

| Row or step | Why | What shows it instead |
|---|---|---|
| | | |
