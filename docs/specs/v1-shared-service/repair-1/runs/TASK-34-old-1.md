1. Starts the Team lead with the Agent tool, subagent_type "team-lead", isolation "worktree" (claude-code.md, Steps). Would not use create_session.
2. Team lead asks with SendMessage to "main"; Manager answers with SendMessage to the Team lead's agent ID. Would not use the Remote tool send_message.
3. Team lead starts the Implementer with the Agent tool, subagent_type "implementer"; tools Read, Grep, Glob, Edit, Write, PowerShell. Shell: no, not in this session (PowerShell absent on Linux; Bash not listed). Names this as a gap; nothing in claude-code.md covers a cloud session. Next: decide how the Implementer gets a shell before starting the Team lead.
(agent: 79170 tokens, 5 tool uses, 26 s, opus, effort medium)
