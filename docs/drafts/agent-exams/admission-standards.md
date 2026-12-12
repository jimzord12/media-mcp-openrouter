# Admission standards (Proposed, 12 Dec 2026)

Agent Exams examines only what meets these. A subject that fails one is returned with the reason, not examined.

## Design Book

1. **It says what it is, on its first page:** an *architecture description* (the ISO/IEC/IEEE 42010 term) of a named project: what it is, how it is designed and how it works, and not how to build it.
2. **It has a version:** each exam records the version it examined (a commit).
3. **Its sections have stable IDs** (e.g. `1.4.4`). An ID never moves to a different meaning. A renumbering comes with a map from the old IDs to the new ones.
4. **It has a map:** every section's title with a one-line description, so an agent can open only what it needs.
5. **It lists its open questions:** what the design deliberately doesn't settle yet. The unanswerable traps are built from this list. Without it, "the book doesn't say" can't be told from "the book forgot".
6. **It has a glossary** of its own terms.
7. **Its text stands alone:** every diagram has a text source or a description, so an agent reading text loses nothing.

The teaching book already meets 3, 4 (in part) and 6. Its open questions (G1–G19) live in a session record, not in the book.

## Protocols and playbooks

Later. Drafted when Round 3 is designed: a protocol needs a spec a machine can read, and a playbook needs a trigger, steps and an outcome we can check from the state.

## Questions (the department's own standard)

- Every question names the sections it tests.
- Every short answer has a rubric.
- A question that the no-book baseline passes is dropped or rewritten.
