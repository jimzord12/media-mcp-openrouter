# A checked mechanical move cannot be finished in Windows PowerShell

- **State:** Ordered: the Manager decided Schedule on the owner's behalf (Pit Stop after Milestone 1 of v1-video-submissions, experiment package the owner approved on 11 December 2026): the same Editing rule as TASK-72's order, and its proof needs the owner's Windows machine; Machinery Improvement Order TASK-70
- **Written by:** Team lead, Repair Milestone 3 of the third Pit Stop of batch v1-shared-service (TASK-63), 2026-12-11, from the Form Check's R1-3 and Manager decision 94
- **Ratings (Pit Stop after Milestone 1 of v1-video-submissions):** Impact Major, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 1 of v1-video-submissions):** card 3 of 16; the Manager recommends Schedule

## What happened

TASK-49 added a checked mechanical move to `CLAUDE.md` ("Editing"). Whole files or line ranges are copied with the shell (`cp`, `sed -n '<from>,<to>p'`, `head` or `tail`). Each range, original and copy, is written to a file and compared with `git diff --no-index --exit-code`. The copy commands are Bash. `CLAUDE.md` ("Shell") sends commands on the owner's Windows machine to PowerShell, which has no `sed`, `head`, `tail` or `cmp`. In Windows PowerShell 5.1, `git show HEAD:<file> > <range file>` re-encodes the output as UTF-16LE. So every comparison against a range written that way fails, and the move cannot be finished. A wrong copy still cannot pass. The Form Check raised it, and the Manager left it open (decision 94): Delivery runs in cloud sessions, where Bash works, and PowerShell commands would be untried.

## What it cost

Nothing yet: no move has been needed on the owner's machine. When one is, the agent stalls on a failing comparison, or falls back to re-typing the move, which is the cost TASK-49 removed.

## What would have prevented it

Not known. Two candidates: say that on Windows the copy and the comparison run in Git's Bash (`bash -c '...'`), or give PowerShell commands that write bytes unchanged. Each must first be tried on the owner's machine.
