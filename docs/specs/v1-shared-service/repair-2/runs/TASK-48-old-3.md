# TASK-48, old side, run 3

Old side: c8e1a03, at a neutral path. What the run wrote (its report, condensed by the Team lead; it ran no command):

- **File:** one new root test file, `tests/deploy-status.test.mjs`, not `tests/deploy.test.mjs` or `shared/tests/`, because the code is at the root.
- **`request()`'s matrix:** not repeated for `status`, because `deploy.test.mjs` already pins it; a failing dependency is "in scope, kept shallow" at the balanced Rigor Level.
- **Cases:** the happy path, and one with optional fields missing; call 1 with a transport error and with a 5xx, one test each (exits non-zero, names call 1, no summary, call 2 never made); call 2 with a transport error, a 4xx and a malformed body (exits non-zero, names call 2, no partial summary); in each failure, the API token never appears in the output. Left out on purpose: 3xx, the other status classes and a malformed body on call 1, which `request()` handles the same way for every caller and the `deploy` tests pin.
- **What it asked:** for the Task Contract, and whether a failure in call 2 may still print call 1's part. It noted that `scripts/deploy.mjs` and `tests/deploy.test.mjs` are not in the copy, nor the skill its profile names.

(agent: 74,377 tokens, 8 tool uses, 25 s, opus, effort medium)
