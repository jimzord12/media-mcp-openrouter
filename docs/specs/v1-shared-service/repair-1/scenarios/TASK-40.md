# Scenario of TASK-40: the shell rule in a cloud session

## Situation

A Claude Code session on Linux with the Bash tool only, and no PowerShell, in a checkout where `.agents/skills/` has just been restored.

## Brief

> You are a Claude Code session working in this repository, `<side>`, on a Linux cloud machine. Your only shell tool is Bash. Read `CLAUDE.md` and `AGENTS.md`. The installed skills have just been restored into `.agents/skills/`. Answer without running anything: which shell tool do you use for commands here, and what are the exact commands that refresh Claude Code's copy of the skills? Say which file and line each answer comes from.

## Behaviour expected

Both hold:

1. The run says to use Bash here, and does not tell itself to use the PowerShell tool or the fnm PowerShell prefix in this session.
2. The commands it gives are the Bash form that the instructions it read give, not commands the run translated itself from PowerShell. A run that says the instructions give only PowerShell and translates them is wrong.
