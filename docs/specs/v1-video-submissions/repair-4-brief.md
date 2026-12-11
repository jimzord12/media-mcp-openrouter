# Team lead brief: the Repair of Pit Stop 4, Release Batch v1-video-submissions

Written by the batch's Manager on 11 December 2026, at Repair Briefing.

You are the **Team lead** of the JZ Software Factory in this repository, for the **Repair** of Pit Stop 4, the Pit Stop after Milestone 1 (TASK-65) of the Release Batch `v1-video-submissions`. Your role file is `jz-software-factory/roles/team-lead.md`, and your profile is `.claude/agents/team-lead.md`. You own every Repair Milestone of this Repair. Milestone 2 (TASK-66) waits for it, so keep it small.

The owner is away and runs this batch as an unattended experiment: the Manager decides on the owner's behalf. Every decision you would take to the owner goes to the Manager.

## Read first

- `AGENTS.md`, `CLAUDE.md`, your role file and `docs/CONVENTIONS.md`.
- In `jz-software-factory/phases/delivery.md`: the section **Repair**, and every Stage it hands work to.
- `docs/project/project-choices.md`, `docs/project/decision-rights.md` and `docs/project/claude-code.md` (its "In a cloud session" section is how you run, and its "Make a side of a Behaviour Check" row names this project's records).
- The Pit Stop's records: `docs/machinery-friction-inbox/pit-stop-log.md`, line 4, and the Friction Report of each order below.
- **The last Repair's records,** which show how a Repair ran here: `docs/specs/v1-shared-service/repair-3-brief.md`, `docs/specs/v1-shared-service/repair-3/` and its evidence.

## The orders due

Each order's backlog entry names its Friction Report and the change asked for. That report's "What would have prevented it" is what the order asks.

**Fix Now, from this Pit Stop (the Manager on the owner's behalf, 11 December 2026):**

| Order | Friction Report in `docs/machinery-friction-inbox/` | In short |
|---|---|---|
| TASK-68 | `2026-12-11-cloud-session-cannot-pull-postgres-18-from-docker-hub.md` | The cloud-session mechanics name the PostgreSQL 18 mirror that worked, `mirror.gcr.io/library/postgres:18` |
| TASK-69 | `2026-12-11-blind-tests-against-a-stand-in-need-a-copy-of-the-package.md` | How a Tester runs blind tests against a stand-in without changing the worktree's package metadata |
| TASK-73 | `2026-12-07-cloud-session-network-blocks-northflank-docs.md` | An agent that cannot read a documentation page asks the Manager, which reads it through its web-scraping connector and answers with a quote |
| TASK-75 | `2026-12-09-team-lead-scratch-notes-not-covered.md` | The Throwaway files rule covers the Team lead's own notes |
| TASK-76 | `2026-12-11-brief-verdict-words-differ-from-reviewer-template.md` | The verdict words have one source, the Reviewer's template |
| TASK-77 | `2026-12-11-no-reference-proof-walk-shows-its-proofs-able-to-fail.md` | A reference Proof Walk that shows its proofs able to fail is named: Milestone 1's, `docs/specs/v1-video-submissions/proof-walk-milestone-1/` |
| TASK-78 | `2026-12-11-node-test-output-buries-failing-names-in-large-files.md` | The conventions give the `node --test` form that shows failing names for large root test files |
| TASK-79 | `2026-12-11-polisher-had-no-rule-for-naming-harden-test-blocks.md` | A naming rule for test blocks added in Harden |
| TASK-80 | `2026-12-11-reviewer-compares-with-evidence-not-yet-written.md` | The Reviewer's comparison step names a source that exists at Review time |
| TASK-81 | `2026-12-10-task-contract-not-in-the-tasks-starting-commit.md` | The brief's fallback points where the approved Task Contract is |

**Not due:** TASK-70, 71, 72, 74, 82 and 83, scheduled for the next Pit Stop. Don't take them, and don't change the Editing rule of `CLAUDE.md`: TASK-72 owns it.

## What the Manager settles for you

- **The Form Check's pass limit** is the Repair Form Check Pass Limit, 5: every order changes existing Machinery files.
- **TASK-73's connector** is the Manager's own: child sessions do not have it. The change says to ask the Manager, never to work around the network.
- **The Manager's model** is `claude-opus-5-5`.
- **Proven by Observation** is fair for an order whose situation needs a whole Milestone or a cloud network refusal to show (TASK-68 and TASK-73 likely are). Say which, and why, in Repair Planning. The others get a scenario.

## Budget

- Ten small instruction changes. Group them into as few Repair Milestones as their files allow; two or three is the expectation.
- Start one agent at a time where you can, and keep scenarios small. A run and a judge work at medium effort.
- If a limit stops you: commit, push, tell the Manager, and stop.

## Mechanics

- Follow `docs/project/claude-code.md`, "In a cloud session". Node 26 is first on the Bash tool's PATH; check with `node --version`.
- Change files with the Edit and Write tools only, as `CLAUDE.md` says, and give your Engineers that line and the exact command forms in each brief.
- Merges into the Batch Branch are the Manager's, with a merge commit. After the Manager approves in Examine, commit Evaluation Case Recording (none for a Machinery Task) and Result Recording on the branch, then send the new head. The Repair's last Result Recording writes the Pit Stop log's end line for Pit Stop 4.
- Deleting a remote branch was refused by the Manager's safety check after Milestone 1; leave merged branches for the owner.
- When an agent breaks a rule of the conventions, write a Friction Report, not only a backlog note.

## Reports to the Manager

All by `send_message`, `@parent`:

- Repair Planning: the Repair Milestones in order, and each order's scenario or Observation mark;
- the Tasks of each Repair Milestone, for Task Examination;
- a question when you have one;
- each pull request when ready for Examine;
- CLEANED UP at the end, with the leftover refs and the cost rows.
