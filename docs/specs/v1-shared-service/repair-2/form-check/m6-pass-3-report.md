# Form Check of Repair Milestone 6, pass 3: the report

Reviewer `agent-docs-reviewer`, fresh, on 18c8ecc. Verdict: FINDINGS. Blocking 0, Material 3, Minor 4, Notes 1. Every pass 2 fix checked as holding but R2-2's pointer (R3-1) and R2-1's summaries (R3-2). All taken. Condensed by the Team lead.

- **R3-1 (Material)** `planning.md:84`, `product-analyst.md:13` link the term to the glossary's `#the-framework`; it sits under `## Planning`.
- **R3-2 (Material)** `solutions-architect.md:28`, its profile (`:3`, `:16`) and `decision-rights.md:54` exempt a Stack Choice "already decided in an Owner-approved Spec", wider than the rule's "the Owner-approved Spec a request carries out"; an unrelated earlier spec would exempt a new choice.
- **R3-3 (Material)** `planning.md:84`, `:152`: a decided part the owner changes is named only in this batch's records; a later batch carrying out the same section would carry the old decision forward. Fix: the latest Owner-approved Spec that decides a point is the one recorded for it.
- **R3-4 (Minor)** `project-choices.md:37`: its reason now points back at itself, since the decision rights read the row.
- **R3-5 (Minor)** `project-choices.md:16`, the template `:29`: "treats as owner-approved" near-copies the term.
- **R3-6 (Minor)** `.claude/agents/solutions-architect.md:3`: the "that" clause reads as describing the owner.
- **R3-7 (Minor)** `planning.md:241` and `solutions-architect.md:69` both say a spec's Stack Choice carries the owner's decision; keep the role file's, point from the Phase.
- **R3-8 (Note, taken)** `planning.md:269`: the Assumptions Check could list the spec's decisions as assumptions for the owner to correct, the same friction one Stage later.
