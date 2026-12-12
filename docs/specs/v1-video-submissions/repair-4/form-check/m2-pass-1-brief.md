# Form Check of Repair Milestone 2, pass 1: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit 6978d23.

> Form Check, pass 1 of at most 5, of Repair Milestone 2 (TASK-85) of the Repair of Pit Stop 4 of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`.
>
> - Project root: `<session checkout>`, branch `task-85-scratch-files-and-tests`, reviewed commit 6978d23.
> - The change: the diff in `<diff file>` (against aaabd3c, the commit the branch was cut from). Touched paths: `docs/CONVENTIONS.md` ("Worktrees for the Implementer, the Tester and the Referee"; "Throwaway files"; "Checks by part of the repository"; "Commands that are easy to get wrong"); `.claude/agents/team-lead.md`, `tester.md`, `implementer.md`, `edge-case-tester.md`, `polisher.md` (one pointer each), with their generated copies in `.codex/agents/` (written by `node scripts/sync-agents.mjs`, never by hand; do not review the copies' form). The change has five parts, one per order.
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`:
>   - TASK-75 `2026-12-09-team-lead-scratch-notes-not-covered.md`: the Team lead's working files are throwaway files with a folder of their own.
>   - TASK-69 `2026-12-11-blind-tests-against-a-stand-in-need-a-copy-of-the-package.md` (with `2026-12-11-tester-had-no-way-to-run-blind-tests-against-a-stand-in.md`, named in its "Seen again"): tests against a stand-in, and probes that need the project's packages, run in a copy outside the worktree.
>   - TASK-78 `2026-12-11-node-test-output-buries-failing-names-in-large-files.md`: the `node --test` form that shows the failing tests of a large root test file.
>   - TASK-79 `2026-12-11-polisher-had-no-rule-for-naming-harden-test-blocks.md`: a test block is named for what it tests.
>   - TASK-81 `2026-12-10-task-contract-not-in-the-tasks-starting-commit.md`: a brief hands an Engineer the approved Task Contract itself.
> - Round 1. Lead lenses: Principle, not incident; Ownership and single source. No earlier rounds.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed "check-links: 766 files, 1754 links, all resolve". `node scripts/sync-agents.mjs --check` printed "Codex agent profiles are up to date."
> - Facts checked on this repository's Node (v26.15.0) and pnpm, so not to be doubted from reading: `node --test --test-reporter=dot <file>` prints only failed tests with their reasons; `--test-name-pattern` runs only the tests whose names match; in a `git archive` copy with each part's `node_modules` linked from the worktree, `./node_modules/.bin/vitest run --project unit <path>` runs and leaves the worktree's install unchanged.
> - Out of the change's reach: the Editing rule of `CLAUDE.md` (another order owns it); the phase files in `jz-software-factory/` (no order of this Milestone asks for a change there).
> - Two things the Implementers noticed and left, for you to weigh: (a) the bullet "Tests against a stand-in" gives plain `node --test <file>` for a root file of the copy, while "One test file" gives the form with the dot reporter; (b) "One test file" says a name pattern matches "such as the prefix they share", while "Test names" says a pattern matches a name that says what is tested.
>
> Report in your profile's format, with an APPROVED/FINDINGS verdict and each finding's severity and file:line anchor.
