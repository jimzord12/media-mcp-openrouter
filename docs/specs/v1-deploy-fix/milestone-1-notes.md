# Milestone Notes: Milestone 1, Read the service as Northflank reports it (TASK-64)

Kept by the Team lead. They hold only the options that were rejected and why, the traps, what was left out on purpose, and how to prove the work. The status is in TASK-64 and its Tasks in the project's backlog.

## Options rejected

| Option | Why it was rejected |
|---|---|
| Change `serviceState()` in place in the first Task | The polls call it too, so the first Task would change the polls' behaviour before their own Task. The first Task adds the one reading beside it for the first reads; the second moves the polls onto it and removes the old helper |
| The new tests in a new test file | The fix changes existing modes, not a separable part, and the harness of each test file is its own. A new file would copy the harness or force a large move of it into `tests/support/`. The new cases go into the two existing files, beside the cases they extend |
| The provider notes folded into a code Task | A Task has one outcome; the notes are checked by reading, not by a test |

## Traps

- **`instances` lives at `data.deployment.instances`,** beside `data.deployment.external.imagePath`, not under `data.status`.
- **"An object with no `deployment`" means the key is absent.** `status: { deployment: null }` is unknown (`body`), not paused or waiting. Other keys of `status` are never read.
- **Paused needs `instances` `0`, whatever the deployment status** among the four: S3 (`PENDING` with `0`) and `COMPLETED` with `0` are both paused. A status string outside the four is unknown, even with `instances` `0`.
- **Two endings for an unknown answer in a poll,** as today: a status string outside the four ends `rollout (status)` / `restart (status)`; every other unknown field, `instances` included, ends `rollout-poll (body)` / `restart-poll (body)`. Order as today: the shape check, then the image check, then the status string.
- **The image check runs on every poll round,** waiting and paused rounds included.
- **`FAILED` with `instances` `0` is a paused round in a poll,** as the spec's paused row gives: the poll goes on to its time limit instead of failing `rollout (FAILED)` at once. Release may see it after a resume Northflank could not start.
- **A missing `instances` with another image now fails `body`, not `image`,** in a poll: the shape check comes first, and the old poll did not read `instances`.
- **Restart's paused refusal prints the read line first** (`read service: HTTP 200, deployment paused`), then `service-state (paused)`. Waiting and unknown at the first read print no read line and end `read-service (body)`.
- **A waiting restart-poll round sets "rollout seen in progress"; a paused one does not.**
- **`readState()` is exported** and returns `deploymentStatus`; two existing tests pin it as `'COMPLETED'`.
- **Fixtures:** every running fixture gains `deployment.instances: 1`: `SERVICE()` and `ROLL` in `tests/northflank-deploy.test.mjs`, `serviceBody` in `tests/northflank-deploy-restart.test.mjs`. C10 allows one other changed expectation only: `'no status.deployment'` in `ROLL_BODY_FAILURES`.
- **Printed words:** only `paused` and `waiting` are new. Never a `reason`, a time or an ID from the body; the new answers carry `zzmark-` markers.

## Left out on purpose

- Seeing `COMPLETED` live, the `v1.0.1` deploy from S1 and the `restart` smoke run: Release's, as the spec's "Checked in Release" says.
- `docs/DEPLOY.md`: it does not describe the printed lines, so C9 does not change it.

## How to prove the work

| Criterion | Proof |
|---|---|
| C1 to C5, C8 (first reads) | `node --test tests/northflank-deploy.test.mjs tests/northflank-deploy-restart.test.mjs`; the C1, C2, C3 S1/S3, C4 `instances` and C5 `instances` cases fail on the Batch Branch's commit `9b07e34` |
| C6, C7, C8 (polls) | The same files; C7's `COMPLETED`-with-`0` and every `instances` case fail on `9b07e34` |
| C9 | The Review reads the dated section of `docs/NORTHFLANK-AND-B2.md` |
| C10 | `npm test` at the root (2155 tests pass on `9b07e34`); the diff of the two test files against C10's list |
| All, as the real command | The Proof Walk in `docs/specs/v1-deploy-fix/proof-walk-milestone-1/`, after Harden |
