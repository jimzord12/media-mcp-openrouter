# Form Check of Repair Milestone 3, pass 2: the report and its dispositions

Reviewer: a fresh `agent-docs-reviewer`. Verdict: FINDINGS. 0 Blocking, 1 Material, 2 Minor, 1 Note. R1-1, R1-2 and R1-4 hold. R1-3's comparison part holds; its open part, PowerShell copy commands, was not yet settled by the Manager, as the Form Check asks before the next pass. R1-5 is agreed. R1-6's second half is raised again as R2-1.

| Finding | Severity | In short | Disposition |
|---|---|---|---|
| R2-1 | Material | Comparing each moved range proves the copy, not that the split lost nothing: a wrong boundary drops a block of tests into neither file, every range still compares equal, and the tests stay green because the lost ones no longer run; what stays in the original is not compared | Taken: each range left in the original is compared too, so the ranges together cover every original line once, and the tests run with no fewer than before. It extends the order's check of the result; it adds no mechanism |
| R2-2 | Minor | `git diff --no-index` compares files, but the placeholders read as line ranges | Taken: each range is first written to a file in the throwaway folder |
| R2-3 | Minor | "Never rewrite source" can be read as code only, though the informing report's break was in a record; fix "Never rewrite a file" | Left open, to the Manager before pass 3: it widens the old rule's wording beyond TASK-49, and the bullet's first sentence already covers every file |
| R2-4 | Note | Routing holds; `CLAUDE.md:5` frames the rest of the file as Claude Code's, while the Codex pointer sends Codex agents into it | Left: the explicit pointer outweighs it |

R1-3's open part goes to the Manager with R2-3, with the pass 2 point that in Windows PowerShell 5.1 `git show ... > file` re-encodes the output, so on Windows the comparison fails (it does not pass a wrong copy) and the move stalls.
