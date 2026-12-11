# Form Check of Repair Milestone 2, pass 2: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit 78b9353.

> Form Check, pass 2 of at most 5, of Repair Milestone 2 (TASK-62) of the Repair of the third Pit Stop of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`.
>
> - Project root: `<session checkout>`, branch `task-62-repair-checks`, reviewed commit 78b9353.
> - The change: the whole diff in `<diff file>`; the fixes since pass 1 alone in `<fix file>`. Touched paths: `docs/project/claude-code.md` (the "Make a side of a Behaviour Check" row), `jz-software-factory/phases/delivery.md` ("Form Check"), `jz-software-factory/roles/team-lead.md` ("What it decides", "What it sends up"), `jz-software-factory/roles/manager.md` (its decisions on Form Check findings).
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`: TASK-58 `2026-12-10-behaviour-check-side-has-no-installed-skills.md`; TASK-59 `2026-12-10-form-check-fixes-open-new-findings-to-the-pass-limit.md`.
> - Round 2. Lead lenses: The cold walk; Routing and discoverability. Pass 1's findings and what was done with each are in `docs/specs/v1-shared-service/repair-3/form-check/m2-pass-1-report.md`; check that each one taken is resolved and that its fix opened nothing new.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed that all links resolve.
> - Decisions already settled (by the Manager, decision 91): a Behaviour Check side has no `.git`, so the restore's change to `skills-lock.json` is undone there by extracting that file again from the side's own archive, not by `git checkout`. The Team lead tried the restore and re-extract on a plain copy: the restore installed `test-driven-development` among the skills, and the re-extracted lock file matched the commit's byte for byte.
>
> Report in your profile's format, with an APPROVED/FINDINGS verdict and each finding's severity and file:line anchor.
