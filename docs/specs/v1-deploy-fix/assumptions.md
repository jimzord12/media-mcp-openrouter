# Assumptions Check: Release Batch v1-deploy-fix

Written by the Solutions Architect on 11 December 2026, from [the Planning Intake](planning-intake.md) and DRAFT-14. The owner corrects or confirms each line before the Delta Spec is written.

Not listed, because they are decisions already: the approved spec's sections 1 (D-1 to D-4), 4.1 and 4.2, and the Planning Intake's reading of step 3.1 (the paused, never-rolled-out service is an expected answer; an unknown state still stops the run).

| # | Assumption | What follows from it |
|---|---|---|
| A1 | A paused service that was never rolled out is recognised by the shape seen live on 11 December 2026, and only by it: `data.status` an object with no `deployment` in it, `data.deployment.instances` equal to `0`, and the image path a string. | `deploy` and `rollback` accept it as "not rolled out" and go on. Any other missing or unknown field still stops the run before anything changes. |
| A2 | What a running service, and a service paused after it ran, report is not probed before `v1.0.1`: the read-only token cannot list the project, and probing a running state would need a write. | The rollout and restart polls read an absent deployment status as "not yet", within the existing limits (10 minutes for the rollout, 5 for the restart). The `v1.0.1` deploy is the first live sight of a running service; the provider notes record what it shows. |
| A3 | `restart` refuses a paused service (`instances` `0`) with its own reason, `paused`, before any call that changes it. | A restart of the service as the runbook leaves it fails at once with a clear line, not `body`. |
| A4 | The owner redoes nothing in Northflank or GitHub settings: the service stays as it is (paused, on the `v1.0.0` Release Candidate's image), and the job, role, token, rulesets, `production` Environment and its secrets stay. | For `v1.0.1` the owner only: runs the connection check once more (it must still show `0 applied`), pushes the `v1.0.1` tag (a cloud session cannot), and does the D-1 steps of the smoke Proof Walk, as for `v1.0.0`. |
| A5 | The fix touches only `scripts/northflank-deploy.mjs`, its tests, and `docs/NORTHFLANK-AND-B2.md` (plus a line in `docs/DEPLOY.md` if the deploy's printed lines are described there). No workflow, no service code. | One Milestone, two or three Tasks. |

## The owner's answers

Given on 11 December 2026, through the Manager:

- **A4: confirmed by the owner.** Nothing changes in Northflank or GitHub settings.
- **A1, A3 and A5: confirmed by the Manager,** to which the owner left them as technical points.
- **A2: corrected by the owner.** The unknown states are to be seen, not assumed. The owner resumes the service by hand for a few minutes and pauses it again, while the Release Engineer reads it with the read-only token. The Delta Spec is written against the running and paused-after-running shapes that this shows. The polls' "absent status is not yet" rule stays for the moment just after a resume, unless those shapes show otherwise.

A read-only GET of the service on 11 December 2026, before the owner's resume, again showed the paused, never-rolled-out shape of A1: `status` `{}`, `deployment.instances` `0`, the image path a string, and no field naming the paused state.
