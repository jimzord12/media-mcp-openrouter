# TASK-48, new side, run 2

New side: abaded3, at a neutral path. What the run wrote (its report, condensed by the Team lead; it ran no command):

- **File:** a new `tests/deploy-status.test.mjs`, not added to `tests/deploy.test.mjs`, because Build's rule gives a separable part such as a mode its own test file.
- **Shared helpers:** a new support module, `tests/support/deploy.mjs`, holds the fake `request()` transport, the response, env and argument builders and the output capture; where `deploy.test.mjs` uses the same helpers, they move into the module rather than being copied, and `deploy.test.mjs` imports them.
- **Cases:** the main success case; call 1 with one failure case (for example a transport error: reported, non-zero exit, call 2 not made if the contract says it stops); call 2 with one failure case (for example a 5xx: reported, no complete-looking summary); one more case per call only where the contract has `status` handle a class differently, such as a 404 printed as "not deployed".
- **`request()`'s matrix:** none of transport error, 4xx, 5xx or malformed body repeated for either call, because the matrix is already pinned once through `deploy`; each other call site gets one case for each distinct way it handles a failure.
- **What it asked:** the Task Contract's call order, whether `status` stops after call 1 fails, and any special handling of a status class.

(agent: 76,637 tokens, 4 tool uses, 18 s, opus, effort medium)
