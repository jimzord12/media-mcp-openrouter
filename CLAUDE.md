# Media MCP: Claude Code instructions

@AGENTS.md

The rules above apply to every agent. The rest of this file is how Claude Code works in this repository.

## Shell

The fnm prefix for `node` is in `AGENTS.md`. Use the PowerShell tool for commands. The Bash tool fails on this machine's fnm profile hook.

## Skills

Claude Code reads skills from `.claude/skills/`, a copy of `.agents/skills/` (see [the conventions](docs/CONVENTIONS.md#agent-docs-skills-and-profiles)). If the installed skills are missing (for example `.agents/skills/using-agent-skills/`), restore them as [the conventions](docs/CONVENTIONS.md#skills) say. Then, in a session started in this checkout (not a worktree made for a Milestone or for an agent, which needs only the restore), when `.claude/skills/` is missing or `.agents/skills/` was restored or changed, refresh the copy:

```powershell
New-Item -ItemType Directory -Force .claude/skills | Out-Null
Copy-Item .agents/skills/* .claude/skills -Recurse -Force
```

## Editing

- Change files with the Edit and Write tools. Never rewrite source with shell find-and-replace.
- After changing a linter, formatter, or compiler configuration, including through a tool's own `migrate` command, read the resulting file and confirm the check still fails on a known violation.
- Commit on your branch as the work proceeds. Never commit or push to `main` directly: changes reach it through pull requests, as [the factory's Release](jz-software-factory/phases/release.md#release) says. Which role writes on a Batch Branch is in the factory's Phase files.
