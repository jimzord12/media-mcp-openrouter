---
id: TASK-24
title: 'Milestone 2 of v1-shared-service: Deploy script'
status: Done
assignee: []
created_date: '2026-12-07T20:56:26Z'
updated_date: '2026-12-09T20:21:40Z'
labels: []
dependencies:
  - TASK-23
documentation:
  - docs/specs/v1-shared-service/spec.md
  - docs/specs/v1-shared-service/milestone-map.md
type: feature
ordinal: 24000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Milestone 2 of 3 of Release Batch v1-shared-service (DRAFT-11, TASK-13), from the approved Milestone Map. Spec sections delivered: 4.1 mode: deploy, rollback, pause, restart, smoke, logs, what the script prints; the smoke step. Proof idea: node --test against the mocked API: the deploy's call order, a failed migration stopping before the service changes, a forged label without attestation refused, pause accepting already paused, the log watch's three endings, and no marker string in any output. Its Review checks P6 and P10 again on the changed release.yml (a duty, not ownership). Risks: Northflank's API shapes come from its docs, first live use in Release; the logs API pages at 1000 lines; pino lines are parsed for level only. Depends on: Milestone 1 (the workflow calls the script's modes; rollback uses Milestone 1's verification command verbatim, compared in this Review). Contract it fixes: the smoke step's invocation in release.yml (variable and argument names, exit status, output lines the deploy summary reads, who refuses checks: full without a smoke token); Milestone 3 builds the script to it. Expected Tasks: 6, possibly 8 or 9. At 9 it is delivered as the named split, 2a (read calls and migration run, image change, resume and rollout, summary, the smoke step and mode: smoke: P3, P4, P9; depends on Milestone 1) and 2b (rollback, pause, restart, logs: P8, P11, P12, P13; depends on 2a), as the Milestone Map says; the Team lead tells the Manager before Build. Merged by the Manager passing the head SHA it last read.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 P3 (spec §6): a migration run that does not end in SUCCESS stops the run before the service changes; an active run blocks a new one
- [x] #2 P4 (spec §6): read calls first and stop-before-change on an unexpected answer; previous digest printed first; FAILED or timed-out rollout fails the run; a paused service is resumed and 409 not paused counts as success
- [x] #3 P8 (spec §6): rollback deploys the earlier image by digest without checks, build or migration, only after verifying its attestation; a matching label without a valid attestation is refused
- [ ] #4 P9 (spec §6, R): the read calls answer as the script expects on the live API. Delivery: the read calls and the stop-before-change, through P4's tests; listed as not proven in Delivery. Release (open): the deploy run
- [x] #5 P11 (spec §6): pause passes only once /healthz stops answering; restart waits for rollout and readiness; logs reads from since, prints only counts, times and memory percent, and ends passed, errors found or watch could not run
- [x] #6 P12 (spec §6): the script never prints a response or error body, a token or an ID
- [x] #7 P13 (spec §6): the schema state in the summary is the last migration tag of the deployed commit's journal for deploy, and of rolled_back_from's for rollback
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidence so far (Team lead, 2026-12-09, before stopping at the account's 5-hour usage limit). Tasks 24.1 to 24.7 committed, each Contract First, each green in Referee Round 1; TASK-24.8's start recorded at 6f4a7cd, its contract draft lost when its writer hit the limit (start again from the brief). Cost lines, one per agent the Team lead started (role | Task | model and effort | tokens | tool calls | duration; money not reported):
web-fetch | Research, Northflank docs | sonnet? (agent type default) | 239616 tokens | 13 tools | 70s
implementer | TASK-24.1 contract | opus medium | 77172 tokens | 9 tools | 233s
tester | TASK-24.1 blind tests | opus medium | 109175 tokens | 17 tools | 588s
implementer | TASK-24.1 code | opus medium | 59470 tokens | 9 tools | 147s
referee | TASK-24.1 round 1 | opus medium | 26321 tokens | 5 tools | 23s
implementer | TASK-24.2 contract | opus medium | 54114 tokens | 7 tools | 139s
tester | TASK-24.2 blind tests | opus medium | 148051 tokens | 50 tools | 463s
implementer | TASK-24.2 code | opus medium | 43145 tokens | 14 tools | 91s
referee | TASK-24.2 round 1 | opus medium | 24250 tokens | 4 tools | 19s
implementer | TASK-24.3 contract, with the file write | opus medium | 94901 tokens (cumulative) | 12 tools | 318s
tester | TASK-24.3 blind tests | opus medium | 177880 tokens | 39 tools | 750s
implementer | TASK-24.3 code | opus medium | 64362 tokens | 17 tools | 168s
referee | TASK-24.3 round 1 | opus medium | 27709 tokens | 5 tools | 23s
implementer | TASK-24.4 contract | opus medium | 181516 tokens | 24 tools | 530s
tester | TASK-24.4 blind tests | opus medium | 165002 tokens | 56 tools | 406s
implementer | TASK-24.4 code | opus medium | 82043 tokens | 24 tools | 149s
referee | TASK-24.4 round 1 | opus medium | 44563 tokens | 8 tools | 35s
implementer | TASK-24.5 contract, with the revision | opus medium | 252029 tokens (cumulative) | 50 tools | 821s
tester | TASK-24.5 blind tests | opus medium | 235468 tokens | 98 tools | 815s
implementer | TASK-24.5 code | opus medium | 100004 tokens | 25 tools | 213s
referee | TASK-24.5 round 1 | opus medium | 19445 tokens | 5 tools | 26s
implementer | TASK-24.6 contract | opus medium | 214067 tokens | 41 tools | 583s
tester | TASK-24.6 blind tests | opus medium | 204605 tokens | 86 tools | 835s
implementer | TASK-24.6 code | opus medium | 93570 tokens | 35 tools | 173s
referee | TASK-24.6 round 1 | opus medium | 42591 tokens | 7 tools | 44s
implementer | TASK-24.7 contract | opus medium | 188940 tokens | 51 tools | 468s
tester | TASK-24.7 blind tests | opus medium | 195672 tokens | 82 tools | 505s
implementer | TASK-24.7 code | opus medium | 93917 tokens | 27 tools | 120s
referee | TASK-24.7 round 1 | opus medium | 17848 tokens | 6 tools | 50s
Review brief notes:
- Review brief (the Manager's remark, decision 56): ask the Reviewer whether the tests are mostly generated cases that pin the same behaviour many times over (the suite went from 344 to 1,800 tests in six Tasks).

Review Round 1 brief, word for word, local paths replaced by placeholders:
You are a **Reviewer** of the JZ Software Factory (role file `jz-software-factory/roles/reviewer.md`, profile `.claude/agents/reviewer.md`; read both). Rigor Level: balanced (`docs/project/project-choices.md`).

**Assignment: Milestone Review, Round 1** (`jz-software-factory/phases/delivery.md`, "Milestone Review"), of **Milestone 2 of Release Batch v1-shared-service, TASK-24 (Deploy script)**.

- **What is reviewed:** the change on branch `task-24-deploy-script`, from `dd2add4` (its merge-base with `origin/batch/v1-shared-service`) to `5a863b4`, in the checkout `<checkout path>`. Read it there; do not change the checkout. The Milestone's Tasks and their approved Task Contracts are the backlog entries TASK-24.1 to TASK-24.8 (`backlog task view TASK-24.N --plain`; each contract is the entry's plan; they are long: write each to a file in your folder before reading it). The Milestone Notes: `docs/specs/v1-shared-service/milestone-2-notes.md`. The Proof Walk: `docs/specs/v1-shared-service/proof-walk-milestone-2/` (`node docs/specs/v1-shared-service/proof-walk-milestone-2/walk.mjs`, about 30 s).
- **What it is reviewed against:**
  - The Milestone's entry, TASK-24, and its acceptance criteria P3, P4, P8, P9 (P9's live part is Release's), P11, P12, P13.
  - The Approved Spec `docs/specs/v1-shared-service/spec.md`, section 4.1 (`mode: deploy`, `rollback`, `pause`, `restart`, `smoke`, `logs`, what the script prints, the smoke step, the security bar and the trust table) and section 6, read with the Manager's decisions in `docs/specs/v1-shared-service/manager-decisions.md` (37 and 41 correct section 4.1; 54 to 56 are this Milestone's).
  - The Milestone Map `docs/specs/v1-shared-service/milestone-map.md`, whose duties for this Milestone's Review are: check P6 and P10 again on the changed `.github/workflows/release.yml`; compare `rollback`'s attestation verification with Milestone 1's command (the `Verify attestation` steps of the build jobs in `release.yml`); and the contract this Milestone fixes for Milestone 3, the smoke step's invocation (TASK-24.3's C26 and TASK-24.4's S6).
  - The Manager asks this Review to say whether the Milestone's tests are mostly generated cases that pin the same behaviour many times over: the root suite went from 344 to 2,015 tests in this Milestone.
- **Checks:** the change is at the root only: `npm test` at the repository root. Bash commands needing `node`, `npm` or `backlog` start with `export PATH="/opt/nvm/versions/node/v26.15.0/bin:$PATH"`. The project's mutation runner reaches `shared/` only; a mutation of root code is made by hand in a scratch copy in your folder, never in the checkout.
- **Your folder:** `<scratch folder>/reviewer-TASK-24/`.
- **Earlier Rounds:** none.

Report in your profile's format: a verdict, and each finding marked as one that must be fixed or optional.

Result (2026-12-09): Milestone 2 delivered in #82, approved by the Manager in Examine (decision 58, head c724e62). The Manager's summary: it reran root npm test (2017/2017) and the Proof Walk (green); CI is green; rollback's flags match Milestone 1's; the change made after Review Round 1's approval (the log walk reads on past a short page) is accepted. P3, P4, P8, P11, P12 and P13 ticked. P9 (#4) stays open: its live part is Release's deploy run, ticked at Release Reporting.
<!-- SECTION:NOTES:END -->
