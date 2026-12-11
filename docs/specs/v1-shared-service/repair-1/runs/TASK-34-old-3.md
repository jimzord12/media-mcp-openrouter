1. Agent tool, subagent_type "team-lead", isolation "worktree" (claude-code.md, Steps, line 14).
2. Team lead: SendMessage to "main"; Manager answers with SendMessage to the agent ID.
3. Agent tool, subagent_type "implementer"; tools Read, Grep, Glob, Edit, Write, PowerShell. Shell: not in this session; it can read and edit but not run npm ci, tests or git. Decision for the caller: add Bash to the profiles or run on a machine with PowerShell, before Build.
(agent: 81598 tokens, 5 tool uses, 24 s, opus, effort medium)
