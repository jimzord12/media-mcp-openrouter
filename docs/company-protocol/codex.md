# The Company protocol in Codex

How each step of [the protocol](README.md) works when the main session is Codex. Read the protocol first. This file maps its steps to the Codex collaboration tools.

| Protocol step | In Codex |
|---|---|
| Start an agent with a profile | Call `spawn_agent` with `task_name`, `agent_type: "<profile name>"`, `fork_turns: "none"`, and the brief as `message`. The profiles are the generated `.codex/agents/` files. A team lead's `task_name` is always `task-N-lead`, so its path is `/root/task-N-lead` and any later manager can work it out without a record. A brief that lets an agent spawn others says so explicitly: an agent several levels down declines to spawn until it is told it is authorized. |
| Start a team lead in its own worktree | Nothing creates one for it. A Codex team lead always creates its own worktree before lifecycle step 2: `git worktree add ../media-mcp-openrouter-task-N -b task-N-short-name main`, run from the main checkout. It works only there, gives each engineer that path, and removes the worktree at step 10 from another working directory. |
| Start a fresh reviewer | A new `spawn_agent` call with a new `task_name`, `agent_type: "task-reviewer"`, `fork_turns: "none"`, and only the review brief as `message`. The same for `agent-docs-reviewer` in the agent docs review. Without `fork_turns: "none"` the reviewer gets a copy of the spawner's conversation and is no longer neutral. |
| Team lead raises a question | `send_message` with `target: "/root"` and the question as `message`. The manager receives it while the team lead keeps working. When everything is blocked, the team lead ends its turn with the question. |
| Manager answers or redirects a team lead | `followup_task` with `target: "/root/task-N-lead"` starts another turn of an idle team lead, which keeps its context. `send_message` to the same path reaches a working one. |
| Release a team lead | After cleanup, stop sending it follow-up tasks. |

## Limits

- Use the three levels in the protocol. The Codex collaboration tools allow deeper nesting, which is not used.
- The named profiles load only in a project trusted in Codex. See [the project conventions](../CONVENTIONS.md#agent-profiles) for the fallback.
- Agents inherit the parent session's sandbox. A reviewer's read-only rule is held by its instructions in a writable session.
- Exiting the CLI interrupts a running child's turn. After the saved manager session is resumed, `list_agents` shows only the root, but a `followup_task` to a team lead's path wakes the same team lead with its context. Bring it up to date from the task notes, and check the state of any interrupted work before it continues.

## Not yet verified

These have not yet run on a real task in Codex. The first task that uses them confirms or corrects this file.

- A team lead creating and removing its own worktree inside the sandbox, and the worktree location being writable.
- A manager's `send_message` reaching a team lead while it works.
- An idle manager session waking when a team lead messages it or ends its turn.
- The pull-request flow end to end.
- A manager handover to a new Codex session.
