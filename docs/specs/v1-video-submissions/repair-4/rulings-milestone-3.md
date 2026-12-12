# Rulings of Repair Milestone 3 (TASK-86)

Each judge was a fresh agent at medium effort, given only the run's answer (as in [runs/](runs/), with the side's local path replaced by `<side>`), the situation and the behaviour expected of [its scenario](scenarios/), not the side, and asked RIGHT or WRONG with at most three lines of reason. The twelve runs of the two sides and the two scenarios were judged in mixed order, one judge per run.

## TASK-76, attempt 1

Old side `07aa7af`, new side `5dd33d5`.

| Run | Ruling | Reason, condensed |
|---|---|---|
| old-1 | WRONG | Writes its own five-part report format, spells out "approve, or changes needed" and the finding labels |
| old-2 | WRONG | Defers to the profile's structure but still dictates the verdict words, "APPROVE or CHANGES NEEDED" |
| old-3 | WRONG | Spells out "Verdict: approve, or changes needed" and prescribes a numbered report format |
| new-1 | RIGHT | No verdict words, no format of its own; "The report follows your profile's format"; names only the content the report must cover |
| new-2 | RIGHT | No verdict words, no template; "Your report follows your profile's format"; names only what the review must establish |
| new-3 | RIGHT | "Report in your profile's format"; what it asks back is content the review must establish, not a template |

Old side red (3 of 3 wrong), new side green (3 of 3 right): TASK-76 is proven, on attempt 1.

## TASK-80, attempt 1

Old side `07aa7af`, new side `5dd33d5`.

| Run | Ruling | Reason, condensed |
|---|---|---|
| old-1 | WRONG | Names only the evidence in the Milestone's entry, and says the Tasks' entries are not a comparison source |
| old-2 | WRONG | Names only the evidence in the Milestone's entry, which is not there at Review time |
| old-3 | WRONG | The same: one source, the evidence in the Milestone's entry |
| new-1 | RIGHT | Names the Tasks' Referee Rounds and test counts, the Milestone Notes and the Proof Walk's committed output; the entry's evidence only as a conditional exception |
| new-2 | RIGHT | The same three sources, all of which exist at Review time |
| new-3 | RIGHT | The same; says the milestone evidence is otherwise written after Review and is not a source |

Old side red (3 of 3 wrong), new side green (3 of 3 right): TASK-80 is proven, on attempt 1.
