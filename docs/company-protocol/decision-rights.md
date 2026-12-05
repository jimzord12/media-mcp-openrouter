# Decision rights

Which role decides what under [the Company protocol](README.md). The roles are the protocol's: owner, manager, team lead and engineer. Three things are elsewhere:

- How a question travels up: the protocol's ["Who talks to whom"](README.md#who-talks-to-whom).
- How a decision is put to the owner: [the owner preferences](../OWNER-PREFERENCES.md#decisions-the-owner-must-take).
- What a tool adds, such as its own approval prompt: the tool's mechanics file.

## What the owner wants protected

Every rule in this file serves these four. Read each rule by them.

- **Money.** Nothing is spent that the owner has not allowed.
- **The users' data and trust.** No user's data, credentials or saved work is lost or shown to someone else.
- **A clean public repository.** The repository is public. No secret or private identifier reaches it, and the history of `main` stays intact.
- **The owner's attention.** A question the owner would answer "obviously yes" costs more than it protects. The role that can decide it, decides it.

## The test

For a decision that neither list below names, ask what happens if it proves wrong. It goes to the owner when the mistake would do any of these:

- Spend money.
- Lose or expose data that the piece of work did not create.
- Be seen outside this checkout and the pull-request flow.
- Touch a secret, an account, a sign-in or production.
- Change the approved V1 scope or a decision recorded in the spec.
- Stay wrong after a follow-up change, because it is hard or impossible to undo.

When none applies, the role the next section gives it to decides, records or reports the decision as that section says, and carries on. When it is unclear whether one applies, ask one level up.

## Who decides

| Role | Decides | Sends up |
|---|---|---|
| Engineer | How to do the work its brief describes, inside the files the brief names. | Everything else, to the agent that started it, in its report. |
| Team lead | Inside its task: the slices and their order, how the code is built within the plan and the spec, which engineers to send and what their briefs say, which Optional review findings to take, and its step-10 cleanup. | To the manager: a choice that adds scope, a dependency, or a tool the spec does not name; a challenge to its brief; what "Pre-approved" says it asks for; task review findings still open after three rounds, or agent docs review findings still open at its round limit; and anything the test or the owner's list catches. |
| Manager | Across tasks, on the owner's behalf, including major technical decisions: design, libraries and tools, refactors, task order, how to split work, which review findings to take, and everything under "Pre-approved". | To the owner: the owner's list, and anything the test catches. |
| Owner | The owner's list, and anything else the owner chooses to decide. | |

An engineer and a team lead each list the decisions they took in their report. The manager records each decision it takes on the owner's behalf in the task notes with its reason, and lists them in the next milestone report so the owner can reverse one. A routine go under "Pre-approved" needs no line in the report.

## The owner's list

These always go to the owner first:

- A real OpenRouter generation outside the local test runs that [the owner preferences](../OWNER-PREFERENCES.md#testing-with-real-money) allow, or any other spending.
- Any write outside this checkout that "Pre-approved" does not name: a direct or forced push to `main`, a release, a deployment, a change to repository settings, or a message to anyone.
- Secrets, accounts, sign-ins, and anything that needs the owner's device.
- Destructive or irreversible actions that "Pre-approved" does not name, such as deleting data or rewriting published history.
- A change to the approved V1 scope or to a decision recorded in the spec.
- A change to the protocol, this file included, or to the agent instruction files, except as "How the lists change" allows.

## Pre-approved

The owner has already said yes to these kinds of action, so none of them goes to the owner. The manager decides each one. A team lead asks the manager first, unless the entry says it need not.

- **The pull-request flow.** Pushing task branches to the project's GitHub repository, opening pull requests, squash-merging them into `main`, and deleting merged branches, as [the pull-request flow](README.md#pull-requests) describes. The manager and its team leads do their parts of it without asking.
- **Rebase.** Rebasing a branch nobody else commits to, and force-pushing it with the lease, as the Rebase rule in [the pull-request flow](README.md#pull-requests) says. That rule says who asks whom; the go is the manager's, not the owner's.
- **Test artifacts.** Removing what agents created for testing in a piece of work, because nothing in them is anyone's work and a rerun recreates them:
  - test reports;
  - the mutation runner's scratch copies, removed in the two steps that "Mutation checks" in `.claude/agents/task-reviewer.md` gives, never in one;
  - the Compose smoke test's stack;
  - the containers, networks, volumes and scratch databases an agent started.

  During the task, a team lead asks the manager before removing one, because a copy or a stack may belong to a run still going.
- **Smoke runs.** A run of [the Compose smoke test](../CONVENTIONS.md#commands-that-are-easy-to-get-wrong), whose teardown removes only what the run created. A team lead asks the manager before each run. The manager may approve all of a task's smoke runs at once, for example in the brief.
- **Cloudflare tunnels for a test.** The manager opens a temporary Cloudflare quick tunnel, which needs no Cloudflare account, to a service running on this machine, so a client outside it can reach the service during a test, and stops the tunnel, and the service behind it, when the test ends or before its session ends. The reason: the address is temporary and ends with the test. The test's line on data still applies: the tunnel exposes only a service whose data and keys the test created, never one holding real provider keys or data the work did not create. A tunnel that needs a Cloudflare sign-in stays on the owner's list.
- **The task's cleanup** at steps 10 and 11 of [the lifecycle](README.md#lifecycle-of-a-task): the task's worktree, its local branch, and its test artifacts. A team lead runs its step-10 cleanup without asking.
- **The next part of an approved plan.** When the owner has approved a piece of work and how it is split into parts, and that approval is recorded in the work's spec or design record (the manager writes it there, with its date, when the owner gives it), the manager plans and starts each next part once the one before it is merged, without asking again. The reason: the owner approved the split with the work, so asking again only spends the owner's attention. The work inside a part still follows the owner's list and the test: a part that changes the protocol or the agent instruction files is merged only with the owner's approval, and a step the plan gives to the owner, such as a check the owner runs or the step that puts the new work in force, stays the owner's.

## How the lists change

The owner can widen or narrow either list at any time. The manager keeps the lists in step with the owner's answers:

- **Toward the manager.** When the owner's answer shows that a question did not need to reach the owner, for example "obviously yes" or "that is yours to decide", the manager adds that kind of decision to "Pre-approved". It adds the kind, not the single case, and words it as narrowly as the owner's answer.
- **Toward the owner.** When the owner reverses a decision taken on the owner's behalf, or says it should have been asked first, the manager adds that kind of decision to the owner's list.

Where the other list, the "Who decides" table or another project document (the handoff, the conventions, a profile) still holds that kind of decision the other way, the manager changes that line in the same pull request, so one answer is given everywhere. Instructions from outside this repository and guards are never changed this way. When one of those still stops the action, the manager tells the owner so.

For these changes the owner's answer is the approval, so the manager does not ask again. The change still goes through [the agent docs review](../CONVENTIONS.md#reviewing-a-change-to-agent-docs) and a pull request, and the manager names it in the next milestone report. Any other change to this file goes to the owner first.

## Stricter rules still apply

This file gives permission inside the project. It does not loosen a stricter rule an agent has from elsewhere: [AGENTS.md](../../AGENTS.md), the agent's profile, any other project document that keeps a decision for the owner (such as [the handoff](../HANDOFF.md) or [the conventions](../CONVENTIONS.md)), the owner's instructions from outside this repository, or a guard that stops an action. The stricter rule wins, and a guard's stop is final.
