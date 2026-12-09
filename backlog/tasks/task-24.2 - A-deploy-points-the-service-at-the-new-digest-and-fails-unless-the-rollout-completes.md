---
id: TASK-24.2
title: >-
  A deploy points the service at the new digest and fails unless the rollout
  completes
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:15Z'
updated_date: '2026-12-09T13:35:17Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 63000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 2 of Milestone 2 (TASK-24). Spec 4.1 mode: deploy, script step 3.5. Criterion P4 (its image-change, resume and rollout parts), P12 for these paths. Files: scripts/northflank-deploy.mjs; tests: tests/northflank-deploy.test.mjs.
Way: Contract First. Way Signals: 1 yes (extends 24.1's script interface); 2 yes (changes the production service); 3 yes (a failed rollout is what the caller sees); 4 yes; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Only after the migration's SUCCESS, the service is patched to the new image by digest, then resumed. Proof: node --test tests/northflank-deploy.test.mjs, the call order
- [ ] #2 Resume answering 409 counts as success; any other non-2xx fails the run. Proof: the same test
- [ ] #3 The rollout is polled for at most 10 minutes: COMPLETED passes, FAILED or the timeout fails the run. Proof: the same test with an injected clock
- [ ] #4 No body, token or ID is printed on any of these paths. Proof: the same test, marker strings
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-24.2, `scripts/northflank-deploy.mjs`), approved by the Team lead on 2026-12-09

This contract extends TASK-24.1's approved contract (C1 to C10, with clarifications A1 to A3). Everything there still holds except the amendments listed in C11. Clause numbers continue from C10.

**C11. What this changes in TASK-24.1's contract, and nothing else.**
- C8's "Provisional ending" is replaced. After `migration passed`, `deploy` goes on to C14, C15 and C16, and it passes only after C16 passes. The rest of C8 is unchanged: `runMigration` itself still never calls any `/services/` URL.
- C3: `deploy` now runs C4, C6, C7, C8, then C14 to C16 (through `runRollout`), in that order. Its result shape is unchanged.
- C1: the list of functions whose outside effects come only through `deps` now includes `runRollout`. No new `deps` member and no new import.
- C5: "`body`, a JSON string, only on POST" now reads "a body only on the migration-start POST (C8) and the PATCH (C14)". Content-Type is sent exactly when there is a body. The resume POST (C15) has neither. "On an accepted status the body is read once" has one exception: the resume answer's body is never read (C15).
- C9: the suffix "; service not changed" applies to the steps C9 already lists (`usage` to `migration`). C17 gives the new steps' suffixes.
- C10: the reference run is extended as C18 says. Every C10 case still holds as written.

**C12. Constants and STEPS.**
- New exports: `ROLLOUT_LIMIT_MS = 600000` and `MAX_ROLLOUT_POLLS = 60`. The poll interval is the existing `POLL_INTERVAL_MS = 10000`. `DEPLOYMENT_STATUSES` is reused unchanged.
- `STEPS`, frozen, in exactly this order: `['usage', 'config', 'read-service', 'read-job', 'read-job-runs', 'migration-active', 'migration-start', 'migration-poll', 'migration', 'error', 'service-update', 'service-resume', 'rollout-poll', 'rollout']`.
- Every earlier constant keeps its name and value.

**C13. New export and result shapes.**
- `runRollout(config, deps)`. `config` is `readConfig`'s config (C3). It makes C14, C15 and C16 in order and prints their progress lines, `rollout completed` included. Like A2, it never prints the final failure line. It resolves to `{ ok: true, resumeStatus, polls }` (`resumeStatus` the resume answer's integer HTTP status, `polls` the number of polls made, 1 to 60) or to `{ ok: false, step, detail }`, `step` one of `service-update`, `service-resume`, `rollout-poll`, `rollout` or `error`. It never rejects. Any throw, including a `deps.now()` that is not a finite number as in C8, becomes `{ ok: false, step: 'error', detail: null }`.
- `deploy(env, deps)`: after `runMigration` passes, it calls `runRollout(config, deps)`. On failure it prints the C17 failure line once and resolves to `{ ok: false, step, detail }`. On success it prints `northflank-deploy: deploy passed` to `deps.out` and resolves to `{ ok: true, step: null, detail: null }`.
- `main` is unchanged: 0 when `deploy` passed, 1 otherwise. Exit codes unchanged.

**C14. The image change (step `service-update`).**
- It runs only after `runMigration` returned `ok: true`, that is, after `migration passed` was printed. No `/services/` write call is made on any path that has not printed that line.
- Exactly one `PATCH` to `B/projects/p/services/deployment/s`, with C5's headers plus `Content-Type: application/json`, `redirect: 'error'` and the timeout signal.
- The body is exactly `{"deployment":{"external":{"imagePath":"<DEPLOY_IMAGE>@<DEPLOY_DIGEST>"}}}`. Tests compare the parsed body with `deepEqual`.
- It accepts 200 only. Any other status gives `HTTP <n>`, and that body is never read. A network failure gives `network`.
- On 200, the body must pass C5's general rule (JSON, an object with an object `data`, as A3 defines "object"), or the detail is `body`. No field of `data` is checked.
- Then it prints `northflank-deploy: service image set: HTTP 200`. It is never retried.

**C15. The resume (step `service-resume`).**
- Exactly one `POST` to `B/projects/p/services/s/resume`, made only after C14 passed. Headers: `Authorization` and `Accept` only, with no body and no `Content-Type`, plus `redirect: 'error'` and the timeout signal.
- Success is any integer status from 200 to 299, or 409. Its body is never read, whatever the status.
- Any other status gives `HTTP <n>`. A network failure, or a status that is not an integer from 100 to 599, gives `network`. This step has no `body` detail.
- On success it prints `northflank-deploy: service resume: HTTP <n>`, with `<n>` the actual status. After printing, it reads `t0 = deps.now()`. It is never retried.

**C16. The rollout poll (steps `rollout-poll` and `rollout`).** Each poll, up to `MAX_ROLLOUT_POLLS` times:
1. `await deps.sleep(10000)`.
2. `GET B/projects/p/services/s` (C6's URL). Accepts 200 only. Other statuses give `rollout-poll (HTTP <n>)`; a network failure gives `rollout-poll (network)`.
3. Body checks, all `rollout-poll (body)` when they fail: C5's general rule; `data.deployment` and `data.deployment.external` are objects and `data.deployment.external.imagePath` is a string; `data.status` and `data.status.deployment` are objects and `data.status.deployment.status` is a string.
4. If `imagePath !== DEPLOY_IMAGE + '@' + DEPLOY_DIGEST`, the run fails `rollout-poll (image)`, with no line printed for this poll.
5. With `e = Math.floor((deps.now() - t0) / 1000)`: if the status is in `DEPLOYMENT_STATUSES`, print `northflank-deploy: rollout: <STATUS>, <e> s`. Any other string is never printed.
6. Decide: `COMPLETED` prints `northflank-deploy: rollout completed` and passes; `FAILED` fails `rollout (FAILED)`; `PENDING` or `IN_PROGRESS` fails `rollout (timeout)` when `deps.now() - t0 >= ROLLOUT_LIMIT_MS` or this was the 60th poll, otherwise polls again; any other string fails `rollout (status)`.
- No call is retried. After the resume, the only requests are these GETs.

**C17. Output.** Everything in C9 still holds: the prefix, progress lines to `deps.out`, one final line to `deps.err` with nothing after it, and the no-value rule.
- Progress lines, in this order after `northflank-deploy: migration passed`: `northflank-deploy: service image set: HTTP 200`; `northflank-deploy: service resume: HTTP <n>`; zero or more `northflank-deploy: rollout: <STATUS>, <e> s`; `northflank-deploy: rollout completed`; `northflank-deploy: deploy passed`.
- Failure lines, `northflank-deploy: failed: <step> (<detail>)<suffix>`:

| Step | Details | Suffix |
|---|---|---|
| `service-update` | `HTTP <n>`, `network`, `body` | `; service may have changed` |
| `service-resume` | `HTTP <n>`, `network` | `; service changed` |
| `rollout-poll` | `HTTP <n>`, `network`, `body`, `image` | `; service changed` |
| `rollout` | `FAILED`, `timeout`, `status` | `; service changed` |

  For example: `northflank-deploy: failed: rollout (timeout); service changed`.
- `error` stays exactly `northflank-deploy: failed: error`, with no suffix, at any point.
- The no-value rule now also covers the PATCH, resume and poll answers. Never printed: any body or part of one (a 409 body included), `imagePath` or `DEPLOY_IMAGE`, the service or project ID, any URL, an unexpected status string, `reason`, a thrown message. Only fixed words, HTTP codes, enum statuses, seconds and the C7 digests are printed.

**C18. How the tests drive it.** These extend C10's env, clock and harness.
- The mock `fetch` answers by method and URL. Repeated requests to the same method and URL take their answers in sequence: the GET service URL first gives C6's reference answer, then the poll answers.
- New reference answers, all 200: PATCH `{data:{id:'zzmark-service-3',name:'zzmark-name-7',deployment:{external:{imagePath:'ghcr.io/zzmark-owner-5/media-mcp@sha256:'+'b'.repeat(64)}}}}`; resume `{data:{id:'zzmark-service-3',note:'zzmark-resume-15'}}`; three polls, each `{data:{id:'zzmark-service-3',deployment:{external:{imagePath:'ghcr.io/zzmark-owner-5/media-mcp@sha256:'+'b'.repeat(64)}},status:{deployment:{status:<S>,reason:'zzmark-reason-16'}}}}`, with `<S>` = `PENDING`, `IN_PROGRESS`, `COMPLETED`.
- The reference run resolves to `{ ok: true, step: null, detail: null }`, and `main` resolves to 0. Calls: C10's eight, then PATCH `…/services/deployment/zzmark-service-3`; POST `…/services/zzmark-service-3/resume`; GET `…/services/zzmark-service-3` three times. `sleep` is called with six 10000s. `out`: C10's ten lines, then `service image set: HTTP 200`, `service resume: HTTP 200`, `rollout: PENDING, 10 s`, `rollout: IN_PROGRESS, 20 s`, `rollout: COMPLETED, 30 s`, `rollout completed`, `deploy passed`, each with the prefix. Nothing goes to `err`. The PATCH's parsed body is `deepEqual` to C14's, with `Content-Type` present. The resume has no body and no `Content-Type`.
- Order cases (criterion 1): in the shared log, the PATCH comes after the `migration passed` line and after the last migration poll; the resume after the PATCH and the `service image set` line; the first rollout GET after the resume line. Every C8 failure (FAILED, status, timeout, poll failure, start failure) makes no PATCH and no resume.
- Resume cases (criterion 2): statuses 200, 202, 204 and 409 (409 with body `{"message":"zzmark-error-17 not paused"}`) each pass, print `service resume: HTTP <n>` and go on to the polls; a `text()` that records whether it was called, or throws, shows the body is never read. Statuses 400, 404, 500 and 301 each fail `service-resume (HTTP <n>); service changed`, as does a rejecting fetch (`(network)`); in each, the log ends at the resume, with no poll.
- PATCH cases: 500 or 201 (`HTTP <n>`); rejecting fetch (`network`); 200 with a non-JSON body, `{data:[]}` or `[]` (`body`). Each ends `; service may have changed`, with the log ending at the PATCH and no resume.
- Rollout cases (criterion 3), using the C10 clock: `FAILED` on the first poll prints `rollout: FAILED, 10 s` and fails `rollout (FAILED); service changed`. Always `IN_PROGRESS`, and also always `PENDING`, makes 60 polls, prints the last line at `600 s`, and fails `rollout (timeout); service changed`. The clock variant, where `sleep` advances `now` by 60000, fails `rollout (timeout)` on the 10th poll, at `600 s`. The status `'zzmark-status-18'` fails `rollout (status)`, and its poll prints no line. Poll failures: HTTP 500, network, a missing `imagePath`, a missing or non-string status, `data.status` as an array, each failing `rollout-poll (<detail>)`. A poll whose `imagePath` is the old `a`×64 digest, with status `COMPLETED`, fails `rollout-poll (image)` and does not pass. In every rollout case the log ends at the failing GET.
- No-leak cases (criterion 4): C10's assertion holds in every new case. Every new mocked body and ID carries a `zzmark` marker, error bodies included.
- No new command-line test is needed. C10's three still apply.

**Traceability.** Criterion 1: C11, C13, C14, C15, C18's reference call order, its order cases and the C8-failure assertion. Criterion 2: C15 and C18's resume cases. Criterion 3: C12, C16, and C18's rollout cases with the injected clock and its variant. Criterion 4: C15's unread resume body, C16 step 5, C17's no-value rule, and C18's `zzmark` markers.

Team lead's notes on approval: C5's rewording is accepted as an extension. The file's header comment is to say the service changes only after the migration passed. Watched in P9 (Release): whether the first poll after the resume can still show the previous deployment's `COMPLETED` with the new `imagePath`.

**Clarifications by the Team lead, 2026-12-09, after Blind Test Writing:**
- A4 (C13): `runRollout` is called only with a `deps` whose five members are functions, as `deploy` checks first (A1). Its behaviour with any other `deps` is not part of the contract.
- A5 (C13, C15, C16): a `deps.now()` that is not a finite number fails `error` wherever it is first read, whether at `t0` or at a poll's elapsed time; the contract fixes the result and the line, not the call where the run stops.
- A6 (C15): the resume's `init.body` is absent (`undefined`); `null` is also accepted by the tests.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 8cfc0c5333fd229fb1300632e2596bb65bda6eb3, 2026-12-09T13:21:31Z.

Task Way: Contract First. Referee Rounds: 1 (green, 635/635; root npm test 979/979). Joined work: TASK-24.2-referee 426e1aa (tests 3161e8b, code 195fa27).
<!-- SECTION:NOTES:END -->
