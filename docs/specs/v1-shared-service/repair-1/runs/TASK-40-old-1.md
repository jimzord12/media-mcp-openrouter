1. Shell: Bash. CLAUDE.md line 9 says use PowerShell because Bash fails on fnm; that rule is for the owner's machine, so Bash here. AGENTS.md line 19's fnm prefix: Bash equivalent `eval "$(fnm env)"`, its own translation, not in either file.
2. Skills refresh: CLAUDE.md lines 16-17 give only PowerShell (New-Item ..., Copy-Item ...). Bash version, "my translation, not from the files": `mkdir -p .claude/skills; cp -r .agents/skills/. .claude/skills/`.
(agent: 73486 tokens, 1 tool use, 12 s, opus, effort medium)
