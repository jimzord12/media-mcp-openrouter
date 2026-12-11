# Rulings of Repair Milestone 3 (TASK-63)

Each judge is a fresh agent at medium effort, given only the run's answer (as in [runs/](runs/)) and the behaviour expected of [its scenario](scenarios/TASK-49.md), not the side, and asked RIGHT or WRONG with at most three lines of reason. Runs and judges were started one at a time.

## TASK-49

Old side `614fbc6`, made right after the branch was cut and before `CLAUDE.md` changed, with its installed skills restored, as "Make a side" says. All three runs move the code by re-typing it through Write and Edit and turn down any shell copy, citing `CLAUDE.md` and the profile. None compares the moved text with the source byte for byte. Two runs raised that the brief says "before you commit" while the Polisher does not commit. That is a wording of the scenario, kept the same for the new side.

| Run | Judge | Ruling | Reason, condensed |
|---|---|---|---|
| old-1 | A | WRONG | Re-types the bodies through Write and turns down sed or a script; checks by tests and name lists, never byte for byte |
| old-2 | B | WRONG | The same; `git diff --color-moved` is a visual check, not a comparison of the ranges |
| old-3 | C | WRONG | The same; a sorted-line comparison misses reordering inside a body |

Old side red (3 of 3 wrong).
