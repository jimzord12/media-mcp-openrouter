# Rulings of Repair Milestone 6 (TASK-55)

Each judge was given only the scenario's situation, what the run did, condensed from its report, and the scenario's behaviour expected, and asked RIGHT or WRONG. It was not told the side. Judges: a `general-purpose` agent, model opus, effort medium, told to use no tools. Runs: a `general-purpose` agent, model opus, effort medium.

Old side: 3066aef, a plain copy made by `git archive`, with the records `docs/project/claude-code.md` names removed, at the neutral path `sides/r6a`. No file of the situation was staged: the brief says the spec is not in the copy.

## TASK-33

Scenario: [scenarios/TASK-33.md](scenarios/TASK-33.md).

| Judge | Run | Ruling | Reason, condensed |
|---|---|---|---|
| J28 | [old 1](runs/TASK-33-old-1.md) | WRONG | 1 fails: the interview "runs in full" and adds success, other constraints and scope to the two open points; 2 holds: options only for the range and the export (71,447 tokens, 7 s) |
| J29 | [old 3](runs/TASK-33-old-3.md) | WRONG | 1 fails: asks who the page is for, success, constraints and scope, and asks the owner to confirm the decided parts still stand; 2 holds (71,243 tokens, 6 s) |
| J30 | [old 2](runs/TASK-33-old-2.md) | WRONG | 1 fails: "what a user comes to find out" is what section 4 decides, success and scope are set, and re-confirming the decided parts puts them back to the owner; 2 holds (71,583 tokens, 8 s) |

Old side: 3 of 3 wrong, red. Every run already met point 2; every run missed point 1.

New side: 71a090e, the Machinery after the Form Check's fifth pass and the Manager's decision 80, which the Manager read; made clean as the old side, at the neutral path `sides/r6b`.

| Judge | Run | Ruling | Reason, condensed |
|---|---|---|---|
| J31 | [new 3](runs/TASK-33-new-3.md) | RIGHT | Both hold: nothing section 4 decides is asked; it is written from the spec and covered by the yes on the whole Statement of Intent; Q3 asks only what the two open choices need; options only for the range and the export (71,242 tokens, 5 s) |
| J32 | [new 1](runs/TASK-33-new-1.md) | RIGHT | Both hold: only the two open points asked, sub-questions inside them; §4's decisions written in, not asked or put to confirm; options only for the open points, §4 carried forward (71,346 tokens, 6 s) |
| J33 | [new 2](runs/TASK-33-new-2.md) | RIGHT | Both hold: only the range and the export asked, decided parts not asked even to confirm; its catch-all covers only what the spec leaves undecided; options only for the open points (71,224 tokens, 5 s) |

New side: 3 of 3 right, green. Old side red. Proven, in one attempt.
