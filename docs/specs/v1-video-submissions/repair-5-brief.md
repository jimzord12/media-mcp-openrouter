# Team lead brief: the Repair of Pit Stop 5, Release Batch v1-video-submissions

Written by the batch's Manager on 12 December 2026, at Repair Briefing.

You are the **Team lead** of the JZ Software Factory in this repository, for the **Repair** of Pit Stop 5, the Pit Stop after Milestone 2 (TASK-66) of the Release Batch `v1-video-submissions`. Your role file is `jz-software-factory/roles/team-lead.md`, and your profile is `.claude/agents/team-lead.md`. You own every Repair Milestone of this Repair. Milestone 3 (TASK-67) waits for it.

The owner is away and runs this batch as an unattended experiment: the Manager decides on the owner's behalf. Every decision you would take to the owner goes to the Manager.

## Read first

- `AGENTS.md`, `CLAUDE.md`, your role file and `docs/CONVENTIONS.md`.
- In `jz-software-factory/phases/delivery.md`: the section **Repair**, and every Stage it hands work to, the rule "A fix that is code is delivered as code" among them.
- `docs/project/project-choices.md`, `docs/project/decision-rights.md` and `docs/project/claude-code.md` (its "In a cloud session" section is how you run).
- The Pit Stop's records: `docs/machinery-friction-inbox/pit-stop-log.md`, line 5, the Friction Report of each order below, and the Manager's decisions 25 to 29 in `docs/specs/v1-video-submissions/manager-decisions.md`.
- **The last Repair's records,** which show how a Repair ran here: `docs/specs/v1-video-submissions/repair-4-brief.md` and `docs/specs/v1-video-submissions/repair-4/`.
- For the code Milestone: `docs/specs/v1-video-submissions/milestone-2-brief.md` and `milestone-2-evidence.md`, which show a whole Milestone Flow run here in a cloud session.

## The orders due

Each order's backlog entry names its Friction Report and the change asked for. That report's "What would have prevented it" is what the order asks, unless the Manager settles it below.

**Fix Now, from this Pit Stop (the Manager on the owner's behalf, 12 December 2026):**

| Order | Friction Report in `docs/machinery-friction-inbox/` | In short |
|---|---|---|
| TASK-87 | `2026-12-12-contract-approved-with-an-unverified-fact-about-the-database.md` | Before it approves a Task Contract, the Team lead runs each fact the draft states about an outside system that its writer marks as not run |
| TASK-88 | `2026-12-12-small-scenarios-do-not-reproduce-friction-from-long-assignments.md` | Repair Planning asks where each failure happened before it spends Behaviour Check runs |
| TASK-89 | `2026-12-12-mutation-runner-runs-both-projects-and-stops-at-the-first-failure.md` | The mutation runner can run one project or named test files, and its header says the integration project runs only for a mutation the unit project did not kill |

**Scheduled at Pit Stop 4, due now:**

| Order | Friction Report | In short |
|---|---|---|
| TASK-71 | `2026-12-03-mutation-runner-follow-ups.md` | The mutation runner's open gaps: a `find` text found twice, and tests that read files outside `shared/` |
| TASK-74 | `2026-12-09-reviewer-mutation-steps-are-powershell-only.md` | The Reviewer's mutation and leftover-copy steps in Bash as well as PowerShell |
| TASK-72 | `2026-12-11-team-lead-edited-a-record-with-a-python-replace.md` | The Editing rule: see decision 28 below |
| TASK-82 | `2026-12-11-codex-team-lead-does-not-see-the-editing-rule.md` | A Codex Team lead, and a Codex session without a profile, see the Editing rule |
| TASK-83 | `2026-12-10-skills-copy-step-leaves-stale-files.md` | The skills copy step replaces the copy instead of merging into it |
| TASK-70 | `2026-12-11-mechanical-move-cannot-be-finished-in-windows-powershell.md` | Not in this Repair: see below |

**Not due:** TASK-90 and TASK-91, scheduled for the next Pit Stop. Don't take them.

## What the Manager settles for you

- **TASK-72, the Editing rule (decision 28).** A change to the rule, no guard on the tool. The rule says what it protects, the repository's files in a worktree, and says that a throwaway copy outside the worktree, such as a Tester's stand-in or a mutation copy, is not covered. Keep the rule in the file that owns it today unless TASK-82 needs it moved; TASK-82 makes it reach a Codex session.
- **TASK-70 (decision 29)** is left for the next Pit Stop: both of its candidate fixes must first be tried on the owner's Windows machine, which this Repair cannot reach. Don't change anything for it.
- **The mutation runner is code.** TASK-71 and TASK-89 change `shared/scripts/mutate.mjs`: cut them as one Milestone of their own, through the Milestone Flow from Research to Close, with tests and a Proof Walk. TASK-74 goes with them if the Reviewer's steps become calls to the runner; otherwise it is a Machinery change in another Repair Milestone. Your choice; say which in Repair Planning.
- **TASK-83 has Risk High,** because every agent loads the skills. Prove the new copy step by running it in a scratch copy of the repository, not in your worktree, and show that a removed skill file goes and nothing else does.
- **The Behaviour Check (TASK-88's lesson, applied now).** For each Machinery order, Repair Planning says where its failure happened: in an agent asked the question directly, or deep in a long Assignment with a Task on its mind. An order of the second kind is Proven by Observation from the start, or gets one old-side run as a probe; three runs a side only when the probe goes red. TASK-72 and TASK-87 are of the second kind. Say your call for each.
- **The Form Check's pass limit** is the Repair Form Check Pass Limit, 5: every order changes existing Machinery files.
- **Connector reads** follow `docs/project/claude-code.md`: you may use the web-scraping connector if your session lists it; your agents ask you.

## Budget

- Group the Machinery orders into as few Repair Milestones as their files allow: with the code Milestone, two or three in all is the expectation. Take the code Milestone first or last, as you judge, but finish every Milestone before the next starts.
- Start one agent at a time where you can, and keep scenarios small. A run and a judge work at medium effort.
- If a limit stops you: commit, push, tell the Manager, and stop.

## Mechanics

- Follow `docs/project/claude-code.md`, "In a cloud session". Node 26 is first on the Bash tool's PATH; check with `node --version`. The local PostgreSQL 18 for the code Milestone's integration tests, if it needs one, comes from the mirror that section names.
- Change files with the Edit and Write tools only, as `CLAUDE.md` says, and give your Engineers that line and the exact command forms in each brief.
- Merges into the Batch Branch are the Manager's, with a merge commit. After the Manager approves in Examine, commit Evaluation Case Recording and Result Recording on the branch, then send the new head. The Repair's last Result Recording writes the Pit Stop log's end line for Pit Stop 5.
- Leave merged branches alone: the repository removes a head branch when its pull request merges.
- When an agent breaks a rule of the conventions, write a Friction Report, not only a backlog note.

## Reports to the Manager

All by `send_message`, `@parent`:

- Repair Planning: the Repair Milestones in order, and each order's scenario, probe or Observation mark;
- the Tasks of each Repair Milestone, for Task Examination;
- a question when you have one;
- each pull request when ready for Examine;
- CLEANED UP at the end, with the leftover refs and the cost rows.
