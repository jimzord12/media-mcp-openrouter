# Agents still run pnpm and Vitest through an unpinned `npx`

- **State:** Watching: Repair Milestone 1 of the third Pit Stop (TASK-61, PR #93) put pnpm 12.25.1 on a cloud session's PATH through the setup script, had every brief give its checks as exact commands, and had the Team lead write a Friction Report for each break of a Machinery rule it finds; Proven by Observation. The pnpm half was observed in two fresh sessions (Manager decision 89); the briefs and the agents' commands of the next Milestone settle the rest at the next Pit Stop
- **Triage Card (Pit Stop after Milestone 3):** card 1 of 5; the Manager recommends Fix Now
- **Written by:** Manager, Pit Stop after Milestone 3 of batch v1-shared-service, 2026-12-11, from TASK-25's backlog notes and the Team lead session's transcript, read at Inbox Reading
- **Ratings (Pit Stop after Milestone 3):** Impact Critical, Complexity Small, Risk Medium. Skips: 0

## What happened

In Milestone 3 (TASK-25), two Implementers ran checks against the conventions' rule "A tool runs as the project installs it", which TASK-45's change (PR #84) wrote and every Engineer profile points to:

- The Implementer of Review Fixes Round 1 ran `npx --yes pnpm@latest --version` and `npx vitest run --project integration ...`.
- The Implementer of Round 2's minor findings ran `npx pnpm run format`, `lint`, `typecheck`, `test` and `test:integration`, and `npx vitest run ...`. Its report says: "The brief gave no pinned command form."

The `pnpm` fetched was the real package, at an unpinned version (12.29.0, not the pinned 12.25.1). `vitest` most likely resolved to the local install. No unrelated package ran this time. The Team lead re-ran the checks with the installed pnpm, and wrote the departure only in TASK-25's backlog notes, not as a Friction Report.

The Manager's Inbox Reading checked the transcript from Polish's end to Close. Build, Harden and most of Polish were not read.

## What it cost

Nothing broke. But registry code at a version nobody chose ran in a session that can push, which is the risk TASK-45 was ordered to remove. Its Proof by Observation (decision 62) failed: the Watching report `2026-12-09-bare-npx-fetched-an-unrelated-package.md` closes, not fixed, with this report carrying it on.

## What would have prevented it

- pnpm installed at the pinned version on the cloud environment's `PATH` by the setup script, as Node 26 is, so `pnpm` runs without `npx`.
- The Team lead's briefs to Engineers giving the exact command forms of the part they work in, so an agent never has to guess one.
- A Team lead writing a Friction Report, not only a backlog note, when an agent breaks a rule of the conventions.
