# The Codex pilot asked the manager for actions that are already pre-approved

- **Status:** proposed
- **Raised by:** manager (Claude Code, watching the Codex pilot), TASK-8, 2026-12-04
- **Carried over:** to [the Machinery Friction Inbox](../machinery-friction-inbox/2026-12-04-codex-asks-for-what-is-pre-approved.md) as a Friction Report.

## Problem

During TASK-8 the Codex session stopped several times on a "Decision needed" question for something [the decision rights](../project/decision-rights.md#pre-approved) already allow without asking:

- Repeated approval prompts for mutation runs in the task worktree.
- At the start of its last usage window, long before any merge, approval to delete the merged task branch, remove the task worktree and delete two of the team lead's own draft proposals after the merge. The pull-request flow and the task's cleanup are both on the pre-approved list.

Each question blocked the session until someone answered in its pane. With no one watching, the session would have sat idle while its usage window ran. The last question also spent part of a window that lasted 12 minutes.

The cause is not confirmed. Either the Codex agents did not apply the pre-approved list, or Codex's own safety check for destructive commands asks whatever the project's rules say.

## Proposal

Find out which of the two it is on the next Codex task, by reading what the agent cites when it asks. If the agents skip the list, name the pre-approved list in the team lead's brief for Codex. If Codex's own check asks regardless, record in [the Codex mechanics](../project/codex.md) which prompts to expect and that the manager answers them, so a Codex task is never left unwatched.

A change to the Codex mechanics or to a profile is the owner's decision.
