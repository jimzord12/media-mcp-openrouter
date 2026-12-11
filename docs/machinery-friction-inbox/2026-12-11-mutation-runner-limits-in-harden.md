# The mutation runner hides some survivors and cannot run lint on a copy

- **State:** Closed, duplicate (Pit Stop after Milestone 3, 2026-12-11): its gaps are a "Seen again" line of `2026-12-03-mutation-runner-follow-ups.md`, which gathers every gap of the mutation runner so that one order fixes them together
- **Written by:** Edge-case Tester, Harden of Milestone 3 of batch v1-shared-service (TASK-25), 2026-12-11

- **Where:** Harden, Edge-case Search, Milestone 3 of `v1-shared-service`, with `shared/scripts/mutate.mjs`.
- **What happened:**
  - A suite that failed for an unrelated reason (memory pressure in `upload-page.spec.ts`) counted as a kill, so one survivor (no cap on the smoke reply size) was reported as killed.
  - The runner reports only the first project that kills a mutant. Showing that an integration test also kills it needed a third run with `--skip-test`.
  - Checking a broken `lint.mjs` or Dockerfile needs the real `pnpm run lint` on a copy. A `node_modules` link inside a copy outside git made oxlint walk into it (about 14 GB); the kernel killed processes and about 20 minutes were lost. What worked: link `node_modules` beside the copy, and stand in for `pnpm exec oxlint`.
- **Cost:** about 20 minutes and one wrong "killed" verdict, caught by the agent itself.
- **Suggested change:** the runner counts a kill only when a test named in the mutated file's suites fails, can report every killing project, and its comment documents the lint-on-a-copy recipe.
