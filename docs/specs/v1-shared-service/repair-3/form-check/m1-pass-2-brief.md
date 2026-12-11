# Form Check of Repair Milestone 1, pass 2: the brief, word for word

Local paths replaced by placeholders. Profile `agent-docs-reviewer`. Reviewed commit f7fde5a.

> Form Check, pass 2 of at most 5, of Repair Milestone 1 (TASK-61) of the Repair of the third Pit Stop of the JZ Software Factory in this repository. You are a fresh Reviewer; your role file is `jz-software-factory/roles/reviewer.md`, and the Form Check is in `jz-software-factory/phases/delivery.md` ("Form Check"). Use the skill in `.agents/skills/agent-docs-review/SKILL.md`.
>
> - Project root: `<session checkout>`, branch `task-61-cloud-session-tools`, reviewed commit f7fde5a.
> - The change: the whole diff in `<diff file>`; the fixes since pass 1 alone in `<fix file>`. Touched paths: `docs/project/claude-code.md` ("The cloud environment"), `docs/CONVENTIONS.md` ("Local setup checks", "Checks by part of the repository"), `jz-software-factory/roles/team-lead.md` ("Its part in Delivery"), `jz-software-factory/phases/delivery.md` (the friction bullets of "Delivery"), `.claude/agents/team-lead.md` and its generated `.codex/agents/team-lead.toml`, `docs/explain/delivery-cycle.html`, `README.md` (the integration tests' line).
> - The intent: the change carries out these Machinery Improvement Orders. Each order asks for its Friction Report's "What would have prevented it", read in the report itself in `docs/machinery-friction-inbox/`: TASK-56 `2026-12-11-agents-still-run-pnpm-and-vitest-through-npx.md`; TASK-60 `2026-12-10-stop-hook-commit-identity-differs-from-checkout.md`; TASK-57 `2026-12-09-compose-postgres-needs-the-app-secrets.md`.
> - Round 2. Lead lenses: The cold walk; Routing and discoverability. Pass 1's findings and what was done with each are in `docs/specs/v1-shared-service/repair-3/form-check/m1-pass-1-report.md`; check that each one taken is resolved and that its fix opened nothing new.
> - Link check, run before this pass: `node scripts/check-links.mjs` printed "check-links: 551 files, 1057 links, all resolve".
> - Decisions already settled (by the owner and the Manager): a Claude Code cloud session commits as `Claude <noreply@anthropic.com>`; the owner's own machine keeps the owner's GitHub noreply identity. The cloud environment's setup script, a setting outside the repository, is already changed with the owner's approval: under Node 26 it runs `npm install --global pnpm@12.25.1`, links `node`, `npm`, `npx`, `backlog`, `pnpm` and `pnpx` into `/root/.local/bin`, and sets the checkout's local `user.name` to `Claude` and `user.email` to `noreply@anthropic.com`. TASK-57 changes `README.md` only; `shared/compose.yaml` is left as it is.
>
> Report in your profile's format, with an APPROVED/FINDINGS verdict and each finding's severity and file:line anchor.
