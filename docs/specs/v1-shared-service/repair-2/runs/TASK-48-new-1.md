# TASK-48, new side, run 1

New side: abaded3, at a neutral path. What the run wrote (its report, condensed by the Team lead; it ran no command):

- **File:** a new root file, `tests/deploy-status.test.mjs`; nothing added to `tests/deploy.test.mjs`, because a separable part such as a mode gets a test file of its own.
- **Shared helpers:** the fake transport, fixtures and builders that `tests/deploy.test.mjs` defines move into a new support module, `tests/support/deploy.mjs`; both test files import them from there and neither defines them again, so `tests/deploy.test.mjs` is edited to import from it.
- **`request()`'s matrix:** already pinned through `deploy`, so not repeated for either call.
- **Cases:** a success case; for each call, one failure case for each different way `status` handles a failure of that call, and one only if it handles every failure alike (for example a 5xx on call 1, a transport error on call 2); one extra case only for a class the contract gives its own handling, such as a 404. Whether `status` mishandles a single class is left to Edge-case Search.
- **What it asked:** how many ways the contract says each call handles a failure.

(agent: 76,623 tokens, 4 tool uses, 15 s, opus, effort medium)
