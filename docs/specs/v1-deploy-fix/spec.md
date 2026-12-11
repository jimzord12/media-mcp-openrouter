# Delta Spec: Release Batch v1-deploy-fix

**Status:** Approved Spec. Written by the Solutions Architect on 11 December 2026, corrected after Rounds 1 to 3 on 11 December 2026.

**Approval:** approved by the Manager on 11 December 2026, with an explicit yes, for the spec at commit 0bcbc2a, after its Draft Spec Examination found nothing to send back. The approver is the Manager (Bug Report path). Recorded by the Solutions Architect, to which the yes was given.

**Spec Approval Rounds:** Round 1 ended on findings: [spec-review-round-1.md](spec-review-round-1.md). Round 2 ended on findings: [spec-review-round-2.md](spec-review-round-2.md). Round 3 ended on findings: [spec-review-round-3.md](spec-review-round-3.md). Round 4, scoped to Round 3's two fixes, is APPROVED with no findings: [spec-review-round-4.md](spec-review-round-4.md).

**Ships as:** `v1.0.1`, an Urgent Bug Batch holding one Bug Report, DRAFT-14.

## 1. Where this comes from

| Source | What it gives | File |
|---|---|---|
| Planning Intake | The kind (Bug Report), the Size Score (2), the spec sections the fix carries out, the reading of step 3.1 | [planning-intake.md](planning-intake.md) |
| Assumptions Check | A1 to A5, with the owner's and the Manager's answers | [assumptions.md](assumptions.md) |
| DRAFT-14 | The failed Release of `v1.0.0`, its evidence and its confirmed root cause | `backlog/drafts/` |
| Approved spec of `v1-shared-service` | The expected behaviour: section 1 (D-1 to D-4), 4.1 (`mode: deploy`, `rollback`, `restart`), 4.2 (the runbook) | [spec.md](../v1-shared-service/spec.md) |
| Live reads, 11 December 2026 | The service's answer in each state seen (section 3) | This file |

This spec changes no decision of the approved spec. It carries out its step 3.1 ("a missing field or an unexpected status stops the run") on the answers Northflank really gives: the paused service the runbook creates is an expected answer, and an unknown state still stops the run.

## 2. Objective

`scripts/northflank-deploy.mjs` reads the `media-mcp` service as Northflank really reports it, so that `v1.0.1` can deploy from the paused service the runbook leaves, and so that every mode that reads the service tells a paused service, a rollout not yet started, a rollout under way, a finished rollout and an unknown answer apart.

## 3. What Northflank answers

GETs of the service on 11 December 2026, with the cloud environment's Northflank token, by the Solutions Architect and the Release Engineer. In every read the image path was a string with the expected prefix, and no field named the paused state. The only fields ever seen under `status.deployment` were `status`, `reason` (`SCALING`, `DEPLOYING`) and `lastTransitionTime`; the script reads only `status`.

| # | State | `data.status` | `data.deployment.instances` | Seen |
|---|---|---|---|---|
| S1 | Paused and settled: since it was created (the runbook's state), or from about 15 s after a pause of a service that ran | `{}` | `0` | DRAFT-14's root-cause read; 15:55 and 16:11 UTC; after the second pause (in the run of 16:27 to 16:35 UTC), from +15 s and stable for 2 minutes |
| S2 | Just after a resume that Northflank refused (`nf-external-image-not-found`: the image was pruned), nothing rolling out | `{}` | `1` | 16:18 UTC, for at least 15 s |
| S3 | Just after a pause: the pause under way | `{"deployment": {"status": "PENDING", "reason": "SCALING", ...}}` | `0` | After the second pause, for about 15 s, then S1. At 16:18 UTC it stayed over 2 minutes, after S2, where no container had ever started |
| S4 | Just after a resume that starts a rollout | `{"deployment": {"status": "PENDING", "reason": "DEPLOYING", ...}}` | `1` | In the run of 16:27 to 16:35 UTC, at +1 s after the resume |
| S5 | A rollout under way | `{"deployment": {"status": "IN_PROGRESS", "reason": "DEPLOYING", ...}}` | `1` | from +16 s for the whole 5 minutes watched |
| — | The image changed on a paused service (`PATCH` of the image path alone) | unchanged | `0` | nothing starts until the resume |

**How the running states were seen.** The owner corrected A2: the unknown states are to be seen, not assumed. The Release Engineer, under the owner's rule [Operations agents do on their own](../../OWNER-PREFERENCES.md#operations-agents-do-on-their-own), pointed the service at `v1.0.0`'s image (which still exists), resumed it with no migration run and the database untouched, read it every few seconds, and paused it again. **The owner's A2 condition is met** for the running and paused-after-running states, **except `COMPLETED`**: the service's `/readyz` cannot pass on an unmigrated database, so that rollout stayed `IN_PROGRESS` for the 5 minutes watched and never ended. A rollout that never gets ready therefore stays `IN_PROGRESS`, and the existing 10-minute limit is what ends it. The Manager accepted this exception under the owner's working rule ("What reaches the owner" in the owner preferences), because only the Release's own migration makes `COMPLETED` observable, and the Release reads it as a check.

The image change was taken under the same rule: the owner approved image changes when the Manager described the role's rights ("Update covers pause, resume and image changes"), and it is reversible. The rule's wording gains "change its image" in the Manager's next records update on `main`. The Release Engineer set the path at 16:27:51 UTC to `ghcr.io/<owner>/media-mcp@sha256:<v1.0.0's release digest>`: the image by digest, the form the deploy's first read requires (`read-service (image)` otherwise).

**`COMPLETED`** is still the only success, as Northflank's sandbox guide has it (it polls `status.deployment.status` until `COMPLETED` after a resume), and is seen first in the `v1.0.1` Release, where the migration runs first ("Checked in Release" in section 5).

## 4. Behaviour: actual against expected

**One reading of the service answer, used by every mode.** Every place that reads the service (the first read of `deploy`, `rollback` and `restart`, the rollout poll and the restart poll) reads it the same way, into one of these states:

| State | When | Detail word printed |
|---|---|---|
| paused | `instances` is `0`, and `status` is an object with no `deployment`, or holds a deployment status from `DEPLOYMENT_STATUSES` (S1, S3) | `paused` |
| waiting | `instances` is `1` or more, and `status` is an object with no `deployment` (S2) | `waiting` |
| `PENDING`, `IN_PROGRESS`, `COMPLETED`, `FAILED` | `instances` is `1` or more, and `status.deployment.status` is that value | the status |
| unknown | anything else: `data.status` missing or not an object; `status.deployment` present but not an object; `status.deployment.status` missing, not a string, or a string not one of `DEPLOYMENT_STATUSES`; `instances` missing, not an integer, or negative; the image path not a string | none: the run stops with `body`, except a status string outside the four in a poll, which keeps today's `rollout (status)` and `restart (status)` |

"An object with no `deployment`" means a plain object (not `null`, not an array) without the key `deployment`; its other keys are not read.

The image path checks stay as they are (`image` when it is not the expected one).

| Where | Actual (today) | Expected (the fix) |
|---|---|---|
| `deploy` and `rollback`, first read (`readState`) | S1 stops the run: `read-service (body); service not changed`. S3 is read as a rollout `PENDING` | **paused** goes on, printing `read service: HTTP 200, deployment paused`. A running state goes on as today. **waiting** and **unknown** stop the run before anything changes (`body`): neither is a state the runbook or a finished Release leaves |
| `restart`, first read (`readService`) | S1 stops with `body`. S3 stops with `service-state (PENDING)` | **paused** (S1, S3, and `COMPLETED` with `instances` `0`) is refused with `service-state (paused); service not changed`, before the restart call. **waiting** and **unknown** stop with `read-service (body)`. A running state other than `COMPLETED` is refused as today |
| Rollout poll, after the resume (`runRollout`) | S2 fails at once: `rollout-poll (body); service changed` | **waiting** and **paused** are "not yet": the round prints `rollout: waiting, <s> s` or `rollout: paused, <s> s` and the poll goes on, bounded by the existing 10-minute limit and poll count. Success is `COMPLETED` with `instances` `1` or more only. `FAILED` with `instances` `1` or more fails `rollout (FAILED)`. **unknown** fails as today: a missing or non-string status, or any other unknown field, `rollout-poll (body)`; a status string outside the four, `rollout (status)`. The image check stays where it is today and runs on every round, waiting and paused rounds included (`rollout-poll (image)`) |
| Restart poll (`waitForRestart`) | S2 fails at once: `restart-poll (body)` | **waiting** and **paused** are "not yet", printing the same two lines, bounded by the existing 5-minute limit; `/readyz` is asked only on `COMPLETED` with `instances` `1` or more, as today. A **waiting** round counts as "rollout seen in progress" (the restart has begun); a **paused** round does not. **unknown** fails as today: a missing or non-string status, or any other unknown field, `restart-poll (body)`; a status string outside the four, `restart (status)`. The image check stays where it is today and runs on every round, waiting and paused rounds included (`restart-poll (image)`) |
| Printed output | Fixed words only | Unchanged rule: only fixed words, HTTP codes, digests, enum statuses and the two new words. Never a `reason`, a time from the body, or an ID |

## 5. Success criteria

Each is tested in the root's suite (`npm test`), against a mocked Northflank API, with the mock answers built from section 3's shapes (no identifier from the live reads).

| # | Criterion | Test |
|---|---|---|
| C1 | `deploy` on S1 reads the service as paused, runs the migration and the rollout, and passes | A `deploy` test whose service answer is S1, then a rollout ending `COMPLETED` with `instances` `1`. Its output holds `read service: HTTP 200, deployment paused`, `rollout completed` and `deploy passed`. It fails on today's code (`read-service (body)`) and passes on the fix |
| C2 | `deploy` on S3 reads it as paused, not as a rollout `PENDING` | A `deploy` test on S3 whose output holds `deployment paused` and no `deployment PENDING` (today it prints `deployment PENDING`), and ends `deploy passed` |
| C3 | `rollback` on S1 and on S3 reads it as paused and passes | Two `rollback` tests, one per shape, each holding `deployment paused` and ending `rollback passed`. The S1 test fails on today's code with `body`; the S3 test on its `deployment PENDING` line |
| C4 | An unknown state, and S2, still stop `deploy` and `rollback` at the first read | Each unknown case of section 4's table, and S2, run in both `deploy` and `rollback`: each ends `read-service (body); service not changed`, and the mock records no `POST` or `PATCH`. Each `instances` case (missing, negative, not an integer) is built on a `COMPLETED` answer that today's code accepts, so it fails on today's code |
| C5 | `restart` refuses a paused service with its reason, and still refuses what it refused | `restart` tests on S1, S3 and `COMPLETED` with `instances` `0`: each prints `read service: HTTP 200, deployment paused`, then ends `service-state (paused); service not changed`, with no restart call. Tests on S2 and on each unknown case end `read-service (body); service not changed`; each `instances` case is built on a `COMPLETED` answer that today's code accepts, so it fails on today's code. A test on `COMPLETED` with `instances` `1` still restarts |
| C6 | The rollout poll reads waiting and paused as "not yet", and nothing else changes in it | Polls S2, then `IN_PROGRESS` (`instances` `1`), then `COMPLETED` (`instances` `1`): passes, with the line `rollout: waiting, <s> s` for the first round. Polls S2 on every round: ends `rollout (timeout); service changed`. Polls `COMPLETED` with `instances` `0`, then `COMPLETED` with `instances` `1`: the first round prints `rollout: paused, <s> s` and is not success; the run passes on the second. A poll with `instances` missing, negative or not an integer, built on a `COMPLETED` answer that today's code accepts: ends `rollout-poll (body); service changed`. A waiting round with another image: ends `rollout-poll (image); service changed`. A status string outside the four with `instances` `1`: ends `rollout (status); service changed`, as today |
| C7 | The restart poll reads waiting and paused as "not yet" | Polls S2, then `COMPLETED` (`instances` `1`), then `/readyz` 200: passes, with `rollout: waiting, <s> s`, no `/readyz` request in the waiting round, and `rollout seen in progress: yes`. Polls S3, then `COMPLETED` (`instances` `1`), then `/readyz` 200: passes, with `rollout: paused, <s> s`, no `/readyz` request in the paused round, and `rollout seen in progress: no`. Polls `COMPLETED` with `instances` `0`, then `COMPLETED` with `instances` `1`, then `/readyz` 200: passes; the first round prints `rollout: paused, <s> s` and asks no `/readyz`, and the output holds `rollout seen in progress: no`; it fails on today's code. A waiting round with another image: ends `restart-poll (image); service changed`. A poll with `instances` missing, negative or not an integer, built on a `COMPLETED` answer that today's code accepts: ends `restart-poll (body); service changed`. A status string outside the four with `instances` `1`: ends `restart (status); service changed`, as today |
| C8 | Nothing from the body is printed | The new tests put marker strings in `reason` and the other free-text fields, and check no output line holds them, as the existing tests do |
| C9 | The provider notes record what was seen | `docs/NORTHFLANK-AND-B2.md` gets a dated section with section 3's table and the GHCR finding (section 7), with no identifier. Checked by the Review |
| C10 | The existing tests still hold, changed only where the fix asks | `npm test` at the root passes, with no test removed. The service fixtures of the running states gain `deployment.instances: 1`: `SERVICE()` and `ROLL` in `tests/northflank-deploy.test.mjs`, `serviceBody` (behind `svc`) in `tests/northflank-deploy-restart.test.mjs`. One existing case changes its expectation: `'no status.deployment'` in `ROLL_BODY_FAILURES` (a rollout poll), which moves from `rollout-poll (body)` to C6's "not yet" tests. No other existing assertion changes; the Review checks the diff of the test files against this list |

**Checked in Release, not Delivery:**

- The `v1.0.1` deploy run passes its step "Deploy to Northflank" from S1, the state the service was left in on 11 December 2026.
- The smoke Proof Walk's `mode: restart` run (D-2) is the first live first read of a running service by `restart`; it must pass.
- The Release Engineer adds the running shapes these runs show to the provider notes, dated. A shape that does not match section 3 or section 4 is a new Bug Report, not a change to this spec.

## 6. The Release of `v1.0.1`

The same runbook, and D-1 to D-4 again, since no Release has yet passed its smoke Proof Walk ([section 1 of the approved spec](../v1-shared-service/spec.md)).

Nothing changes in the Northflank service's or job's settings, the role and token, the rulesets, or the `production` Environment and its secrets (A4), with one departure: the service's image path is now `v1.0.0`'s release digest, not the pruned Release Candidate's (section 3). It is harmless: the path is in the form the first read requires, the deploy replaces it with `v1.0.1`'s digest before it resumes the service, and the old path named an image that no longer exists. The Release Engineer confirms it with one GET of the service before the tag push: S1, with the image path in that form.

What is redone, and by whom:

| Item | Redone? | Who |
|---|---|---|
| D-4, Delivery: rulesets, the `production` Environment, the apps read | No: they stand | — |
| D-4, Pre-launch: the GHCR package is public | No: it is | — |
| D-4, Pre-launch: verify the Release Candidate's image | **Yes**, on the `v1.0.1` Release Candidate's digest. It and the connection check run soon after the Release Candidate is cut: five more build-image pushes would prune that image (the bug in section 7) | Release Engineer |
| D-4, Pre-launch: create the role, token, job and service; database and secrets on both | No: they stand | — |
| D-4, Pre-launch: the connection check | **Yes**: one run of `media-mcp-migrate` with `node dist/db/migrate.js --check`, on the `v1.0.1` Release Candidate's verified image by digest, as a per-run override that changes no setting. It must end `SUCCESS` with `connected` and `0 applied`, the count before this Release, since no migration has run | An agent, as the owner's rule "Operations agents do on their own" (`docs/OWNER-PREFERENCES.md`) allows: the Release Engineer |
| D-4, Pre-launch: list `refs/tags/v`, then enter the Environment's secrets | No: the secrets stand, and `v1.0.0` exists | — |
| The `v1.0.1` tag push | Yes | The owner, or a session on the owner's machine: a cloud session cannot push a tag |
| D-1: create the users, enter the smoke token, the phone check, the spend reading | **Yes**, as for `v1.0.0` | The owner |
| D-2: the four workflow runs of the smoke Proof Walk, with `persist_from: v1.0.1` | Yes | Release Engineer |
| D-3: the rollback is `mode: pause` | Yes, if needed | Release Engineer |

## 7. Out of scope

- **The pruned image.** The `v1.0.0` Release Candidate's image (`build-5300e66…`) was pruned from GHCR by the push chain's "keep the newest five build images" step. That is its own Bug Report, which the Manager sends to the Work Request Pool. The service now points at `v1.0.0`'s own image (section 3); the job still points at the pruned one. It does not block `v1.0.1`: the deploy sets the service to the new tag's digest before it resumes it, and runs the migration and the connection check with the image given per run.
- Any change to `release.yml`, the runbook's steps, or the service's code.
- A `deploy` that waits for, or takes over, a rollout already under way at its first read (S2 and the running statuses there behave as today or stop).
- Reading a resume's refusal (such as `nf-external-image-not-found`, which answered HTTP 404 at 16:18 UTC) more closely than its HTTP status: a non-2xx, non-409 answer already fails the run with `service-resume (HTTP <code>)`. S2 was seen by reads after that refused resume, not by the script.
- Seeing `COMPLETED` before `v1.0.1`: it needs a migrated database, which only the Release's own migration gives (section 3).

## 8. Size

Spec Size Re-check: DRAFT-14 keeps its Size Score of **2** (two or three Tasks): the shared reading of the service answer with the first reads (C1 to C5, C8), the two polls (C6, C7), and the provider notes (C9). Urgent Bug Batch: exempt from the Batch Size Cap of 8; the sum is 2.
