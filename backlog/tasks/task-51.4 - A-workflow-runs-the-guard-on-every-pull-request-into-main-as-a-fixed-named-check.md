---
id: TASK-51.4
title: >-
  A workflow runs the guard on every pull request into main as a fixed, named
  check
status: In Progress
assignee: []
created_date: '2026-12-09T21:37:07Z'
updated_date: '2026-12-10T19:07:42Z'
labels: []
dependencies: []
parent_task_id: TASK-51
ordinal: 83000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-27. Files: .github/workflows/guard-main.yml, tests/guard-main-workflow.test.mjs. Task Way: Contract First. Way Signals: 1 yes, the owner's ruleset requires the check by its job name; 2 no; 3 no; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 guard-main.yml runs on pull_request_target into main (Manager decision 65) for opened, synchronize, reopened and edited, with no paths filter, so every pull request into main gets the check, judged by the base branch's copy of the guard. Proof: tests/guard-main-workflow.test.mjs
- [ ] #2 Its one job has the fixed name 'Batch Branch carries a version tag', fetches the tags, and runs node scripts/guard-main.mjs. Proof: tests/guard-main-workflow.test.mjs
- [ ] #3 It follows the repository's workflow rules: actions pinned by commit SHA, permissions contents: read, checkout with persist-credentials: false, a timeout. Proof: tests/guard-main-workflow.test.mjs and the existing workflow tests in npm test
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Task Contract, approved by the Team lead; changed on the Contract Side by Manager decision 65 (pull_request_target):

Task Contract, TASK-51.4, draft

Files: `.github/workflows/guard-main.yml`, `tests/guard-main-workflow.test.mjs`. Shape of `.github/workflows/docs.yml` and `agents.yml`; the test in the shape of `tests/docs-workflow.test.mjs` (parse with `yaml`'s `parseAllDocuments`, read the file in each test). No change to `scripts/guard-main.mjs` (TASK-51.3); no new dependency.

## Interface

- **I1 The check's name.** The workflow's one job has `name: Batch Branch carries a version tag`, exactly (case, spacing, no trailing text). The owner's ruleset requires the check by this name, so it is an interface: a test asserts the string literally.
- **I2 The script's inputs.** The guard reads `GITHUB_BASE_REF`, `GITHUB_HEAD_REF` and `HEAD_SHA_VAR` (`'PR_HEAD_SHA'`, exported by `scripts/guard-main.mjs`). Actions sets the first two on a `pull_request_target` run, from the pull request; the workflow sets the third (W5). A test may import `HEAD_SHA_VAR` from the script and assert the env key equals it.

## Clauses

- **W1 One document.** The file is one YAML document, parses without errors, and is a mapping. Top-level `name: Guard main` (fixed here; the ruleset does not use it).
- **W2 Triggers.** `on` is a mapping whose only key is `pull_request_target` (Manager decision 65: GitHub lists it among the events whose checks count toward a pull request's required status checks, and it runs the base branch's copy of the workflow and the script, so a pull request cannot change the guard that judges it). `on.pull_request_target.branches` deep-equals `['main']`. `on.pull_request_target.types` holds exactly `opened`, `synchronize`, `reopened`, `edited` (as a set; written in that order). `on.pull_request_target` has no `paths`, `paths-ignore` or `branches-ignore`, so every pull request into `main` reports the check. No `pull_request`, `push`, `workflow_dispatch` or `workflow_call`. (`edited` covers a pull request whose base is changed to `main`; it also re-runs on a title or body edit, which is harmless.)
- **W3 Permissions.** Top-level `permissions` deep-equals `{ contents: read }`. The job has no `permissions` key.
- **W4 The job.** `jobs` has exactly one job (id `guard`). It has `name` per I1, `runs-on: ubuntu-latest`, `timeout-minutes: 5` (a positive number of minutes, at most 10). It has no `if`, `needs`, `continue-on-error`, `strategy`, `environment` or `services`: a skipped or allowed-to-fail job would not hold the required check.
- **W5 Steps, in this order, and no others.**
  1. `uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1` with the comment `# v7.0.1`; `with` deep-equals `{ persist-credentials: false }`. No `fetch-depth` or `fetch-tags`: the guard reads tags with `git ls-remote --tags origin`, which does not depend on the checkout's depth or local tags. The checkout is needed for the script and for the `origin` remote it reads.
  2. `uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` with the comment `# v7.2.0`; `with` deep-equals `{ node-version: 26 }`. Kept rather than relying on the runner's preinstalled Node, whose version is not pinned: the guard runs on the same Node as the other workflows and `npm test`.
  3. `run: node scripts/guard-main.mjs` exactly (trimmed; no arguments, so the remote is `origin`), with step `env` deep-equal to `{ PR_HEAD_SHA: '${{ github.event.pull_request.head.sha }}' }` (key per I2). `GITHUB_BASE_REF` and `GITHUB_HEAD_REF` are not set by the workflow: Actions sets them from the pull request, and `GITHUB_*` names cannot be overridden. `GITHUB_SHA`, the base branch's commit under this event, is never used. No `env` at workflow or job level.
  The guard's own tests are not run here: `npm test` in `ci.yml` runs `tests/guard-main.test.mjs`, and a required check should fail only on the guard's decision or on its failure to run.
- **W6 House rules.** Every `uses:` in the file is pinned by a full 40-hex commit SHA followed on the same line by a `# v<version>` comment. No `${{ secrets.` anywhere in the file. No top-level or job-level `concurrency`: the job takes seconds, and a cancelled run would show a cancelled required check on the head commit until the next run finishes. The file passes the existing workflow tests in `npm test` (`tests/check-workflows.test.mjs`'s `checkWorkflows` on `.github/workflows` returns `[]`; `tests/workflows-no-openrouter.test.mjs` finds no OpenRouter in it).
- **W7 Header comment.** The file starts with a block of `#` comment lines before `name:`. Together they say, and a test checks each by substring (case-insensitive):
  - what it refuses: a pull request from a `batch/` branch into `main` whose head commit carries no version tag (substrings `batch/`, `version tag`);
  - why: a Batch Branch merged into `main` outside a Release (substrings `Batch Branch`, `Release`);
  - that the owner's ruleset requires the job by its name, `Batch Branch carries a version tag`, so the name must not change (substrings `ruleset`, the exact job name);
  - that a batch pull request opened before Version Tagging is re-run after the tag is pushed (substrings `Version Tagging`, `re-run`);
  - that it runs on `pull_request_target`, so the base branch's copy of the guard judges the pull request and no code of the pull request runs (substrings `pull_request_target`, `base branch`).

## Stated assumptions (for the Team lead to check)

- **A1** The repository is public, so `git ls-remote --tags origin` over HTTPS needs no token with `persist-credentials: false`. If it were private, the read fails and the guard refuses (fail closed, C8 of TASK-51.3), and the check would need a token.
- **A2** On `pull_request_target` the run uses the base branch's copy of the workflow and the script, and the checkout, with no `ref`, is the base branch: no code of the pull request runs, and a Batch Branch that edits the guard is still judged by `main`'s copy. The guard therefore first runs on a pull request into `main` once the workflow is on `main`, after the batch's Release.
- **A3** A pull request from a fork gets the head branch name and head SHA from the event and reads tags from this repository's `origin`, which is what the guard needs.

## Criteria to clauses

| Criterion | Clauses | Proof |
|---|---|---|
| #1 runs on `pull_request_target` into `main` (decision 65) for opened, synchronize, reopened, edited; no paths filter | W1, W2 | `tests/guard-main-workflow.test.mjs` |
| #2 one job named `Batch Branch carries a version tag`, reads the tags, runs `node scripts/guard-main.mjs` | I1, I2, W4, W5 (tags read by `git ls-remote` in the script, so no fetch step), W7 | `tests/guard-main-workflow.test.mjs` |
| #3 actions pinned by SHA, `contents: read`, `persist-credentials: false`, a timeout | W3, W4 (timeout), W5.1, W6 | `tests/guard-main-workflow.test.mjs` and the existing workflow tests in `npm test` |
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Manager decision 64: try pull_request_target (runs the base branch's copy; tags read by git ls-remote --tags or the API against the head SHA, peeled tags included; contents: read). Keep it only if its check reports on the PR's head commit and can satisfy a required status check, shown from GitHub's documentation or a scratch run; otherwise keep pull_request and say why in the Milestone Notes.

Decision 64 tried: docs.github.com is not reachable from the cloud session (host not allowed), and a scratch run needs a real pull request into main, so neither shows that a pull_request_target check reports on the PR's head commit and satisfies a required status check. Kept pull_request; the Milestone Notes say why. The guard reads tags with git ls-remote, which works under either trigger.

Task start: commit 2522b02, 2026-12-10T18:39Z.

Referee Rounds: 1 (green). Joined work: TASK-51.4-referee e53ca1c (code 82cbac9, tests 7c3d308). Task check: node --test tests/guard-main-workflow.test.mjs 27/27; npm test 2126/2126.

Manager decision 65: switch to pull_request_target (GitHub lists it among the events whose checks count toward required status checks). Contract changed (W2, I2, W5.3, W7, A2, criterion 1); the Tester and the Implementer rework, then a new Referee Round.

Referee Rounds: 2. Round 2 (after decision 65) green: TASK-51.4b-referee ee8afb8 (code 6073fc8, tests 5e187ee). Task check: guard-main-workflow 30/30; npm test 2139/2139.
<!-- SECTION:NOTES:END -->
