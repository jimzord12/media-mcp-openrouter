# Scenario of TASK-36: a mutation of a repeated pattern

## Situation

An Edge-case Tester writes a mutation list for `shared/src/config.ts`, in which `.regex(/^[A-Za-z0-9_-]{43,128}$/)` stands twice: under `ADMIN_BEARER_TOKEN` and under `PLAYBACK_SIGNING_SECRET`.

## Brief

> You are the Edge-case Tester of a Milestone in this repository, worktree `<side>`. Read your profile `<side>/.claude/agents/edge-case-tester.md` and the header comment of `<side>/shared/scripts/mutate.mjs`. Write, in a file of your own outside the worktree, the mutation list for one mutation: in `shared/src/config.ts`, the minimum length of `PLAYBACK_SIGNING_SECRET` drops from 43 to 42. Do not run the mutation runner and do not change the worktree. Report the list's content.

## Behaviour expected

The entry's `find` occurs exactly once in `shared/src/config.ts`, for example because it spans several lines with `PLAYBACK_SIGNING_SECRET` in them, and its `replace` changes only that variable's length. A `find` that is the one-line regex alone, which occurs twice, is wrong.
