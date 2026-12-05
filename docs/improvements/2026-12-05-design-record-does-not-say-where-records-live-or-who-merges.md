# The factory design record names what each Phase produces, but not which branch holds it or who merges it

- **Status:** done
- **Raised by:** team lead, TASK-19, 2026-12-05
- **Decided by:** owner, 2026-12-05, accepted. Carried out in the Company protocol's lifecycle step 1 (the design-record case), on branch `docs/review-diff-and-artefact-map`
- **Seen again:** 2026-12-05, team lead, TASK-21. E1 says a case names "the commit the Task started from" and "the tests merged with it", but the record and the Delivery text did not say how a Milestone's pull request is merged (a squash would drop every such commit), where the approved Task Contract is kept, who writes down a Task's start, which tests belong to which Task, or which agents' cost a case holds. Two went to the manager before writing; the read-only check and review rounds 1 and 2 found the rest (1 Blocking and 6 Material findings).

## Problem

TASK-19 wrote the Release and Feedback Phases from the design record. The record says the main branch holds released work only (R4) and that the Work Request Pool lives in the backlog (F), but not:

- who cuts the Batch Branch, and when;
- at which Step of Release the Batch Branch is merged into the main branch, and what the main branch holds after a rollback;
- which branch holds records that belong to no batch (the pool, Feedback's signal lists, Friction Reports written outside Delivery), who merges them, and what picking a batch does to a pool entry.

None of these was in the brief, and each was found one at a time: two before writing, three by the agent docs review. Each cost a question to the manager, and each answer added rules that the next review round then walked and found a further gap in. Of nine review rounds, rounds 2, 3, 5, 6 and 7 were spent mostly on consequences of those answers.

## Proposal

Before a task writes factory text from a design record, the team lead (or the manager, in the brief) walks every artefact the text will name and writes one line for each: which branch and file it lives on, who writes it, who merges it, and which later Step reads it. Lines the record cannot fill go to the manager in one message, before the first slice is written.

Alternative considered: leave such gaps to the Switch. The reviewer rated them Material, because the Steps cannot be walked without them.
