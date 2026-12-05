# The three-round limit stops the agent docs review of a new document set too early

- **Status:** done
- **Raised by:** team lead, TASK-16, 2026-12-05
- **Decided by:** owner, 2026-12-05, accepted with a change: the brief picks the limit, 5 or 10 (the owner first chose 5, 10 or 15, then dropped 15 because the review skill stops at round ten). The manager chose 5 as the limit when a brief names none. Carried out in `docs/CONVENTIONS.md`, "Reviewing a change to agent docs", on branch `docs/review-limits-and-shared-briefs`
- **Seen again:** 2026-12-05, team lead, TASK-18. The manager's brief allowed five rounds for eleven new files. The rounds found 7, 5 and 2 Material findings and the fourth approved, with no round trip to the manager. The proposal worked as written.

## Problem

Two rules give the agent docs review different round limits. The review skill (`.agents/skills/agent-docs-review/references/loop.md`) runs up to ten rounds, tells the requester after six, and plans two rounds up front for a new protocol or a rewrite of many files. The conventions (`docs/CONVENTIONS.md`, "Reviewing a change to agent docs") send the open findings up after three rounds, like the task review loop.

TASK-16 added eight new agent-facing files. Each round leads with different lenses, so each found new things: 6 Material findings, then 4, then 1, all fixed as they came. After round three nothing was knowingly open, but no round had approved, so the team lead had to stop and ask the manager for a fourth round. That cost a round trip and nothing else.

## Proposal

Let the manager's brief set the round limit for the agent docs review when a task adds a new document set or rewrites many files, for example "up to five rounds". Three stays the default for an ordinary change.

Alternative considered: count a round only when a finding from an earlier round is still open. It is harder to state and to check.
