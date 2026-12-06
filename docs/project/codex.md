# The JZ Software Factory in Codex

How the steps of [the JZ Software Factory](../../jz-software-factory/README.md) run when the session is Codex. Read the factory first. This file only says which Codex collaboration tool runs each of its steps, and never restates a factory rule.

## Roles and profiles

Each role an agent plays has a profile, written in `.claude/agents/` and generated for Codex in `.codex/agents/`, as [the conventions](../CONVENTIONS.md#agent-profiles) say. Starting an agent "with a profile" means it runs with that profile's instructions, model and effort.

| Factory role | Profile |
|---|---|
| Team lead | `team-lead` |
| Implementer | `implementer` |
| Tester | `tester` |
| Edge-case Tester | `edge-case-tester` |
| Polisher | `polisher` |
| Reviewer, in Review, and the Reviewers the Manager starts in Spec Approval and Milestone Map Approval | `reviewer` |
| Reviewer of a Form Check | `agent-docs-reviewer` |
| Referee | `referee` |
| Scout | `scout` |
| Product Analyst | `product-analyst` |
| Solutions Architect | `solutions-architect` |
| Release Engineer | `release-engineer` |

- **The runs and the judges of a Behaviour Check have no profile.** Each is a general agent with only the brief [the Behaviour Check](../../jz-software-factory/phases/delivery.md#behaviour-check) gives it.
- **The Manager has no profile.** [AGENTS.md](../../AGENTS.md) says which session is a Manager.

## Steps

| Factory step | In Codex |
|---|---|
| Start an agent with a profile | Call `spawn_agent` with `task_name`, `agent_type: "<profile name>"`, `fork_turns: "none"`, and the brief as `message`. A `task_name` takes only lowercase letters, digits and underscores. A Team lead's `task_name` is always `<milestone>_lead`, so its path is `/root/<milestone>_lead`, and the Manager can still reach it after a resume, when `list_agents` shows only the root (see Limits). Use the path `spawn_agent` returns for every later message. A brief that lets an agent start others says so explicitly: an agent several levels down declines to start one until it is told it may. |
| [Milestone Briefing](../../jz-software-factory/phases/delivery.md#milestone-briefing) and [Repair Briefing](../../jz-software-factory/phases/delivery.md#repair-briefing): the Manager starts a Team lead in a worktree of its own | Nothing creates the worktree. The Team lead creates its own first, before any branch, from the main checkout: `git fetch origin`, then `git worktree add ../media-mcp-openrouter-<milestone> -b <milestone branch> --no-track origin/batch/<name>`. This also creates the Milestone's branch from the latest remote Batch Branch. A successor adds the worktree on the existing Milestone's branch instead: `git worktree add ../media-mcp-openrouter-<milestone> <milestone branch>`. In Repair, the Team lead cuts each later Repair Milestone's branch in the same worktree: `git checkout -b <milestone branch> --no-track origin/batch/<name>`, after `git fetch origin`. The Team lead works only in its worktree, and gives each agent that path, except as Build says below. If the sandbox refuses the write, it stops and raises the error to the Manager. It then sets the worktree up as [the local setup checks](../CONVENTIONS.md#local-setup-checks) say, and restores the skills as [the conventions](../CONVENTIONS.md#skills) say. |
| [Build](../../jz-software-factory/phases/delivery.md#build): the Implementer and the Tester each work in a worktree of their own, and the Referee joins them | The Team lead creates each worktree itself, from the Milestone's worktree: `git worktree add --detach <path> <the Task's starting commit>`, one for the Implementer, one for the Tester and one for the Referee, each at a path outside the Milestone's worktree. Each is set up as the line above says. The Team lead gives each agent its path in the brief. The Implementer and the Tester each commit on a branch in their own worktree. The Referee merges both branches into its worktree and says in its report where the joined work is. The branches of one checkout are seen from all its worktrees, so nothing is pushed. The reason the Team lead creates them: the worktree must start from the Task's starting commit, and the Team lead must be able to read it and remove it. The Team lead removes these worktrees and their branches in Cleanup at the latest: `git worktree remove <path>`, then `git worktree prune`, then `git branch -D <branch>`. From [Harden](../../jz-software-factory/phases/delivery.md#harden) on, agents work in the Team lead's worktree, one writer at a time. |
| Receive an agent's report | `spawn_agent` returns at once. The agent that started it calls `wait_agent` until the agent's turn ends. The agent's final message is its report. While waiting, it may do work the report does not block. |
| Start a fresh Reviewer, in [Review](../../jz-software-factory/phases/delivery.md#review), a [Form Check](../../jz-software-factory/phases/delivery.md#form-check), [Spec Approval](../../jz-software-factory/phases/planning.md#spec-approval) or [Milestone Map Approval](../../jz-software-factory/phases/decomposition.md#milestone-map-approval), and the runs and judges of a Behaviour Check | A new `spawn_agent` call with a new `task_name`, `fork_turns: "none"`, and only the Reviewer's brief as `message`: `agent_type: "reviewer"`, or `agent_type: "agent-docs-reviewer"` in a Form Check. A run or a judge is a general agent, started the same way with only its brief. Without `fork_turns: "none"` the agent gets a copy of the conversation of the agent that started it, and is no longer fresh. |
| A Team lead sends a question up to the Manager | `send_message` with `target: "/root"` and the question as `message`. The Manager receives it while the Team lead keeps working. When everything is blocked, the Team lead ends its turn with the question. Until an idle Manager is shown to wake on a message, the Manager does not end its turn while a Team lead works: it stays in `wait_agent`. |
| The Manager answers a Team lead, or tells it something | `send_message` to the Team lead's path reaches it while it works. `followup_task` to the same path starts another turn of an idle Team lead, which keeps its context. |
| Start a role the owner talks to: the Product Analyst and the Solutions Architect in Planning and Decomposition, the Product Analyst in Feedback, which the owner starts, and a successor Manager | Each is started so that the owner can open it and talk to it, not as an agent that only returns a report, with a brief that names the role, its profile and its role file. In the Codex app: an agent the Manager starts with `spawn_agent` can be opened and talked to by the owner. In the Codex command line: through Herdr, the owner's tool for running several sessions. The Release Engineer need not be such a session: it is an agent started with the `release-engineer` profile. |
| [Evidence Writing](../../jz-software-factory/phases/delivery.md#evidence-writing): the cost line of each agent | Write what the tool reports, and "not reported" for the rest. The model is the profile's. Whether Codex reports token counts for each agent is not yet verified. |
| A Team lead's succession, [when its context runs low](../../jz-software-factory/roles/team-lead.md#when-its-context-runs-low) | Once the outgoing Team lead has pushed, the Manager removes its worktree first, because Git refuses to check out one branch in two worktrees. It then starts the successor, which creates its own worktree as in Milestone Briefing above. |
| [Cleanup Verification](../../jz-software-factory/phases/delivery.md#cleanup-verification): let the Team lead go | The Manager lists the worktrees and branches with `git worktree list` and `git branch --all`, removes the Team lead's worktree from the main checkout with `git worktree remove`, then `git worktree prune`, and stops sending the Team lead follow-up tasks. |

## Limits

- **Three levels:** the Manager, the Team lead and the agents a Team lead starts, as [the Team lead's file](../../jz-software-factory/roles/team-lead.md#the-agents-it-starts) says. The Codex collaboration tools allow deeper nesting, which is not used.
- **The named profiles load only in a project trusted in Codex.** See [the conventions](../CONVENTIONS.md#agent-profiles) for the fallback.
- **Agents inherit the parent session's sandbox.** A Reviewer's read-only rule is held by its instructions in a writable session.
- **Codex asks the owner to approve destructive commands,** such as removing containers, volumes, worktrees or branches, amending a commit, or a rebase. Whether the action itself needs the owner is set by [the decision rights](decision-rights.md). Codex's prompt appears either way.
  - **An agent a Team lead starts** reports a destructive command instead of running it. The Team lead says so in the brief, then raises the command and runs it after the go.
  - **A Team lead** sends the Manager the exact command, what it removes, and why. It does not run the command yet, and keeps doing work that does not depend on it.
  - **A Team lead in [Cleanup](../../jz-software-factory/phases/delivery.md#cleanup)** is the exception. It runs its Cleanup without asking, as [the decision rights](decision-rights.md#pre-approved) allow, and the Manager tells the owner it is coming when it tells the Team lead the merge is done. If the owner declines a Cleanup command, the Team lead reports that step as not done, and the Manager leaves it, names it in the milestone report, and lets the Team lead go.
  - **The Manager** decides when the decision rights leave the action to it, and tells the owner its go before it tells the Team lead, so that the owner can answer Codex's prompt to match. Otherwise the Manager puts it to the owner.
  - **The agent that asked** runs that exact command after the go, and the owner answers Codex's prompt. If the owner declines, the Manager says so and the agent reports the step as not done.
- **A session's usage limit can stop the Manager and its agents in the middle of a Task.** Exiting the command line interrupts a running agent's turn. After the saved Manager session is resumed, `list_agents` shows only the root, but a `followup_task` to a Team lead's path wakes the same Team lead with its context. Resuming after a usage limit is not yet verified. Bring the Team lead up to date from the Milestone Notes and the Milestone's entry in the project's backlog, have it rerun the Docker and pnpm checks in [the local setup checks](../CONVENTIONS.md#local-setup-checks), and check the state of any interrupted work before it continues.

## Not yet verified

These have not yet run in Codex. A normal Milestone confirms or corrects the first three; the next two need a session test of their own. The last three are new in both tools, and a normal Release Batch confirms or corrects them.

- Removing a Team lead's worktree in Cleanup Verification.
- An idle Manager session waking when a Team lead messages it or ends its turn.
- The pull-request flow end to end.
- A Team lead resuming after the Manager session was interrupted by a usage limit.
- A Manager's succession in a new Codex session.
- The roles the owner talks to, started by the Manager: confirmed to work in the Codex app and through Herdr, but not yet run on a real Release Batch.
- A Team lead creating the worktrees for the Implementer, the Tester and the Referee.
- A Milestone merged into a Batch Branch, end to end.
