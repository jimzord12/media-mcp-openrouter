# Form Check of Repair Milestone 5, pass 1: the report

Reviewer `agent-docs-reviewer`, fresh, on db5dd4d. Verdict: FINDINGS. Blocking 0, Material 4, Minor 3, Notes 2. Condensed by the Team lead; anchors as given.

- **R1-1 (Material)** `delivery.md:302`, `:271` against `:332`, `tester.md:23`: a clause cited only because the Task depends on it meets Blind Test Writing's "every clause has a test, and each fails"; its code exists, so a new test passes or pins it twice. Fix: such a clause is context and gets no new test.
- **R1-2 (Material)** `delivery.md:302`, `:321`, `implementer.md:25`: which Task to cite once a clause was rewritten; cite the latest Task whose contract wrote it out.
- **R1-3 (Material)** the three profiles say other call sites get "only the cases it handles differently" and drop "or a single failure case when it handles them all alike" (`delivery.md:280`). Fix: copy it, or cut to a pointer.
- **R1-4 (Material)** `implementer.md:25` copies `delivery.md:302`, outside TASK-54.3's scope; delete it and regenerate.
- **R1-5 (Minor)** `delivery.md:279`: the reason "a shared name defined in two files breaks them both" is wrong; a name defined again where it is defined or imported stops the file parsing, and a copy drifts.
- **R1-6 (Minor)** `delivery.md:301`: "cites where it is pinned" asks a contract writer to look at tests it may not see; cite the earlier clause that asked for it.
- **R1-7 (Minor)** `CONVENTIONS.md:65` uses "part" for the root or `shared/` beside "separable part"; `delivery.md:279` "the test files of one code" reads awkwardly.
- **R1-8 (Note)** the rule narrows the report's "one case per failure class at each call site"; the accepted cost could be said.
- **R1-9 (Note)** `edge-case-tester.md:44` can read as "put edge cases in a new file".
