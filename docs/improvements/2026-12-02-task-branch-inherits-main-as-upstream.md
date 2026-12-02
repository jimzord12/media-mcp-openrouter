# A task branch cut from origin/main tracks main

- **Status:** done
- **Raised by:** tech lead, TASK-6, 2026-12-02
- **Decided by:** owner, 2026-12-02, through the first retrospective, with a stronger fix than the one proposed: `branch.autoSetupMerge` is `false` in the working checkout and its worktrees, so a new branch never tracks `main`, and `main` is protected on GitHub so that it only changes through a pull request. A fresh clone needs the Git setting again.

## Problem

A harness worktree starts on its own `worktree-agent-<id>` branch, so the tech lead cuts the task branch from `origin/main`. `git switch -c task-N-name origin/main` sets `origin/main` as the upstream, and a bare `git push` from that branch would then target `main`, which the protocol forbids. TASK-6 caught it and ran `git branch --unset-upstream`.

## Proposal

Say in the protocol's lifecycle step 2 and the tech-lead profile to cut the branch with `git switch --no-track -c task-N-name origin/main` and to push the first time with `git push -u origin task-N-name`.
