# agent-docs-review

A skill for Claude Code and Codex that reviews changes to a project's agent-facing
documentation: `AGENTS.md` and `CLAUDE.md` files, rules, skills, sub-agent definitions,
protocols, glossaries, code maps for agents, prompts and briefs. A fresh reviewer, a different
lead lens each round, until APPROVED.

## What is inside

| File | Holds |
|---|---|
| `SKILL.md` | When to use it, the roles, the flow, how to spawn the reviewer, the routing table |
| `references/author-checklist.md` | What the author does before round one: generalise, ownership search, cold walk |
| `references/lenses.md` | The eight lenses, what to look for and how to prove a finding; discovery of the project's own rules |
| `references/loop.md` | Rounds, lead lenses per round, the stopping rule, short rounds after an approval, the planned second round |
| `references/report-format.md` | The reviewer's report template, severity, verdict and disposition legends |

The reviewer agent is not in this folder. In this repository it is the project profile
`.claude/agents/agent-docs-reviewer.md`, and `scripts/sync-agents.mjs` generates its Codex copy
in `.codex/agents/`. That profile condenses `references/lenses.md` and
`references/report-format.md` so it works without the skill: when you change one of them,
change the profile with it.

## Install in another project

| Tool | Skill folder | Reviewer profile |
|---|---|---|
| Claude Code | `.claude/skills/agent-docs-review/` (project) or `~/.claude/skills/agent-docs-review/` (personal) | `.claude/agents/agent-docs-reviewer.md` or `~/.claude/agents/` |
| Codex | `.agents/skills/agent-docs-review/` (project) or `~/.agents/skills/agent-docs-review/` (personal) | A TOML file in `.codex/agents/` or `~/.codex/agents/` with `name`, `description`, `model`, `model_reasoning_effort` and the profile's body as `developer_instructions` |

The profile's `model` line is a default; change it to suit. Its tools are Read, Grep and Glob,
so give it a file holding the diff, the touched paths and the project root. Codex has no
per-agent tool list: the profile runs in the parent session's sandbox and stays read-only by its
instructions.

## Use

- Ask for it: "review my changes to AGENTS.md with agent-docs-review". In Claude Code,
  `/agent-docs-review` also runs it; in Codex, `$agent-docs-review`.
- Both tools also pick it up on their own after a change to agent context, from the skill's
  description.
