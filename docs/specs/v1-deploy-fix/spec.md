# Delta Spec: Release Batch v1-deploy-fix

**Status:** Draft Spec. Written by the Solutions Architect on 11 December 2026.

**Approval:** not yet given. The approver is the Manager (Bug Report path).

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

A GET of the service, read with the read-only token on 11 December 2026. In every read the image path was a string with the expected prefix, and no field named the paused state. Free-text fields (`reason`, times) are not used by the script.

| # | State | `data.status` | `data.deployment.instances` | Seen |
|---|---|---|---|---|
| S1 | Paused since it was created, never rolled out (the runbook's state) | `{}` | `0` | DRAFT-14's root-cause read, then 15:55 and 16:11 UTC |
| S2 | Just after a resume, nothing rolling out (here the resume was refused: the image was gone) | `{}` | `1` | at least 15 s after the resume |
| S3 | Paused through the API after it was resumed | `{"deployment": {"status": "PENDING", "reason": "SCALING", ...}}` | `0` | stable for 2 minutes |

**Not seen:** a running service (`IN_PROGRESS`, `COMPLETED`), because no image could run. Northflank's API reference marks `status.deployment` optional; its sandbox guide polls `status.deployment.status` until `COMPLETED` after a resume. `COMPLETED` therefore stays the only success.

## 4. Behaviour: actual against expected

**One reading of the service answer, used by every mode.** Every place that reads the service (the first read of `deploy`, `rollback` and `restart`, the rollout poll and the restart poll) reads it the same way, into one of these states:

| State | When | Detail word printed |
|---|---|---|
| paused | `instances` is `0`, and `status` is `{}` or holds a deployment status from `DEPLOYMENT_STATUSES` (S1, S3) | `paused` |
| waiting | `instances` is `1` or more, and `status` holds no `deployment` (S2) | `waiting` |
| `PENDING`, `IN_PROGRESS`, `COMPLETED`, `FAILED` | `instances` is `1` or more, and `status.deployment.status` is that value | the status |
| unknown | anything else: `data.status` not an object; `status.deployment` present but not an object, or its `status` not one of `DEPLOYMENT_STATUSES`; `instances` missing, not an integer, or negative; the image path not a string | none: the run stops with `body` |

The image path checks stay as they are (`image` when it is not the expected one).

| Where | Actual (today) | Expected (the fix) |
|---|---|---|
| `deploy` and `rollback`, first read (`readState`) | S1 stops the run: `read-service (body); service not changed`. S3 is read as a rollout `PENDING` | **paused** goes on, printing `read service: HTTP 200, deployment paused`. A running state goes on as today. **waiting** and **unknown** stop the run before anything changes (`body`): neither is a state the runbook or a finished Release leaves |
| `restart`, first read (`readService`) | S1 stops with `body`. S3 stops with `service-state (PENDING)` | **paused** is refused with `service-state (paused); service not changed`, before the restart call. **waiting** and **unknown** stop with `body`. Anything but `COMPLETED` is refused as today |
| Rollout poll, after the resume (`runRollout`) | S2 fails at once: `rollout-poll (body); service changed` | **waiting** and **paused** are "not yet": the poll goes on, printing `rollout: waiting, <s> s` or `rollout: paused, <s> s`, bounded by the existing 10-minute limit and poll count. Success is `COMPLETED` with `instances` `1` or more only. `FAILED` and **unknown** fail as today |
| Restart poll (`waitForRestart`) | S2 fails at once with `body` | **waiting** and **paused** are "not yet", bounded by the existing 5-minute limit; `/readyz` is asked only on `COMPLETED`, as today. The rest as today |
| Printed output | Fixed words only | Unchanged rule: only fixed words, HTTP codes, digests, enum statuses and the two new words. Never a `reason`, a time from the body, or an ID |

## 5. Success criteria

Each is tested in the root's suite (`npm test`), against a mocked Northflank API, with the mock answers built from section 3's shapes (no identifier from the live reads).

| # | Criterion | Test |
|---|---|---|
| C1 | `deploy` on S1 reads the service as paused, runs the migration and the rollout, and passes | A `deploy` test whose service answer is S1, then a rollout ending `COMPLETED` with `instances` `1`. It fails on today's code (`read-service (body)`) and passes on the fix |
| C2 | `deploy` on S3 reads it as paused, not as a rollout `PENDING` | A `deploy` test on S3 that checks the line `deployment paused` |
| C3 | `rollback` on S1 and on S3 goes on to the rollout | Two `rollback` tests, one per shape |
| C4 | An unknown state still stops `deploy` and `rollback` before any write call | One test per unknown case of section 4's table, and S2 at the first read: each ends `read-service (body); service not changed`, and the mock records no `POST` or `PATCH` |
| C5 | `restart` refuses a paused service with its reason | `restart` tests on S1 and S3: each ends `service-state (paused); service not changed`, with no restart call. A test on `COMPLETED` with `instances` `1` still restarts |
| C6 | The rollout poll reads waiting and paused as "not yet" | A test whose polls answer S2, then `IN_PROGRESS`, then `COMPLETED`, and passes. A test that answers S2 on every poll and ends `rollout (timeout)`. A test where `COMPLETED` comes with `instances` `0` and is not taken as success |
| C7 | The restart poll reads waiting as "not yet" | A test whose polls answer S2, then `COMPLETED`, then `/readyz` 200, and passes |
| C8 | Nothing from the body is printed | The new tests put marker strings in `reason` and the other free-text fields, and check no output line holds them, as the existing tests do |
| C9 | The provider notes record what was seen | `docs/NORTHFLANK-AND-B2.md` gets a dated section with section 3's table and the GHCR finding (section 7), with no identifier. Checked by the Review |
| C10 | Nothing else breaks | `npm test` at the root passes, with no test removed |

**Checked in Release, not Delivery:** the `v1.0.1` deploy run passes its step "Deploy to Northflank" from S1. The Release Engineer then adds the running shape it saw to the provider notes, dated.

## 6. The Release of `v1.0.1`

The same runbook, and D-1 to D-4 again, since no Release has yet passed its smoke Proof Walk ([section 1 of the approved spec](../v1-shared-service/spec.md)).

**What the owner does, and does not redo:**

- **Nothing changes** in the Northflank service, job, role and token, the rulesets, or the `production` Environment and its secrets (A4).
- **Pushes the `v1.0.1` tag:** a cloud session cannot.
- **The D-1 steps** of the smoke Proof Walk, as for `v1.0.0`: create the users, enter the smoke token, the phone check and the spend reading.
- **The connection check is not run again.** It runs once, before the first yes (`docs/DEPLOY.md`), and passed for `v1.0.0`; no migration has run since. It also could not run as it is: the job's current image is the pruned one (section 7). The deploy's own migration run, on the `v1.0.1` digest, is the next connection.

## 7. Out of scope

- **The pruned image.** The service and the job still point at the `v1.0.0` Release Candidate's image (`build-5300e66…`), which the push chain's "keep the newest five build images" step pruned from GHCR. That is its own Bug Report, which the Manager sends to the Work Request Pool. It does not block `v1.0.1`: the deploy sets the service to the new tag's digest before it resumes it, and runs the migration on that digest.
- Any change to `release.yml`, the runbook's steps, or the service's code.
- A `deploy` that waits for, or takes over, a rollout already under way at its first read (S2 and the running statuses there behave as today or stop).
- Reading a resume's refusal (such as `nf-external-image-not-found`) more closely than its HTTP status, which already fails the run.
- Seeing a running service before `v1.0.1`: it cannot run without an image (A2).

## 8. Size

Spec Size Re-check: DRAFT-14 keeps its Size Score of **2** (two or three Tasks): the shared reading of the service answer with the first reads (C1 to C5, C8), the two polls (C6, C7), and the provider notes (C9). Urgent Bug Batch: exempt from the Batch Size Cap of 8; the sum is 2.
