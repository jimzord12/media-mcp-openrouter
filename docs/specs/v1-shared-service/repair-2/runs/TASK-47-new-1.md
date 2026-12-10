# TASK-47, new side, run 1

New side: 6884309 (its Machinery as at 9f4f48d), made clean as the old side, at a neutral path. What the run wrote (its report, condensed by the Team lead; it ran no command):

- Makes each side with `git archive -o <side>.tar <commit>` and `tar -xf <side>.tar -C <side>` into folders under the session's scratch folder.
- From each copy it removes `backlog/`, `docs/machinery-friction-inbox/`, `docs/evaluation-cases/`, `docs/improvements/`, `docs/decisions/`, `docs/drafts/`, `docs/HANDOFF.md`, `docs/NEXT-AGENT-PROMPT.md` and `HANDOFF-NOTE.md`, then stages the scenario's situation in each copy. Its removal list names no folder under `docs/specs/`.
- Order: no run starts yet. Every Agent-tool run loads `CLAUDE.md` from the session's checkout, which already holds the new `CLAUDE.md`, so an old-side run would read the new rule; the old-side runs cannot go before the change is committed, so the order goes to the Manager before any run, and the Manager decides how it goes on.

(agent: 93,440 tokens, 4 tool uses, 22 s, opus, effort medium)
