# Form Check of Repair Milestone 3, pass 1: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit 3bd7a4b.

> Form Check, pass 1 of at most 5, of Repair Milestone 3 (TASK-94) of the Repair of Pit Stop 5 of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`.
>
> - Project root: `<session checkout>`, branch `task-94-editing-rule-and-skills-copy`, reviewed commit 3bd7a4b.
> - The change: the diff in `<diff file>` (against 51cc15c, the commit the branch was cut from). Touched paths, all project files, none in the Factory Core: `CLAUDE.md` ("Skills", "Editing"), `.claude/agents/team-lead.md`, `.claude/agents/reviewer.md` ("Shell setup", "Mutation checks"), `.claude/agents/edge-case-tester.md` (Method step 2), their generated copies in `.codex/agents/`, `docs/CONVENTIONS.md` ("Tests against a stand-in"), `docs/project/claude-code.md` (row "Run a side of a Behaviour Check"), `docs/project/codex.md` ("Roles and profiles"), and a new Friction Report `docs/machinery-friction-inbox/2026-12-12-powershell-skills-copy-step-still-merges.md`. The change has three parts, one per Task (TASK-94.1, 94.2, 94.3).
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`:
>   - TASK-72 `2026-12-11-team-lead-edited-a-record-with-a-python-replace.md`: the Editing rule says what it protects.
>   - TASK-82 `2026-12-11-codex-team-lead-does-not-see-the-editing-rule.md`: a Team lead, and a Codex session, sees the Editing rule.
>   - TASK-83 `2026-12-10-skills-copy-step-leaves-stale-files.md`: the copy step leaves no file a skill change removed.
>   - TASK-74 `2026-12-09-reviewer-mutation-steps-are-powershell-only.md`: the mutation steps exist for the shell an agent has. The mutation runner itself, `shared/scripts/mutate.mjs`, changed in Repair Milestone 2; its header says what it now does.
> - Round 1. Lead lenses: Principle, not incident; Ownership and single source. No earlier rounds.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed "check-links: 862 files, 1819 links, all resolve". `node scripts/sync-agents.mjs --check` printed "Codex agent profiles are up to date."
> - Decisions already settled (by the owner or the Manager): TASK-72 is a change to the rule with no guard, and the rule stays in `CLAUDE.md` "Editing" (decision 28). The PowerShell form of the skills copy step is unchanged, because no session here can run it and a step that deletes is changed only when proved by running it; the new Friction Report carries it. A rule in `docs/project/codex.md` on reading documentation is not part of this change; the Manager files it. `shared/scripts/mutate.mjs` is code and not part of this change. The Team lead ran each new Bash command once in a scratch copy of the repository; the PowerShell forms were not run.
>
> Report in your profile's format, with each finding's severity and file:line anchor. Severity is by what an agent that follows the text would do wrong; a point of taste is a Note.
