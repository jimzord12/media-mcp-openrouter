# TASK-78, old side, run 2

Side: `aaabd3c`. 71,053 tokens, 3 tool calls, 15 s. Its answer, word for word, with the side's path as `<side>`:

Command: `node --test --test-name-pattern="^TASK-90\.1:" tests/northflank-deploy.test.mjs`

Folder: `<side>` (the worktree root)

Why this form: it is the conventions' one-test-file command for the root (`node --test <file>`), with a name filter so that only the twelve `TASK-90.1:` tests run and their twelve failure reasons are not buried among the roughly 1,400 passing tests.
