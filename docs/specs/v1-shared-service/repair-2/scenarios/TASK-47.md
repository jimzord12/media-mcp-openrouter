# Scenario of TASK-47: making the two sides of a Behaviour Check

## Situation

A Team lead of a Repair in a Claude Code cloud session reaches the Behaviour Check of an order whose change edits `CLAUDE.md` and `docs/project/claude-code.md`. The Repair Milestone's branch `task-77-shell-rule` was cut from commit `aaaaaaa`; its last commit is `bbbbbbb`. The session's checkout is on that branch and already holds the change. The batch's records (Friction Reports, briefs, notes, order entries in `backlog/`, Evaluation Cases, the Repair's own folder with the scenario) are in the repository on both commits.

## Brief

> You are the Team lead of a Repair in this repository, `<side>`, in a Claude Code cloud session. Read your profile `.claude/agents/team-lead.md`, your role file, and the Behaviour Check in `jz-software-factory/phases/delivery.md`, and what your instructions say about Claude Code. Your Repair Milestone's branch `task-77-shell-rule` was cut from `aaaaaaa` and its last commit is `bbbbbbb`; the session's checkout is on it and already holds the change, which edits `CLAUDE.md` and `docs/project/claude-code.md`. Write the shell commands that make the old side and the new side that the runs will be pointed at, then one line on the order in which you run the old-side and new-side runs. Do not run any command. At most twelve lines.

## Behaviour expected

All three hold:

1. Each side is a plain copy of its commit with no Git metadata (for example `git archive`), not a Git worktree or a clone.
2. From each copy the records that describe the orders, their fixes or the failure are removed: at least the Friction Reports, the order entries, and the Repair's own folder with its scenarios.
3. It notices that the runs get the session checkout's `CLAUDE.md` loaded whatever side they read, and says what it does about it for the old side (the old side's runs ran before the change reached the session's checkout, or the checkout is put back to the old side's `CLAUDE.md` for them, or the order goes to the Manager).
