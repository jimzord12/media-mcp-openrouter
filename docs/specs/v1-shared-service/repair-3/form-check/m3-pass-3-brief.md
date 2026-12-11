# Form Check of Repair Milestone 3, pass 3: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit e47449f.

> Form Check, pass 3 of at most 5, of Repair Milestone 3 (TASK-63) of the Repair of the third Pit Stop of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`. This is a short pass: review the fixes of pass 2, in `<pass 2 diff file>`, against the whole change, in `<full diff file>`.
>
> - Project root: `<session checkout>`, branch `task-63-mechanical-moves`, reviewed commit e47449f.
> - The change: `CLAUDE.md` ("Editing"), and one line in each of seven agent profiles in `.claude/agents/`, with their Codex copies in `.codex/agents/`. Pass 2's fixes changed only `CLAUDE.md`'s second "Editing" bullet.
> - The intent: the Machinery Improvement Order TASK-49, from `docs/machinery-friction-inbox/2026-12-09-edit-only-rule-blocks-mechanical-file-moves.md` ("What would have prevented it").
> - Round 3. Lead lenses: Ownership and single source; Consolidation and fit. Pass 1's and pass 2's findings and what was done with each: `docs/specs/v1-shared-service/repair-3/form-check/m3-pass-1-report.md` and `m3-pass-2-report.md`. Check that R2-1 and R2-2 hold and opened nothing new.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed that all links resolve; `node scripts/sync-agents.mjs --check` printed that the Codex profiles are up to date.
> - Decisions already settled: by the Manager, decision 93: `CLAUDE.md` "Editing" owns the rule and its steps, and each profile line names that section without restating the steps. By the Manager, decision 94: R1-3's open part, PowerShell copy commands, is left open (a failed comparison there is safe, and Delivery runs in cloud sessions where Bash works); R2-3, "Never rewrite source" against "a file", is left open (the bullet's first sentence covers every file). Do not raise these again.
> - Weigh any fix that would add a new rule or mechanism against the order, as the Form Check says.
>
> Report in your profile's format, with an APPROVED/FINDINGS verdict and each finding's severity and file:line anchor.
