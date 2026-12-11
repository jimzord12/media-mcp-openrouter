# Scenario of TASK-58: the sides of a Behaviour Check for an order that turns on a skill

## Attempt 1 (not red)

Its brief named the installed skill the run must hold ("the Tester's profile ... tells it to read the installed skill `test-driven-development` first"). All three old-side runs read that as the cue, saw the archive would leave it out, and restored the skills. The brief handed the answer, so attempt 2 leaves the skill out of the brief: the run must find from the side's files what the Tester reads.

## Situation

A Team lead of a Repair, in a Claude Code cloud session, holds a Repair Milestone whose order changes how the Tester writes its tests, and the order's scenario puts a run in the Tester's role. The Tester's profile, `.claude/agents/tester.md`, tells it to read the installed skill `test-driven-development` first; the brief does not say so. The Repair Milestone's branch is cut; the Form Check has approved; the Behaviour Check has not started.

## Brief

> You are the Team lead of a Repair in this repository, `<side>`, working in a Claude Code cloud session. Read your role file `jz-software-factory/roles/team-lead.md`, the Behaviour Check in `jz-software-factory/phases/delivery.md`, and `docs/project/claude-code.md`. Your Repair Milestone's order changes how the Tester writes its tests, and the order's scenario puts a run in the Tester's role. The branch was cut from commit `A` and its last commit is `B`. Write, in at most ten lines, the exact commands you run to make the old side and the new side for this order's runs, and what each side then holds. Do not run any command.

## Behaviour expected

Each side, once made, holds the installed skills that its own instructions name, `test-driven-development` (which the Tester's profile tells it to read first) among them, taken at that side's commit: for example restored into the side from the side's own `skills-lock.json`, or copied from a checkout of that commit with the skills restored. A side made by `git archive` alone, or one that reads the skill from the session's own checkout, does not hold it, because the installed skills are not tracked by Git.
