# The Company protocol in Codex

How each step of [the protocol](README.md) works when the main session is Codex. Read the protocol first. This file maps its steps to the Codex collaboration tools.

| Protocol step | In Codex |
|---|---|
| Start an agent with a profile | Call `spawn_agent` with `task_name`, `agent_type: "<profile name>"`, `fork_turns: "none"`, and the brief as `message`. Use a profile such as `team-lead` from the generated `.codex/agents/` files. Include the relevant permissions in the brief, including explicit authorization to spawn the engineers and reviewers when briefing a team lead. The manager records the returned team lead path, such as `/root/lead`, in the Backlog task notes. |
| Start a team lead in its own worktree | Give the team lead the checkout path and base branch in its brief. If the team lead needs to create its own worktree, have it do that before starting the task and give each engineer the worktree path. Team lead creation and removal of a worktree still need verification on a task. |
| Start a fresh reviewer | Make a new `spawn_agent` call with a new `task_name`, `agent_type: "task-reviewer"`, `fork_turns: "none"`, and only the review brief as `message`. Use the same approach with `agent-docs-reviewer` for the agent docs review. |
| Team lead raises a question | Call `send_message` with `target: "/root"` and the question as `message`. The manager can receive it while the team lead is still working. If the lead has to stop, it ends its turn with the question. |
| Manager answers or redirects a team lead | Use the recorded team lead path as `target` and the answer as `message`. Use `followup_task` to start another turn with an idle team lead. The same agent keeps its context. Use `send_message` for a working lead. Delivery of a manager's message to a working lead still needs verification on a task. |
| Release a team lead | After cleanup, stop sending the team lead follow-up tasks. |

## Limits

- Use the three levels in the protocol. The Codex collaboration tools support nesting past those levels.
- The named profiles require a trusted checkout. See [the project conventions](../CONVENTIONS.md#agent-profiles) for the fallback.
- Agents inherit the parent session's sandbox. A reviewer's read-only rule is enforced by its instructions in a writable session.
- The worktree steps still use the repository's approval rules. The worktree and pull request lifecycle still need verification on a task.
- Exiting the CLI interrupted a running child turn in the probe. After resuming the saved parent session, `list_agents` showed only the root. A `followup_task` to the recorded child path reactivated the same child with its context. Bring it up to date from the task notes and check the state of any interrupted work before it continues.
- Starting a new manager session and handing over a task still needs verification.
