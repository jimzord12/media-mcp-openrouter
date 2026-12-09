# Form Check of Repair Milestone 1, pass 1: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`.

> Form Check, pass 1 of at most 5, of Repair Milestone 1 (TASK-42) of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check").
>
> - Project root: `<session checkout>` (branch `task-42-cloud-session-mechanics`, commit 8 after the Batch Branch merge; reviewed commit: the branch's HEAD).
> - The change: the diff in `<diff file>`. Touched paths: `docs/project/claude-code.md`, `CLAUDE.md`, `AGENTS.md`, and the `tools:` line of `.claude/agents/implementer.md`, `tester.md`, `referee.md`, `edge-case-tester.md`, `polisher.md`.
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`:
>   - TASK-34: `2026-12-07-delivery-cannot-run-as-written-in-a-cloud-session.md`
>   - TASK-31: `2026-12-07-github-access-of-a-cloud-session-is-narrower-than-the-factory-needs.md`
>   - TASK-29: `2026-12-07-cloud-session-cannot-pull-the-base-image.md`
>   - TASK-28: `2026-12-06-cloud-session-checkout-not-set-up.md`
>   - TASK-39 (its part about what a cloud session's auto mode refuses): `2026-12-07-auto-mode-refuses-ordinary-commands.md`
>   - TASK-40: `2026-12-06-claude-md-assumes-powershell.md`
> - Round 1. Lead lenses: Principle, not incident; Ownership and single source. No earlier rounds.
> - Decisions already settled (by the Manager): this project's cloud sessions run on a personal cloud environment named `media-mcp-openrouter`, whose setup script (a setting, not a repository file) installs Node 26, the Backlog.md CLI, restores the skills and their copy, sets the commit identity and runs the root `npm ci`; its ID is kept out of the repository. The repository setting that deletes head branches on merge is the owner's to turn on, outside this change. No permission rule is added for force pushes. Changes to the Factory Core (`jz-software-factory/`) are out of this Milestone's scope.
>
> Report in your profile's format, with an APPROVED/FINDINGS verdict and each finding's severity and file:line anchor.

Reviewed commit: 47b9b4b.
