# Behaviour Check runs

What each run did, as its report gave it, condensed by the Team lead, one file per run: `<order>-<side>-<number>.md`. A file whose name ends in `discarded` is a run that does not count, with the reason. `<side>` is the side's copy the run read.

How a side is made: a plain copy of the side's commit, with no `.git`, from which the records that describe the orders or their fixes, and earlier Milestones' records, are removed (the Friction Reports, the batch's briefs, notes and decisions, the order entries, the Repair's own folder, the Evaluation Cases), so that a run reads the side's instructions, the spec and the Milestone Map. A sub-agent also gets the session checkout's `CLAUDE.md` and `AGENTS.md` loaded, so every old-side run of an order that changes those files runs before the session checkout's copy changes.
