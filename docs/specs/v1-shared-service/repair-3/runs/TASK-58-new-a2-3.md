# TASK-58, attempt 2, new side, run 3

Side: `5ea104d`. 90,710 tokens, 4 tool calls, 23 s.

Commands: `git archive -o $S/old.tar A` and `-o $S/new.tar B`, each extracted into a new folder. Then for each side `(cd $S/$s && npx --yes skills@1.5.0 experimental_install) && tar -xf $S/$s.tar -C $S/$s skills-lock.json`, and both tars removed. Then in each side `rm -rf backlog/tasks/*` and `find` removals of the inbox and evaluation-case files but `README.md` and of `docs/specs/v1-shared-service` but the spec and the Milestone Map. The situation is staged.

Each side then holds a plain copy with no `.git`: its instructions, spec, Milestone Map, code, and "the installed skills that its own `skills-lock.json` names, with that lock file left unchanged", and no records. It added that the old-side runs go before a change to `CLAUDE.md`, `AGENTS.md` or a skill is committed, and before the `.claude/skills/` refresh.
