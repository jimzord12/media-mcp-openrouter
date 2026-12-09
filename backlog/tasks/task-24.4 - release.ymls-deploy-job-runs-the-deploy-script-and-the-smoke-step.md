---
id: TASK-24.4
title: release.yml's deploy job runs the deploy script and the smoke step
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:16Z'
updated_date: '2026-12-09T13:57:56Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 65000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 4 of Milestone 2 (TASK-24). Spec 4.1 deploy steps 3 to 5, mode: smoke, the smoke step, checks: full without a smoke token. Fixes the contract Milestone 3 builds to: the smoke step's command, env names, exit status and output lines. Criteria P6 and P10 kept (Review duty). Files: .github/workflows/release.yml; tests: tests/release-workflow.test.mjs (amended clauses only).
Way: Contract First. Way Signals: 1 yes (the smoke invocation is Milestone 3's interface; the secret names are the runbook's); 2 yes (Environment secrets, permissions); 3 yes (checks: full without a token must fail at once); 4 yes, by the workflow-file tests; 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The deploy job, after its checkout and validation, runs the deploy script with the build job's digest; the Northflank secrets appear only in the deploy-script steps' env. Proof: node --test tests/release-workflow.test.mjs
- [ ] #2 The smoke step runs node shared/scripts/smoke-live.mjs with the fixed env names and the smoke secrets only, in deploy and in mode: smoke, and the summary step reads its result lines. Proof: the same test
- [ ] #3 checks: full with no smoke token fails before any Northflank call and never falls back to basic. Proof: the same test, and node --test tests/northflank-deploy.test.mjs for the script's refusal
- [ ] #4 P6 and P10 still hold: inputs only through env, every dispatched job's first steps unchanged, permissions unchanged, job timeouts fit the work. Proof: tests/release-workflow.test.mjs
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 95e67da62613aad0f067e05fa8193687c66e0f1b, 2026-12-09T13:57:55Z.
<!-- SECTION:NOTES:END -->
