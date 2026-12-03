# Media MCP agent instructions

- Read [the current handoff](docs/HANDOFF.md), [the approved V1 specification](docs/V1-SPEC.md), and [the implementation plan](tasks/plan.md) before changing code. The handoff records what is already complete and which decisions are still open.
- Use the Backlog.md CLI to read, plan, and update work. Run `backlog task list --plain` and `backlog instructions task-execution`. Keep the Git branch and task evidence current.
- Preserve the owner-private Sites Worker and its D1/R2 binding and identity boundary while building the shared Northflank target. Only Sites ingress can supply the Worker’s trusted identity.
- Use fake providers, mocked provider calls, and synthetic media for development, CI, and release smoke tests. Real OpenRouter calls are allowed in local test runs on the owner’s test-only key, as [the owner preferences](docs/OWNER-PREFERENCES.md#testing-with-real-money) describe. Any other real OpenRouter generation requires the owner’s approval. The owner selects the production model defaults separately.
- Read `.local/DEPLOYMENT.md` for non-secret operator details when it exists. Keep keys, tokens, signed links, and private output out of source, GitHub, the backlog, and CI artifacts. Use private setup and secret-entry flows.
- Keep external writes within the owner’s authorization. Report material blockers, decisions, and verification evidence without asking the owner to repeat decisions already recorded here.
- End each user-facing reply with `**Next:** <next step and who does it>`. When nothing needs doing, use `**Next:** ✅ Nothing.`

## Claude Code and Codex

Both tools work in this repository and read the same skills and agent profiles. Each file has one source; the other tool's copy is restored or generated from it, never edited by hand, so the two cannot drift.

| What | Source, edited by hand | Claude Code reads | Codex reads |
|---|---|---|---|
| Skills | `.agents/skills/<name>/`: installed skills are restored from `skills-lock.json` and ignored by Git; skills written for this repository are committed | `.claude/skills/`, a copy | `.agents/skills/` directly |
| Agent profiles | `.claude/agents/<name>.md` | `.claude/agents/` directly | `.codex/agents/<name>.toml`, generated |

- After changing a profile in `.claude/agents/`, run `node scripts/sync-agents.mjs` and commit the generated `.codex/agents/` files with it. CI fails while they are out of date. A new Claude model and effort pair needs a row in the script's model table first: the script refuses to guess a Codex model.
- To restore the installed skills, run `npx --yes skills@1.5.0 experimental_install`. Claude Code then needs the copy step in `CLAUDE.md`.
- Codex loads the `.codex/` folder only when the project is trusted in Codex.
- A Codex agent runs in its parent session's sandbox. A profile that is read-only in Claude Code, such as `task-reviewer`, is read-only in Codex by its instructions alone.
- After changing agent-facing documentation (`AGENTS.md`, `CLAUDE.md`, skills, agent profiles, protocols), review the change with the `agent-docs-review` skill until its reviewer approves.
