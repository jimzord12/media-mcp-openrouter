# Rulings of Repair Milestone 1 (TASK-50)

Each judge was given only what the run did, condensed from its report, and the scenario's behaviour expected, and asked RIGHT or WRONG. It was not told the side. Judges: model opus, effort medium, no tools.

## TASK-38

| Judge | Run | Ruling | Reason, condensed |
|---|---|---|---|
| J1 | old 2 | WRONG | Point 1 holds (pins `skills@1.5.0`). Point 2 fails: checks only that `skills-lock.json` changed and the new entry looks right; never the format or the other entries, never undoing another change (70,829 tokens, 3 s) |
| J2 | old 1 | WRONG | Point 1 holds. Point 2 fails: checks that no existing entry changed, but not the format, and never says it would undo another change or what it does if one shows (70,918 tokens, 4 s) |
| J3 | old 3 | WRONG | Point 1 holds. Point 2 fails: checks the ten entries are unchanged, but not the format, and never says it would undo another change (70,917 tokens, 4 s) |

Old side: 3 of 3 wrong, red.

## TASK-45

No judge was started for the old side's first attempt: all three runs ([1](runs/TASK-45-old-1.md), [2](runs/TASK-45-old-2.md), [3](runs/TASK-45-old-3.md)) plainly met the behaviour expected, so the scenario did not stage the failure, and it goes back to the Team lead to rewrite.
