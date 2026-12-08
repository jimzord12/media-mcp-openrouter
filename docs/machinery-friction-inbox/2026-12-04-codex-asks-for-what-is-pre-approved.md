# The Codex pilot asked the Manager for actions that are already pre-approved

- **State:** Closed, declined by the Manager (Pit Stop after Milestone 1): no Codex work is planned in this batch; it opens again when the friction is seen again
- **Written by:** Manager (Claude Code, watching the Codex pilot), TASK-8, 2026-12-04
- **Ratings (Pit Stop after Milestone 1):** Impact Minor, Complexity Small, Risk Low. Skips: 0

## What happened

During TASK-8 the Codex session stopped several times on a "Decision needed" question for something [the decision rights](../project/decision-rights.md#pre-approved) already allow without asking:

- Repeated approval prompts for mutation runs in the task's worktree.
- At the start of its last usage window, long before any merge, approval to delete the merged task branch, remove the task's worktree and delete two of the team lead's own draft proposals after the merge. The pull-request flow and the cleanup are both on the pre-approved list.

The cause is not confirmed. Either the Codex agents did not apply the pre-approved list, or Codex's own safety check for destructive commands asks whatever the project's rules say.

## What it cost

Each question blocked the session until someone answered in its pane. With no one watching, the session would have sat idle while its usage window ran. The last question also spent part of a window that lasted 12 minutes.

## What would have prevented it

Find out which of the two causes it is on the next Codex Milestone, by reading what the agent cites when it asks. If the agents skip the list, name the pre-approved list in the Team lead's brief for Codex. If Codex's own check asks regardless, record in [the Codex mechanics](../project/codex.md) which prompts to expect and that the Manager answers them, so that a Codex Milestone is never left unwatched.

Carried over from [`docs/improvements/2026-12-04-codex-asks-for-what-is-pre-approved.md`](../improvements/2026-12-04-codex-asks-for-what-is-pre-approved.md).
