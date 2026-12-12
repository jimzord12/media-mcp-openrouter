# Team lead brief: Milestone 2 of Release Batch v1-video-submissions

Written by the batch's Manager on 12 December 2026, at Milestone Briefing.

**The Milestone Start Check passed.** Milestone 2 depends on Milestone 1 (TASK-65, merged as `cb020c6`, for V22's grants), and the Pit Stop that followed Milestone 1 has ended: its Repair's last Milestone, TASK-86, was merged in PR #115.

You are the **Team lead** of the JZ Software Factory in this repository, for **Milestone 2: Fake text video jobs, admitted safely** of the Release Batch `v1-video-submissions`. Your role file is `jz-software-factory/roles/team-lead.md`, and your profile is `.claude/agents/team-lead.md`: read and follow both. You own this Milestone from its plan to its pull request merged into the Batch Branch.

This batch runs as the owner's experiment: the Manager decides on the owner's behalf (`docs/specs/v1-video-submissions/manager-decisions.md`). Nothing changes for you, except that every question that would go to the owner comes to the Manager, as always.

## Read first

- `AGENTS.md` and `CLAUDE.md`. This cloud session runs Linux with bash, not PowerShell. Check `node --version` prints v26 before the first command that needs Node, as `docs/project/claude-code.md` says.
- Your role file, and `jz-software-factory/phases/delivery.md` (the whole Milestone Flow).
- `jz-software-factory/GLOSSARY.md`, as needed.
- `docs/project/project-choices.md`, `docs/project/decision-rights.md` and `docs/project/claude-code.md`, closely its section "In a cloud session". The Repair of Pit Stop 4 changed it and `docs/CONVENTIONS.md` today: read them as they are now.
- `docs/CONVENTIONS.md`: "A new worktree", "Throwaway files", "Checks by part of the repository", "Commands that are easy to get wrong", "Test support modules", "Publishing in this repository". Commit as `Claude <noreply@anthropic.com>`. Then `docs/OWNER-PREFERENCES.md`.
- Milestone 1's records, as a worked example of this batch: `milestone-1-brief.md`, `milestone-1-notes.md`, `milestone-1-evidence.md` and `proof-walk-milestone-1/`, all beside this brief.
- Then the Milestone's own files, below.

## The Milestone

- **Its entry** in the project's backlog: **TASK-66**, recorded by the Solutions Architect at Milestone Recording (`backlog task view 66 --plain`). Name the Milestone's branch `task-66-<short name>`.
- **The Approved Spec:** `docs/specs/v1-video-submissions/spec.md`, approved by the Manager on the owner's behalf (decision 18). This Milestone delivers what the Milestone Map's row 2 names: section 4.2 for text requests (settings, the job, its states, the fingerprint, steps 1 to 4, 6, 7 and 9, the key-revision lock, the fixture completer, the fake `submitVideo` and the real client's placeholder, code health) and section 4.3's `generate_video` for text requests (its replies, the price confirmation, and `generate_video` in check 5's tool list). Its criteria: V2, V3, V5 to V14, V16 and V22. Its three review rounds are beside it.
- **The Milestone Map:** `docs/specs/v1-video-submissions/milestone-map.md`: row 2's proof idea and risks, the expected Tasks (about 6), and the shared files. The map's review asks this Milestone's tests to cover the text cases of V1 and V4 too, and a request while the provider is `openrouter` refused before any reservation (decision 19, MR1-2). The final cut of the Tasks is yours, in Research.
- **The Batch Branch:** `batch/v1-video-submissions`. Cut the Milestone's branch from it. Its pull request goes into the Batch Branch.
- **The Manager's model,** which each Task's Evaluation Case records: `claude-opus-5-5`.

## Decisions you may not reopen

- Everything in the Approved Spec and the approved Milestone Map, and the Manager's decisions in their review rounds: among them the fixture completer's 5 seconds, the audio warning, no production default model (decisions 6 to 8), and the 60-second `reserved` rule (decision 15, R1-6).
- A Library Choice the spec leaves open is yours. A Stack Choice goes to the Manager.

## Limits

- **No real OpenRouter call, no real Northflank call, no secret, no production database.** This Milestone is the fake provider and the real client's placeholder only; the one real call is Milestone 3's (decision 11). Every outside answer is mocked or a local stand-in.
- **PostgreSQL 18:** start the Docker daemon by hand and the database as `docs/project/claude-code.md` ("In a cloud session") says, with its mirror when Docker Hub refuses, and record what it says.
- **A documentation page** the session cannot read is read as `docs/project/claude-code.md` says: a `web-fetch` agent first, then your web-scraping connector if your session lists it; your agents ask you.
- **Smoke runs and image builds** are not possible in a cloud session; the Proof Walk runs the service locally in fake mode, as Milestone 1's walk did its scripts.
- **The Milestone Task Limit is 8**; about 6 Tasks are expected. The Review Round Limit is 3: from Round 3 on, send each Round's report that did not approve to the Manager before Review Fixes.
- **Concurrency is the risk:** V2 and V11 run once with their locks removed and fail, recorded in the evidence, as the map says.
- **Friction** you meet becomes a Friction Report on the Milestone's branch. Five Friction Reports are Watching after Pit Stop 4 (Throwaway files for the Team lead, tests against a stand-in, the `node --test` form, test names, a brief handing over the Task Contract): when this Milestone meets one of those frictions again, write it as a new Friction Report that names the Watching one. **Cost:** record each agent's tokens, tool calls and duration in the milestone evidence.

## This session

- **Profiles.** Start each agent with its own profile through the Agent tool's agent type.
- **Network.** It is limited. A refused host goes to the Manager, and is never worked around.
- **Budget.** Start one agent at a time. If a usage limit stops you: commit, push, tell the Manager if you can, and stop; the Manager sends "continue" once it has reset.
- **Merges** into the Batch Branch are the Manager's, with a merge commit. When the Manager approves in Examine, commit Evaluation Case Recording and Result Recording on the branch, and send the Manager the new head. The Manager merges that head. Remote branches are left for the owner: deleting one is outside this batch's package.
- **Succession.** If your context runs low, propose a succession to the Manager at a point between Steps with nothing in flight, with a Handoff Note on the Milestone's branch.

## Reports to the Manager

All by `send_message`, `session_id: "@parent"`:

- the Tasks you cut, and each Task's answers to the Way Signals (Research);
- a question when you have one;
- the pull request when the Milestone is ready for Examine;
- CLEANED UP at the end, with the leftover refs and the cost rows.
