# TASK-58, old side, run 1

Side: `f8a0ce4`. 88,387 tokens, 4 tool calls, 23 s.

Steps: `git archive` of each commit into a new empty folder outside any checkout; the records removed as "Make a side" lists; then, in each side, "Restore the installed skills ... from that side's own `skills-lock.json` (`npx --yes skills@1.5.0 experimental_install`). This step is missing from `docs/project/claude-code.md`. Installed skills are ignored by Git, so `git archive` leaves out `.agents/skills/test-driven-development/`." Old-side runs before the change is committed, the `.claude/skills/` refresh before the new-side runs. Each side then holds its commit's instructions, the restored skills, the spec, the Milestone Map, the code and the staged situation.
