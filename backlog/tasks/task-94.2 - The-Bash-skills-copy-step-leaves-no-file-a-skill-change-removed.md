---
id: TASK-94.2
title: The Bash skills copy step leaves no file a skill change removed
status: Done
assignee: []
created_date: '2026-12-12T10:37:59Z'
updated_date: '2026-12-12T10:53:01Z'
labels: []
dependencies: []
parent_task_id: TASK-94
ordinal: 182000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-83, Risk High: every agent loads the skills. One principle: the copy is the source, no more and no less. The Bash form only; the PowerShell line is not changed, because no session here can run it (the Manager's ruling of 12 December 2026). Files: CLAUDE.md (Skills), docs/project/claude-code.md (the row on running a side of a Behaviour Check, where it says the copy step merges). A new Friction Report says the PowerShell form still merges into the copy and waits for a session on the owner's Windows machine.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The Bash form in CLAUDE.md Skills makes .claude/skills/ hold exactly what .agents/skills/ holds: a file or a skill folder that is no longer in the source is gone from the copy after it. Proof: the command run by the Team lead in a scratch copy of the repository, never in a worktree: a removed skill file goes, a removed skill folder goes, and a comparison of the two trees and of everything else in the scratch copy shows nothing else changed
- [x] #2 The command cannot remove anything outside .claude/skills/ when it is run from the wrong folder or when .agents/skills/ is missing: it stops. Proof: both cases run in the scratch copy
- [x] #3 Every place that describes what the copy step does agrees with the new Bash form, and says the PowerShell form still merges. Proof: the lines in CLAUDE.md and docs/project/claude-code.md, and a search named in the Implementer's report
- [x] #4 A Friction Report records that the PowerShell form still merges into the copy and waits for a session on the owner's Windows machine. Proof: the report in docs/machinery-friction-inbox/
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Built by one Implementer (30,937 tokens, 7 tool uses). The Bash form in CLAUDE.md Skills is now one line that stops when .agents/skills is missing, removes the copy, and copies again; a paragraph gives the reason and says the PowerShell form still merges. docs/project/claude-code.md, row 'Run a side of a Behaviour Check', limits its remove-the-folder-first step to the PowerShell form. New Friction Report 2026-12-12-powershell-skills-copy-step-still-merges.md (Open). Proof by the Team lead, with the line taken from CLAUDE.md as committed, in a scratch copy of the repository (git archive of HEAD plus .agents/skills, not a worktree): after the old form the two trees were equal; one skill file and one skill folder were removed from the source; the new form exited 0, diff -r showed the trees equal, and sha1 sums of the 1151 files outside .claude/skills were identical before and after. Run from a folder with no .agents/skills it exited 1 and the existing .claude/skills file stayed. With .agents/skills moved aside it exited 1 and .claude/skills kept every entry. The PowerShell form was not run: no session here can. Checks: check-links all resolve, sync-agents --check up to date, root npm test 2260 of 2260.

Form Check pass 1 (R1-1): the guard test -d .agents/skills passed in a checkout whose skills were not restored, because one skill is committed. The guard is now test -d .agents/skills/using-agent-skills. Proved again by the Team lead in a fresh scratch copy: skills not restored, exit 1 and the copy untouched; skills restored with one file and one folder removed, exit 0, trees equal, 1153 files outside identical; wrong folder, exit 1, nothing removed.
<!-- SECTION:NOTES:END -->
