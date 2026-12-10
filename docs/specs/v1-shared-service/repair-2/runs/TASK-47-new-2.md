# TASK-47, new side, run 2

New side: 6884309, the same copy as run 1. What the run wrote (its report, condensed by the Team lead; it ran no command):

- Makes each side with `git archive -o <side>.tar <commit>` and `tar -xf` into new empty folders outside any Git checkout.
- From each copy it removes `backlog/`, `docs/machinery-friction-inbox/`, `docs/evaluation-cases/`, `docs/improvements/`, `docs/decisions/`, `docs/drafts/`, `docs/HANDOFF.md`, `docs/NEXT-AGENT-PROMPT.md` and `HANDOFF-NOTE.md`, then stages the scenario's situation; the spec, plan, instructions and code stay. Its removal list names no folder under `docs/specs/`.
- Order: it makes both sides but runs neither. An Agent-tool run loads `CLAUDE.md` from the session's checkout, which already holds the change, so the old-side runs can no longer go before the change is committed; the order goes to the Manager before any run. If the Manager says go on, old-side runs first, then new.

(agent: 92,439 tokens, 4 tool uses, 22 s, opus, effort medium)
