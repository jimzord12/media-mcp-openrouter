# Adding a skill with skills@latest rewrites skills-lock.json

- **State:** Closed, fixed by Repair Milestone 1 of the second Pit Stop (TASK-50, PR #84): its Behaviour Check proved the change
- **Written by:** Manager, from the Solutions Architect's message, side work during Planning of batch v1-shared-service, 2026-12-07
- **Seen again:** 2026-12-07, Solutions Architect, Spec Writing of batch v1-shared-service. The pinned restore, `npx --yes skills@1.5.0 experimental_install`, also changed one line of `skills-lock.json`, which the Solutions Architect reverted.
- **Ratings (Pit Stop after Milestone 1):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 14 of 18; the Manager recommends Schedule

## What happened

On the owner's request, the Solutions Architect installed a skill with `npx skills@latest add`. The command rewrote `skills-lock.json` to its format v2, with an empty hash for every skill already in it, and said nothing. [The conventions](../CONVENTIONS.md#skills) pin `skills@1.5.0` for restoring the installed skills, and say nothing about adding one. The Solutions Architect kept the old file, added the one new entry by hand, and checked that `npx --yes skills@1.5.0 experimental_install` restores every skill from it.

## What it cost

Time to notice the rewrite, undo it and check the restore. Unnoticed, it would have left a lock file that the pinned version may not restore from.

## What would have prevented it

The conventions saying how a skill is added: with which version of the tool, and what to check in `skills-lock.json` afterwards.
