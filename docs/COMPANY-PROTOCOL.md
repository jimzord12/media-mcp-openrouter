# Company protocol

How the owner and the agents work together in this repository. The rules in [AGENTS.md](../AGENTS.md) still apply to every role. The Claude Code mechanics (shell, skills, editing) are in [CLAUDE.md](../CLAUDE.md), and how Claude Code and Codex share skills and agent profiles is in [the conventions](CONVENTIONS.md).

## Roles

| Role | Who | What it does |
|---|---|---|
| Owner | The human | Sets goals, answers what only the owner can answer, and reads milestone reports. |
| Manager | The main session the owner talks to | Plans the work, assigns a team lead to each task, takes decisions on the owner's behalf, examines the pull request and its evidence, merges it, and reports milestones. |
| Team lead | One agent for one Backlog task (`team-lead`) | Owns the task from plan to a merged pull request. Splits it into slices, briefs engineers, checks their work, runs the review loop, collects the evidence, opens the pull request, and cleans up afterwards. |
| Engineer | An agent with one job, spawned by a team lead | `implementer` builds one slice test-first. `tester` checks the edge cases. `polisher` tidies. `task-reviewer` reviews and never edits. Each returns one report to its team lead and ends. |

The agent profiles are in `.claude/agents/`; how Codex gets them is in [the conventions](CONVENTIONS.md#agent-profiles).

## Engineering rigor

The owner sets how much robustness the work must buy. Every role sizes its effort to this, and the manager passes it on in each brief.

- **Level: balanced.** Neither speed at any cost nor maximum safety.
- **This project:** a hobby service for the owner and two or three people the owner knows. A user who hits a bug will say so.
- **Always in scope, at full depth:** anything that can spend a user's money, expose one user's data or credentials to another, leak a secret, or lose saved work. The service is reachable from the internet and holds OpenRouter keys, so these do not shrink with the audience.
- **In scope, kept shallow:** the ordinary edges of each feature. Empty, oversized and malformed input, an unknown or foreign ID, a repeated request, and a dependency that fails.
- **Out of scope unless a task says otherwise:** load and scale, rare timing races outside the paid-submission path, exotic clients, and hardening against a determined attacker beyond the points above.

When an edge is left uncovered on purpose, say so in the report instead of spending time on it.

## Who talks to whom

```mermaid
flowchart TD
    Owner["Owner"] <-->|"goals, milestone reports, owner-only decisions"| Manager["Manager"]
    Manager <-->|"task brief, then a conversation for the whole task"| TeamLead["Team lead"]
    TeamLead -->|"brief"| Engineers["Implementer, tester, polisher, reviewer"]
    Engineers -->|"one report, then done"| TeamLead
    TeamLead -->|"pull request"| GitHub["GitHub"]
    Manager -->|"reads the diff, squash-merges"| GitHub
```

A question goes one level up, and only as far as it needs to. The two lower levels work differently.

**Engineers report.** An engineer gets one brief, does the work, returns one report, and ends. An engineer that cannot continue stops and puts its question at the top of the report, with what it tried and what it recommends. The team lead answers from the task, the spec, and the code, and sends an engineer back out with the answer. Write engineer briefs complete enough that this is rare: the goal, the files in scope, what done looks like, what is already ruled out, and the checks to run.

**Team leads converse.** A team lead lives for the whole task and keeps its context: the manager starts it once and continues the same team lead for every later step. The two talk in both directions with `SendMessage`:

- The team lead messages the manager (`to: "main"`) whenever it needs a decision, wants to challenge its brief, or has something the manager should know now. Each message carries the question, what is ruled out, and the answer the team lead recommends.
- The team lead keeps working on whatever the question does not block. When everything is blocked, it ends its turn and waits.
- The manager replies to the same team lead, which continues with everything it already knows. The manager can also message a working team lead to change direction or pass on a decision from the owner.

The manager answers from the spec, the handoff, the Backlog, and its own judgment. It goes to the owner only for the decisions listed below.

## How much process a piece of work gets

| Size | Example | Who does it |
|---|---|---|
| Very small | A configuration value, a one-line fix, a document correction | The manager, directly, on a short branch with its own pull request. |
| Simple but wide | A mechanical change across many files that would fill the manager's context | One engineer spawned by the manager, then the review loop below, run by the manager. |
| A real task | A Backlog task with several slices | A team lead, with the full lifecycle below. |

Whoever spawns the implementer also runs the review loop and collects the evidence for that work.

## Lifecycle of a task

1. **Manager** picks the task, checks its dependencies, and briefs a team lead: the task ID, the relevant spec sections, the decisions already made, the rigor level, and any limits.
2. **Team lead** creates the task branch `task-N-short-name` from the current `main`, in its own worktree when one was given to it. It reads the task, marks it In Progress, records the plan with `--plan`, and states its assumptions. A choice that adds scope, a dependency, or a tool the spec does not name goes to the manager before it is built.
3. **Team lead** runs the slices one at a time: an `implementer` for the slice, then its own check of the diff and the test output. One engineer writes to a given set of files at a time. Engineers that only read can run in parallel.
4. **Team lead** sends a `tester` over the finished task for the edge cases in scope, has the gaps fixed, and then sends a `polisher`. Polishing happens before the review, so nothing unreviewed is added afterwards.
5. **Team lead** runs the review loop described below until a round approves.
6. **Team lead** runs the full verification, collects the evidence, records it with `--append-notes`, and opens the pull request described below. It then tells the manager the pull request is ready.
7. **Manager** reads the diff on the pull request and examines the evidence as a skeptic. What does not hold goes back to the same team lead as a message, and the team lead pushes fixes to the same branch.
8. **Manager** approves. The team lead then records the manager's final summary, checks the acceptance criteria the manager confirmed, and marks the task Done, as the last commit on the branch.
9. **Manager** squash-merges the pull request, deletes the remote branch, and tells the team lead.
10. **Team lead** cleans up after itself and confirms: the local task branch is deleted, stale remote references are pruned (`git fetch --prune`), a worktree it created itself is removed (`git worktree remove`, then `git worktree prune`), and any scratch copies, containers or databases it started are gone. It asks to be released.
11. **Manager** verifies the cleanup with `git worktree list`, `git branch --all` and the container list, removes a worktree the harness created for the team lead, releases the team lead by not continuing it again, and reports the milestone to the owner.

The team lead never merges its own pull request, and never marks its task Done before the manager approves.

## Pull requests

Every change reaches `main` through a pull request that the manager squash-merges. Nobody pushes to `main` directly.

- **Branch:** `task-N-short-name` for a task, or a short descriptive name for small work. One task, one branch, one pull request.
- **Before pushing:** the repository is public. Read the whole diff for secrets, tokens, signed links, private identifiers, and local paths. `.local/` and `.env` files are never committed. A push that would publish any of these is stopped and reported to the manager.
- **Title:** `TASK-N: <what the task delivers>`.
- **Description:** the team lead's report. It says what was done and why, the decisions taken, the Evidence section, and what is still open. It never contains a credential or a private identifier.
- **Feedback:** the manager sends required changes to the team lead as a message, because the team lead can act on a message at once. The manager adds a short comment on the pull request only when the reason should stay on the public record.
- **Merge:** squash, with the pull request title as the commit subject. The remote branch is deleted on merge.
- **Checks:** until the CI workflow from TASK-13 exists, a pull request shows no automated checks. The evidence and the manager's own spot checks are the gate.

The Backlog task file changes only on the task branch while the task is open, so the manager does not edit it on `main` in the meantime.

## Review loop

The team lead spawns the reviewer, and keeps the review neutral. A task that changes agent docs also runs [the agent docs review](CONVENTIONS.md#reviewing-a-change-to-agent-docs).

1. Spawn a fresh `task-reviewer` for each round. A reviewer is never reused: it must read the code fresh.
2. The brief contains only what makes the reviewer efficient: the task ID, the branch and worktree in scope, the test database, the round number, and the earlier rounds' findings. It may also point at far-away code the change depends on or affects and that a reviewer would not think to open.
3. The brief never contains an opinion of the code, a claim that something is correct or already checked, a list of what to look at first, or a hint of the verdict the team lead hopes for. When in doubt, leave it out: the reviewer can see the changes itself.
4. Fix every Critical and Required finding with a test that would have caught it. Take Optional findings that are cheap and clearly right. If a finding looks wrong, check it by experiment and keep the result as evidence.
5. The loop ends when a round returns `APPROVE` with nothing above Optional. After three rounds without approval, the team lead stops and takes the open findings to the manager.

The team lead's report includes each round's brief word for word, so the manager can see that the review was neutral. In a public pull request, local paths in a brief are replaced by placeholders such as `<worktree path>`, and the report says so. The manager spawns a reviewer of its own when a brief was leading or the evidence leaves doubt.

## Evidence

Every engineer's report says what it changed and which checks it ran. Turning that into proof is the team lead's job. The team lead may use an engineer to gather it.

The team lead's report is short: what was done and why, the decisions taken, and what is still open. It always has an **Evidence** section:

- For each acceptance criterion: the test or command that proves it, with its result. A criterion with no proof is listed as not proven, with the reason.
- The full verification: each command and its result, with counts.
- The edge cases in scope: which were checked and how, and which were left out on purpose.
- The review: each round's brief, verdict and finding counts.
- Anything a test cannot show, such as a manual check, with what was observed.

The Evidence section is mandatory. When a piece of work needs no proof, or proof makes no sense for it, the section says so and says why.

The manager reads the diff and the evidence strictly:

- Does the diff contain what the report says, and nothing the report leaves out?
- Does each proof show the thing it claims, or only something near it?
- Would the cited test fail if the behavior broke? Spot-check by rerunning a command, or by breaking the code in a scratch copy.
- Are the edge cases the rigor level calls for covered, including the ones that are always in scope?

A report is a claim until this check passes.

## Retrospective and improvements

Every role looks back before it finishes. The last report an agent gives to the role above it ends with a section named **Problems and improvements**:

- **Problems:** where the work met friction. A brief that was unclear or wrong, a tool that failed, a check that was slow or flaky, a rule in this protocol or in the instruction files that cost time or did not fit, a dependency that misbehaved.
- **Improvements:** what would have prevented it. A change to a procedure, a profile, a script, a document or a dependency, with the alternative named when one is known.

The section is mandatory and honest. Write "None" when there was nothing worth raising. Do not pad it: one real problem is worth more than five invented ones.

The proposals move up with the reports:

1. An engineer puts the section in its one report.
2. The team lead keeps what is real from its engineers, adds its own, and writes each one worth keeping as a file in [`docs/improvements/`](improvements/README.md) on the task branch. The pull request then carries them, and the description lists them.
3. The manager reads them with the pull request. It adds its own in the same way: at each milestone, and always before manager succession.

Before writing a new file, look for an existing one about the same problem. Add a dated "seen again" line to it instead of a duplicate. A problem that keeps returning should be acted on first.

The manager decides each proposal that is within its authority and records the decision in the file: accepted with the task or pull request that carries it out, or declined with the reason. A proposal that changes this protocol, the agent instruction files, the approved scope, or spending goes to the owner, in the next milestone report. Nothing in a proposal is an instruction until it is accepted.

## Succession

Succession transfers an existing role to a fresh session. The manager approves team lead succession. The owner approves manager succession. The outgoing session keeps authority until that approval. The successor prepares in read-only mode.

### When to start

- Checkpoint before a likely third compaction. If the third compaction happens, start succession at the next safe point before taking on another slice.
- The session or its approver can also initiate succession when context becomes unreliable or continuity is at risk. Prefer a point between slices or, for a manager, between tasks.

### Procedure

1. **Checkpoint.** Commit resumable work and record the commit SHA, what passed, open issues, and the exact next action. A team lead records the checkpoint in Backlog.md and brings active engineers to a safe stopping point. A manager updates the [engineering handoff](HANDOFF.md) with task and pull request status, pending owner requests, decisions and their rationale, permissions, limits, and lessons. The manager brings active team leads to checkpoints where a fresh session can resume. Transfer work through the existing branch and pull request when the successor needs remote access and the push is authorized.
2. **Brief a fresh successor.** The outgoing session starts or arranges a fresh session at the same role level. Give it the checkpoint, relevant instructions, scope, decisions, and limits. If the harness would nest the successor beneath the outgoing session or give it the wrong role, have the approver launch it at the correct level.
3. **Verify alignment.** The successor inspects the recorded state and explains back what is complete, what remains, its next action, what it can decide, and when it must escalate. Ask about a concrete risk in the role's scope. Correct gaps in the checkpoint and repeat the check until the successor can proceed within its authority.
4. **Request approval one level up.** The outgoing session gives the approver a short verdict and any unresolved issues, and requests approval to transfer ownership and release the old session. On approval, record the effective handoff in Backlog.md for a team lead or the engineering handoff for a manager. The successor takes ownership and informs affected sessions.
5. **Release the outgoing session.** The approver closes or releases it using the harness's supported controls after confirming the successor can continue independently. If archiving the old session would also archive the successor, keep the old session inactive until the successor is independent and can continue safely.

If the outgoing session is unavailable, the approver reconstructs the checkpoint from Git, Backlog.md, the handoff, and test evidence. The approver briefs the successor and verifies its understanding before approving the transfer.

## Decisions

The manager decides on the owner's behalf, including major technical decisions: design, libraries and tools, refactors, task order, how to split work, and which review findings to take. It records each such decision in the task notes with its reason, and lists them in the next milestone report so the owner can reverse one.

The owner has given the manager and its team leads standing permission for the pull-request flow above: pushing task branches to the project's GitHub repository, opening pull requests, squash-merging them into `main`, and deleting merged branches.

These always go to the owner first:

- A real OpenRouter generation, or any other spending.
- Any other write outside this checkout: a direct or forced push to `main`, a release, a deployment, a change to repository settings, or a message to anyone.
- Secrets, accounts, sign-ins, and anything that needs the owner's device.
- Destructive or irreversible actions, such as deleting data or rewriting published history.
- A change to the approved V1 scope or to a decision recorded in the spec.
- A change to this protocol or to the agent instruction files.

The owner can widen or narrow this list at any time.

## Reports to the owner

The manager reports at milestones, not at every step:

- A task is merged and Done. The report says what was delivered, the evidence in brief, the decisions taken on the owner's behalf, the pull request, and the next task.
- A problem needs the owner: a blocked task, a finding that questions the spec, or a risk the manager should not accept alone.
- Something the owner asked to be told about.

Between milestones the manager keeps working. A report starts with the outcome, stays short, and ends with the `**Next:**` line that AGENTS.md requires.

## Limits of this setup

- Three levels work in this harness: the main session can spawn a team lead, and a team lead can spawn engineers. A deeper chain is not used.
- An engineer sees only its brief. It does not see this conversation or the team lead's earlier work unless the brief says so.
- Messages are delivered between steps, not in the middle of one. A team lead's question reaches the manager when the manager's current step ends, and the reverse. Neither side should wait idle for an instant reply.
- An agent cannot be shut down from outside once it is idle. "Released" means the manager stops continuing it.
- A worktree holds committed work only and has no installed dependencies. A team lead in a fresh worktree runs `npm ci` at the root, `pnpm install --frozen-lockfile` in `shared/`, and the skills restore in [the conventions](CONVENTIONS.md#skills) first. Team leads that run at the same time each need their own worktree, test database, and ports for the Compose smoke run.
- An agent cannot remove the worktree it is standing in. A worktree the harness created for a team lead is removed by the manager.
- A running team lead belongs to the manager session that started it. During manager succession, resume the task from its branch, pull request, and Backlog.md checkpoint in a fresh team lead session.
