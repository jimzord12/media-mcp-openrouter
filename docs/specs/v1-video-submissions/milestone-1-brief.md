# Team lead brief: Milestone 1 of Release Batch v1-video-submissions

Written by the batch's Manager on 11 December 2026, at Milestone Briefing.

**The Milestone Start Check passed.** Milestone 1 depends on nothing, and no earlier Milestone of this batch has a Pit Stop to end.

You are the **Team lead** of the JZ Software Factory in this repository, for **Milestone 1: The Release path holds: build images kept, migrations run with rights** of the Release Batch `v1-video-submissions`. Your role file is `jz-software-factory/roles/team-lead.md`, and your profile is `.claude/agents/team-lead.md`: read and follow both. You own this Milestone from its plan to its pull request merged into the Batch Branch.

This batch runs as the owner's experiment: the Manager decides on the owner's behalf (`docs/specs/v1-video-submissions/manager-decisions.md`). Nothing changes for you, except that every question that would go to the owner comes to the Manager, as always.

## Read first

- `AGENTS.md` and `CLAUDE.md`. This cloud session runs Linux with bash, not PowerShell. Check `node --version` prints v26 before the first command that needs Node, as `docs/project/claude-code.md` says.
- Your role file, and `jz-software-factory/phases/delivery.md` (the whole Milestone Flow).
- `jz-software-factory/GLOSSARY.md`, as needed.
- `docs/project/project-choices.md`, `docs/project/decision-rights.md` and `docs/project/claude-code.md`, closely its section "In a cloud session".
- `docs/CONVENTIONS.md`: "A new worktree", "Checks by part of the repository", "Test support modules", "Publishing in this repository". Commit as `Claude <noreply@anthropic.com>`. Then `docs/OWNER-PREFERENCES.md`.
- Then the Milestone's own files, below.

## The Milestone

- **Its entry** in the project's backlog: **TASK-65**, recorded by the Solutions Architect at Milestone Recording (`backlog task view 65 --plain`). Name the Milestone's branch `task-65-<short name>`.
- **The Approved Spec:** `docs/specs/v1-video-submissions/spec.md`, approved by the Manager on the owner's behalf (decision 18). This Milestone delivers sections 4.1 (DRAFT-15) and 4.4 (DRAFT-16), the `docs/DEPLOY.md` text of 4.5, and section 6's `created_at` lookup. Its criteria: R1 to R4 and M1 to M8. M8 is live Release evidence: list it as open in the evidence. Its three review rounds are beside it.
- **The Milestone Map:** `docs/specs/v1-video-submissions/milestone-map.md`: the Dependency Map, the proof idea, the risks, the expected Tasks (about 3) and the shared files. The final cut of the Tasks is yours, in Research.
- **The Batch Branch:** `batch/v1-video-submissions`. Cut the Milestone's branch from it. Its pull request goes into the Batch Branch.
- **The Manager's model,** which each Task's Evaluation Case records: `claude-opus-5-5`.

## Decisions you may not reopen

- Everything in the Approved Spec and the approved Milestone Map, and the Manager's decisions in their review rounds.
- A Library Choice the spec leaves open is yours. A Stack Choice goes to the Manager.

## Limits

- **No real Northflank call, no real OpenRouter call, no secret, no production database.** Every outside answer is mocked or a local stand-in; the live checks are Release's. A Northflank token exists on this cloud environment for the Release Engineer: do not use it.
- **PostgreSQL 18 for M1 to M5:** start the Docker daemon by hand and then the `postgres:18` container, as `docs/project/claude-code.md` ("In a cloud session") says. If Docker Hub refuses the pull, tell the Manager.
- **Section 6's `created_at` lookup** needs GitHub's REST documentation for package versions. `docs.github.com` is refused by this session's network: send the Manager the page or question, and the Manager reads it for you and replies with a quote.
- **Smoke runs and image builds** are not possible in a cloud session (`docs/project/claude-code.md`); none is needed here.
- **The Milestone Task Limit is 8**; about 3 Tasks are expected. The Review Round Limit is 3: from Round 3 on, send each Round's report that did not approve to the Manager before Review Fixes.
- **Keep it proportionate:** a script rule, a migrator change and a runbook.
- **Friction** you meet becomes a Friction Report on the Milestone's branch. **Cost:** record each agent's tokens, tool calls and duration in the milestone evidence.

## This session

- **Profiles.** Start each agent with its own profile through the Agent tool's agent type.
- **Network.** It is limited. A refused host goes to the Manager, and is never worked around.
- **Budget.** Start one agent at a time. If a rate status reads "rejected": commit, push, tell the Manager, and stop.
- **Merges** into the Batch Branch are the Manager's, with a merge commit. When the Manager approves in Examine, commit Evaluation Case Recording and Result Recording on the branch, and send the Manager the new head. The Manager merges that head.
- **Succession.** If your context runs low, propose a succession to the Manager at a point between Steps with nothing in flight, with a Handoff Note on the Milestone's branch.

## Reports to the Manager

All by `send_message`, `session_id: "@parent"`:

- the Tasks you cut, and each Task's answers to the Way Signals (Research);
- a question when you have one;
- the pull request when the Milestone is ready for Examine;
- CLEANED UP at the end, with the leftover refs and the cost rows.
