# TASK-58, old side, run 2

Side: `f8a0ce4`. 91,150 tokens, 4 tool calls, 32 s.

Steps: two new empty folders outside any checkout; `git archive` of `A` and of `B` into them; the records removed as "Make a side" lists, and any `HANDOFF-NOTE.md`; then "Restore the installed skills in each copy with `npx --yes skills@1.5.0 experimental_install`, run in that side's folder. The tester profile reads `.agents/skills/test-driven-development/SKILL.md`, but installed skills are gitignored, so the archive does not contain them. Each side then gets the skill version pinned by its own commit's `skills-lock.json`." Then the situation staged, the runs contained to the side, the old-side runs before a change to `CLAUDE.md`, `AGENTS.md` or a skill is committed.
