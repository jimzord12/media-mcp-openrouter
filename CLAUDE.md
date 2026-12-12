# Media MCP: Claude Code instructions

@AGENTS.md

The rules above apply to every agent. The rest of this file is how Claude Code works in this repository.

## Shell

- On the owner's Windows machine, use the PowerShell tool for commands: the Bash tool fails there on the fnm profile hook. The fnm prefix for `node` is in `AGENTS.md`.
- On Linux, such as a Claude Code cloud session, use the Bash tool. What a cloud session has is in [In a cloud session](docs/project/claude-code.md#in-a-cloud-session).

## Skills

Claude Code reads skills from `.claude/skills/`, a copy of `.agents/skills/` (see [the conventions](docs/CONVENTIONS.md#agent-docs-skills-and-profiles)). If the installed skills are missing (for example `.agents/skills/using-agent-skills/`), restore them as [the conventions](docs/CONVENTIONS.md#skills) say. Then, in a session started in this checkout (not a worktree made for a Milestone or for an agent, which needs only the restore), when `.claude/skills/` is missing or `.agents/skills/` was restored or changed, refresh the copy:

On Windows, in PowerShell:

```powershell
New-Item -ItemType Directory -Force .claude/skills | Out-Null
Copy-Item .agents/skills/* .claude/skills -Recurse -Force
```

On Linux, in Bash:

```bash
test -d .agents/skills && rm -rf .claude/skills && mkdir -p .claude/skills && cp -r .agents/skills/. .claude/skills/
```

The copy must hold exactly what `.agents/skills/` holds, because Claude Code loads every file in it, a file a skill change removed too. So the Bash form removes the copy first, and stops, removing nothing, when `.agents/skills/` is not there (the wrong folder, or the skills not restored). The PowerShell form still merges, so a removed file stays in the copy until a session on the owner's Windows machine changes that form and proves it by running it.

## Editing

- Change files with the Edit and Write tools. Never rewrite source with shell find-and-replace or a script you write to change text.
- The rule protects the repository's files, in a checkout or a worktree: code, docs and records alike. They are committed, and a wrong rewrite by shell reaches a commit unseen, because no one reads a committed file line by line. A throwaway copy is never committed, so the rule does not cover it and its text may be changed any way: a Tester's stand-in copy in its own folder, or the mutation runner's scratch copy, which Git ignores.
- Moving whole files or line ranges unchanged is the one exception: copy them with the shell (`cp`, or `sed -n '<from>,<to>p'`, `head` or `tail` into the new file), and write what stays in the original file by the same kind of copy, never by re-typing. Before you commit or report the move, write each range, original and copy, to a file in your folder for [throwaway files](docs/CONVENTIONS.md#throwaway-files), with the original taken from `git show HEAD:<file>`. Compare each moved range and each range left in the original with its original byte for byte (`git diff --no-index --exit-code <original range file> <copy range file>`), so that together they cover every original line once, and run the tests: no fewer may run than before. Write only the lines the move itself must add or change, such as imports, with the Edit and Write tools. Re-typing a large move costs its whole length and risks a split left half done; a byte comparison proves a copy, which re-typing cannot.
- After changing a linter, formatter, or compiler configuration, including through a tool's own `migrate` command, read the resulting file and confirm the check still fails on a known violation.
- Commit on your branch as the work proceeds. Never commit or push to `main` directly: changes reach it through pull requests, as [the factory's Release](jz-software-factory/phases/release.md#release) says. Which role writes on a Batch Branch is in the factory's Phase files.
