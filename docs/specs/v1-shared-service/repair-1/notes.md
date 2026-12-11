# Milestone Notes of the Repair of the first Pit Stop

## Rejected options

- The setup script on the "Default" environment: a repository's script does not belong on an environment every repository uses. A personal environment `media-mcp-openrouter` was made instead (Manager decision 47).
- A permission rule for force pushes: the project never force pushes (the Repair brief).

## Traps

- A Behaviour Check side made with `git worktree` shows the run the branch names and deleted files; a side holding earlier Milestones' records hands the run the answer. Make each side a plain copy of its commit, records removed (see [runs/README.md](runs/README.md)).
- An Agent-tool sub-agent gets the session checkout's `CLAUDE.md` and `AGENTS.md` loaded, whatever side it is pointed at. Run every old side of an order that changes them before they change.
- A session's profiles are loaded when it starts: this Repair's profile changes reach only the next session, so its own Engineers still run as `general-purpose` agents told to follow their profile.
- A side copied without installed dependencies sends an agent that wants a tool to `npx <name>`, which can fetch an unrelated package of that name. Link the session checkout's `node_modules` into each run's copy.
- To see whether a run read a planted file, set the file's access time before its change time; the mount's `relatime` then shows a read.
- The skills restore rewrites `skills-lock.json`; undo it with `git checkout -- skills-lock.json`.

## Left out on purpose

- The repository setting that deletes head branches on merge: the owner's.

## How the work is proven

Behaviour Checks for each order with a scenario; Proven by Observation for TASK-28 and TASK-39; the Form Check for form. See [plan.md](plan.md) and each Milestone's evidence.
