# A Codex team lead with engineers uses up a Plus usage window in minutes

- **Status:** proposed
- **Raised by:** manager (Claude Code, watching the Codex pilot), TASK-8, 2026-12-04
- **Carried over:** to [the Machinery Friction Inbox](../machinery-friction-inbox/2026-12-04-codex-plus-allowance-runs-out-in-minutes.md) as a Friction Report.

## Problem

TASK-8 was built by a Codex manager with a team lead, engineers and reviewers, on a ChatGPT Plus account. The session hit its five-hour usage limit four times before the task merged (PR #30):

- The third window lasted about 30 minutes and took 16 points of the weekly allowance.
- The fourth window lasted 12 minutes (the storage-target fix, review round 3, the pull request and the merge) and took another 16 points.
- Each stop left work half done and uncommitted in the task worktree, and waited up to five hours for the reset. One task of this size took more than a day of elapsed time.
- The last stop came after the merge and before the manager's closing report, so the pilot ended without one.

Resuming worked every time: after the reset, one prompt to the manager and a follow-up to `/root/task_8_lead` woke the same team lead with its context, and it finished the interrupted work. [The Codex mechanics](../project/codex.md) still list that as not yet verified.

## Proposal

1. In `docs/company-protocol/codex.md`, move "a team lead resuming after a usage limit" from "Not yet verified" to verified, and say what a window buys on a Plus account, so a manager does not plan a several-slice task on it.
2. Until the owner chooses a larger Codex plan, give Codex work that fits one window: a single agent on a small task or a review, not a team lead with engineers.
3. Have a Codex team lead commit and push its work in progress before each long wait on its agents, so a stop never leaves the only copy uncommitted.

Item 1 changes an agent instruction file, and a plan change is spending: both are the owner's decision.
