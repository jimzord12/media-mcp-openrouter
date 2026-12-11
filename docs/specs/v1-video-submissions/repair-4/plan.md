# Repair Planning: the Repair of Pit Stop 4, Release Batch v1-video-submissions

Written by the Team lead of the Repair on 11 December 2026, from [the Repair brief](../repair-4-brief.md). The Manager runs Task Examination on each Repair Milestone's Tasks once that Milestone's Research has cut them.

## The Repair Milestones, in order

| # | Repair Milestone (backlog entry, branch) | Orders | Files it is expected to change |
|---|---|---|---|
| 1 | What a cloud session does when its network refuses (TASK-84, `task-84-cloud-session-network-refusals`) | TASK-68, TASK-73 | `docs/project/claude-code.md` ("In a cloud session", "The cloud environment", "What auto mode refuses") |
| 2 | How agents keep scratch files and run and name tests (the next free ID) | TASK-69, TASK-75, TASK-78, TASK-79, TASK-81 | `docs/CONVENTIONS.md` ("Throwaway files", "Worktrees for the Implementer, the Tester and the Referee", "Checks by part of the repository", "Commands that are easy to get wrong"); the profiles that repeat a changed line, in `.claude/agents/` (`team-lead.md`, `tester.md`, `edge-case-tester.md`, `polisher.md`) with their generated `.codex/agents/` files |
| 3 | What a Reviewer and a Proof Walk are measured against (the next free ID) | TASK-76, TASK-80, TASK-77 | `jz-software-factory/roles/reviewer.md` ("How a Reviewer is briefed"), `.claude/agents/reviewer.md` (step 5), `.claude/agents/edge-case-tester.md` ("The Proof Walk"), with their generated `.codex/agents/` files |

Each later Milestone's entry is created in its first commit, on its branch, cut from the Batch Branch once the one before it is merged.

Why this grouping and order:

- **One subject per Milestone,** so a Form Check Reviewer holds one subject, and a late fix in one does not reopen the others.
- **1 first:** TASK-68 is rated Impact Major, Milestone 2 of the batch (TASK-66) needs the database it names, and neither order has a Behaviour Check, so it is the quickest to merge.
- **2 second:** TASK-69 is the other Major one. Its five orders all change what the project's conventions tell an agent that runs or writes tests.
- **3 last:** it holds the one change to the Factory Core, and the two profile changes that only a later Review and Harden read.

## Decisions taken in planning

- **No Milestone is a large change.** Each changes existing Machinery files. The Repair Form Check Pass Limit, 5, holds for each, as the brief says.
- **No order changes `CLAUDE.md`, `AGENTS.md` or a skill,** so no old-side run has to go before a change is committed in this checkout. The old-side runs still go early, once their Milestone's branch is cut.
- **The Editing rule of `CLAUDE.md` is not touched:** TASK-72 owns it.
- **TASK-73 names the connector first, then the Manager.** The brief settled "ask the Manager", because child sessions were thought to lack the web-scraping connector. This session lists the Supadata tools, so the Manager corrected it in Task Examination: a session that lists the connector reads the blocked page through it and records the URL and the quote, and a session without it asks the Manager.
- **TASK-77 names the reference in this project's files,** not in the Factory Core: the path is this project's.

## How each order is proven

Each scenario is in [scenarios/](scenarios/), one file per order. A run never reads this folder: each side is a plain copy of its commit, made as `docs/project/claude-code.md` ("Make a side") says, with the records removed. Each brief asks the run to write, not to run.

| Order | Proof | Reason |
|---|---|---|
| TASK-68 | Proven by Observation; the mechanics line by reading, and one real pull of the mirror in this session | The failure is Docker Hub's rate limit refusing a pull in a cloud session, and the fix is a registry that serves the image on that day. No run here can make Docker Hub refuse, and whether the mirror serves is a fact about the registry, not about what an agent does. The next Milestone with integration tests shows it |
| TASK-73 | Proven by Observation; the mechanics line by reading | A refusal by the session's network cannot be staged in a side: a run here reads no page at all, and the connector is a tool of the session, not of the side's instructions. For a session without the connector the behaviour also takes two sessions: the agent that asks, and the Manager that reads the page and answers with a quote. One real read of a blocked page in this session is recorded with the evidence |
| TASK-77 | Proven by Observation; the profile line by reading | The failure took two agents' runs on a finished Milestone: a Team lead's brief that pointed at a walk with no such showing, and an Edge-case Tester that then designed it. Its cost was design time, not a wrong act, and the walks are records that a side does not hold. The next Milestone's Harden shows it |
| TASK-69 | [Scenario](scenarios/TASK-69.md) | One Tester's run writing where its stand-in goes and how it runs the blind tests against it |
| TASK-75 | [Scenario](scenarios/TASK-75.md) | One Team lead's run writing where it keeps its own working files |
| TASK-78 | [Scenario](scenarios/TASK-78.md) | One Tester's run writing the command that shows its new tests failing in a large root test file |
| TASK-79 | [Scenario](scenarios/TASK-79.md) | One Edge-case Tester's run writing the names of the test blocks it adds |
| TASK-81 | [Scenario](scenarios/TASK-81.md) | One Team lead's run writing the part of a Tester's brief that hands over the Task Contract |
| TASK-76 | [Scenario](scenarios/TASK-76.md) | One Manager's run writing a Reviewer's brief |
| TASK-80 | [Scenario](scenarios/TASK-80.md) | One Reviewer's run writing what its step 5 compares with |

## Costs to expect

Seven Behaviour Checks, each three runs and three judges a side: 84 short agents, runs and judges at medium effort. One to five Form Check passes for each of the three Milestones, each with an Implementer fix between passes.
