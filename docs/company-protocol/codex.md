# The Company protocol in Codex

How each step of [the protocol](README.md) works when the main session is Codex. Read the protocol first. This file maps its steps to the Codex collaboration tools.

| Protocol step | In Codex |
|---|---|
| Start an agent with a profile | Call `spawn_agent` with `task_name`, `agent_type: "<profile name>"`, `fork_turns: "none"`, and the brief as `message`. The profiles are the generated `.codex/agents/` files. A `task_name` takes only lowercase letters, digits and underscores. A team lead's `task_name` is always `task_N_lead`, so its path is `/root/task_N_lead`, and the manager can still reach it after a resume, when `list_agents` shows only the root (see Limits). Use the path `spawn_agent` returns for every later message. A brief that lets an agent spawn others says so explicitly: an agent several levels down declines to spawn until it is told it is authorized. |
| Start a team lead in its own worktree | Nothing creates one for it. A Codex team lead always creates its own worktree first, before any branch: from the main checkout, `git fetch origin`, then `git worktree add ../media-mcp-openrouter-task-N -b task-N-short-name --no-track origin/main`. This also creates the task branch, from the latest remote `main`. It works only there and gives each engineer that path. If the sandbox refuses the write, it stops and raises the error to the manager. At step 10 it cleans up in the order its profile gives (removal not yet verified). |
| Receive an agent's report | `spawn_agent` returns at once. The spawner calls `wait_agent` until the agent's turn ends; the agent's final message is its report. While waiting, it may do work the report does not block. |
| Start a fresh reviewer | A new `spawn_agent` call with a new `task_name`, `agent_type: "task-reviewer"`, `fork_turns: "none"`, and only the review brief as `message`. The same for `agent-docs-reviewer` in the agent docs review. Without `fork_turns: "none"` the reviewer gets a copy of the spawner's conversation and is no longer neutral. |
| Team lead raises a question | `send_message` with `target: "/root"` and the question as `message`. The manager receives it while the team lead keeps working. When everything is blocked, the team lead ends its turn with the question. Until an idle manager is shown to wake on a message, the manager does not end its turn while a team lead works: it stays in `wait_agent`. |
| Manager answers or redirects a team lead | `send_message` to the team lead's path reaches it while it works. `followup_task` to the same path starts another turn of an idle team lead, which keeps its context. |
| Release a team lead | After cleanup, stop sending it follow-up tasks. |

## Limits

- Use the three levels in the protocol. The Codex collaboration tools allow deeper nesting, which is not used.
- The named profiles load only in a project trusted in Codex. See [the project conventions](../CONVENTIONS.md#agent-profiles) for the fallback.
- Agents inherit the parent session's sandbox. A reviewer's read-only rule is held by its instructions in a writable session.
- Codex asks the owner to approve destructive commands, such as removing containers, volumes, worktrees or branches, amending a commit, or a rebase. Whether the action itself needs the owner is set by [decision rights](decision-rights.md); Codex's prompt appears either way.
  - **An engineer** reports a destructive command instead of running it. The agent that started it says so in the brief, then raises the command and runs it after the go.
  - **A team lead** sends the manager the exact command, what it removes, and why. It does not run the command yet, and keeps doing work that does not depend on it.
  - **A team lead at step 10** is the exception. It runs its cleanup without asking, as decision rights allows, and the manager tells the owner it is coming when it tells the team lead the merge is done. If the owner declines a step-10 command, the team lead reports that step as not done, and the manager leaves it, names it in the milestone report, and releases the team lead.
  - **The manager** decides when decision rights leave the action to it, and tells the owner its go before it tells the team lead, so the owner can answer Codex's prompt to match. Otherwise the manager puts it to the owner.
  - **The agent that asked** runs that exact command after the go, and the owner answers Codex's prompt. If the owner declines, the manager says so and the agent reports the step as not done.
- A session's usage limit can stop the manager and its agents mid-task. Exiting the CLI interrupts a running child's turn. After the saved manager session is resumed, `list_agents` shows only the root, but a `followup_task` to a team lead's path wakes the same team lead with its context. Resuming after a usage limit is not yet verified. Bring the team lead up to date from the task notes, have it rerun the Docker and pnpm checks in [the local setup checks](../CONVENTIONS.md#local-setup-checks), and check the state of any interrupted work before it continues.

## Not yet verified

These have not yet run on a real task in Codex. A normal task run confirms or corrects the first three; the last two need a session test of their own.

- A team lead removing its own worktree at cleanup.
- An idle manager session waking when a team lead messages it or ends its turn.
- The pull-request flow end to end.
- A team lead resuming after the manager session was interrupted by a usage limit.
- A manager handover to a new Codex session.
