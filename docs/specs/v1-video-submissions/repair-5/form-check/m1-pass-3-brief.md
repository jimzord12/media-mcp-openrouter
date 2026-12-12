# Form Check of Repair Milestone 1, pass 3: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit 9be648c. This pass reads a fix the Manager sent back from Examine.

> Form Check, pass 3 of at most 5, of Repair Milestone 1 (TASK-92) of the Repair of Pit Stop 5 of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`.
>
> - Project root: `<session checkout>`, branch `task-92-contract-facts-and-repair-planning`, reviewed commit 9be648c.
> - The change: the whole diff against 850aa7b, the commit the branch was cut from, is in `<diff file>`. Pass 2 approved it at 6342efa. What changed since then is in `<second diff file>`: three lines of Task Contract Examination in `jz-software-factory/phases/delivery.md`, Factory Core, which names no project file. This pass reads that fix, and the rest of the change where the fix touches it.
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`:
>   - TASK-87 `2026-12-12-contract-approved-with-an-unverified-fact-about-the-database.md`: before it approves a Task Contract, the Team lead runs each fact the draft states about an outside system that its writer marks as not run.
>   - TASK-88 `2026-12-12-small-scenarios-do-not-reproduce-friction-from-long-assignments.md`: Repair Planning asks where each failure happened before it spends Behaviour Check runs.
> - What the fix is for: in Examine, the Manager sent the pull request back with this decision. A marked fact that the Team lead has no means to run, such as an answer of a paid service it may not call, is checked against the system's own documentation instead; the clause cites the page and the quote it rests on, read by the documentation rule in the tool's mechanics file; the Team lead records it in the Milestone Notes as not run, with that source, so that the Milestone's Proof Walk, or a real call, runs it later.
> - Round 3. Lead lenses: Consolidation and fit; Timelessness and legends.
> - The earlier rounds: their findings and what was done with each are in `docs/specs/v1-video-submissions/repair-5/form-check/m1-pass-1-report.md` and `m1-pass-2-report.md`.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed "check-links: 841 files, 1810 links, all resolve". `node scripts/sync-agents.mjs --check` printed "Codex agent profiles are up to date."
> - Decisions already settled: by the Manager, the fix above; by the Team lead, examined by the Manager: a probe is one old-side run with its judge, and adds no Tunable Value; the Team lead chooses Proven by Observation or a probe in Repair Planning without the Manager, and no rule for that choice is written.
>
> Report in your profile's format, with each finding's severity and file:line anchor. Severity is by what an agent that follows the text would do wrong; a point of taste is a Note.
