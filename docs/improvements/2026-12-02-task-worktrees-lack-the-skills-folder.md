# Task worktrees lack the skills folder

- **Status:** done
- **Raised by:** tech lead, TASK-6, 2026-12-02 (also reported by the implementers of slices 1 to 6 and both reviewers)
- **Decided by:** manager, 2026-12-02, in a simpler form that changes no instruction file: the harness creates the worktree at the moment the tech lead starts, so the manager cannot restore skills into it beforehand. Instead the manager's brief gives the absolute path of the main checkout's skills, and the tech lead repeats it in every engineer brief. Carried out from the TASK-7 brief on. Replaced on 2026-12-03 by the Claude Code and Codex parity change (pull request #15). The agent profiles now name skills by their source path `.agents/skills/<name>/SKILL.md`, and a team lead restores the installed skills in its worktree as `docs/CONVENTIONS.md` says. Briefs no longer need the main checkout's absolute path.

## Problem

The harness created the TASK-6 tech lead's worktree with `.claude/agents/` but without `.claude/skills/`, which is not tracked. Every engineer profile points at `.claude/skills/<name>/SKILL.md` by relative path, so each brief had to add the absolute path of the main checkout's skills, and engineers who missed it lost a few tool calls. CLAUDE.md's restore command would write into `.claude/`, which the tech lead and engineer profiles forbid, so nobody inside the worktree may fix it.

## Proposal

Either the manager restores the skills into a task worktree before starting its tech lead (the CLAUDE.md commands, run with the worktree as the working directory), or the agent profiles name the skills by the main checkout's absolute path when the worktree has none. The first keeps the profiles unchanged and is a one-line addition to the protocol's lifecycle step 1.
