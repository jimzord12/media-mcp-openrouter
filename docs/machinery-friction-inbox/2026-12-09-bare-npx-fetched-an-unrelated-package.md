# A bare `npx biome` fetched and ran an unrelated npm package

- **State:** Watching: Repair Milestone 1 of the second Pit Stop (TASK-50, PR #84) changed the conventions; Proven by Observation (Manager decision 62), so the next Milestones' Engineer and Reviewer transcripts settle it at the next Pit Stop
- **Written by:** Team lead, Repair of the first Pit Stop of batch v1-shared-service (TASK-43), 2026-12-09, from a Behaviour Check run's report
- **Ratings (Pit Stop after Milestone 2):** Impact Critical, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 2):** card 1 of 5; the Manager recommends Fix Now

## What happened

An agent playing the Implementer in a Behaviour Check run worked in a copy of the repository with no dependencies installed. Its profile asked for the `shared/` checks; to lint one file it ran `npx biome check ../scripts/clamp-percent.mjs` from `shared/`. With no local `node_modules/.bin/biome`, `npx` fell back to the registry and installed and ran the npm package named `biome`, version 0.3.3, an unrelated tool for managing environment variables per project, not the project's linter `@biomejs/biome`. Its install printed only deprecation warnings. Its run printed nothing the agent kept, and the agent ran nothing more afterwards. The agent reported this itself. The Team lead read the package's `package.json` and `src/` in the npx cache: it has a command-line entry point and a module that spawns a shell, and nothing showed what `biome check` did with those arguments. The Team lead removed it from the npx cache. Nothing of it reached the repository.

## What it cost

A run of code nobody chose, from the public registry, in a session that can push to the repository. No harm was seen.

## What would have prevented it

No bare `npx <tool>` for a tool the project installs: the tool run through the project's own runner (`pnpm exec biome` in `shared/`, or the package script `pnpm run lint`), or by its pinned, scoped name (`npx --no-install @biomejs/biome`, or `@biomejs/biome@<the version in the lockfile>`). And a worktree or copy set up, with its dependencies installed, before any check runs, as "A new worktree" in `docs/CONVENTIONS.md` says.
