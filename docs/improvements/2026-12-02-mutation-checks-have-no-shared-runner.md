# Mutation checks have no shared runner

- **Status:** accepted
- **Raised by:** tech lead, TASK-6, 2026-12-02, from the tester's and the round 2 reviewer's reports
- **Decided by:** manager, 2026-12-02, the script is the first slice of TASK-7, so that task's tester and reviewers use it

## Problem

The tester and both reviewers each built their own way to apply a mutation in a scratch copy, run the unit and integration suites, and restore the file. The tester wrote a throwaway runner with mutation lists in JSON. One reviewer's first run edited nothing because .NET file APIs resolved a relative path against the process directory instead of the PowerShell location. Across TASK-6, about 90 mutations were run this way, each time with fresh tooling.

## Proposal

Add a small script under `shared/scripts/` that takes a list of exact-string mutations (file, find, replace), works only in a `.review-*` copy with absolute paths, runs both test projects for each mutation, restores the file, and prints which mutations survived. Testers and reviewers then share one recipe. The alternative is a few lines in the tester and reviewer profiles describing the absolute-path pitfall.
