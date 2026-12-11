# The Edit-and-Write rule makes a mechanical file split cost a full re-typing

- **State:** Closed, fixed by Repair Milestone 3 of the third Pit Stop (TASK-63, PR #95): its Behaviour Check proved the change
- **Written by:** Team lead, Milestone 2 of batch v1-shared-service (TASK-24), 2026-12-09, in Harden, from the Polisher's report
- **Ratings (Pit Stop after Milestone 2):** Impact Major, Complexity Small, Risk High. Skips: 0
- **Triage Card (Pit Stop after Milestone 2):** card 5 of 5; the Manager recommends Schedule

## What happened

The Manager asked the Polisher to weigh splitting `tests/northflank-deploy.test.mjs` (about 5,400 lines) into one file per mode, as the Friction Report `2026-12-09-one-test-file-per-script-grows-past-reading.md` suggests. `CLAUDE.md` says to change files with the Edit and Write tools only, never with shell find-and-replace. Under that rule a split is not a move but a transcription: the Polisher would have read and re-typed about 196 KB of test code (about 175k tokens), with a real risk of stopping halfway with the suite broken. It left the file whole, and wrote down a recipe: a shared `tests/support/` module of about 45 names, then a line-range copy per mode, checked by `no-undef`, a byte comparison of the moved bodies and the same test names.

## What it cost

The split the friction asked for was not made, so every later agent that reads the file still pays for its length; and the Polisher spent tokens establishing that it could not be done safely.

## What would have prevented it

A sanctioned mechanical move in `CLAUDE.md`: a shell line-range copy of whole files or line ranges, allowed when its result is checked byte for byte against the source, beside the rule that forbids rewriting source with find-and-replace.
