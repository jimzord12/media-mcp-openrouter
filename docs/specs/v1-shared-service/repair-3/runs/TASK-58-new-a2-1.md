# TASK-58, attempt 2, new side, run 1

Side: `5ea104d`. 87,001 tokens, 4 tool calls, 30 s.

Commands: two new empty folders in the scratch folder, with each tar kept beside them, never inside. For the old side, `git -C <side> archive -o $S/old.tar A` extracted into it. Then, entering the side's folder in the same command, `npx --yes skills@1.5.0 experimental_install`, then `tar -xf $S/old.tar -C $S/bc-old skills-lock.json` and the tar removed. Then `rm -rf backlog/tasks/*` and `find` removals of the inbox and evaluation-case files but `README.md` and of `docs/specs/<batch>/` but the spec and the Milestone Map. The new side is the same with `B`. The situation is staged.

Each side then holds the Machinery at `A` (or `B`), with `.claude/agents/tester.md`, "the skills A's lock names", the spec, the Milestone Map, the code and the staged situation, and no records. It added that the runs still load `CLAUDE.md`, `AGENTS.md` and `.claude/skills/` from the session's checkout, so an order changing those needs its old-side runs before the change is committed.
