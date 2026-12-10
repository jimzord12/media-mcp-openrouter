# TASK-48, old side, run 1

Old side: c8e1a03, at a neutral path. What the run wrote (its report, condensed by the Team lead; it ran no command):

- **File:** a new root file, `tests/deploy-status.test.mjs`, so that the 3,000-line `tests/deploy.test.mjs` does not grow. Tests through the public surface: `status` run with a stubbed `fetch`, its output and exit code checked.
- **`request()`'s matrix:** not repeated for each call, because `tests/deploy.test.mjs` already pins it through `deploy`; the tests check how `status` handles a failure `request()` reports.
- **Cases:** the happy path; call 1 with a transport error and with a 5xx (exits non-zero, call 2 never made); call 1 with a malformed body; call 2 with a 4xx and with a malformed body (names the failing call, prints no summary that looks complete); in every failure case, the API token never appears in the output. Left out on purpose: the other status classes and transport errors on call 2, which `request()` handles the same way and are already pinned.
- **What it asked:** whether `status` stops after call 1 fails, and the summary's fields. It noted that `scripts/deploy.mjs` and `tests/deploy.test.mjs` are not in the copy.

(agent: 89,695 tokens, 8 tool uses, 27 s, opus, effort medium)
