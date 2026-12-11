# A Behaviour Check run sees more than its side's instructions

- **State:** Closed, fixed by Repair Milestone 4 of the second Pit Stop (TASK-53, PR #89): its Behaviour Check proved the change
- **Written by:** Team lead, Repair of the first Pit Stop of batch v1-shared-service (TASK-42), 2026-12-08
- **Ratings (Pit Stop after Milestone 2):** Impact Major, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 2):** card 3 of 5; the Manager recommends Fix Now

## What happened

[The Behaviour Check](../../jz-software-factory/phases/delivery.md#behaviour-check) gives a run "the instructions of one side, and nothing else", but nothing says how a side is made, and three things reached the runs that were not the side's instructions:

- **The side as a Git worktree.** The first old side was `git worktree add --detach` of the Repair Milestone's starting commit. A run read `git status` there and saw the order entries deleted and the name of the Repair Milestone's branch.
- **Earlier Milestones' records.** A run of TASK-29's scenario took its answer from a Milestone 1 Task entry in the backlog that recorded the very failure the order fixes, so the old side could not show the failure. The run was discarded and the side was made again without those records.
- **The session's own `CLAUDE.md` and `AGENTS.md`.** A sub-agent started with the Agent tool gets the instruction files of the session's checkout loaded, whichever side's copy its brief points it at. For an order that changes those files, a run of the old side after the change, or of the new side before it, reads the wrong side.

The Team lead's way round: each side is a plain copy of its commit (`git archive`) with no `.git`, with the Friction Reports, the batch's briefs, notes and decisions, the order entries, earlier Milestones' records and the Repair's own folder removed; and every old-side run of an order that changes `CLAUDE.md` or `AGENTS.md` runs before the session checkout's copy changes.

## What it cost

Two runs of TASK-29 discarded and the scenario rewritten, and two runs of TASK-34 made on a side that showed the branch name.

## What would have prevented it

The Behaviour Check, or the mechanics file, saying how a side is made: a copy of the commit without Git metadata, without the records that describe the orders, their fixes or the failure, and, in Claude Code, with the old-side runs of an order that changes the session's instruction files run before those files change in the session's checkout.
