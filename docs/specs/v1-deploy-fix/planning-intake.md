# Planning Intake: Release Batch v1-deploy-fix

Run by the Product Analyst on 11 December 2026. The same facts are recorded in DRAFT-14's own notes, as [Planning Intake](../../../jz-software-factory/phases/planning.md#planning-intake) says. This file is the Handover to the Solutions Architect: on a Bug Report's path it is the Classified Planning Requests.

## Request Classification

The batch holds one Work Request. The owner picked it on 11 December 2026 and asked that it ship as `v1.0.1`.

| Field | Value |
|---|---|
| Work Request | DRAFT-14, "Deploy of v1.0.0 fails on the first read of a paused Northflank service" |
| Planning Input Kind | **Bug Report** |
| Request Source | **Release**: the failed Release of `v1.0.0`, Release Batch `v1-shared-service`, rolled back by `mode: pause` on 11 December 2026 |
| Duplicates | None, in the batch or in the Work Request Pool |
| Size Score | **2** |
| Owner-approved Spec | [`docs/specs/v1-shared-service/spec.md`](../v1-shared-service/spec.md), approved by the owner on 7 December 2026. No later Owner-approved Spec changes the sections below |

**Why a Bug Report.** The approved spec already asks for the behaviour: the runbook has the owner create the service `media-mcp` paused at once, and `mode: deploy` then reads it, runs the migration, points it at the new image and resumes it. The script refuses that very service. Nothing new is asked; the software does not do what the spec says.

**What it carries out**, in the spec:

| Section | What it decides that the fix must meet |
|---|---|
| 4.1, `mode: deploy`, step 3.1 | Read calls first; an unexpected answer stops the run before anything changes |
| 4.1, `mode: deploy`, step 3.5 | Point the service at the new digest, resume it, poll until the deployment is `COMPLETED` |
| 4.1, `mode: rollback` | The same read calls and step 3.5 |
| 4.1, `mode: restart` | Poll until the deployment is `COMPLETED` and `/readyz` answers ready |
| 4.2, the setup runbook | The service is created paused at once, before the first deploy |
| 1, D-1 to D-4 | Hold until a Release passes its full smoke Proof Walk, so `v1.0.1` follows the first-Release path again |

**One reading to keep, not an open point.** Step 3.1 says "a missing field or an unexpected status stops the run". Northflank's API reference marks `status.deployment` optional, and the confirmed live answer for the paused, never-rolled-out service has `status` as `{}`. That answer is the state the spec's own runbook creates, so it is expected, not unexpected: accepting it carries out the spec. The Delta Spec should say so in those terms and keep the rule that an unknown state still stops the run. If it instead rewrites the step 3.1 rule itself, that is a change to a decision of an Approved Spec, which [the decision rights](../../project/decision-rights.md#the-owners-list) give to the owner.

**Size Score 2: two or three Tasks.** The evidence in DRAFT-14 already confirms the root cause, so no investigation is counted. The work is in one script, `scripts/northflank-deploy.mjs`, but it is two behaviours, each tested on its own:

1. The service read (`serviceState()`, used by `readService()` and `readState()`) accepts a paused, never-rolled-out service, in `mode: deploy`, `mode: rollback` and `mode: restart`, and still refuses an unknown state.
2. The rollout and restart polls read an absent deployment status, just after a resume, as "not yet", not as a failure.

Each comes with a test on a mocked answer of the live paused shape that fails on today's code.

## Is it an Urgent Bug Batch? Yes

An Urgent Bug Batch holds one urgent Bug Report and nothing else, so the fix waits for no other work. This one is urgent:

- **Impact: Blocker** (the Impact scale in [Delivery](../../../jz-software-factory/phases/delivery.md)). Every Release deploys through this script, and no version can go live until it accepts the service as the runbook leaves it. There is no way around it short of changing the code.
- **No user is affected**, since nothing is live. That lowers the cost of the bug for people, not its urgency: the whole Work Request Pool waits behind it, because no other batch can release.
- **It already travels alone**, as the owner asked for `v1.0.1`.

## Batch Size Check

**Exempt**, as an Urgent Bug Batch. The sum is recorded anyway: **2, against a Batch Size Cap of 8.** No Work Request has the Split Size Score. Nothing joins: an urgent fix travels alone, so the owner need not be asked about the 6 free points.

## Planning Path Selection

The only kind is Bug Report, so the batch takes the **Bug Report** path:

- The Intent Interview and Option Shaping do not run. The fix options are a technical choice, made in Delivery.
- Spec Writing ends in a **Delta Spec**: the expected behaviour (above, from spec 4.1 and 4.2) against the actual (DRAFT-14's evidence and confirmed root cause).
- **The Manager** is Spec Approval's approver.

Next: the Solutions Architect takes Spec Writing.
