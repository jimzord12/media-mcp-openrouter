# A Codex Team lead with its agents uses up a Plus usage window in minutes

- **State:** Closed, declined by the Manager (Pit Stop after Milestone 1): no Codex work is planned in this batch; it opens again when the friction is seen again
- **Written by:** Manager (Claude Code, watching the Codex pilot), TASK-8, 2026-12-04
- **Ratings (Pit Stop after Milestone 1):** Impact Major, Complexity Small, Risk Low. Skips: 0

## What happened

TASK-8 was built by a Codex manager with a team lead, engineers and reviewers, on a ChatGPT Plus plan. The session hit its five-hour usage limit four times before the task merged (PR #30):

- The third window lasted about 30 minutes and took 16 points of the weekly allowance.
- The fourth window lasted 12 minutes (the storage-target fix, review round 3, the pull request and the merge) and took another 16 points.

Resuming worked every time: after the reset, one prompt to the manager and a follow-up to the team lead's path woke the same team lead with its context, and it finished the interrupted work. [The Codex mechanics](../project/codex.md#not-yet-verified) still list that as not yet verified.

## What it cost

- Each stop left work half done and uncommitted in the task's worktree, and waited up to five hours for the reset. One task of this size took more than a day of elapsed time.
- The last stop came after the merge and before the manager's closing report, so the pilot ended without one.

## What would have prevented it

1. In [the Codex mechanics](../project/codex.md#not-yet-verified), move "a Team lead resuming after a usage limit" from "Not yet verified" to verified, and say what a window buys on a Plus plan, so that a Manager does not plan a Milestone of several Tasks on it.
2. Until the owner chooses a larger Codex plan, give Codex work that fits one window: a single agent on a small Task or a review, not a Team lead with its agents.
3. Have a Codex Team lead commit and push its work in progress before each long wait on its agents, so that a stop never leaves the only copy uncommitted.

Item 1 changes the Machinery, and a plan change is spending: both are the owner's decision.

Carried over from [`docs/improvements/2026-12-04-codex-plus-allowance-runs-out-in-minutes.md`](../improvements/2026-12-04-codex-plus-allowance-runs-out-in-minutes.md).
