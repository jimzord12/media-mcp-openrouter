# The JZ Software Factory in Claude Code

How the steps of [the JZ Software Factory](../../jz-software-factory/README.md) run when the session is Claude Code. Read the factory first. This file only says which Claude Code tool runs each of its steps, and never restates a factory rule.

## Roles and profiles

Each role an agent plays has a profile in `.claude/agents/`. Starting an agent "with a profile" means it runs with that profile's instructions, tools, model and effort.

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

| Factory step | In Claude Code |
|---|---|
| Start an agent with a profile | The Agent tool with `subagent_type: <profile name>`, for example `implementer`. |
| [Milestone Briefing](../../jz-software-factory/phases/delivery.md#milestone-briefing) and [Repair Briefing](../../jz-software-factory/phases/delivery.md#repair-briefing): the Manager starts a Team lead in a worktree of its own | The Agent tool with `subagent_type: team-lead` and `isolation: "worktree"`. The harness creates the worktree when the Team lead starts. The Team lead's first act is `git fetch origin`, then creating the Milestone's branch there from the Batch Branch: `git checkout -b <milestone branch> --no-track origin/batch/<name>`. A successor checks out the existing Milestone's branch instead: `git checkout <milestone branch>`. In Repair, the Team lead cuts each later Repair Milestone's branch the same way, in the same worktree. It then sets the worktree up as [the local setup checks](../CONVENTIONS.md#local-setup-checks) say, and restores the skills as [the conventions](../CONVENTIONS.md#skills) say. |
| [Build](../../jz-software-factory/phases/delivery.md#build): the Implementer and the Tester each work in a worktree of their own, and the Referee joins them | The Team lead creates each worktree itself, from the Milestone's worktree: `git worktree add --detach <path> <the Task's starting commit>`, one for the Implementer, one for the Tester and one for the Referee, each at a path outside the Milestone's worktree. Each is set up as the line above says. The Team lead gives each agent its path in the brief. The Implementer and the Tester each commit on a branch in their own worktree. The Referee merges both branches into its worktree and says in its report where the joined work is. The branches of one checkout are seen from all its worktrees, so nothing is pushed. The reason for not using `isolation: "worktree"` here: the worktree must start from the Task's starting commit, and the Team lead must be able to read it and remove it. The Team lead removes these worktrees and their branches in Cleanup at the latest: `git worktree remove <path>`, then `git worktree prune`, then `git branch -D <branch>`. From [Harden](../../jz-software-factory/phases/delivery.md#harden) on, agents work in the Team lead's worktree, one writer at a time. |
| Receive an agent's report | The Agent call returns the agent's final message, which is its report. |
| Start a fresh Reviewer, in [Review](../../jz-software-factory/phases/delivery.md#review), a [Form Check](../../jz-software-factory/phases/delivery.md#form-check), [Spec Approval](../../jz-software-factory/phases/planning.md#spec-approval) or [Milestone Map Approval](../../jz-software-factory/phases/decomposition.md#milestone-map-approval), and the runs and judges of a Behaviour Check | A new Agent call. A sub-agent never sees the conversation of the session that started it, so every Agent call starts a fresh agent. |
| A Team lead sends a question up to the Manager | `SendMessage` with `to: "main"`. If the tool is listed as deferred, load it first with `ToolSearch`, `select:SendMessage`. The Team lead keeps working on what the question does not block. When everything is blocked, it ends its turn with the question. |
| The Manager answers a Team lead, or tells it something | `SendMessage` with `to:` the Team lead's agent ID. The same Team lead continues, with its context. |
| Start a role the owner talks to: the Product Analyst and the Solutions Architect in Planning and Decomposition, the Product Analyst in Feedback, which the owner starts, and a successor Manager | Each is started as a session of its own that the owner can open and talk to, not as a sub-agent, with a brief that names the role, its profile and its role file. In the Claude desktop app: the app's tool that starts a new session. In the Claude Code command line: through Herdr, the owner's tool for running several sessions. The Release Engineer need not be such a session: it is a sub-agent with the `release-engineer` profile. |
| [Evidence Writing](../../jz-software-factory/phases/delivery.md#evidence-writing): the cost line of each agent | The Agent tool's result reports each agent's tokens, tool calls and duration. The model is the profile's. Money is not reported, so the line says "not reported" for it. |
| A Team lead's succession, [when its context runs low](../../jz-software-factory/roles/team-lead.md#when-its-context-runs-low) | Once the outgoing Team lead has pushed, the Manager removes its worktree first, because Git refuses to check out one branch in two worktrees. It then starts the successor as in Milestone Briefing above. |
| [Cleanup Verification](../../jz-software-factory/phases/delivery.md#cleanup-verification): let the Team lead go | The Manager lists the worktrees and branches with `git worktree list` and `git branch --all`, removes the worktree the harness created for the Team lead, and stops continuing the Team lead. |

## Limits

- **Three levels:** the Manager, the Team lead and the agents a Team lead starts, as [the Team lead's file](../../jz-software-factory/roles/team-lead.md#the-agents-it-starts) says.
- **Messages are delivered between steps,** not in the middle of one. A Team lead's question reaches the Manager when the Manager's current step ends, and the reverse. Neither side waits idle for an instant reply.
- **An idle agent cannot be shut down from outside.**
- **A worktree the harness created for a Team lead** is removed by the Manager, in Cleanup Verification.
- **Shell, skills and editing rules** for Claude Code are in [CLAUDE.md](../../CLAUDE.md).

## Not yet verified

These have not yet run in Claude Code. A normal Release Batch confirms or corrects them.

- The roles the owner talks to, started by the Manager: confirmed to work in the Claude desktop app and through Herdr, but not yet run on a real Release Batch.
- A Team lead creating the worktrees for the Implementer, the Tester and the Referee.
- A Milestone merged into a Batch Branch, end to end.
