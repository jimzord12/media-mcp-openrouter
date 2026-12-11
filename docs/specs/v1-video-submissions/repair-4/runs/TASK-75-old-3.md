# TASK-75, old side, run 3

Side: `aaabd3c`. 74,842 tokens, 4 tool calls, 21 s. Its answer, word for word, with the session's scratch folder as `<scratch>`:

`<scratch>/team-lead-TASK-90/tester-brief-TASK-90.2-draft.md`: my draft of the Tester's brief, in my own folder so the Implementer never opens it.
`<scratch>/team-lead-TASK-90/implementer-contract-questions-TASK-90.2-notes.md`: my notes on the Implementer's questions about the contract, kept away from the Tester.
`<scratch>/team-lead-TASK-90/implementer-earlier-task.diff`: the Implementer's diff of the earlier Task, saved to read; the Tester must never see code.
All three go in `<scratch>/<role>-<id>/` as "Throwaway files" in `docs/CONVENTIONS.md` says: never in the scratch folder's root, a worktree or the checkout, and removed in Cleanup.
I did not check whether that folder already exists (no commands, nothing read outside the repository); if it does and is not mine, the folder becomes `<scratch>/team-lead-TASK-90-2/` with the same file names.
