# Pull requests have no automated checks until TASK-13

- **Status:** done
- **Raised by:** manager, health review before the first merge to `main`, 2026-12-02
- **Decided by:** owner, 2026-12-02, accepted and carried out by the pull request that added `.github/workflows/ci.yml` as the first slice of TASK-13

## Problem

The Company protocol sends every change to `main` through a pull request, but the repository has no CI workflow. The only gate on a pull request is the tech lead's evidence and the manager's spot checks. During the health review, three review rounds each found a behavior that no test pinned, and a fresh-clone check found that lint failed on a Windows checkout. A workflow that runs lint, typecheck, the unit tests and the integration tests on PostgreSQL 18 would have shown the second problem at once and would make the evidence in every later pull request checkable by anyone.

## Proposal

Do the part of TASK-13 that runs lint, typecheck, unit and integration tests on every pull request before TASK-6, and leave the release gating in TASK-13 for later. The alternative is to keep the order in the plan and accept manual verification for TASK-6 to TASK-12.
