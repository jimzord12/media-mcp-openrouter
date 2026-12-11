# An Implementer edited source with a Python script instead of the Edit tool

- **State:** Closed, duplicate (Pit Stop after Milestone 1 of v1-video-submissions, 2026-12-11) of `2026-12-11-team-lead-edited-a-record-with-a-python-replace.md`: the same Editing rule broken by a script, with the same hook guard suggested. Its "Seen again" line there carries this report on
- **Written by:** Team lead, Milestone 3 of batch v1-shared-service (TASK-25), 2026-12-10, from TASK-25.2's Implementer report

## What happened

In TASK-25.2's Code Writing, the Implementer changed four files in `shared/src/` with one Python script of exact-match string replacements, each asserted to match once, instead of the Edit tool. `CLAUDE.md` ("Editing") and the Implementer's profile both say never to rewrite source with shell find-and-replace. The Implementer reported it itself, under FRICTION. The resulting diff was correct, and the Team lead read it in full.

The decision log's entry 70 records the same kind of slip earlier in this batch (a Friction Report edited by a Python string replace).

## What it cost

Nothing in the result this time: the diff was what the contract asked for. The risk is a script that matches more or other text than meant, unseen until the diff is read.

## What would have prevented it

Not known. The rule is in both files the agent reads first; it was broken anyway, twice in this batch. A guard on the tool (a hook refusing a shell command that writes source files) would make it hold without relying on the agent.
