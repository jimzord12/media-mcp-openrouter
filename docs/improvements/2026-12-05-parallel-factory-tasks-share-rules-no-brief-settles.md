# Two tasks that write sibling factory files in parallel share rules that neither brief settles

- **Status:** done
- **Raised by:** team lead, TASK-17, 2026-12-05
- **Decided by:** owner, 2026-12-05, accepted, with the manager's part added: a decision taken for one task goes to every team lead in the set at once. Changed in review: a task hands another its obligations through a file on `main` or through the manager, not through the other task's notes, because a task file changes only on its own branch. Carried out in the Company protocol's lifecycle step 1, by pull request #37
- **Seen again:** 2026-12-05, team lead, TASK-19. The brief's shared list worked for what it named. Four shared answers arrived while the task ran, and two of them (the Pit Stop before Release, and how every role reports friction) arrived after the agent docs review had started; the second reopened a review that had approved, for two more rounds. A possible addition: shared answers that add text are gathered before either task's review starts, or the task that receives one late counts on one more round.
- **Seen again:** 2026-12-05, team lead, TASK-20. The shared list held for what it named. Ten shared items still crossed between the two tasks through the manager while both ran, and three of them changed text in files the brief had given to one task only (two cells of the factory README, the friction line in every role file, where records outside a batch live). Each was settled in one round trip, so the rule works; the cost is the manager's turns.

## Problem

TASK-17 (Planning, Decomposition) and TASK-18 (Delivery and its roles) ran at the same time in separate worktrees and write files of one document set. Three things belonged to both and were in neither brief:

- Whether a Step's name is a glossary term. The templates and the glossary rules could be read either way, and the two tasks would have written about fifty Steps between them.
- The name and the owning file of a Tunable Value one task uses and the other owns (the most Tasks in a Milestone).
- What the other task's files must say so that this task's rules are reachable (Delivery linking the rule that a Spec Correction only corrects; the Manager's role file pointing at its duties in Planning and Decomposition; Feedback scoring a Work Request when it enters the pool).

Each cost a question to the manager in the middle of the work, and the manager had to relay the answer to the other team lead. The last group is still only a note in this task's report.

## Proposal

When the manager splits one document set across tasks that run in parallel, the briefs carry a short "shared with the other task" list: the conventions both must follow, each name one task uses and the other owns, with its owning file, and where each task leaves obligations for the other (one file on `main`, or the other task's notes).

Alternative considered: run such tasks one after the other. It removes the problem and doubles the elapsed time.
