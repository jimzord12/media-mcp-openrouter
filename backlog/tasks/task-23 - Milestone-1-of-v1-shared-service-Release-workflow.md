---
id: TASK-23
title: 'Milestone 1 of v1-shared-service: Release workflow'
status: Done
assignee: []
created_date: '2026-12-07T20:56:05Z'
updated_date: '2026-12-08T12:33:39Z'
labels: []
dependencies: []
documentation:
  - docs/specs/v1-shared-service/spec.md
  - docs/specs/v1-shared-service/milestone-map.md
type: feature
ordinal: 23000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Milestone 1 of 3 of Release Batch v1-shared-service (DRAFT-11, TASK-13), from the approved Milestone Map. Spec sections delivered: 4.1 triggers, validate, the security bar and trust table, attestation, CI coexistence, permissions. Proof idea: a push to the probe Batch Branch shows the checks running before the build of build-<SHA>, and the attestation verified by the command rollback will use; node --test of release-validate.mjs refuses a branch ref, a moved tag (expected_commit), an actor or triggering actor not on RELEASE_ACTORS, and each bad input; the workflow file shows every dispatched job but the CI caller checking on its own first steps; the token-path experiment shows each row the spec says is tried refused, then cleaned up. Risks: GitHub's tag-ref Environments, triggering_actor, single-job re-runs, ruleset bypass and attestation flags are known only from documentation until P14; the probe dispatch may be refused before release.yml is on main (decision 21 fallback). Depends on: none. Contract it fixes: the attestation verification command and its flags (Milestone 2's rollback uses it verbatim). Owner's one Delivery visit: the Manager asks at this Milestone's Briefing (rulesets, secret-less production Environment with RELEASE_ACTORS, installed GitHub Apps); every Task but P14's goes on meanwhile. Expected Tasks (cut by the Team lead): 6, at most 8. Merged by the Manager passing the head SHA it last read.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 P1 (spec §6): no push or pull request reaches production; only a validated dispatch on a version tag runs past validate; workflow tokens cannot create, move or delete version tags or push to main or a Batch Branch. Delivery: the workflow file, node --test and P14. Release (open): the API reads in Pre-launch and the Release Candidate Cut activity read
- [x] #2 P2 (spec §6): the image is built only after the checks pass on the tag's commit, carries its revision label and a provenance attestation verified before any Northflank call, and is deployed by digest. Delivery: the workflow file and the probe Batch Branch's push run. Release (open): the deploy run's verification
- [x] #3 P5 (spec §6): two production runs never run at once, a running one is never cancelled, and build runs and called checks never share a group with production or CI runs
- [x] #4 P6 (spec §6): least privilege, the build cache rule, pruning keeps version-tagged images, the two rulesets and RELEASE_ACTORS as specified. Delivery: the workflow file and P14. Release (open): the API reads in Pre-launch
- [x] #5 P7 (spec §6): no step can make a paid OpenRouter call. Delivery: the workflow holds no OpenRouter key. Release (open): smoke check 6 live
- [x] #6 P10 (spec §6): inputs only through env:; an invalid ref, commit, input or actor stops the run before any image is pushed or secret used, on every attempt including a single-job re-run
- [x] #7 P14 (spec §6): the security bar holds against a workflow token, by experiment, before production holds any secret; every probe is removed in the same Task
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Tasks, in the order they are built: 1 ci.yml callable (TASK-23.1); 2 release-validate.mjs (TASK-23.2); 3 the environment-key check (TASK-23.3); 4 the push build (TASK-23.4); 5 the pruning (TASK-23.5); 6 the dispatched jobs (TASK-23.6); 7 the token-path experiment, P14 (TASK-23.7). Milestone Notes: docs/specs/v1-shared-service/milestone-1-notes.md.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidence so far (the Team lead keeps this current, so that it survives the session).

Build: TASK-23.1 to TASK-23.6 committed, each Contract First, each one Referee Round, green. Each Task's entry holds its start, its approved Task Contract, its Referee Rounds and its agents' cost lines.

Harden, for Tasks 1 to 6: Edge-case Search ran 74 mutations in a scratch copy; 6 stayed green and each got a test; no test fails on the real code. Left out on purpose: a FIFO or socket named .yml in the workflows folder (git cannot store one); what only GitHub can show (tried in TASK-23.7); load and timing races. The Proof Walk is docs/specs/v1-shared-service/proof-walk-milestone-1/ (walk.mjs, output.txt): P1, P2, P5, P6, P7, P10 green, each shown able to fail by one break in a scratch copy (P1: the [bot] check removed; P2: the revision label removed; P5: the group release for every run; P6: every changed to some over the tags; P7: an OpenRouter key added to ci.yml; P10: needs validate removed from rollback, and an input put in a run line). Its local docker build is not shown: Docker Hub answered HTTP 429 for the base image. Harden Fixes did not run: no failing case. Milestone Tidying changed five files (test helpers deduplicated, one comment corrected, two small tidyings in the walk); the count of tests stayed 322 and no assertion was removed. Checks by the Team lead after each: npm test at the root 322 of 322; the walk exits 0 with the same output.

Cost lines of the agents that worked on the whole Milestone (role, work, model, tokens, money, tool calls, duration): Edge-case Tester, Edge-case Search and Proof Walk Run, opus, 221074, not reported, 41, 612 s (stopped once by a usage limit and resumed). Polisher, Milestone Tidying, opus, 215224, not reported, 62, 208 s.

Decisions of the Team lead so far, with reasons, are in docs/specs/v1-shared-service/milestone-1-notes.md (the options rejected) and in the Tasks' entries (the contract corrections).

(Superseded below: TASK-23.7 ran on 2026-12-08, and Review Rounds 1 and 2 have run.)

Review, Round 1 (2026-12-07, at commit 796e27c; started before TASK-23.7's experiment with the Manager's yes, on the condition that a fresh Reviewer runs a further Round over the experiment's record and anything changed since). Verdict: CHANGES NEEDED. Findings: 1 that must be fixed (P14 is not proven: the experiment has not run, the known state), 4 optional, 1 nit, 3 for information. No defect was found in the workflow files or the scripts. The Reviewer ran: root npm test 339 of 339; the Proof Walk, exit 0, output identical; shared lint and typecheck clean, shared unit tests 705 of 705, integration tests 118 of 118; 70 mutations of its own in a scratch copy, of which the only survivors that are not equivalent were an OpenRouter secret added to ci.yml (its optional finding) and one left out on purpose. The Team lead takes all four optional findings and the nit: the runbook's steps 3 and 4 and the clean-up's read of what is left; T4 also tried as a deletion; a test that no workflow names an OpenRouter key; the walk's local docker build failing on anything but a refused pull; the comment on cancelled runs.

The brief of Round 1, word for word, with local paths replaced by placeholders:

You are a Reviewer of the JZ Software Factory in this repository, started by the Team lead of Milestone 1. Your profile is `.claude/agents/reviewer.md`; your role file is `jz-software-factory/roles/reviewer.md`. Your shell here is Bash on Linux (no PowerShell, no fnm): run `source /opt/nvm/nvm.sh && nvm use 26` before any command that needs Node.

## What is reviewed

Milestone 1 of the Release Batch `v1-shared-service`: "Release workflow", backlog entry TASK-23, with its Tasks TASK-23.1 to TASK-23.7. Step: "Milestone Review" in `jz-software-factory/phases/delivery.md`. This is Round 1. There are no earlier findings.

- Where: the worktree `<worktree path>`, branch `task-23-release-workflow`, at commit 796e27c. The change is `git diff origin/batch/v1-shared-service..HEAD` (30 files).
- Files of the change: `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `scripts/release-validate.mjs`, `scripts/prune-build-images.mjs`, `tests/support/check-workflows.mjs`, `tests/ci-workflow.test.mjs`, `tests/release-validate.test.mjs`, `tests/check-workflows.test.mjs`, `tests/release-workflow.test.mjs`, `tests/prune-build-images.test.mjs`, `tests/p14-kit.test.mjs`, `package.json` and `package-lock.json` (the devDependency `yaml`), `docs/specs/v1-shared-service/proof-walk-milestone-1/` (the Proof Walk and its output), `docs/specs/v1-shared-service/p14/` (the kit of TASK-23.7), `docs/specs/v1-shared-service/milestone-1-notes.md`, three files under `docs/machinery-friction-inbox/` dated 2026-12-07 and written by the Team lead, and the backlog entries of TASK-23 and its Tasks.

## Against what

- The Approved Spec, `docs/specs/v1-shared-service/spec.md`: section 4.1 (what starts a run, `validate`, the security bar and the trust table, attestation, CI coexistence, permissions) and, in section 6, the criteria P1, P2, P5, P6, P7, P10 and P14. For a criterion the spec marks "D, R", this Milestone delivers its Delivery part; the Milestone Map, `docs/specs/v1-shared-service/milestone-map.md`, section 2, says which part that is.
- The acceptance criteria of TASK-23 and of each Task (`backlog task view <ID> --plain`; run `npm i -g backlog.md` first if the command is missing). Each Task's entry holds its approved Task Contract under its plan.
- The Manager's decisions in `docs/specs/v1-shared-service/manager-decisions.md` bind the spec; decisions 9, 14, 17, 20, 21 concern this Milestone.

## Facts about the state of the work

- TASK-23.1 to TASK-23.6 are built, hardened and tidied. TASK-23.7 (criterion P14, the token-path experiment) is not finished: its kit is written (`docs/specs/v1-shared-service/p14/`), the experiment has not been run, and its record (`docs/specs/v1-shared-service/p14/record.md`) is empty. It waits for the owner to create the rulesets and the `production` Environment. A later Round reviews the record. In this Round P14 can be reviewed only as far as the kit and the Task's entry go.
- One part of TASK-23.7 has run: the probe Batch Branch `batch/probe-p14` was pushed, and the release workflow's push runs on it are recorded in TASK-23.7's notes. They are on GitHub: `gh api repos/jimzord12/media-mcp-openrouter/actions/runs?branch=batch/probe-p14` reads them, and `gh api repos/jimzord12/media-mcp-openrouter/actions/jobs/<job id>/logs` a job's log. Read only: make no call that writes anything to GitHub, start no workflow, push nothing.
- The steps of the modes `deploy`, `rollback`, `pause`, `restart`, `smoke` and `logs` belong to Milestone 2 (the Milestone Map, section 2). The criteria P3, P4, P8, P9, P11, P12, P13 are Milestone 2's.
- Nothing under `shared/` is changed by this Milestone.

## Checks

- Root: `npm test` (it runs `node scripts/build.mjs`, then `node --test`).
- The Proof Walk: `node docs/specs/v1-shared-service/proof-walk-milestone-1/walk.mjs` from the repository root; its committed output is `output.txt` beside it. One line of that output depends on the machine: the local `docker build` (Docker is running here; Docker Hub may answer 429 for the base image).
- `shared/`: `npx --yes pnpm@12.25.1 run lint`, `... run typecheck`, `... test`, and `... run test:integration` with `TEST_DATABASE_URL=postgres://media:media-review-only@127.0.0.1:55432/media`, a disposable PostgreSQL 18 that is running for you. Use `npx --yes pnpm@12.25.1` for every pnpm command. Dependencies are installed at the root and in `shared/`. Do not run `pnpm run smoke:compose`.
- Mutation checks: `shared/scripts/mutate.mjs` works on `shared/` only. For the root files, make a scratch copy of your own outside the repository (a folder you create under `<scratch folder>/`, with `node_modules` linked), mutate there and never in the project's files, and remove it when you end (the link first, then the folder). Read no scratch file you did not create.

## Report

In the format of your profile: your verdict, and each finding marked as one that must be fixed or as optional, with where it is and why it matters. Name any friction you met.

Review Fixes, Round 1 (2026-12-07): all four optional findings and the nit fixed by one Implementer, each with a test where a test can show it: the runbook and record describe the probe Batch Branch as it is (already pushed, six commits); the clean-up refuses to start without the probe SHAs, lists every page before deleting, and fails when a probe version of media-mcp is left (its new test, which runs the real clean-up script against a fake curl, also found that the old loop mislabelled every removal after the first); T4 is also tried as a deletion of batch/probe-p14, by git push and through the refs API; tests/workflows-no-openrouter.test.mjs fails when any workflow names OpenRouter in a key or value; the Proof Walk's local docker build now fails P2 on anything but Docker not running or a refused pull (shown red with a wrong --file path in a scratch copy); the comment on cancelled runs in release.yml reworded. Checks by the Team lead: the diff read; npm test at the root 344 of 344; the walk exits 0 with the committed output. Cost lines: Reviewer, Review Round 1, opus, 252471 tokens, money not reported, 56 tool calls, 808 s. Implementer, Review Fixes Round 1, opus, 170745, not reported, 77, 478 s.

Effort of the agents (the Manager's correction of 2026-12-08: an Engineer started as a general-purpose agent gets the Agent tool's effort equal to its profile's effort line). Every agent started so far as a general-purpose agent ran at the tool's default effort, not its profile's: the Implementers, Testers and Referees of TASK-23.1 to TASK-23.6 (profiles: medium), the Edge-case Tester and the Polisher (profiles: high), the Implementers of the P14 kit and of Review Fixes Round 1 (medium). The Reviewer of Round 1 ran under its own profile (reviewer: high), so at its profile's effort. From now on each general-purpose start passes its profile's effort. Review Round 2's brief will also ask the Reviewer to check the GHCR package media-mcp's visibility once a push recreates it, against the spec's assumption that it is private until the owner makes it public, and whether the build job must set it (the Manager's item, from GitHub's refusal message calling the package 'publicly visible').

Review, Round 2 (2026-12-08, at commit a666ee1). Verdict: CHANGES NEEDED. Findings: 2 that must be fixed (T14: the owner's confirmation on apps that exchange OIDC tokens is missing; the record said batch/probe-p14 was removed first, and it was removed last), 1 optional (the GHCR package is public from its first push, against the spec's and comments' 'private'), 1 nit (a stale line in these notes), 2 for information. The Reviewer's checks: root 344 of 344; walk identical; shared lint, typecheck, 705 and 118 tests clean; 28 mutations, all caught; the live runs, rule insights and rulesets re-read and matching the record. Every Round 1 finding fixed. Taken: the record and runbook corrected (the removal order with times and reason; T14 marked not yet shown); the Milestone Notes' trap on privacy corrected; the three release.yml comments being reworded; the stale line marked superseded. Sent to the Manager: T14's question for the owner, the removal order for acceptance, and the package's visibility as a Spec Correction. Cost: Reviewer, Review Round 2, opus (reviewer profile, effort high), 186138 tokens, money not reported, 47 tool calls, 497 s.

The brief of Round 2, word for word, with local paths and the owner's name replaced by placeholders:

You are a Reviewer of the JZ Software Factory in this repository, started by the Team lead of Milestone 1. Your profile is `.claude/agents/reviewer.md`; your role file is `jz-software-factory/roles/reviewer.md`. Your shell here is Bash on Linux (no PowerShell, no fnm): run `source /opt/nvm/nvm.sh && nvm use 26` before any command that needs Node.

## What is reviewed

Milestone 1 of the Release Batch `v1-shared-service`: "Release workflow", backlog entry TASK-23, with its Tasks TASK-23.1 to TASK-23.7. Step: "Milestone Review" in `jz-software-factory/phases/delivery.md`. This is Round 2. The earlier Round's findings are listed below, under "Findings of Round 1".

- Where: the worktree `<worktree path>`, branch `task-23-release-workflow`, at commit a666ee1. The change is `git diff origin/batch/v1-shared-service..HEAD`. Round 1 read the branch at 796e27c; `git diff 796e27c..HEAD` is what changed since.
- Files of the change: `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `scripts/release-validate.mjs`, `scripts/prune-build-images.mjs`, `tests/support/check-workflows.mjs`, `tests/ci-workflow.test.mjs`, `tests/release-validate.test.mjs`, `tests/check-workflows.test.mjs`, `tests/release-workflow.test.mjs`, `tests/prune-build-images.test.mjs`, `tests/p14-kit.test.mjs`, `tests/workflows-no-openrouter.test.mjs`, `package.json` and `package-lock.json` (the devDependency `yaml`), `docs/specs/v1-shared-service/proof-walk-milestone-1/` (the Proof Walk and its output), `docs/specs/v1-shared-service/p14/` (the kit of TASK-23.7), `docs/specs/v1-shared-service/milestone-1-notes.md`, the files under `docs/machinery-friction-inbox/` dated 2026-12-07 and written by the Team lead, and the backlog entries of TASK-23 and its Tasks.

## Against what

- The Approved Spec, `docs/specs/v1-shared-service/spec.md`: section 4.1 (what starts a run, `validate`, the security bar and the trust table, attestation, CI coexistence, permissions) and, in section 6, the criteria P1, P2, P5, P6, P7, P10 and P14. For a criterion the spec marks "D, R", this Milestone delivers its Delivery part; the Milestone Map, `docs/specs/v1-shared-service/milestone-map.md`, section 2, says which part that is.
- The acceptance criteria of TASK-23 and of each Task (`backlog task view <ID> --plain`; run `npm i -g backlog.md` first if the command is missing). Each Task's entry holds its approved Task Contract under its plan.
- The Manager's decisions in `docs/specs/v1-shared-service/manager-decisions.md` bind the spec; decisions 9, 14, 17, 20, 21 concern this Milestone.

## Facts about the state of the work

- TASK-23.1 to TASK-23.7 are all built. TASK-23.7 (criterion P14, the token-path experiment) was run on 8 December 2026, after the owner created the rulesets and the `production` Environment; its record is `docs/specs/v1-shared-service/p14/record.md`, and its Task's entry holds the account of the probe Batch Branch's push runs and of the run itself. Everything the experiment made on GitHub was removed on 8 December: the probe Batch Branch `batch/probe-p14`, the probe tag `v0.0.0-probe` and the GHCR package `media-mcp` by the owner, the rest by the experiment's own runs.
- The experiment's runs and the rule insights are on GitHub and can be read: `gh api repos/<owner>/media-mcp-openrouter/actions/runs/<run id>` and `.../jobs`, a job's log with `gh api repos/<owner>/media-mcp-openrouter/actions/jobs/<job id>/logs`, a job's annotations with `gh api repos/<owner>/media-mcp-openrouter/check-runs/<job id>/annotations`, the rule insights with `gh api repos/<owner>/media-mcp-openrouter/rulesets/rule-suites?time_period=day` and `.../rule-suites/<id>`, the rulesets with `gh api repos/<owner>/media-mcp-openrouter/rulesets` and `.../rulesets/<id>`. This session may not read Environments or user packages through the API. Read only: make no call that writes anything to GitHub, start no workflow, push nothing.
- The steps of the modes `deploy`, `rollback`, `pause`, `restart`, `smoke` and `logs` belong to Milestone 2 (the Milestone Map, section 2). The criteria P3, P4, P8, P9, P11, P12, P13 are Milestone 2's.
- Nothing under `shared/` is changed by this Milestone.
- One question for this Round, from the Manager: the spec assumes the GHCR package `media-mcp` is private until the owner makes it public in the Pre-launch Checklist (spec, section 4.2, the runbook's row "make the GHCR package public", and the push row of section 4.1). On 8 December GitHub refused to delete the package's last version with "Publicly visible package versions with more than 5000 downloads cannot be deleted." The package has since been deleted, and no push has recreated it. Say what visibility a package created by this workflow's push gets, what the spec and the Milestone's files assume, and whether the build job must set it.

## Findings of Round 1

Verdict: CHANGES NEEDED.
1. [Required] TASK-23 AC #7, and the P14-dependent parts of #1 and #4: P14 not proven; the experiment had not run and record.md was empty.
2. [Optional] `docs/specs/v1-shared-service/p14/README.md` and `scratch-release.yml` (`cleanup`): the runbook did not match the probe Batch Branch as it stood, and the removal check would not see leftover probe build images.
3. [Optional] `scratch-release.yml` (`branches`): T4 was never tried as "delete a Batch Branch".
4. [Optional] no test stopped `ci.yml` or `agents.yml` from naming an OpenRouter key; the Milestone Notes' P7 proof named a test that did not cover them.
5. [Optional] `proof-walk-milestone-1/walk.mjs`: any local docker build failure became a note and P2 stayed green.
6. [Nit] `.github/workflows/release.yml`: the comment "No run is ever cancelled" was not exact.
7. [FYI] `batch/probe-p14` stood for an open-ended wait; [FYI] `tests/p14-kit.test.mjs` merges with the Milestone; [FYI] the evidence's test count predated the kit.

## Checks

- Root: `npm test` (it runs `node scripts/build.mjs`, then `node --test`).
- The Proof Walk: `node docs/specs/v1-shared-service/proof-walk-milestone-1/walk.mjs` from the repository root; its committed output is `output.txt` beside it. One line of that output depends on the machine: the local `docker build` (Docker is running here; Docker Hub may answer 429 for the base image).
- `shared/`: `npx --yes pnpm@12.25.1 run lint`, `... run typecheck`, `... test`, and `... run test:integration` with `TEST_DATABASE_URL=postgres://media:media-review-only@127.0.0.1:55432/media`, a disposable PostgreSQL 18 that is running for you. Use `npx --yes pnpm@12.25.1` for every pnpm command. Dependencies are installed at the root and in `shared/`. Do not run `pnpm run smoke:compose`.
- Mutation checks: `shared/scripts/mutate.mjs` works on `shared/` only. For the root files, make a scratch copy of your own outside the repository (a folder you create under `<scratch folder>/`, with `node_modules` linked), mutate there and never in the project's files, and remove it when you end (the link first, then the folder). Read no scratch file you did not create.

## Report

In the format of your profile: your verdict, and each finding marked as one that must be fixed or as optional, with where it is and why it matters. Name any friction you met.

Review Fixes, Round 2: the three release.yml comments now say the job signs in to push and the pruning keeps the package small (no behaviour changed); root npm test 344 of 344. Cost: Implementer, Review Fixes Round 2, opus, effort medium, 70914 tokens, money not reported, 6 tool calls, 18 s. Waiting on the Manager: T14's answer from the owner, acceptance of the removal order, the Spec Correction on the package's visibility.

Review, Round 3 (2026-12-08, at commit 62c477d), the last Round allowed. Verdict: APPROVE. Findings: none that must be fixed; 1 optional (the P14 record should state the Round's answer on the other apps), 1 nit (the runbook's T14 row inexact), 4 for information (the spec's T14 wording against decision 39; TASK-23.7 AC #5 to cite decision 36 when ticked; the on-main check has not yet run on a real runner and fails closed). The Reviewer's checks: root 344 of 344; shared lint, typecheck, 705 and 118 tests clean; 47 mutations, 46 caught, the other one and a further survivor equivalent; live reads of the rule suites, rulesets and refs matching the record. The Proof Walk exited 1 with P2 red on this machine: the base image pulled, but npm inside the build failed on the session proxy's self-signed certificate (a machine fault). Answer to the Manager's question: none of the other installed apps' official Actions exchanges an Actions OIDC token for its app's installation token (sources in the P14 record, T14). Taken after the approval: the record and the runbook's T14 row corrected; the walk treats a proxy-certificate failure inside the build as a machine fault (being fixed; the Manager checks it in Examine). Cost: Reviewer, Review Round 3, opus (reviewer profile, effort high), 154445 tokens, money not reported, 57 tool calls, 679 s.

The brief of Round 3, word for word, with local paths and the owner's name replaced by placeholders:

You are a Reviewer of the JZ Software Factory in this repository, started by the Team lead of Milestone 1. Your profile is `.claude/agents/reviewer.md`; your role file is `jz-software-factory/roles/reviewer.md`. Your shell here is Bash on Linux (no PowerShell, no fnm): run `source /opt/nvm/nvm.sh && nvm use 26` before any command that needs Node.

## What is reviewed

Milestone 1 of the Release Batch `v1-shared-service`: "Release workflow", backlog entry TASK-23, with its Tasks TASK-23.1 to TASK-23.7. Step: "Milestone Review" in `jz-software-factory/phases/delivery.md`. This is Round 3, the last Round allowed. The earlier Rounds' findings are listed below, under "Findings of Rounds 1 and 2".

- Where: the worktree `<worktree path>`, branch `task-23-release-workflow`, at commit 62c477d. The change is `git diff origin/batch/v1-shared-service..HEAD`. Round 2 read the branch at a666ee1; `git diff a666ee1..HEAD` is what changed since (it includes two merges of the Batch Branch, which bring the Manager's decisions and a Spec Correction).
- Files of the change: `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `scripts/release-validate.mjs`, `scripts/prune-build-images.mjs`, `tests/support/check-workflows.mjs`, `tests/ci-workflow.test.mjs`, `tests/release-validate.test.mjs`, `tests/check-workflows.test.mjs`, `tests/release-workflow.test.mjs`, `tests/prune-build-images.test.mjs`, `tests/p14-kit.test.mjs`, `tests/workflows-no-openrouter.test.mjs`, `package.json` and `package-lock.json` (the devDependency `yaml`), `docs/specs/v1-shared-service/proof-walk-milestone-1/` (the Proof Walk and its output), `docs/specs/v1-shared-service/p14/` (the kit of TASK-23.7), `docs/specs/v1-shared-service/milestone-1-notes.md`, the files under `docs/machinery-friction-inbox/` dated 2026-12-07 and written by the Team lead, and the backlog entries of TASK-23 and its Tasks.

## Against what

- The Approved Spec, `docs/specs/v1-shared-service/spec.md`: section 4.1 (what starts a run, `validate`, the security bar and the trust table, attestation, CI coexistence, permissions) and, in section 6, the criteria P1, P2, P5, P6, P7, P10 and P14. For a criterion the spec marks "D, R", this Milestone delivers its Delivery part; the Milestone Map, `docs/specs/v1-shared-service/milestone-map.md`, section 2, says which part that is.
- The acceptance criteria of TASK-23 and of each Task (`backlog task view <ID> --plain`; run `npm i -g backlog.md` first if the command is missing). Each Task's entry holds its approved Task Contract under its plan.
- The Manager's decisions in `docs/specs/v1-shared-service/manager-decisions.md` bind the spec; decisions 9, 14, 17, 20, 21 concern this Milestone.

## Facts about the state of the work

- TASK-23.1 to TASK-23.7 are all built. TASK-23.7 (criterion P14, the token-path experiment) was run on 8 December 2026, after the owner created the rulesets and the `production` Environment; its record is `docs/specs/v1-shared-service/p14/record.md`, and its Task's entry holds the account of the probe Batch Branch's push runs and of the run itself. Everything the experiment made on GitHub was removed on 8 December: the probe Batch Branch `batch/probe-p14`, the probe tag `v0.0.0-probe` and the GHCR package `media-mcp` by the owner, the rest by the experiment's own runs.
- The experiment's runs and the rule insights are on GitHub and can be read: `gh api repos/<owner>/media-mcp-openrouter/actions/runs/<run id>` and `.../jobs`, a job's log with `gh api repos/<owner>/media-mcp-openrouter/actions/jobs/<job id>/logs`, a job's annotations with `gh api repos/<owner>/media-mcp-openrouter/check-runs/<job id>/annotations`, the rule insights with `gh api repos/<owner>/media-mcp-openrouter/rulesets/rule-suites?time_period=day` and `.../rule-suites/<id>`, the rulesets with `gh api repos/<owner>/media-mcp-openrouter/rulesets` and `.../rulesets/<id>`. This session may not read Environments or user packages through the API. Read only: make no call that writes anything to GitHub, start no workflow, push nothing.
- The steps of the modes `deploy`, `rollback`, `pause`, `restart`, `smoke` and `logs` belong to Milestone 2 (the Milestone Map, section 2). The criteria P3, P4, P8, P9, P11, P12, P13 are Milestone 2's.
- Nothing under `shared/` is changed by this Milestone.
- The Approved Spec was corrected by the Manager on 8 December 2026 (decision 37): the GHCR package is public from its first push, and the Pre-launch row now confirms it is public. The Manager's decisions 36 (the removal order as it happened is accepted), 37 and 38, 39 (T14) are in `docs/specs/v1-shared-service/manager-decisions.md`.
- T14: the owner read the Claude app's repository permissions; they are recorded in `docs/specs/v1-shared-service/p14/record.md`, section T14, with the Manager's ruling.
- One question for this Round, from the Manager: check from public documentation whether the GitHub Action of any of the other installed apps (ChatGPT Codex Connector, Linear, Neon Postgres, Netlify, Northflank Cloud - Build & Run, Render, Vercel) exchanges a workflow's Actions OIDC token for that app's installation token. Report any that does as a finding, with the source.

## Findings of Rounds 1 and 2

Round 1 (at 796e27c), verdict CHANGES NEEDED: [Required] P14 not proven, the experiment had not run; [Optional] the P14 runbook did not match the probe Batch Branch, and the removal check would not see leftover probe images; [Optional] T4 not tried as a deletion; [Optional] no test stopped `ci.yml` or `agents.yml` from naming an OpenRouter key; [Optional] the Proof Walk's local docker build could not fail; [Nit] a comment on cancelled runs in `release.yml`; [FYI] three notes.

Round 2 (at a666ee1), verdict CHANGES NEEDED:
1. [Required] `p14/record.md` and `p14/README.md`: T14 recorded without the owner's confirmation the spec asks for; the Claude app's action exchanges OIDC tokens and its permissions had not been read.
2. [Required] `p14/record.md`: the record said `batch/probe-p14` was deleted first; it was deleted last (11:48:19, after the token's clean-up at 11:24 to 11:26).
3. [Optional] `release.yml` (three comments), the Milestone Notes, and the spec's push row and Pre-launch row assumed the GHCR package is private; it is public from its first push.
4. [Nit] a stale line in TASK-23's notes.
5. [FYI] the refusal of the last `media-mcp` version named public packages with many downloads, not a last version.
6. [FYI] the refs-API creations in T3 and T4 answered a generic 422; the rule insights name the rule.

## Checks

- Root: `npm test` (it runs `node scripts/build.mjs`, then `node --test`).
- The Proof Walk: `node docs/specs/v1-shared-service/proof-walk-milestone-1/walk.mjs` from the repository root; its committed output is `output.txt` beside it. One line of that output depends on the machine: the local `docker build` (Docker is running here; Docker Hub may answer 429 for the base image).
- `shared/`: `npx --yes pnpm@12.25.1 run lint`, `... run typecheck`, `... test`, and `... run test:integration` with `TEST_DATABASE_URL=postgres://media:media-review-only@127.0.0.1:55432/media`, a disposable PostgreSQL 18 that is running for you. Use `npx --yes pnpm@12.25.1` for every pnpm command. Dependencies are installed at the root and in `shared/`. Do not run `pnpm run smoke:compose`.
- Mutation checks: `shared/scripts/mutate.mjs` works on `shared/` only. For the root files, make a scratch copy of your own outside the repository (a folder you create under `<scratch folder>/`, with `node_modules` linked), mutate there and never in the project's files, and remove it when you end (the link first, then the folder). Read no scratch file you did not create.

## Report

In the format of your profile: your verdict, and each finding marked as one that must be fixed or as optional, with where it is and why it matters. Name any friction you met.

Result Recording, 2026-12-08. The Manager examined pull request #75 and merged it into batch/v1-shared-service (f47603d, head c68b944 as read); decision 40 accepts the change taken after Review Round 3's approval, decision 41 is the T14 Spec Correction. Every criterion's Delivery part is ticked (decision 28). Still open, to be ticked at Release Reporting from the closing report: the Release parts of #1 P1 (the Pre-launch API reads and the Release Candidate Cut activity read), #2 P2 (the deploy run's verification), #4 P6 (the Pre-launch reads) and #5 P7 (smoke check 6 live). The Evaluation Cases are docs/evaluation-cases/TASK-23.1.md to TASK-23.7.md. Note for the record: the merge was a squash; the factory's Pull Request Merge asks for a merge commit so that each case's starting commit stays reachable. The starting commits are on task-23-release-workflow, which stays until the owner deletes it.
<!-- SECTION:NOTES:END -->
