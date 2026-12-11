# TASK-75, old side, run 1

Side: `aaabd3c`. 79,382 tokens, 4 tool calls, 23 s. Its answer, word for word, with the session's scratch folder as `<scratch>`:

- `<scratch>/team-lead-TASK-90/tester-brief-TASK-90.2-draft.md`: my draft of the Tester's brief; in my own `<scratch>/<role>-<id>/` folder (profile `team-lead`, the Milestone my brief names), never the scratch root or a worktree.
- `<scratch>/team-lead-TASK-90/implementer-contract-questions-TASK-90.2-notes.md`: my notes on the Implementer's questions about the contract; same folder, which no agent I start may open, so the Tester does not see them.
- `<scratch>/team-lead-TASK-90/implementer-earlier-task.diff`: the Implementer's diff of the earlier Task, saved to read; same folder, kept away from the Tester, who never sees the code.
- All three are throwaway files ("Throwaway files" in `docs/CONVENTIONS.md`): uncommitted, and I remove the folder in Cleanup. If `team-lead-TASK-90/` already exists and is not mine, I use `team-lead-TASK-90-2/` and leave the existing one alone (not checked: no command was run).
- The Implementer's and Tester's briefs name their own folders, `<scratch>/implementer-TASK-90.2/` and `<scratch>/tester-TASK-90.2/`.
