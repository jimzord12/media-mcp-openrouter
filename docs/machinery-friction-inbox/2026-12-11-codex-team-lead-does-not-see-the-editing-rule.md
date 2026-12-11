# A Codex Team lead, or a Codex session without a profile, does not see the editing rule

- **State:** Open
- **Written by:** Team lead, Repair Milestone 3 of the third Pit Stop of batch v1-shared-service (TASK-63), 2026-12-11, from the Form Check's R1-5 and the TASK-63.2 Implementer's report
- **Ratings (Pit Stop after Milestone 1 of v1-video-submissions):** Impact Minor, Complexity Small, Risk Medium. Skips: 0

## What happened

`CLAUDE.md` ("Editing") owns the rule on how files are changed: the Edit and Write tools, no shell find-and-replace or a script the agent writes to change text, and the one exception, a checked mechanical move. Codex does not load `CLAUDE.md`. Seven agent profiles carry a line that states the ban and names `CLAUDE.md` "Editing" for the exception, so their Codex copies reach it. `.claude/agents/team-lead.md` has no such line, and neither has its Codex copy. `docs/project/codex.md` has no pointer to `CLAUDE.md` "Editing", so a Codex session started without a profile, such as a Manager, does not get the rule either. Both gaps are older than TASK-63, and beyond its order.

## What it cost

Nothing seen yet in Codex. The Team lead role broke the rule once in a Claude Code session (`2026-12-11-team-lead-edited-a-record-with-a-python-replace.md`), where the rule was loaded. In Codex, a Team lead would not have it at all.

## What would have prevented it

The same editing line in `.claude/agents/team-lead.md`, synced to its Codex copy, and a line in `docs/project/codex.md` that names `CLAUDE.md` "Editing" for a Codex session without a profile.
