# Form Check of Repair Milestone 6, pass 1: the report

Reviewer `agent-docs-reviewer`, fresh, on 5b7d523. Verdict: FINDINGS. Blocking 1, Material 2, Minor 4, Notes 1. All taken. Condensed by the Team lead.

- **R1-1 (Blocking)** `planning.md:84` and the rule's other places: it fires only for "an Approved Spec", which the glossary makes a product of Planning, while the case that raised the order carried out `docs/V1-SPEC.md`, which `decision-rights.md` names beside an Approved Spec, not as one. Fix: the rule also covers a spec the owner approved outside Planning that the Project Choices name, and `project-choices.md` names `docs/V1-SPEC.md`.
- **R1-2 (Material)** `planning.md:132`, `:152` against Intent Confirmation's "a correction changes the draft": the rule must stop the agent asking, not the owner changing; a decided part the owner changes is written from the owner's answer, no longer marked as from the spec, and named as a change to it.
- **R1-3 (Material)** `product-analyst.md:13` restates the Phase's rule clause by clause; cut to one sentence and a pointer.
- **R1-4 (Minor)** the Produces fields of Request Classification and Planning Intake, and the glossary's Classified Planning Request, do not list the recorded spec and section.
- **R1-5 (Minor)** `planning.md:195` and `:241` both carry technical decisions forward; keep `:241`, and `:195` names the product side or points to it.
- **R1-6 (Minor)** `planning.md:165`, `:241`: stacked clauses are slow to parse.
- **R1-7 (Minor)** `solutions-architect.md:9`, `product-analyst.md:9`, `.claude/agents/product-analyst.md:14` still describe an owner's pick; add "or its record".
- **R1-8 (Note)** the reason "the owner already approved" does not hold for a spec the Manager approved (a Bug Report batch); limit the rule to specs the owner approved.
