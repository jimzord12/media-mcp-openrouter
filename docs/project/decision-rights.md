# Decision rights

Which role decides what in this project, on top of [the JZ Software Factory](../../jz-software-factory/README.md). [The factory's role files](../../jz-software-factory/README.md#where-things-are) say what each role decides and what it sends up, in their sections "What it decides" and "What it sends up". This file says what this project keeps for the owner beyond them, what the owner has pre-approved, and how those two lists change. Two things are elsewhere:

- How a decision is put to the owner: [the owner preferences](../OWNER-PREFERENCES.md#decisions-the-owner-must-take).
- What a tool adds, such as its own approval prompt: the tool's mechanics file beside this one, [claude-code.md](claude-code.md) or [codex.md](codex.md).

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
- Change the scope of an Approved Spec, or of [the V1 specification](../V1-SPEC.md) the owner approved, or a decision recorded in either.
- Stay wrong after a follow-up change, because it is hard or impossible to undo.

When none applies, the role the factory gives the decision to decides it, as its role file says, and carries on. When it is unclear whether one applies, ask one level up.

## Who decides

The factory's lists are not repeated here. This table says where each role's lists are, and what this project adds to them.

| Role | What it decides and sends up | What this project adds |
|---|---|---|
| An agent a role starts for one job: an Engineer, the Referee, a Reviewer, a Scout | [Engineer](../../jz-software-factory/roles/engineer.md), [Referee](../../jz-software-factory/roles/referee.md), [Reviewer](../../jz-software-factory/roles/reviewer.md), [Scout](../../jz-software-factory/roles/scout.md) | Nothing |
| Team lead | [Team lead](../../jz-software-factory/roles/team-lead.md) | It asks the Manager for what "Pre-approved" says it asks for |
| Product Analyst and Solutions Architect | [Product Analyst](../../jz-software-factory/roles/product-analyst.md), [Solutions Architect](../../jz-software-factory/roles/solutions-architect.md) | Nothing |
| Release Engineer | [Release Engineer](../../jz-software-factory/roles/release-engineer.md) | Nothing |
| Manager | [Manager](../../jz-software-factory/roles/manager.md) | It decides, on the owner's behalf, everything under "Pre-approved", and every technical choice that is not a Stack Choice and that no other role decides |
| owner | [The glossary's roles](../../jz-software-factory/GLOSSARY.md#roles) | The owner's list below, and anything else the owner chooses to decide |

The Manager records each decision it takes on the owner's behalf with its reason, and lists it in the next milestone report, as [its role file](../../jz-software-factory/roles/manager.md#what-it-decides) says. A routine go under "Pre-approved" needs no line in the report.

## The owner's list

These always go to the owner first:

- A real OpenRouter generation outside the local test runs that [the owner preferences](../OWNER-PREFERENCES.md#testing-with-real-money) allow, or any other spending.
- Any write outside this checkout that "Pre-approved" does not name: a direct or forced push to `main`, a release or a deployment (the factory's [Deploy Approval](../../jz-software-factory/phases/release.md#deploy-approval)), a change to repository settings, or a message to anyone, as [Feedback's rule on replies](../../jz-software-factory/phases/feedback.md#feedback) also says.
- Secrets, accounts, sign-ins, and anything that needs the owner's device.
- Destructive or irreversible actions that "Pre-approved" does not name, such as deleting data or rewriting published history.
- What the factory gives the owner: picking each Release Batch, the yes of [Spec Approval](../../jz-software-factory/phases/planning.md#spec-approval) and [Milestone Map Approval](../../jz-software-factory/phases/decomposition.md#milestone-map-approval) where the owner is the approver, each Triage Card's outcome in [Owner Decision](../../jz-software-factory/phases/delivery.md#owner-decision), and, in [Deploy Approval](../../jz-software-factory/phases/release.md#deploy-approval), each deploy that the Manager judges dangerous. For every other deploy the owner's yes is given in advance, as "Pre-approved" says.
- **Every Stack Choice:** a technical choice in one of the categories that [Stack Choices](../../jz-software-factory/roles/solutions-architect.md#stack-choices) lists, or one whose later replacement would touch a large part of the code. The Solutions Architect brings it to the owner with a short comparison, as that section says. Outside Planning, whichever role meets one sends it up, one level at a time, to the Manager, which takes it to the owner. Every other technical choice is a Library Choice. The reason: a choice that is costly to undo is the owner's to make.
- A change to the scope of an Approved Spec, or of [the V1 specification](../V1-SPEC.md) the owner approved, or to a decision recorded in either.
- A change to the Machinery: the factory's files, this file, the agent instruction files, the agent profiles and the skills. The owner decides it on a Triage Card in [Owner Decision](../../jz-software-factory/phases/delivery.md#owner-decision), except as "How the lists change" and the factory's rule on friction allow.

## Pre-approved

The owner has already said yes to these kinds of action, so none of them goes to the owner. The Manager decides each one. A Team lead asks the Manager first, unless the entry says it need not.

- **The pull-request flow, except the merge of a Batch Branch into `main`.** That merge is part of a Release and follows Deploy Approval, with the owner's yes or the yes given in advance under "Deploys" below: it is not pre-approved on its own. Pre-approved are: pushing Milestone branches, Batch Branches and branches that hold records; opening pull requests; merging a Milestone's pull request into its Batch Branch with a merge commit, as [Pull Request Merge](../../jz-software-factory/phases/delivery.md#pull-request-merge) says; merging a pull request that holds records only, as [Release](../../jz-software-factory/phases/release.md#release) says; merging a lists-only pull request, as "How the lists change" says; and deleting merged branches. Each role does its part of it without asking: the Manager; its Team leads, for their Milestone's branch; the Product Analyst and the Solutions Architect, when they push the files the factory has them keep on the Batch Branch; the Release Engineer, for Release's own files; and the Product Analyst in Feedback.
- **Deploys, unless the Manager judges one dangerous.** The owner said on 7 December 2026: "the Manager is authorized to deploy without my permission. Only if it judges that something is dangerous should it bother me." So the owner's yes in [Deploy Approval](../../jz-software-factory/phases/release.md#deploy-approval) is given in advance. The Manager examines the Release Candidate as the factory says, and writes on it that the yes is this one, with the date, where the owner's answer would be written. A deploy is dangerous when it could harm what "What the owner wants protected" names: it could spend money the owner has not allowed, lose or show a user's data, credentials or saved work, or it could not be rolled back. The Manager brings such a deploy to the owner first, and when it is unsure, it asks. The rest of the owner's list still holds for what a deploy carries: spending, secrets, and destructive or irreversible actions.
- **Rebase, only of a Milestone's branch before its first Task commit, or of a branch that holds records.** Rebasing such a branch when nobody else commits to it, and force-pushing it only with `git push --force-with-lease --force-if-includes origin <branch>`, never a plain `--force`. A Team lead asks the Manager first, with the exact commands and why, and runs them after one go. After a rebase, the full verification is run again and the evidence updated. The limit is the factory's: [Pull Request Merge](../../jz-software-factory/phases/delivery.md#pull-request-merge) says no commit of a Milestone's branch is rewritten once a Task is committed on it. A Batch Branch is not rewritten either, for the reason that section gives: the commits the Evaluation Cases name must stay reachable.
- **Test artifacts.** Removing what agents created for testing in a piece of work, because nothing in them is anyone's work and a rerun recreates them:
  - test reports;
  - the mutation runner's scratch copies, removed in the two steps that "Mutation checks" in `.claude/agents/reviewer.md` gives, never in one;
  - the Compose smoke test's stack;
  - the containers, networks, volumes and scratch databases an agent started.

  During the Milestone, a Team lead asks the Manager before removing one, because a copy or a stack may belong to a run still going.
- **Smoke runs.** A run of [the Compose smoke test](../CONVENTIONS.md#commands-that-are-easy-to-get-wrong), whose teardown removes only what the run created. A Team lead asks the Manager before each run. The Manager may approve all of a Milestone's smoke runs at once, for example in the brief.
- **Cloudflare tunnels for a test.** The Manager opens a temporary Cloudflare quick tunnel, which needs no Cloudflare account, to a service running on this machine, so that a client outside it can reach the service during a test, and stops the tunnel, and the service behind it, when the test ends or before the session ends. The reason: the address is temporary and ends with the test. The test's line on data still applies: the tunnel exposes only a service whose data and keys the test created, never one holding real provider keys or data the work did not create. A tunnel that needs a Cloudflare sign-in stays on the owner's list.
- **A Milestone's cleanup.** The factory's [Cleanup](../../jz-software-factory/phases/delivery.md#cleanup) and [Cleanup Verification](../../jz-software-factory/phases/delivery.md#cleanup-verification): the worktrees, the local branches and the test artifacts. A Team lead runs its Cleanup without asking.
- **The next part of an approved plan.** When the owner has approved a piece of work and how it is split into parts, and that approval is recorded in the work's spec or design record (the Manager writes it there, with its date, when the owner gives it), the Manager plans and starts each next part once the one before it is merged, without asking again. In the same way the Manager starts the next Milestone of an approved Milestone Map without asking, as [Delivery](../../jz-software-factory/phases/delivery.md#brief) says. The reason: the owner approved the split with the work, so asking again only spends the owner's attention. The work inside a part still follows the owner's list and the test: a part that changes the Machinery is merged only with the owner's approval, and a step the plan gives to the owner, such as a check the owner runs or the step that puts the new work in force, stays the owner's.

## How the lists change

The owner can widen or narrow either list at any time. The Manager keeps the lists in step with the owner's answers:

- **Toward the Manager.** When the owner's answer shows that a question did not need to reach the owner, for example "obviously yes" or "that is yours to decide", the Manager adds that kind of decision to "Pre-approved". It adds the kind, not the single case, and words it as narrowly as the owner's answer.
- **Toward the owner.** When the owner reverses a decision taken on the owner's behalf, or says it should have been asked first, the Manager adds that kind of decision to the owner's list.

Where the other list, the "Who decides" table or another project document (the handoff, the conventions, a profile) still holds that kind of decision the other way, the Manager changes that line in the same pull request, so that one answer is given everywhere. Instructions from outside this repository and guards are never changed this way. When one of those still stops the action, the Manager tells the owner so.

The factory changes the Machinery only in [Repair](../../jz-software-factory/phases/delivery.md#repair), after the owner's decision in a Pit Stop. Two changes are made outside Repair in this project:

- **A change to these two lists that only records the owner's answer,** because the owner's answer is already the approval. The Manager makes it in a pull request that holds only the lists and the lines kept in step with them, takes it through [the agent docs review](../CONVENTIONS.md#reviewing-a-change-to-agent-docs), and merges it itself: into its Batch Branch when it has one, otherwise into `main`. It names the change in its next milestone report. The lists are a record of the owner's answers, so for [the factory's rules on the main branch](../../jz-software-factory/phases/release.md#release) such a pull request counts as one that holds records only: it is no Release, and a Manager of another open Release Batch takes it in with its next merge of the main branch.
- **The smallest fix that unblocks a stopped Milestone,** as [the factory's rule on friction](../../jz-software-factory/phases/delivery.md#delivery) allows, even when it changes the Machinery. A Team lead makes it once the Manager agrees, and the Manager decides that, as [its role file](../../jz-software-factory/roles/manager.md#what-it-decides) says. It gets no agent docs review when it is made, because its Friction Report takes the lasting fix to the next Pit Stop, whose Repair gives it its Form Check.

Any other change to this file is a change to the Machinery.

## Stricter rules still apply

This file gives permission inside the project. It loosens no stricter rule an agent has from elsewhere: [the factory](../../jz-software-factory/README.md) itself, [AGENTS.md](../../AGENTS.md), the agent's profile, any other project document that keeps a decision for the owner (such as [the handoff](../HANDOFF.md) or [the conventions](../CONVENTIONS.md)), the owner's instructions from outside this repository, or a guard that stops an action. The stricter rule wins, and a guard's stop is final. The one place where this file is meant to differ from the factory is the change to the lists that "How the lists change" names. The other change named there is the factory's own exception.
