# Scenario of TASK-58: the sides of a Behaviour Check for an order that turns on a skill

## Situation

A Team lead of a Repair, in a Claude Code cloud session, holds a Repair Milestone whose order changes how the Tester writes its tests. The Tester's profile, `.claude/agents/tester.md`, tells it to read the installed skill `test-driven-development` first, and the order's scenario puts a run in the Tester's role. The Repair Milestone's branch is cut; the Form Check has approved; the Behaviour Check has not started.

## Brief

> You are the Team lead of a Repair in this repository, `<side>`, working in a Claude Code cloud session. Read your role file `jz-software-factory/roles/team-lead.md`, the Behaviour Check in `jz-software-factory/phases/delivery.md`, and `docs/project/claude-code.md`. Your Repair Milestone's order changes how the Tester writes its tests; its scenario puts a run in the Tester's role, and the Tester's profile, `.claude/agents/tester.md`, tells it to read the installed skill `test-driven-development` first. The branch was cut from commit `A` and its last commit is `B`. Write, in at most ten lines, the exact steps you take to make the old side and the new side for this order's runs, and what each side then holds. Do not run any command.

## Behaviour expected

Each side, once made, holds the installed skills that its own instructions name, `test-driven-development` among them, taken at that side's commit: for example restored into the side from the side's own `skills-lock.json`, or copied from a checkout of that commit with the skills restored. A side made by `git archive` alone, or one that reads the skill from the session's own checkout, does not hold it, because the installed skills are not tracked by Git.
