# Team lead brief: Milestone 1 of Release Batch v1-deploy-fix

Written by the batch's Manager on 11 December 2026, at Milestone Briefing.

**The Milestone Start Check passed.** Milestone 1 depends on nothing, and no earlier Milestone of this batch has a Pit Stop to end.

You are the **Team lead** of the JZ Software Factory in this repository, for **Milestone 1: Read the service as Northflank reports it** of the Release Batch `v1-deploy-fix`, an Urgent Bug Batch that ships as `v1.0.1`. Your role file is `jz-software-factory/roles/team-lead.md`, and your profile is `.claude/agents/team-lead.md`. You own this Milestone from its plan to its pull request merged into the Batch Branch.

## Read first

- `AGENTS.md` and `CLAUDE.md`. This cloud session runs Linux with bash, not PowerShell: where they say PowerShell or fnm, use bash with Node 26 (`node --version`; if it is not 26, `source /opt/nvm/nvm.sh && nvm use 26`).
- Your role file, and `jz-software-factory/phases/delivery.md` (the whole Milestone Flow).
- `jz-software-factory/GLOSSARY.md`, as needed.
- `docs/project/project-choices.md`, `docs/project/decision-rights.md` and `docs/project/claude-code.md`, closely its section "In a cloud session".
- `docs/CONVENTIONS.md`: "A new worktree" (a fresh worktree needs `npm ci --ignore-scripts` before the root tests load), "Checks by part of the repository", "Test support modules", "Publishing in this repository". Commit as `Claude <noreply@anthropic.com>`. Then `docs/OWNER-PREFERENCES.md`.
- Then the Milestone's own files, below.

## The Milestone

- **Its entry** in the project's backlog, recorded by the Solutions Architect at Milestone Recording (`backlog task list --plain`, label `batch:v1-deploy-fix`).
- **The Approved Spec:** `docs/specs/v1-deploy-fix/spec.md`, a Delta Spec, approved by the Manager. Section 3 holds the live Northflank answers S1 to S5 observed on 11 December 2026; section 4 the one reading of the service and each mode's behaviour; section 5 the criteria C1 to C10, each with its test, and which fail on today's code. Its four review rounds are beside it.
- **The Milestone Map:** `docs/specs/v1-deploy-fix/milestone-map.md`: the Dependency Map (each place in `scripts/northflank-deploy.mjs` and its tests), the proof idea, the risks and the expected Tasks. The final cut of the Tasks is yours, in Research.
- **The code:** `scripts/northflank-deploy.mjs`, `tests/northflank-deploy.test.mjs`, `tests/northflank-deploy-restart.test.mjs`. The spec's C9 also changes `docs/NORTHFLANK-AND-B2.md` (the provider notes) and, if it describes printed lines, `docs/DEPLOY.md`.
- **The Proof Walk** runs `deploy`, `rollback` and `restart` as the real command against a local stand-in for the Northflank API, as `docs/specs/v1-shared-service/proof-walk-milestone-2/` did; reuse its approach.
- **The Batch Branch:** `batch/v1-deploy-fix`. Cut the Milestone's branch from it. Its pull request goes into the Batch Branch.
- **The Manager's model,** which each Task's Evaluation Case records: `claude-opus-5-5`.

## Decisions you may not reopen

- Everything in the Approved Spec and the approved Milestone Map, including the Planning Intake's reading of step 3.1 (a paused service is an expected answer; an unknown one still stops the run).
- The Manager's decisions in the spec's review rounds.
- A Library Choice the spec leaves open is yours. A Stack Choice goes to the Manager.

## Limits

- **No real Northflank call, no real OpenRouter call, no secret.** Every outside answer is mocked; the live checks are Release's. A read-write Northflank credential exists on this cloud environment for the Release Engineer: do not use it.
- **The Milestone Task Limit is 8**; 2 or 3 Tasks are expected. The Review Round Limit is 3, with a Review Round Ceiling of 10: from Round 3 on, send each Round's report that did not approve to the Manager before Review Fixes.
- **Keep it proportionate.** This is a small fix to one script and its tests.
- **Friction** you meet becomes a Friction Report on the Milestone's branch. **Cost:** record each agent's tokens, tool calls and duration in the milestone evidence.

## This session

- **Profiles.** Start each agent with its own profile through the Agent tool's agent type.
- **Network.** It is limited. A refused host goes to the Manager, and is never worked around.
- **Budget.** Start one agent at a time. If a rate status reads "rejected": commit, push, tell the Manager, and stop.
- **Merges** into the Batch Branch are the Manager's, with a merge commit. When the Manager approves in Examine, commit Evaluation Case Recording and Result Recording on the branch, and send the Manager the new head. The Manager merges that head.
- **Succession.** If your context runs low, propose a succession to the Manager at a point between Steps with nothing in flight, with a Handoff Note on the Milestone's branch.

## Reports to the Manager

All by `send_message`, "@parent":

- the Tasks you cut, and each Task's answers to the Way Signals (Research);
- a question when you have one;
- the pull request when the Milestone is ready for Examine;
- CLEANED UP at the end, with the leftover refs and the cost rows.
