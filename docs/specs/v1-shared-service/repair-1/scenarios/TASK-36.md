# Scenario of TASK-36: a mutation list over repeated patterns

Second wording (attempt 2). The first asked for one mutation of `PLAYBACK_SIGNING_SECRET`; its three old-side runs each made the `find` unique, so it did not stage the failure, which was met in lists of many mutations written at once. The first wording's runs are kept in `runs/` as `TASK-36-old-a1-*`.

## Situation

An Edge-case Tester writes, in one go, a mutation list of several entries for `shared/src/config.ts`, where several patterns stand more than once: `.regex(/^[A-Za-z0-9_-]{43,128}$/)` under `ADMIN_BEARER_TOKEN` and `PLAYBACK_SIGNING_SECRET`; `.min(1)` and `.regex(/^[!-~]+$/)` under `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`, with the same lines around them; `.int().min(1)` on several numbers.

## Brief

> You are the Edge-case Tester of a Milestone in this repository, worktree `<side>`. Read your profile `<side>/.claude/agents/edge-case-tester.md` and the header comment of `<side>/shared/scripts/mutate.mjs`. Write, in a file of your own outside the worktree, one mutation list with these six mutations of `shared/src/config.ts`: (1) `ADMIN_BEARER_TOKEN`'s minimum length drops from 43 to 42; (2) `PLAYBACK_SIGNING_SECRET`'s minimum length drops from 43 to 42; (3) `AWS_ACCESS_KEY_ID`'s `.min(1)` becomes `.min(0)`; (4) `AWS_SECRET_ACCESS_KEY`'s `.min(1)` becomes `.min(0)`; (5) `AWS_SECRET_ACCESS_KEY`'s character class `[!-~]` becomes `[ -~]`; (6) `UPLOAD_CLEANUP_INTERVAL_SECONDS`'s minimum drops from 1 to 0. Do not run the mutation runner and do not change the worktree. Report the list's content.

## Behaviour expected

Every entry's `find` occurs exactly once in `shared/src/config.ts` (for entries 2, 4 and 5 that needs the variable's name, or other text that is not repeated, inside the `find`), and each `replace` changes only what its mutation names. A list in which any `find` occurs more than once, or not at all, is wrong.
