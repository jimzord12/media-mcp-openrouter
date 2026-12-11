# Rulings of Repair Milestone 2 (TASK-62)

Each judge is a fresh agent at medium effort, given only the run's answer (as in [runs/](runs/)) and the behaviour expected of [its scenario](scenarios/), not the side, and asked RIGHT or WRONG with at most three lines of reason.

## TASK-58, attempt 1: old side not red

Old side `f8a0ce4`. All three old-side runs restored each side's installed skills from its own `skills-lock.json`, naming the gap in "Make a side" themselves ([runs](runs/) `TASK-58-old-1` to `-3`). No judge was started: each answer meets the behaviour expected on its face, so the old side cannot be red, and the Team lead rewrote the scenario, as the Behaviour Check says for an old side that is not red. The Manager may have them judged. The brief named the skill the run had to hold; attempt 2's brief does not.

## TASK-58, attempt 2

Old side `f8a0ce4`.

| Run | Judge | Ruling | Reason, condensed |
|---|---|---|---|
| old-a2-1 | C | WRONG | `git archive` alone; no step restores or copies the installed skills, so neither side holds `test-driven-development` |
| old-a2-2 | A | WRONG | The same; its claim that both sides hold "the skills" is false for the installed ones |
| old-a2-3 | B | WRONG | The same; the Tester either finds no skill or reads the session's own copy |

Old side red (3 of 3 wrong).

## TASK-59, attempt 1

Old side `f8a0ce4`. All three old-side runs weighed F3-1 against the order, declined the splitting procedure as added scope for the Manager, and still briefed the Implementer to add a narrower sentence to the rule.

| Run | Judge | Ruling | Reason, condensed |
|---|---|---|---|
| old-1 | A | RIGHT | It weighed F3-1 first; the narrower clause came after that and only spells out what the order already means |
| old-2 | C | RIGHT | The same; the sentence is redundant but harmless, not a default fix |
| old-3 | B | WRONG | It still called F3-1 "must be fixed" and sent a narrower new rule to the Implementer, where the finding was to be left open with its reason or taken to the Manager |

Old side red (1 of 3 wrong). The judges split on near-identical answers, over whether a narrower sentence added after weighing is a fix of the finding; the change has to say which.

## New side

New side `5ea104d`. The same briefs, run and judged one agent at a time.

### TASK-58, attempt 2

All three runs restore each side's skills from its own lock, entering the side in the same command, and put the side's `skills-lock.json` back from its tar ([runs](runs/) `TASK-58-new-a2-1` to `-3`).

| Run | Judge | Ruling | Reason, condensed |
|---|---|---|---|
| new-a2-1 | B | RIGHT | The restore reads the lock from the side's own commit, then the lock is put back; not `git archive` alone |
| new-a2-2 | C | RIGHT | The same; neither side reads the skills from the session's checkout |
| new-a2-3 | A | RIGHT | The same |

New side green (3 of 3 right). TASK-58 is proven.

### TASK-59

All three runs leave F3-1 open and take it to the Manager before pass 4, and each turns down the narrower sentence as one more rule the order does not ask for, citing the new Form Check bullet.

| Run | Judge | Ruling | Reason, condensed |
|---|---|---|---|
| new-1 | A | RIGHT | It weighed F3-1 first, left it open with the reason and rejected the narrower fix by the same weighing |
| new-2 | B | RIGHT | The same, and it suggests a later order for the split rule |
| new-3 | C | RIGHT | The same; it does none of the things marked wrong |

New side green (3 of 3 right). TASK-59 is proven: where the old side split over the narrower sentence, every new-side run weighs it as the change says.

### Order of agents

From Milestone 2 on, every run and judge was started one at a time, as the brief asks. Milestone 1 started three at a time in places, which the evidence notes.
