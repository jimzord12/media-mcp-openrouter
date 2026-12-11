---
id: TASK-64.1
title: >-
  Every first read of the service tells a paused service from a waiting or
  unknown one
status: In Progress
assignee: []
created_date: '2026-12-11T16:56:17Z'
updated_date: '2026-12-11T17:07:26Z'
labels:
  - batch:v1-deploy-fix
dependencies: []
parent_task_id: TASK-64
ordinal: 124000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Spec docs/specs/v1-deploy-fix/spec.md sections 3 and 4 (the one reading; the first reads of deploy, rollback and restart). Files: scripts/northflank-deploy.mjs; tests in tests/northflank-deploy.test.mjs and tests/northflank-deploy-restart.test.mjs. Gives the running fixtures SERVICE(), ROLL and serviceBody deployment.instances: 1 (C10). Task Way: Contract First. Way Signals: 1 yes, the shared reading is used by TASK-64.2 and the printed read line is read by the operator in the workflow log; 2 no, no auth, money or deletion; 3 yes, what a caller sees when the first read refuses (read-service (body), service-state (paused)); 4 yes, every criterion is testable before the code; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 deploy and rollback read S1 and S3 as paused, print 'read service: HTTP 200, deployment paused' and pass (C1, C2, C3; tests: the C1 to C3 deploy and rollback tests)
- [ ] #2 deploy and rollback stop with 'read-service (body); service not changed' on S2 and on each unknown case of spec section 4, with no POST or PATCH (C4; tests: one per case per mode)
- [ ] #3 restart prints the paused read line and refuses S1, S3 and COMPLETED with instances 0 with 'service-state (paused); service not changed'; S2 and each unknown case end 'read-service (body)'; COMPLETED with instances 1 still restarts (C5; tests: the C5 restart tests)
- [ ] #4 No reason, time or other body text is printed by the first reads (C8; test: marker strings in the new answers, asserted absent from the output)
- [ ] #5 npm test at the root passes, with no test removed and no existing assertion changed beyond C10's fixture change (C10; proof: npm test and the diff of the two test files)
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit d9f6727 on task-64-read-service-as-reported, 2026-12-11T16:57:05Z.

# Task Contract: TASK-64.1, every first read of the service tells a paused service from a waiting or unknown one

Approved by the Team lead on 11 December 2026 (Task Contract Examination).

Source: `docs/specs/v1-deploy-fix/spec.md`, sections 3 to 5 (approved; this contract reopens nothing in it). File: `scripts/northflank-deploy.mjs`. Tests go in `tests/northflank-deploy.test.mjs` (deploy, rollback, `readState`) and `tests/northflank-deploy-restart.test.mjs` (restart), each next to the existing cases it extends. No new test file. Clauses are numbered K1 to K9 so they do not clash with the spec's C1 to C10 or the earlier contracts' C1 to C65.

## Earlier clauses this contract cites

Changed, each written out below in its new form, and covered by the tests:
- TASK-24.1 C6 item 1 (the service read in `readState`) becomes K3.
- TASK-24.1 C3, the `readState` bullet: the values `deploymentStatus` can take become K4.
- TASK-24.7 C59 steps 3 and 4 (restart's read and its state refusal) become K5.
- TASK-24.7 C64: progress line 1 and the `service-state` row of the failure table become K5 and K7.
- TASK-24.1 C9 and TASK-24.7 C64, the no-value rule: one new printable word, in K7.

Depended on as context only, with no new tests:
- TASK-24.1 C5 and C10's read-failure cases, and TASK-24.7 C65's "read before the restart" cases: the request helper's failure matrix (HTTP codes, network, non-JSON, `data` not an object), already pinned.
- TASK-24.1 C7 to C8, TASK-24.2 C14 to C16 (`runRollout`), TASK-24.5 C38 and C43 (rollback reaches the read through `readState`).
- TASK-24.7 C60 to C63 (`waitForRestart` and the restart call).

## K1. The new helper (internal, not exported)

`serviceReading(data)` sits next to `serviceState()`. Its input `data` is the service answer's `data`, a plain object, which `request` already guarantees. It reads only `data.deployment.external.imagePath`, `data.deployment.instances`, `data.status`, `data.status.deployment` and `data.status.deployment.status`; never `reason`, `lastTransitionTime` or any other key under `data.status`.

Terms: "object" is the existing `isObject` (non-null, not an array). "An object with no `deployment`": such an object without its own key `deployment`. `instances` is valid when `Number.isInteger(instances) && instances >= 0`.

| Answer | Returns |
|---|---|
| `imagePath` a string, `instances` valid and `0`, and `data.status` either an object with no `deployment`, or an object whose `deployment` is an object with a `status` in `DEPLOYMENT_STATUSES` | `{ imagePath, state: 'paused' }` |
| `imagePath` a string, `instances` valid and `>= 1`, `data.status` an object with no `deployment` | `{ imagePath, state: 'waiting' }` |
| `imagePath` a string, `instances` valid and `>= 1`, `data.status.deployment.status` one of `DEPLOYMENT_STATUSES` | `{ imagePath, state: <that status> }` |
| `imagePath` a string, `instances` valid, `data.status.deployment` an object whose `status` is a string not in `DEPLOYMENT_STATUSES` | `{ imagePath, state: 'other' }` |
| Anything else | `null` |

"Anything else": `imagePath` not a string, or `data.deployment` or `data.deployment.external` not an object; `instances` missing, not an integer, or negative; `data.status` missing or not an object; `data.status.deployment` present but not an object; `data.status.deployment.status` missing or not a string.

`null` and `'other'` are both spec section 4's "unknown", kept apart only so that TASK-64.2's polls can keep `rollout (status)` and `restart (status)`. In this Task's first reads both give `body`. The helper never throws on a plain-object `data`. Tests reach it only through `readState`, `deploy`, `rollback` and `restart`.

## K2. The polls do not change in this Task

`runRollout` and `waitForRestart` keep calling the old `serviceState()`, unchanged, ignoring `instances`. S2 in a poll still fails `rollout-poll (body)` or `restart-poll (body)`. The `ROLL_BODY_FAILURES` case `'no status.deployment'` keeps its expectation here; TASK-64.2 moves it.

## K3. The first read of `deploy` and `rollback` (replaces TASK-24.1 C6 item 1)

Service read: GET, accepts 200, step `read-service`; HTTP, network and body failures as C5. On a 200 with a valid body, `readState` takes `serviceReading(data)`, then in this order:
1. `null`, `'other'` or `'waiting'` fails `read-service (body)`.
2. An `imagePath` that is not `DEPLOY_IMAGE + '@sha256:' + 64 lower-case hex` (for rollback, the image of the version rolled back to, as C43 says) fails `read-service (image)`, whatever the state, `paused` included.
3. Otherwise it prints `northflank-deploy: read service: HTTP 200, deployment <state>`, `<state>` being `paused`, `PENDING`, `IN_PROGRESS`, `COMPLETED` or `FAILED`, and goes on to the job read as today.

The previous digest is still the `sha256:…` part of `imagePath`. Neither mode refuses a paused service or a running status at this read; both go on unchanged.

## K4. What `readState` returns (changes TASK-24.1 C3's `readState` bullet)

Shape unchanged: `{ ok: true, previousDigest, deploymentStatus, pages, runs, active }` or `{ ok: false, step, detail }`. `deploymentStatus` is one of `'paused'`, `'PENDING'`, `'IN_PROGRESS'`, `'COMPLETED'`, `'FAILED'`; never `'waiting'`. Example: on S1 with the reference job and runs, `{ ok: true, previousDigest: 'sha256:' + 'a'×64, deploymentStatus: 'paused', pages: 2, runs: 3, active: 0 }`.

## K5. The first read of `restart` (replaces TASK-24.7 C59 steps 3 and 4)

Step 3, `read-service`: one GET of the service URL, 200 only, C5's body rule; HTTP and network failures unchanged. Then `serviceReading(data)`:
1. `null`, `'other'` or `'waiting'` fails `read-service (body)`.
2. An `imagePath` not matching `^ghcr\.io/[a-z0-9][a-z0-9-]{0,38}/media-mcp@sha256:[0-9a-f]{64}$` fails `read-service (image)`.
3. Otherwise it prints `northflank-deploy: read service: HTTP 200, deployment <state>`.

Step 4, `service-state`: `paused` fails `service-state (paused)`; `PENDING`, `IN_PROGRESS`, `FAILED` fail `service-state (<STATUS>)` as today; only `COMPLETED` (now meaning `instances >= 1`) goes on to the restart call and `waitForRestart(config, imagePath, deps)`, unchanged.

## K6. Call order: nothing is written after a refused first read

- `deploy` and `rollback`: on any `read-service` failure the Northflank requests end at the service GET: no job GET, runs GET, POST, PATCH, resume or `sleep`. Rollback's registry and `gh` calls come before the read, as today.
- `restart`: on a `read-service` or `service-state` failure, the log ends at the service GET (plus the `read service` line for `service-state`): no `/restart` POST, no `sleep`, no `/readyz`, no `service restart` line.
- On `read-service (body)` or `(image)` no `read service` line is printed. On `service-state (paused)` the `read service: HTTP 200, deployment paused` line comes first.

## K7. Output (changes TASK-24.1 C9 and TASK-24.7 C64 as stated)

New progress line, where the read line is today: `northflank-deploy: read service: HTTP 200, deployment paused`. Failure lines new or newly reached: `northflank-deploy: failed: read-service (body); service not changed` (S2 and each unknown case) and `northflank-deploy: failed: service-state (paused); service not changed` (restart only). C64's `service-state` row: details `paused`, `PENDING`, `IN_PROGRESS`, `FAILED`, suffix `; service not changed`. `STEPS` unchanged.

The no-value rule gains one fixed word, `paused`. Never printed: `reason`, `lastTransitionTime`, any other key or value under `data.status`, a status string outside `DEPLOYMENT_STATUSES`, the value of `instances`, or any other part of the body. No first read prints `waiting`.

## K8. The cases whose outcomes differ

Base shapes:
- Running fixture: the reference answer (`SERVICE()`, or `serviceBody(status)` / `svc(status)`) with `data.deployment.instances: 1` (K9).
- S1: running fixture with `instances: 0` and `data.status: {}`.
- S3: running fixture with `instances: 0` and `data.status: { deployment: { status: 'PENDING', reason: 'zzmark-reason-…', lastTransitionTime: 'zzmark-time-…' } }`.
- S2: running fixture with `instances: 1` and `data.status: {}`.

Fresh `zzmark` markers; the existing no-`zzmark` output assertion covers them.

`deploy` and `rollback` (spec C1 to C4):

| Case | Expected |
|---|---|
| S1, then rollout polls ending `COMPLETED` (ROLL with `instances: 1`) | Out holds `read service: HTTP 200, deployment paused`, `rollout completed`, then `deploy passed` / `rollback passed`; result `{ ok: true, step: null, detail: null }`; deploy runs the migration as in the reference |
| S3, same rollout | As S1; no line holds `deployment PENDING` |
| S2 | `read-service (body); service not changed`; K6 call order |

Unknown cases, each `read-service (body); service not changed` with K6's call order. Built on S1 (`instances: 0`):
- U1 `data.status` deleted. U2 `data.status` `null`, and `[]` (two cases). U3 `data.status.deployment` `null`. U4 `data.status` `{ deployment: {} }`. U5 `{ deployment: { status: 5 } }`. U6 `{ deployment: { status: 'zzmark-status-…' } }` (marker not printed).

Built on the running fixture with `COMPLETED` (accepted by today's code, so each fails on it):
- U7 `instances` deleted. U8 `instances` `1.5`, and `'1'` (two cases). U9 `instances` `-1`.

Built on S1: U10 `imagePath` deleted.

S1 with another image (the deploy file's `'imagePath of another image'` form): `read-service (image); service not changed`, one case per mode.

`readState` directly: S1 returns K4's example.

`restart` (spec C5):

| Case | Expected |
|---|---|
| S1, S3, running fixture `COMPLETED` with `instances: 0` (three cases) | Out ends `read service: HTTP 200, deployment paused`, then `service-state (paused); service not changed`; no restart POST, `sleep` or `/readyz` |
| S2 and each of U1 to U10 on `serviceBody` | `read-service (body); service not changed`, no `read service` line, nothing after the GET |
| Running fixture `COMPLETED` (`instances: 1`) | The existing reference run still restarts and passes |
| `PENDING`, `IN_PROGRESS`, `FAILED` with `instances: 1` | Existing `service-state (<S>)` cases hold |

Not asked for (outcome does not differ): `FAILED`/`IN_PROGRESS` with `instances: 0`; `instances` of 2 or more; extra keys in `data.status` without `deployment`; combinations of two unknown fields. The request helper's failure matrix is not repeated.

## K9. Existing tests (spec C10)

- The running fixtures gain `data.deployment.instances: 1`, next to `external`: `SERVICE()` and `ROLL` in `tests/northflank-deploy.test.mjs`, `serviceBody` (behind `svc` and `svcWith`) in `tests/northflank-deploy-restart.test.mjs`.
- No other existing assertion changes; every existing read-service case keeps its outcome with `instances: 1`. No test is removed. `npm test` at the root passes.

## Traceability

Criterion 1: K3, K4, K7, K8 S1/S3 rows and `readState`. Criterion 2: K3, K6, K8 S2, U1 to U10 and image rows. Criterion 3: K5, K6, K7, K8 restart rows. Criterion 4: K1, K7, K8 markers. Criterion 5: K2, K9.

Task Way: Contract First. Referee Rounds: 1 (green in Round 1: 52 new tests; npm test 2207 pass, 2155 before). Engineers' branches: task-64.1-tester 8129364, task-64.1-implementer a5aa405, joined at task-64.1-referee ba46ac5.
<!-- SECTION:NOTES:END -->
