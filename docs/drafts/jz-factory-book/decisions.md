# Decisions

One row per decision. Chapters cite these numbers. The conversation behind each is in the [design record](../machinery-and-harness-design-2026-12-08.md).

| # | Date | Decision | Options weighed | Chosen | Chapter |
|---|---|---|---|---|---|
| D1 | 8 Dec 2026 | Do we build a Factory Harness that wraps the agents? | Observer; conductor; observer first | No harness of our own. Herdr plus Claude Code or Codex is the harness | [2](02-constraints.md) |
| D2 | 8 Dec 2026 | Who drives the flow? | An agent; Factory HQ | An agent (the Manager) now; HQ later | [3](03-components.md) |
| D3 | 8 Dec 2026 | Where does the durable state live? | SQLite on the machine; event log in Git; Turso as the truth; Git as the truth with a libSQL cache and optional sync | Git as the truth, libSQL cache, optional cloud sync; private product repositories first | [5](05-state-and-durability.md) |
| D4 | 8 Dec 2026 | How do factory units map to Herdr? | Workspace per Release Batch, Tab per Milestone; Workspace per product, Tab per Release Batch | Workspace per Release Batch, Tab per Milestone, Pane per agent (Engineers too) | [4](04-running-agents.md) |
| D5 | 8 Dec 2026 | Is `jzf step finish` the only way to commit on a factory branch? | Yes, Git hooks refuse others; no, a check reports drift | Yes | [6](06-reporting-and-enforcement.md) |

Also settled, without a numbered decision: the tick is a Step (one commit and push each); engines are set per Phase and Stage with an optional role override, not per Step; the Manager is started with a Release Batch.
