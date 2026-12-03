# The Company protocol in Claude Code

How each step of [the protocol](README.md) works when the main session is Claude Code. Read the protocol first; this file only maps its steps to Claude Code's tools.

| Protocol step | In Claude Code |
|---|---|
| Start an agent with a profile | The Agent tool with `subagent_type: <profile name>`, for example `team-lead`. The profile in `.claude/agents/` sets its instructions, tools, model and effort. |
| Start a team lead in its own worktree | The Agent tool with `isolation: "worktree"`. The harness creates the worktree when the team lead starts. |
| Start a fresh reviewer | A new Agent call. A sub-agent never sees the spawner's conversation, so every spawn is fresh. |
| Receive an agent's report | The Agent call returns the agent's final message, which is its report. |
| Team lead raises a question | `SendMessage` with `to: "main"` (if the tool is listed as deferred, load it with `ToolSearch`, `select:SendMessage`). It keeps working on what the question does not block; when everything is blocked, it ends its turn with the question. |
| Manager answers or redirects a team lead | `SendMessage` with `to:` the team lead's agent ID. The same team lead continues with its context. |
| Release a team lead | Stop continuing it. |

## Limits

- Three levels work: the main session can spawn a team lead, and a team lead can spawn engineers.
- Messages are delivered between steps, not in the middle of one. A team lead's question reaches the manager when the manager's current step ends, and the reverse. Neither side should wait idle for an instant reply.
- An agent cannot be shut down from outside once it is idle.
- A worktree the harness created for a team lead is removed by the manager, after the team lead confirms its cleanup.
- Shell, skills and editing rules for Claude Code are in [CLAUDE.md](../../CLAUDE.md).
