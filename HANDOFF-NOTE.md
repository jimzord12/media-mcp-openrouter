# Handoff Note: Team lead of the Repair of the second Pit Stop, batch v1-shared-service

Written by the outgoing Team lead on 10 December 2026, at the start of Repair Milestone 3. Its context ran low after Milestones 1 and 2. Delete this file in your first commit after taking over.

## Where the Repair stands

- **Milestone 1 (TASK-50) is merged** (PR #84). Orders TASK-45, TASK-46 and TASK-38 are done. See `docs/specs/v1-shared-service/repair-2/evidence-milestone-1.md`.
- **Milestone 2 (TASK-51) is merged** (PR #87). It is the code for TASK-37 and TASK-27, which stay open until Milestone 4. See `evidence-milestone-2.md`.
- **Milestone 3 (TASK-52) has started:** this branch, `task-52-deploy-yes-in-advance`, cut from `71c00e2`. That commit is its Behaviour Check's old side. Its backlog entry is created; nothing else is done yet.
- **Still to come:** Milestones 4 to 6, as `docs/specs/v1-shared-service/repair-2/plan.md` gives them. The plan's scenarios are in `repair-2/scenarios/`.

## The exact next action

Research for Milestone 3 (order TASK-35, scenario `repair-2/scenarios/TASK-35.md`):
1. Read the order's Friction Report, `docs/machinery-friction-inbox/2026-12-07-factory-release-keeps-every-deploy-for-the-owner.md`. It lists the files the change touches and the review findings that belong in it.
2. Read, without merging, the earlier attempt on the branch `lists/manager-deploys` (`git fetch origin lists/manager-deploys`).
3. Cut the Tasks, then send them to the Manager with `send_message` to "@parent" for Task Examination.

The old side's runs may start once the side is made.

## Open questions

- None with the Manager.
- The owner's ruleset for the guard waits for Release; the Manager holds it.

## Work in flight

None. Everything is committed and pushed.

## What a new session needs that the files do not say

- **Node 26.** This session's Bash shell found Node 22 first, because the new setup script (TASK-46) acts only in a fresh session. Check `node --version` in a plain Bash call. If it prints v22, start each command that needs Node 26 or `backlog` with `export PATH="/opt/nvm/versions/node/v26.15.0/bin:$PATH"`. If it prints v26, TASK-46's fix is observed: tell the Manager, for the next Pit Stop.
- **Integration tests.** Start Docker by hand: `nohup dockerd > <log> 2>&1 &`. Then start PostgreSQL 18 with `docker run -d --name <name> -e POSTGRES_USER=media -e POSTGRES_PASSWORD=media-local-dev -e POSTGRES_DB=media -p 54329:5432 postgres:18`, and use `TEST_DATABASE_URL=postgres://media:media-local-dev@127.0.0.1:54329/media`. `docker compose up -d postgres` fails without the app's secrets (Friction Report of 2026-12-09).
- **How a Behaviour Check side was made in this Repair:**
  - Copy the commit with no Git metadata: `git archive <commit> | tar -x -C <dir>`.
  - Remove the batch's records from the copy: every file in `docs/machinery-friction-inbox/` but `README.md`; everything in `docs/specs/v1-shared-service/` but `spec.md` and `milestone-map.md`; `backlog/tasks/*`; every file in `docs/evaluation-cases/` but `README.md`.
  - Run each run as a `general-purpose` agent, model opus, at its role's profile effort.
  - Give each judge only what the run did and the behaviour expected. Model opus, effort medium, no tools.
- **What the outgoing Team lead's session still holds,** for the Manager's cleanup:
  - local branches `task-50-tools-as-installed` and `task-51-repository-checks` (both merged);
  - a PostgreSQL container `tl50-pg` and a hand-started `dockerd`.
