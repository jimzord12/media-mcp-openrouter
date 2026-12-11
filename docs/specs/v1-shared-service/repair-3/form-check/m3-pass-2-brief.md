# Form Check of Repair Milestone 3, pass 2: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit 15e6ce3.

> Form Check, pass 2 of at most 5, of Repair Milestone 3 (TASK-63) of the Repair of the third Pit Stop of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`.
>
> - Project root: `<session checkout>`, branch `task-63-mechanical-moves`, reviewed commit 15e6ce3.
> - The change: the diff in `<diff file>`, from before the Repair Milestone. Touched paths: `CLAUDE.md` ("Editing"), and one line in each of seven agent profiles in `.claude/agents/` (edge-case-tester, implementer, polisher, product-analyst, release-engineer, solutions-architect, tester), with their Codex copies in `.codex/agents/`, written by `node scripts/sync-agents.mjs`.
> - The intent: the change carries out the Machinery Improvement Order TASK-49, which asks for its Friction Report's "What would have prevented it", read in the report itself: `docs/machinery-friction-inbox/2026-12-09-edit-only-rule-blocks-mechanical-file-moves.md`. The report `docs/machinery-friction-inbox/2026-12-11-team-lead-edited-a-record-with-a-python-replace.md` informs it: a script an agent writes to change text stays forbidden.
> - Round 2. Lead lenses: The cold walk; Routing and discoverability. Pass 1's findings and what was done with each are in `docs/specs/v1-shared-service/repair-3/form-check/m3-pass-1-report.md`; check that each taken fix holds and opened nothing new.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed that all links resolve. `node scripts/sync-agents.mjs --check` printed that the Codex profiles are up to date. The Team lead ran `git diff --no-index --exit-code` on two files differing only by a CR: it exited 1.
> - Decisions already settled (by the Manager, decision 93): `CLAUDE.md` "Editing" owns the rule and its steps. Each profile line names that section so a Codex agent, which does not load `CLAUDE.md`, finds the steps from its synced profile; the profile lines do not restate the steps.
> - Weigh any fix that would add a new rule or mechanism against the order, as the Form Check says.
>
> Report in your profile's format, with an APPROVED/FINDINGS verdict and each finding's severity and file:line anchor.
