# Form Check of Repair Milestone 3, pass 2: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit 71b735b.

> Form Check, pass 2 of at most 5, of Repair Milestone 3 (TASK-86) of the Repair of Pit Stop 4 of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`.
>
> - Project root: `<session checkout>`, branch `task-86-reviewer-briefs-and-proof-walk`, reviewed commit 71b735b.
> - The change: the whole diff in `<diff file>` (against 07aa7af, the commit the branch was cut from); the part of it that pass 1's fixes made is in `<fixes diff file>`. Touched paths: `jz-software-factory/roles/reviewer.md` ("How a Reviewer is briefed", one new bullet); `jz-software-factory/phases/planning.md` (Spec Review, "Run by") and `jz-software-factory/phases/decomposition.md` (Milestone Map Review, "Run by"), one pointer each; these three are Factory Core and name no project file; `.claude/agents/reviewer.md` ("Method for a Milestone", step 5); `.claude/agents/edge-case-tester.md` ("The Proof Walk", the bullet on proofs able to fail); with the generated copies in `.codex/agents/` (written by `node scripts/sync-agents.mjs`, never by hand; do not review the copies' form). The change has three parts, one per order.
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`:
>   - TASK-76 `2026-12-11-brief-verdict-words-differ-from-reviewer-template.md`
>   - TASK-80 `2026-12-11-reviewer-compares-with-evidence-not-yet-written.md`
>   - TASK-77 `2026-12-11-no-reference-proof-walk-shows-its-proofs-able-to-fail.md`
> - Round 2. Lead lenses: The cold walk; Routing and discoverability. Round 1's report, with what was done with each finding and why, is `docs/specs/v1-video-submissions/repair-4/form-check/m3-pass-1-report.md`: read it, check that each fix taken holds and opened nothing new, and do not raise again what it left with a reason unless the reason is wrong.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed "check-links: 784 files, 1761 links, all resolve". `node scripts/sync-agents.mjs --check` printed "Codex agent profiles are up to date."
> - Decisions already settled (by the Manager, in Task Examination): TASK-77's profile line names the path under `docs/specs/` that the order names, and says it is a worked example to follow in form, not a file to edit.
>
> Report in your profile's format. Severity is by what an agent that follows the text would do wrong; a point of taste is a Note.
