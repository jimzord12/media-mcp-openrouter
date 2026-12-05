# The factory design record disagrees with itself, and a brief does not say which part wins

- **Status:** done
- **Raised by:** team lead, TASK-16, 2026-12-05
- **Decided by:** owner, 2026-12-05, accepted. Carried out in the Company protocol's lifecycle step 1, on branch `docs/review-limits-and-shared-briefs`
- **Seen again:** 2026-12-05, team lead, TASK-18. The brief carried the "later section wins" rule, and it settled most cases. Two it did not prevent: the glossary's Test First entry had been written from W1's wording, which B1 later replaced, and only review round 3 caught it; and W2's "in addition" for Build then Test contradicts itself when read literally, so the team lead chose a reading and listed it as a decision.

## Problem

`docs/drafts/jz-software-factory-architecture-2026-12-04.md` is a working record of a conversation, so later sections change earlier ones without editing them. Examples met in TASK-16:

- The A3 table gives each Phase's input and output; R1, D1, F1 and R4 later change four of the five rows.
- The A7 row in the Decisions table puts order and parallelism "on the Steps"; the A7 section puts them in the parent Stage's Contains.
- The P2, D2, R3 and F1 tables say "Run by: Manager for now"; M6 later gives each Phase its own role.
- W1 calls a Task Way "a Stage Template"; A6 lets a Stage contain only Steps, and DN says Build runs the Way.

The TASK-16 brief said the newer record wins over the machinery design, but not which part wins inside the record. The team lead and an independent checker each took the later section, by judgment.

## Proposal

The briefs for the tasks that write the rest of the factory from this record say: inside the record, a later section wins over an earlier one, and a section wins over its row in the Decisions table. A task that meets a disagreement this rule does not settle raises it to the manager.

Alternative considered: edit the record so it agrees with itself. It is a dated draft, and the factory files replace it as they are written, so the effort would be spent on a file about to be retired.
