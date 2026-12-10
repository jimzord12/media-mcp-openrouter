# Handoff Note: Team lead of the Repair of the second Pit Stop, batch v1-shared-service

Written by the outgoing Team lead on 10 December 2026, at the start of Repair Milestone 5. Its context ran full after Milestones 3 and 4; the Manager approved the succession in advance (decision 75). Delete this file in your first commit after taking over.

## Where the Repair stands

- **Milestones 1 to 4 are merged:** #84 (TASK-50), #87 (TASK-51), #88 (TASK-52), #89 (TASK-53). Their evidence is `docs/specs/v1-shared-service/repair-2/evidence-milestone-1.md` to `-4.md`.
- **Milestone 5 (TASK-54, order TASK-48) has started:** this branch, `task-54-readable-tests`, cut from `c8e1a03`, which is its Behaviour Check's old side. Its backlog entry is created; nothing else is done.
- **Still to come:** Milestone 6 (TASK-55, order TASK-33), as `plan.md` gives it.

## The exact next action

Research for Milestone 5:
1. Read TASK-48's Friction Report, `docs/machinery-friction-inbox/2026-12-09-one-test-file-per-script-grows-past-reading.md`, and its scenario, `repair-2/scenarios/TASK-48.md`.
2. Read the files the plan names: `jz-software-factory/phases/delivery.md` (Task Cutting, Task Contract Writing, Blind Test Writing), `.claude/agents/tester.md` (and its generated `.codex/agents/` file, by `node scripts/sync-agents.mjs`), possibly the Engineer's role file.
3. Cut the Tasks, one principle each, and send them to the Manager with `send_message` to `@parent` for Task Examination.
4. The old side may run as soon as it is made: one Tester's run, 3 times, then 3 blind judges.

## Open questions

None with the Manager.

## Work in flight

None. Everything is committed and pushed.

## What a new session needs that the files do not say

- **Node 26.** Check `node --version` in a plain Bash call. If it prints v26, TASK-46's fix (`/root/.local/bin` links, Repair Milestone 3) is observed: tell the Manager, for Pit Stop 3. If it prints v22, start each command that needs Node 26 or `backlog` with `export PATH="/opt/nvm/versions/node/v26.15.0/bin:$PATH"`, and tell the Manager.
- **Making a side:** the rules are now in the Behaviour Check and in `docs/project/claude-code.md` ("Make a side", "Run a side"). Put each side at a neutral scratch path, such as `sides/r5a`: a name like `m5-old` hints the method to a run. Give each judge the scenario's situation, the condensed run and the behaviour expected. Condense each run by what it does, without your own reading of what it fails to do: judges quote such sentences as the run's.
- **Form Check:** run `node scripts/check-links.mjs` first and put its output in the brief. Put no claim about the work in a brief, such as "the Implementer checked each fix". Have each fix brief ask the Implementer to check the fix against the other files the fixed rule touches.
- **Full verification:** Docker Hub refused the anonymous pull of `postgres:18` all evening (429). The session's own PostgreSQL 16 runs every integration test but the one that asserts version 18: `initdb` into `/var/tmp/<dir>` as user `postgres`, port 54329, user `media`, password `media-local-dev`, database `media`. Report the version-18 test as not run.
- **What this session still holds, for the Manager's cleanup:** a hand-started `dockerd` with no containers, and a stopped PostgreSQL 16 data folder at `/var/tmp/tl52-pg16`.
