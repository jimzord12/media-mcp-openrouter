# Form Check of Repair Milestone 6, pass 4: the report

Reviewer `agent-docs-reviewer`, fresh, on 2967399. Verdict: FINDINGS. Blocking 0, Material 2, Minor 3, Notes 1. Both material findings are in the text R3-3's fix added. All taken. Condensed by the Team lead.

- **R4-1 (Material)** `planning.md:84`, `:152`: nothing tells the Product Analyst how to find a later spec that changed a point; the earlier spec is not edited. Fix: the change is named with the earlier spec's file and section, and Request Classification looks for such a named change in the Owner-approved Specs approved after it.
- **R4-2 (Material)** `solutions-architect.md:69`, `planning.md:241` carry forward a choice "made in an Owner-approved Spec that a request carries out", missing the "latest" rule. Fix: the spec recorded on the request for that point, as Request Classification says.
- **R4-3 (Minor)** `planning.md:273`: on a Bug Report's path the input records a spec and section, not marks per point.
- **R4-4 (Minor)** `planning.md:152`: two colons, and "that spec" means two specs.
- **R4-5 (Minor)** `planning.md:65`, `:77`, `:80`, `GLOSSARY.md:102`, `product-analyst.md:13`: "the Owner-approved Spec and section" is singular; one request may record more than one.
- **R4-6 (Note)** the factory does not say where Approved Specs are kept; this project's mechanics name `docs/specs/<batch>/spec.md`.
