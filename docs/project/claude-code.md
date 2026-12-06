# The JZ Software Factory in Claude Code

How the steps of [the JZ Software Factory](../../jz-software-factory/README.md) run when the session is Claude Code. Read the factory first. This file only says which Claude Code tool runs each of its steps, and never restates a factory rule.

## Roles and profiles

Which profile each role runs with is in [the table of roles and profiles](../CONVENTIONS.md#roles-and-profiles). In Claude Code, starting an agent "with a profile" means it runs with the instructions, tools, model and effort of that profile in `.claude/agents/`.

## Steps

| Factory step | In Claude Code |
|---|---|
| Start an agent with a profile | The Agent tool with `subagent_type: <profile name>`, for example `implementer`. |
| [Milestone Briefing](../../jz-software-factory/phases/delivery.md#milestone-briefing) and [Repair Briefing](../../jz-software-factory/phases/delivery.md#repair-briefing): the Manager starts a Team lead in a worktree of its own | The Agent tool with `subagent_type: team-lead` and `isolation: "worktree"`. The harness creates the worktree when the Team lead starts. The Team lead's first act is `git fetch origin`, then creating the Milestone's branch there from the Batch Branch: `git checkout -b <milestone branch> --no-track origin/batch/<name>`. A successor checks out the existing Milestone's branch instead: `git checkout <milestone branch>`. In Repair, the Team lead cuts each later Repair Milestone's branch the same way, in the same worktree. It then sets the worktree up as [the local setup checks](../CONVENTIONS.md#local-setup-checks) say, and restores the skills as [the conventions](../CONVENTIONS.md#skills) say. |
| [Build](../../jz-software-factory/phases/delivery.md#build): the Implementer and the Tester each work in a worktree of their own, and the Referee joins them | The Team lead creates them itself, as [the conventions](../CONVENTIONS.md#worktrees-for-the-implementer-the-tester-and-the-referee) say. `isolation: "worktree"` is not used here, because the worktree must start from the Task's starting commit, and the Team lead must be able to read it and remove it. |
| Receive an agent's report | The Agent call returns the agent's final message, which is its report. |
| Start a fresh Reviewer, in [Review](../../jz-software-factory/phases/delivery.md#review), a [Form Check](../../jz-software-factory/phases/delivery.md#form-check), [Spec Approval](../../jz-software-factory/phases/planning.md#spec-approval) or [Milestone Map Approval](../../jz-software-factory/phases/decomposition.md#milestone-map-approval), and the runs and judges of a Behaviour Check | A new Agent call. A sub-agent never sees the conversation of the session that started it, so every Agent call starts a fresh agent. |
| A Team lead sends a question up to the Manager | `SendMessage` with `to: "main"`. If the tool is listed as deferred, load it first with `ToolSearch`, `select:SendMessage`. The Team lead keeps working on what the question does not block. When everything is blocked, it ends its turn with the question. |
| The Manager answers a Team lead, or tells it something | `SendMessage` with `to:` the Team lead's agent ID. The same Team lead continues, with its context. |
| Start a role the owner talks to: the Product Analyst and the Solutions Architect in Planning and Decomposition, the Product Analyst in Feedback, which the owner starts, and a successor Manager | Each is started as a session of its own that the owner can open and talk to, not as a sub-agent, with a brief that names the role, its profile if it has one, and its role file. In the Claude desktop app: the app's tool that starts a new session. In the Claude Code command line: through Herdr, the owner's tool for running several sessions. The Release Engineer need not be such a session: it is a sub-agent with the `release-engineer` profile. |
| A role the owner talks to and the Manager reach each other | Everything they hand each other, such as the Handover, a Draft Spec for examination or a Reviewer's findings, is a file on the Batch Branch, as [Planning](../../jz-software-factory/phases/planning.md#planning) says every Handover inside it is written down. The session that writes it pushes it and says so. Until messages between two sessions are verified in Claude Code, the owner carries the word between them, such as "the draft is ready" or "the findings are on the branch", and each reads the files. |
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

None of these has run on a real Release Batch in Claude Code. A normal Release Batch confirms or corrects them.

- The roles the owner talks to, started by the Manager. The owner has confirmed that it can open and talk to a session another session started, in the Claude desktop app and through Herdr, but this has not run on a real Release Batch.
- Messages between the Manager and a role in a session of its own.
- A Team lead creating the worktrees for the Implementer, the Tester and the Referee.
- A Team lead's succession.
- A Milestone merged into a Batch Branch, end to end.
