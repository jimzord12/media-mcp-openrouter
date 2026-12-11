---
id: TASK-64.2
title: Both service polls treat waiting and paused rounds as not yet
status: In Progress
assignee: []
created_date: '2026-12-11T16:56:27Z'
updated_date: '2026-12-11T17:17:26Z'
labels:
  - batch:v1-deploy-fix
dependencies:
  - TASK-64.1
parent_task_id: TASK-64
ordinal: 125000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Spec docs/specs/v1-deploy-fix/spec.md section 4 (rollout poll in runRollout, restart poll in waitForRestart), through the one reading TASK-64.1 adds. Files: scripts/northflank-deploy.mjs; tests in tests/northflank-deploy.test.mjs and tests/northflank-deploy-restart.test.mjs. Task Way: Contract First. Way Signals: 1 no, it changes no interface another Task uses (it uses TASK-64.1's); 2 no; 3 yes, what a caller sees when a poll fails (rollout-poll (body), rollout (status), restart-poll (image)) must stay as today; 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The rollout poll prints 'rollout: waiting, <s> s' or 'rollout: paused, <s> s' for waiting and paused rounds and goes on, bounded by the existing limit; it passes only on COMPLETED with instances 1 or more (C6; tests: the C6 cases)
- [ ] #2 The restart poll does the same, asks /readyz only on COMPLETED with instances 1 or more, counts a waiting round as rollout seen in progress and a paused round not (C7; tests: the C7 cases)
- [ ] #3 Unknown answers end each poll as today: body for a missing or invalid field (instances included), status for a status string outside the four, image for another image on any round (C6, C7; tests: the unknown and image cases)
- [ ] #4 No reason, time or other body text is printed by either poll (C8; test: marker strings asserted absent)
- [ ] #5 npm test passes; the only existing expectation changed is 'no status.deployment' in ROLL_BODY_FAILURES, moved to C6's not-yet tests (C10; proof: npm test and the diff of the test files)
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 1ef59b5 on task-64-read-service-as-reported, 2026-12-11T17:07:34Z.

# Task Contract: TASK-64.2, both service polls treat waiting and paused rounds as not yet

Approved by the Team lead on 11 December 2026 (Task Contract Examination), with P7 changed so that no test is removed (spec C10).

Source: `docs/specs/v1-deploy-fix/spec.md`, section 4 (the one-reading table, rows "Rollout poll" and "Restart poll") and section 5 C6, C7, C8, C10 (approved; this contract reopens nothing in it). File: `scripts/northflank-deploy.mjs` (`runRollout`, `waitForRestart`, and the removal of `serviceState`). Tests go in `tests/northflank-deploy.test.mjs` (rollout poll, next to the existing C16 rollout cases) and `tests/northflank-deploy-restart.test.mjs` (restart poll, next to the existing C61 round cases). No new test file. Clauses are numbered P1 to P8 so they do not clash with the spec's C1 to C10, TASK-64.1's K1 to K9 or the earlier contracts' C1 to C65.

## Earlier clauses this contract cites

Changed, each written out below in its new form, and covered by the tests:
- TASK-64.1 K2 ("the polls do not change in this Task") is replaced by P1 to P4.
- TASK-24.2 C16 steps 3, 5 and 6 (the rollout poll's body check, its line and its decision) become P2.
- TASK-24.2 C17: the progress line `rollout: <STATUS>, <e> s` and the no-value rule gain the two words, in P5.
- TASK-24.7 C61 steps 3, 5 and 6 (the restart round's body check, its line and its decision) become P3.
- TASK-24.7 C64: progress line 3 and the no-value rule gain the two words, in P5.
- TASK-64.1 K7, the no-value rule: `waiting` becomes printable, by the polls only, in P5.

Depended on as context only, with no new tests:
- TASK-64.1 K1: `serviceReading(data)` and its table of states (`paused`, `waiting`, a status of `DEPLOYMENT_STATUSES`, `'other'`, `null`). Its matrix of unknown fields is pinned through the first reads by K8's U1 to U10; the polls are further call sites of it, and get one case for each distinct way they handle a reading (P6).
- TASK-64.1 K8 base shapes S1, S2, S3, and K9's running fixtures (`ROLL`, `serviceBody` / `svc`, with `data.deployment.instances: 1`).
- TASK-24.2 C16 steps 1, 2 and 4, and TASK-24.7 C61 steps 1, 2, 4 and 7: the sleep, the GET, the image check and the limits, unchanged. The request helper's failure matrix (HTTP codes, network, non-JSON, `data` not an object), pinned by TASK-24.1 C5 and C10 and TASK-24.2 C18's rollout-poll cases, and by TASK-24.7 C65's round case 9: not repeated.
- TASK-24.7 C62 (`/readyz` only in a `COMPLETED` round; a `COMPLETED` before any `PENDING` or `IN_PROGRESS` counts) and C63 (the `/readyz` request), unchanged.
- TASK-24.5 C38 and C43: `rollback` runs the same `runRollout`, so the rollout cases are asked for through `deploy` only.

## P1. One reading in both polls; `serviceState` goes

`runRollout` and `waitForRestart` read each poll's `data` with `serviceReading(data)` (TASK-64.1 K1), not `serviceState`. With no caller left, `serviceState` (internal, not exported) and its comment are removed. No export, signature, result shape, constant or `STEPS` entry changes:
- `runRollout(config, deps)` still resolves to `{ ok: true, resumeStatus, polls }` or `{ ok: false, step, detail }`, `step` one of `service-update`, `service-resume`, `rollout-poll`, `rollout`, `error`.
- `waitForRestart(config, imagePath, deps)` still resolves to `{ ok: true, polls, inProgressSeen }` or `{ ok: false, step, detail }`, `step` one of `restart-poll`, `restart`, `error`.
- `POLL_INTERVAL_MS`, `ROLLOUT_LIMIT_MS`, `MAX_ROLLOUT_POLLS`, `RESTART_LIMIT_MS`, `MAX_RESTART_POLLS` are unchanged, and bound waiting and paused rounds as they bound `PENDING` and `IN_PROGRESS`.

## P2. A rollout poll (replaces TASK-24.2 C16 steps 3, 5 and 6)

After steps 1 and 2 (sleep, GET, 200 only), with `reading = serviceReading(poll.data)` and `e = Math.floor((deps.now() - t0) / 1000)`, in this order:
1. `reading === null` fails `rollout-poll (body)`, with no line for this poll.
2. `reading.imagePath !== DEPLOY_IMAGE + '@' + DEPLOY_DIGEST` (unchanged rule) fails `rollout-poll (image)`, with no line, whatever the state: `waiting` and `paused` included.
3. `reading.state === 'other'` fails `rollout (status)`, with no line.
4. Otherwise print `northflank-deploy: rollout: <word>, <e> s`, `<word>` being `waiting`, `paused`, `PENDING`, `IN_PROGRESS`, `COMPLETED` or `FAILED` (the state as read).
5. Decide: `COMPLETED` (so `instances >= 1`) prints `northflank-deploy: rollout completed` and passes; `FAILED` (so `instances >= 1`) fails `rollout (FAILED)`; `waiting`, `paused`, `PENDING` or `IN_PROGRESS` fail `rollout (timeout)` when `deps.now() - t0 >= ROLLOUT_LIMIT_MS` or this was poll `MAX_ROLLOUT_POLLS`, else poll again.

So, against today: S2 (`waiting`) no longer fails `rollout-poll (body)`; `COMPLETED` or `FAILED` with `instances: 0` read `paused` and are not yet (neither success nor `rollout (FAILED)`); a missing, negative or non-integer `instances` now fails `rollout-poll (body)`. Where steps 3 and 4 sit against each other does not matter for output: `'other'` prints nothing either way.

## P3. A restart round (replaces TASK-24.7 C61 steps 3, 5 and 6)

After steps 1 and 2, with `reading = serviceReading(poll.data)` and `elapsed`, `e` as C61 step 5, in this order:
1. `reading === null` fails `restart-poll (body)`, with no line for this round.
2. `reading.imagePath` differs from the `imagePath` passed in: `restart-poll (image)`, with no line, whatever the state, `waiting` and `paused` included.
3. `reading.state === 'other'` fails `restart (status)`, with no line and no `/readyz` request.
4. Otherwise print `northflank-deploy: rollout: <word>, <e> s`, `<word>` as in P2 step 4.
5. Decide:
   - `FAILED` (`instances >= 1`) fails `restart (FAILED)`.
   - `waiting`, `PENDING` or `IN_PROGRESS`: `inProgressSeen = true`; no `/readyz` request this round.
   - `paused`: `inProgressSeen` unchanged; no `/readyz` request this round.
   - `COMPLETED` (`instances >= 1`): C61 step 6's `COMPLETED` branch, unchanged (one `/readyz` request, its line, pass on 200).
6. C61 step 7 (the limit), unchanged, for every round that did not pass or fail.

So `/readyz` is asked only in a round read `COMPLETED`; a `COMPLETED` or `FAILED` with `instances: 0` is a paused round.

## P4. Order of the refusals

In both polls the order is today's: body (`null`), then image, then status (`'other'`). One consequence that differs from today: an answer with `instances` missing and another image now fails `body` (today it fails `image`, since today's poll does not read `instances`).

## P5. Output (changes TASK-24.2 C17 and TASK-24.7 C64 as stated; TASK-64.1 K7)

- The round line `rollout: <STATUS>, <e> s` may now also read `rollout: waiting, <e> s` or `rollout: paused, <e> s`. No other line is new, and no failure line is new: every step and detail is one the tables of C17 and C64 already list, with its suffix (`; service changed`).
- The no-value rule gains the fixed word `waiting`, printed only by the polls (K7's "no first read prints `waiting`" still holds). Never printed by either poll: `reason`, `lastTransitionTime`, any other key or value under `data.status`, a status string outside `DEPLOYMENT_STATUSES`, the value of `instances`, `imagePath`, or any other part of the body.

## P6. The cases whose outcomes differ

Base shapes are TASK-64.1 K8's: the running fixture (`ROLL(status)` in the deploy file, `serviceBody(status)` / `svc(status)` in the restart file, `instances: 1`), S1, S2, S3. Each new answer carries fresh `zzmark` markers in `reason`, `lastTransitionTime` and, for S1 and S2, an extra key of `data.status` (for example `{ note: 'zzmark-…' }`, which an object with no `deployment` may hold); each test asserts that no output line holds `zzmark` (C8). Seconds are those of the existing clock: polls at 10, 20, … s.

Rollout poll, through `deploy` (spec C6), each case's first service GET being the reference first read:

| # | Polls | Expected |
|---|---|---|
| R1 | S2, then `IN_PROGRESS`, then `COMPLETED` | Passes, `{ ok: true, step: null, detail: null }`; lines after the resume `rollout: waiting, 10 s`, `rollout: IN_PROGRESS, 20 s`, `rollout: COMPLETED, 30 s`, `rollout completed`, `deploy passed`; three poll GETs |
| R2 | S2 on every poll | 60 polls, lines `rollout: waiting, 10 s` to `rollout: waiting, 600 s`, then `rollout (timeout); service changed`; no `rollout completed` |
| R3 | `COMPLETED` with `instances: 0`, then `COMPLETED` | Passes; lines `rollout: paused, 10 s`, `rollout: COMPLETED, 20 s`, `rollout completed`, `deploy passed`; two poll GETs |
| R4 | `COMPLETED` with `instances` deleted; with `instances: -1`; with `instances: 1.5` (three cases) | `rollout-poll (body); service changed`, no line for the poll, one poll GET |
| R5 | S2 with another image (the existing `IMAGE_A`); S1 with another image (two cases) | `rollout-poll (image); service changed`, no line for the poll, no pass |
| R6 | `COMPLETED` with `instances` deleted and another image | `rollout-poll (body); service changed` (P4) |

Restart poll, through `restart` (spec C7), each case's first service GET being the reference `COMPLETED` read:

| # | Rounds | Expected |
|---|---|---|
| T1 | S2, then `COMPLETED`, `/readyz` 200 | Passes; lines `rollout: waiting, 10 s`, `rollout: COMPLETED, 20 s`, `readyz: HTTP 200, 20 s`, `readyz ready`, `rollout seen in progress: yes`, `restart passed`; one `/readyz` request, none in round 1. `waitForRestart` alone on the same rounds: `{ ok: true, polls: 2, inProgressSeen: true }` |
| T2 | S3, then `COMPLETED`, `/readyz` 200 | Passes; `rollout: paused, 10 s`, then as T1 with `rollout seen in progress: no`; no `/readyz` in round 1. `waitForRestart` alone: `inProgressSeen: false` |
| T3 | `COMPLETED` with `instances: 0`, then `COMPLETED`, `/readyz` 200 | As T2 (`rollout: paused, 10 s`, no `/readyz` in round 1, `rollout seen in progress: no`) |
| T4 | S2 on every round | 30 rounds, `rollout: waiting, 10 s` to `rollout: waiting, 300 s`, `restart (timeout); service changed`, no `/readyz` request |
| T5 | `COMPLETED` with `instances` deleted; with `instances: -1`; with `instances: 1.5` (three cases) | `restart-poll (body); service changed`, no line for the round, no `/readyz` |
| T6 | S2 with another image; S1 with another image (two cases) | `restart-poll (image); service changed`, no line for the round, no `/readyz` |

Each R and T case fails on today's code: R1, R2, T1, T4 and the S2 rows of R5 and T6 fail `body` today; R3, T2, T3 pass or fail without a paused line today; R4 and T5 pass today; R6 fails `image` today; the S1 rows of R5 and T6 fail `body` today.

Held by existing tests, with no new case (their fixtures already carry `instances: 1`, so they are this contract's running cases):
- A status string outside the four with `instances: 1` ends `rollout (status)` (C16's `zzmark-status-18`, `completed`, … cases) and `restart (status)` (C65 round case 8).
- `FAILED` with `instances: 1` ends `rollout (FAILED)` and `restart (FAILED)`; `PENDING` and `IN_PROGRESS` time out; the limits by clock and by count; body before image (`no status` with the old image) and image before status (the old digest with an unexpected status); the image check on a later round.

Not asked for (outcome does not differ from a case above): `FAILED`, `PENDING` or `IN_PROGRESS` with `instances: 0` (paused, as R3 and T2); paused on every round to the timeout (the same limit as R2 and T4); `instances` of 2 or more; `instances: '1'` (not an integer, as R4); the other unknown fields of K1 (pinned by K8 through the first reads, and handled by the polls as R4 and T5); R6 in the restart poll (the same order, P4); any rollout case through `rollback`.

## P7. Existing tests (spec C10)

- `'no status.deployment'` moves out of `ROLL_BODY_FAILURES` in `tests/northflank-deploy.test.mjs`: it is S2 on `ROLL('COMPLETED')`, now a waiting round. It becomes a test of its own beside R1 and R2, whose name still says `no status.deployment`, with the same answer (`ROLL('COMPLETED')` with `status.deployment` deleted) as poll 1 and `ROLL('COMPLETED')` as poll 2: it expects `rollout: waiting, 10 s`, then `rollout: COMPLETED, 20 s`, `rollout completed` and a pass. This is the one existing expectation that changes, and the count of tests does not fall.
- No other existing test or assertion changes, in either file; every other `ROLL_BODY_FAILURES` case and every restart round case keeps its outcome. `npm test` at the root passes, with no test removed.

## P8. What does not change

The first reads (TASK-64.1 K3 to K6), `readState`, `readService`, `restart`'s `service-state` refusal, the image rules, the request helper, the PATCH and resume of C14 and C15, the restart call of C60, and every failure line's suffix.

## Traceability

Criterion 1: P1, P2, P5, R1 to R3, and the existing `FAILED` and timeout cases. Criterion 2: P1, P3, P5, T1 to T4. Criterion 3: P2 steps 1 to 3, P3 steps 1 to 3, P4, R4 to R6, T5, T6, and the existing status cases. Criterion 4: P5 and P6's markers. Criterion 5: P1 (`serviceState` removed), P7.

Task Way: Contract First. Referee Rounds: 1 (green in Round 1: 19 new tests, 'no status.deployment' moved; npm test 2225 pass, 2207 before). Engineers' branches: task-64.2-tester d64231f, task-64.2-implementer bdcd754, joined at task-64.2-referee 5b3b9fd.
<!-- SECTION:NOTES:END -->
