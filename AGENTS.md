# Media MCP agent instructions

- The main session is the manager. At the start of a session, read [the Company protocol](docs/company-protocol/README.md) and the mechanics file for your tool beside it ([Claude Code](docs/company-protocol/claude-code.md) or [Codex](docs/company-protocol/codex.md)), and work by them.

- Read [the current handoff](docs/HANDOFF.md), [the approved V1 specification](docs/V1-SPEC.md), and [the implementation plan](tasks/plan.md) before changing code. The handoff records what is already complete and which decisions are still open.
- Use the Backlog.md CLI to read, plan, and update work. Run `backlog task list --plain` and `backlog instructions task-execution`. Keep the Git branch and task evidence current.
- Preserve the owner-private Sites Worker and its D1/R2 binding and identity boundary while building the shared Northflank target. Only Sites ingress can supply the Worker’s trusted identity.
- Use fake providers, mocked provider calls, and synthetic media for development, CI, and release smoke tests. Real OpenRouter calls are allowed in local test runs on the owner’s test-only key, as [the owner preferences](docs/OWNER-PREFERENCES.md#testing-with-real-money) describe. Any other real OpenRouter generation requires the owner’s approval. The owner selects the production model defaults separately.
- Read `.local/DEPLOYMENT.md` for non-secret operator details when it exists. Keep keys, tokens, signed links, and private output out of source, GitHub, the backlog, and CI artifacts. Use private setup and secret-entry flows.
- Keep external writes within the owner’s authorization. Report material blockers, decisions, and verification evidence without asking the owner to repeat decisions already recorded here.
- End each user-facing reply with `**Next:** <next step and who does it>`. When nothing needs doing, use `**Next:** ✅ Nothing.`
- Before changing agent docs, skills or agent profiles, setting up a worktree, or spawning a project agent from Codex, read [the project conventions](docs/CONVENTIONS.md): Claude Code and Codex share those files, and agent docs have their own review.
