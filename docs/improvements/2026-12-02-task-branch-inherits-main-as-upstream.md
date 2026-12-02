# A task branch cut from origin/main tracks main

- **Status:** proposed
- **Raised by:** tech lead, TASK-6, 2026-12-02

## Problem

A harness worktree starts on its own `worktree-agent-<id>` branch, so the tech lead cuts the task branch from `origin/main`. `git switch -c task-N-name origin/main` sets `origin/main` as the upstream, and a bare `git push` from that branch would then target `main`, which the protocol forbids. TASK-6 caught it and ran `git branch --unset-upstream`.

## Proposal

Say in the protocol's lifecycle step 2 and the tech-lead profile to cut the branch with `git switch --no-track -c task-N-name origin/main` and to push the first time with `git push -u origin task-N-name`.
