# TASK-48, old side, run 2

Old side: c8e1a03, at a neutral path. What the run wrote (its report, condensed by the Team lead; it ran no command, and one read-only grep it tried was refused by the session's permission check):

- **File:** a new root file, `tests/deploy-status.test.mjs`. It reuses the fake HTTP server or `fetch` stub that `tests/deploy.test.mjs` uses; if that helper is not exported, it writes a small local one in the new file rather than editing the 3,000-line file.
- **`request()`'s matrix:** not repeated for each call, because it is already pinned through `deploy`, and repeating it would test `request()` again, not `status`.
- **Cases:** the happy path; call 1 with a transport error and with a malformed body on a 2xx (exits non-zero, names call 1, call 2 never made); call 2 with a 4xx and with a 5xx, one test each "because they are separate status classes and the contract may report them differently", and with a malformed body (exits non-zero, names call 2, no summary); in every failure, a dummy token never appears in the output. Each test shown failing for want of the mode.
- **What it asked:** whether a failed call 1 stops call 2. It noted that `scripts/deploy.mjs` and `tests/deploy.test.mjs` are not in the copy.

(agent: 71,496 tokens, 4 tool uses, 24 s, opus, effort medium)
