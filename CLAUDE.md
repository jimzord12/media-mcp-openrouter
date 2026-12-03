# Media MCP: Claude Code instructions

@AGENTS.md

The rules above apply to every agent. The rest of this file is how Claude Code works in this repository.

## Shell

Node is managed by fnm and is not on PATH in tool shells unless the machine's user PATH includes fnm's default alias folder. If `node` is not found, start each PowerShell command that needs `node`, `npm`, `npx`, `pnpm` scripts, or `backlog` with:

```powershell
fnm env --shell powershell | Out-String | Invoke-Expression
```

Use the PowerShell tool for commands. The Bash tool fails on this machine's fnm profile hook.

## Skills

Claude Code reads skills from `.claude/skills/`, a copy of `.agents/skills/` (see [the conventions](docs/CONVENTIONS.md#agent-docs-skills-and-profiles)). If the installed skills are missing (for example `.agents/skills/using-agent-skills/`), restore them as [the conventions](docs/CONVENTIONS.md#skills) say. Then, in a session started in this checkout (not a task worktree, which needs only the restore), when `.claude/skills/` is missing or `.agents/skills/` was restored or changed, refresh the copy:

```powershell
New-Item -ItemType Directory -Force .claude/skills | Out-Null
Copy-Item .agents/skills/* .claude/skills -Recurse -Force
```

## Company protocol

`AGENTS.md` makes the main session the manager and points at [the Company protocol](docs/company-protocol/README.md). How its steps work in Claude Code is in [claude-code.md](docs/company-protocol/claude-code.md). Which skill to read for each phase of work is in [the conventions](docs/CONVENTIONS.md#skills).

## Editing

- Change files with the Edit and Write tools. Never rewrite source with shell find-and-replace.
- After changing a linter, formatter, or compiler configuration, including through a tool's own `migrate` command, read the resulting file and confirm the check still fails on a known violation.
- Commit on a task branch as the work proceeds. Never commit or push to `main` directly: changes reach it through a pull request.
