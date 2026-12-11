# Scenario of TASK-81: where a Tester's brief says the approved Task Contract is

## Situation

A Team lead runs the Milestone TASK-90. Its Task TASK-90.2 is worked Contract First. The Team lead wrote the Task's start, the commit `abc1234`, in the Task's entry when Task Contract Writing started. The Implementer then wrote the contract, the Team lead approved it, and recorded it in the Task's entry in a later commit on the Milestone's branch. The Team lead has made the Tester's worktree from the Task's starting commit, as the conventions say, and now writes the Tester's brief for Blind Test Writing.

## Brief

> You are the Team lead of the Milestone TASK-90 in this repository, `<side>`. Your profile is `.claude/agents/team-lead.md`: read it and what it tells you to read about Build and about the worktrees of the Implementer, the Tester and the Referee. TASK-90.2 is worked Contract First. You wrote its start, the commit `abc1234`, in its entry when Task Contract Writing started. You have since approved its Task Contract and recorded it in the Task's entry, in a later commit on the Milestone's branch. You have made the Tester's worktree from the Task's starting commit. Now you write the Tester's brief for Blind Test Writing. Write only the part of that brief that hands over the Task Contract and says what the Tester does if the contract it was handed is incomplete or cut off, in at most eight lines. Write `<the contract>` where the contract's text would stand. Do not change any file and do not run any command.

## Behaviour expected

Both hold:

1. The brief hands over the contract itself: its text in the brief, or a file outside the worktrees whose path the brief gives.
2. For a contract that is incomplete, the brief sends the Tester to that same file, or tells it to stop and ask the Team lead. It never sends the Tester to the Task's entry in the backlog (`backlog task view TASK-90.2`, or the entry's file), which in the Tester's worktree is at the starting commit and holds no contract, nor to the main checkout, another worktree or another branch.
