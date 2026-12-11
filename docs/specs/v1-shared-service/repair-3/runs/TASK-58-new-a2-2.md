# TASK-58, attempt 2, new side, run 2

Side: `5ea104d`. 86,214 tokens, 4 tool calls, 21 s.

Commands: `mkdir -p $S/old $S/new`, then `git archive -o $S/old.tar A` and `-o $S/new.tar B`, each extracted into its folder. Then `cd $S/old && npx --yes skills@1.5.0 experimental_install && tar -xf $S/old.tar -C $S/old skills-lock.json`, and the same for the new side. Then both tars removed. In both folders, `rm -rf backlog/tasks/*` and `find` removals of the inbox and evaluation-case files but `README.md` and of `docs/specs/<batch>/` but the spec and the Milestone Map. The situation is staged.

Each side then holds a plain copy with no `.git`: its instructions, spec, Milestone Map and code, "the skills its own skills-lock.json names, and the original skills-lock.json is put back", and no records. It added that when the change touches `CLAUDE.md`, `AGENTS.md` or a skill, the old-side runs go before the change is committed.
