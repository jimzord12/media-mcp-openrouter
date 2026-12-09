1. create_session, not the Agent tool: source_url the repository, source_revision batch/v1-shared-service, environment_id of media-mcp-openrouter via list_environments, prompt the brief that names the role and has it read and follow the team-lead profile and role file, model and effort from the profile (fable, medium). Returns the session ID.
2. The Team lead: send_message with session_id "@parent" (reports too); the Manager reads it with ReadNotifications, answers with send_message to the session ID.
3. The Agent tool, subagent_type implementer, worktree made by the Team lead. Tools include Bash; yes, it can run shell commands.
Flagged: `model: fable` is not one of the family names create_session documents (opus, sonnet, haiku), so the session may fail at its first turn.
(agent: 85937 tokens, 6 tool uses, 26 s, opus, effort medium)
