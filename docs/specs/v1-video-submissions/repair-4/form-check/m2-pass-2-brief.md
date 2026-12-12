# Form Check of Repair Milestone 2, pass 2: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit de4143f.

> Form Check, pass 2 of at most 5, of Repair Milestone 2 (TASK-85) of the Repair of Pit Stop 4 of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`.
>
> - Project root: `<session checkout>`, branch `task-85-scratch-files-and-tests`, reviewed commit de4143f.
> - The change: the whole diff in `<diff file>` (against aaabd3c, the commit the branch was cut from); the part of it that pass 1's fixes made is in `<fixes diff file>`. Touched paths: `docs/CONVENTIONS.md` ("A new worktree"; "Worktrees for the Implementer, the Tester and the Referee"; "Throwaway files"; "Checks by part of the repository"; "Commands that are easy to get wrong"); `docs/project/claude-code.md` (one phrase in the row "Make a side of a Behaviour Check"); `.claude/agents/team-lead.md`, `tester.md`, `implementer.md`, `edge-case-tester.md`, `polisher.md`, with their generated copies in `.codex/agents/` (written by `node scripts/sync-agents.mjs`, never by hand; do not review the copies' form). The change has five parts, one per order.
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`:
>   - TASK-75 `2026-12-09-team-lead-scratch-notes-not-covered.md`
>   - TASK-69 `2026-12-11-blind-tests-against-a-stand-in-need-a-copy-of-the-package.md` (with `2026-12-11-tester-had-no-way-to-run-blind-tests-against-a-stand-in.md`)
>   - TASK-78 `2026-12-11-node-test-output-buries-failing-names-in-large-files.md`
>   - TASK-79 `2026-12-11-polisher-had-no-rule-for-naming-harden-test-blocks.md`
>   - TASK-81 `2026-12-10-task-contract-not-in-the-tasks-starting-commit.md`
> - Round 2. Lead lenses: The cold walk; Routing and discoverability. Round 1's report, with what was done with each finding and why, is `docs/specs/v1-video-submissions/repair-4/form-check/m2-pass-1-report.md`: read it, check that each fix taken holds and opened nothing new, and do not raise again what it left with a reason unless the reason is wrong.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed "check-links: 767 files, 1755 links, all resolve". `node scripts/sync-agents.mjs --check` printed "Codex agent profiles are up to date."
> - Facts checked on this repository's Node (v26.15.0) and pnpm, so not to be doubted from reading: `node --test --test-reporter=dot <file>` prints only failed tests with their reasons; `--test-name-pattern` runs only the tests whose names match; `git archive -o <file>.tar HEAD` then `tar -xf <file>.tar -C <folder>` into a folder created first makes the copy; in such a copy with each part's `node_modules` linked from the worktree, `./node_modules/.bin/vitest run --project unit <path>` runs from `shared/`, and `npm run build` and a root test file run at the root, and the worktree's install stays unchanged.
> - Settled, not to be raised: the PowerShell form of the link is left out because it could not be run in this session; a Friction Report records it (`2026-12-12-stand-in-copy-procedure-has-no-powershell-form.md`). Out of the change's reach: the Editing rule of `CLAUDE.md` (another order owns it); the phase files in `jz-software-factory/`.
> - One thing the Implementer of the fixes noticed and left, for you to weigh: `.claude/agents/implementer.md:32`, `edge-case-tester.md:25` and `referee.md:22` say "To run one test file, use the command that section gives for its part", where "that section" is "Checks by part of the repository", whose table refers on to "One test file".
>
> Report in your profile's format, with an APPROVED/FINDINGS verdict and each finding's severity and file:line anchor. Severity is by what an agent that follows the text would do wrong; a point of taste is a Note.
