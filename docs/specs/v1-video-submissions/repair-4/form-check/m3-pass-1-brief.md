# Form Check of Repair Milestone 3, pass 1: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit a92ee16.

> Form Check, pass 1 of at most 5, of Repair Milestone 3 (TASK-86) of the Repair of Pit Stop 4 of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`.
>
> - Project root: `<session checkout>`, branch `task-86-reviewer-briefs-and-proof-walk`, reviewed commit a92ee16.
> - The change: the diff in `<diff file>` (against 07aa7af, the commit the branch was cut from). Touched paths: `jz-software-factory/roles/reviewer.md` ("How a Reviewer is briefed", one new bullet; this file is Factory Core and names no project file); `.claude/agents/reviewer.md` ("Method for a Milestone", step 5); `.claude/agents/edge-case-tester.md` ("The Proof Walk", the bullet on proofs able to fail); with the generated copies in `.codex/agents/` (written by `node scripts/sync-agents.mjs`, never by hand; do not review the copies' form). The change has three parts, one per order.
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`:
>   - TASK-76 `2026-12-11-brief-verdict-words-differ-from-reviewer-template.md`: the verdict words have one source, the Reviewer's report template, which briefs do not restate.
>   - TASK-80 `2026-12-11-reviewer-compares-with-evidence-not-yet-written.md`: the Reviewer's comparison step names a source that exists at Review time.
>   - TASK-77 `2026-12-11-no-reference-proof-walk-shows-its-proofs-able-to-fail.md`: a reference Proof Walk that shows its proofs able to fail is named.
> - Round 1. Lead lenses: Principle, not incident; Ownership and single source. No earlier rounds.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed "check-links: 783 files, 1759 links, all resolve". `node scripts/sync-agents.mjs --check` printed "Codex agent profiles are up to date."
> - Decisions already settled (by the Manager, in Task Examination): TASK-77's profile line names the path under `docs/specs/` that the order names, and says it is a worked example to follow in form, not a file to edit; copying the walk into a support module goes beyond the order.
> - Three things the Implementers noticed and left, for you to weigh: (a) `jz-software-factory/roles/reviewer.md:11` says "The verdict is approve, or changes needed", in the Core's own prose; (b) the Form Check's Reviewer in this project runs with the `agent-docs-reviewer` profile, whose verdict words are its own; (c) step 4 of `.claude/agents/reviewer.md` says "whether the evidence proves it".
>
> Report in your profile's format, with an APPROVED/FINDINGS verdict and each finding's severity and file:line anchor. Severity is by what an agent that follows the text would do wrong; a point of taste is a Note.
