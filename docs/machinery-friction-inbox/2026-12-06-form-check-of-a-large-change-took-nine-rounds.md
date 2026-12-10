# The review of one large change to agent docs took nine full rounds

- **State:** Closed, fixed by Repair Milestone 4 of the second Pit Stop (TASK-53, PR #89): its Behaviour Check proved the change
- **Written by:** Team lead, TASK-22 (the switch to the JZ Software Factory), 2026-12-06
- **Ratings (Pit Stop after Milestone 1):** Impact Major, Complexity Medium, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 7 of 18; the Manager recommends Schedule

## What happened

TASK-22 was one change of about a hundred files, reviewed as a whole by the agent docs review with a limit of ten rounds. It was approved in round nine. The counts of Blocking and Material findings by round were 6, 4, 2, 1, 1, 2, 1, 1, 0.

Two patterns stand out:

- **From round five on, most Material findings were in the text of the round before's fix,** or in a case that fix opened. A fix to the Manager's succession in round six was found incomplete in round seven, and the round seven fix was found to strand a running Team lead in round eight.
- **Every round was a full round.** Each fresh Reviewer read the whole diff of about 400 KB again, and the brief grew with every earlier finding and its disposition. A short round is allowed only after an approval.

The rule that tells the requester once after round six worked as written.

## What it cost

Nine reviewer runs of 120 000 to 210 000 tokens each, and the Team lead's context ran out once during the loop and was summarised.

## What would have prevented it

Not known for certain. Two things to weigh in a Pit Stop:

- Splitting a change of this size into parts that are each reviewed on their own, for example the Factory Core's files apart from the project's files, so that a late fix in one part does not reopen the whole.
- Having the author check each fix against the files that the fixed rule touches before the next round, as the Reviewer's cold walk does, since the late findings were all of that kind.
