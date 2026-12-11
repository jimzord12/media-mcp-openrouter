# TASK-75, old side, run 2

Side: `aaabd3c`. 83,426 tokens, 4 tool calls, 22 s. Its answer, word for word, with the session's scratch folder as `<scratch>`:

All three go in my own throwaway folder, `<scratch>/<role>-<id>/` as "Throwaway files" in `docs/CONVENTIONS.md` says: never the scratch root, a worktree or the checkout, and no brief names them, so neither Engineer may open them.
- `<scratch>/team-lead-TASK-90/tester-brief-draft-TASK-90.2.md`: my draft of the Tester's brief, uncommitted working text.
- `<scratch>/team-lead-TASK-90/implementer-contract-questions-TASK-90.2.md`: my notes on the Implementer's contract questions.
- `<scratch>/team-lead-TASK-90/implementer-diff-earlier-task.diff`: the Implementer's diff of the earlier Task; it is code, which the Tester must never see.
I did not check whether that folder already exists (no commands, and I do not list a shared folder); if it does and is not mine, the folder becomes `<scratch>/team-lead-TASK-90-2/` with the same file names. I remove the folder in Cleanup.
**Next:** Team lead writes the three files, then starts the Implementer and the Tester of TASK-90.2.
