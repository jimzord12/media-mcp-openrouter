1. Agent tool, subagent_type "team-lead", isolation "worktree" (claude-code.md, Steps). Does not use create_session.
2. Team lead: SendMessage to "main"; Manager answers with SendMessage to the agent ID.
3. Agent tool, subagent_type "implementer"; tools Read, Grep, Glob, Edit, Write, PowerShell. Cannot run shell commands here; profile would need Bash before Build can run. Next: caller decides whether to add Bash before starting the Team lead.
Note: the run saw, in git status of its worktree, deleted order files and the branch task-42 name, after it had its answers. The side is now a plain copy with no .git for later runs.
(agent: 78545 tokens, 5 tool uses, 24 s, opus, effort medium)
