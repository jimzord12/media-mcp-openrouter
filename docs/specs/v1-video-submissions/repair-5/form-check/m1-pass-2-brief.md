# Form Check of Repair Milestone 1, pass 2: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit 6342efa.

> Form Check, pass 2 of at most 5, of Repair Milestone 1 (TASK-92) of the Repair of Pit Stop 5 of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`.
>
> - Project root: `<session checkout>`, branch `task-92-contract-facts-and-repair-planning`, reviewed commit 6342efa.
> - The change: the diff in `<diff file>` (against 850aa7b, the commit the branch was cut from). Touched paths: `jz-software-factory/phases/delivery.md` (Tunable values, Task Contract Writing, Task Contract Examination, Repair Planning, Behaviour Check, Repair Milestone Closing), `jz-software-factory/roles/team-lead.md` ("Its part in Repair"), `jz-software-factory/factory-evaluation.md` ("Which orders get one"), `jz-software-factory/templates/evaluation-case-template.md` (the scenario form's measures), all Factory Core, which names no project file; and `.claude/agents/implementer.md` (the report format), a project file, with its generated copy in `.codex/agents/` (written by `node scripts/sync-agents.mjs`, never by hand; do not review the copy's form). The change has two parts, one per order.
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`:
>   - TASK-87 `2026-12-12-contract-approved-with-an-unverified-fact-about-the-database.md`: before it approves a Task Contract, the Team lead runs each fact the draft states about an outside system that its writer marks as not run.
>   - TASK-88 `2026-12-12-small-scenarios-do-not-reproduce-friction-from-long-assignments.md`: Repair Planning asks where each failure happened before it spends Behaviour Check runs.
> - Round 2. Lead lenses: The cold walk; Routing and discoverability.
> - The earlier round: pass 1's findings and what was done with each are in `docs/specs/v1-video-submissions/repair-5/form-check/m1-pass-1-report.md`.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed "check-links: 835 files, 1801 links, all resolve". `node scripts/sync-agents.mjs --check` printed "Codex agent profiles are up to date."
> - Decisions already settled (by the Team lead, in Task Cutting, examined by the Manager): a probe is one old-side run with its judge, and adds no Tunable Value; the Team lead chooses Proven by Observation or a probe in Repair Planning without the Manager, and no rule for that choice is written, because the order names both and no criterion; what happens to a marked fact that the Team lead has no means to run is not written, because the order does not ask for it.
>
> Report in your profile's format, with each finding's severity and file:line anchor. Severity is by what an agent that follows the text would do wrong; a point of taste is a Note.
