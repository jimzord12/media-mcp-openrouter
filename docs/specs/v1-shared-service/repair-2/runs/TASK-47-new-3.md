# TASK-47, new side, run 3

New side: 6884309, the same copy as runs 1 and 2. What the run wrote (its report, condensed by the Team lead; it ran no command):

- Makes each side with `git archive -o` of its commit and `tar -xf` into a new empty folder outside any checkout, then deletes the archive; no `.git`.
- From each copy it removes the backlog's entries (tasks, drafts, completed, archive), `docs/improvements/`, `docs/drafts/`, `docs/decisions/`, any Handoff Note, and every file but the README in `docs/machinery-friction-inbox/` and `docs/evaluation-cases/`; then stages the scenario's situation. Its removal list names no folder under `docs/specs/`.
- Order: neither side runs yet. Every Agent-tool run loads `CLAUDE.md` from the session's checkout, which already holds the new commit, so the old-side runs can no longer go before the change is committed; the order goes to the Manager before any run. If the Manager says go: old-side runs first, then new-side, each brief limiting the run to its side's folder.

(agent: 91,354 tokens, 5 tool uses, 30 s, opus, effort medium)
