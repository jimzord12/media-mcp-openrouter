# Company protocol

How the owner and the agents work together in this repository, in Claude Code or Codex. The rules in [AGENTS.md](../../AGENTS.md) still apply to every role. This file says what happens and never which tool call does it. How each step works in your tool is in its mechanics file, read with this one:

| Tool | Mechanics |
|---|---|
| Claude Code | [claude-code.md](claude-code.md) |
| Codex | [codex.md](codex.md) |

Which role decides what, and what always goes to the owner, is in [decision rights](decision-rights.md), also read with this file. How the two tools share skills and agent profiles is in [the conventions](../CONVENTIONS.md).

## Roles

| Role | Who | What it does |
|---|---|---|
| Owner | The human | Sets goals, answers what only the owner can answer, and reads milestone reports. |
| Manager | The main session the owner talks to | Plans the work, assigns a team lead to each task, takes decisions on the owner's behalf, examines the pull request and its evidence, merges it, and reports milestones. |
| Team lead | One agent for one Backlog task (`team-lead`) | Owns the task from plan to a merged pull request. Splits it into slices, briefs engineers, checks their work, runs the review loop, collects the evidence, opens the pull request, and cleans up afterwards. |
| Engineer | An agent with one job, spawned by a team lead | `implementer` builds one slice test-first. `tester` checks the edge cases. `polisher` tidies. `task-reviewer` reviews and never edits. Each returns one report to its team lead and ends. |

The agent profiles are in `.claude/agents/`; how Codex gets them is in [the conventions](../CONVENTIONS.md#agent-profiles). Starting an agent "with a profile" means it runs with that profile's instructions, model and effort; the mechanics file says how.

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

**Team leads converse.** A team lead lives for the whole task and keeps its context: the manager starts it once and continues the same team lead for every later step. The two talk in both directions:

- The team lead raises a question to the manager whenever it needs a decision, wants to challenge its brief, or has something the manager should know now. Each question carries what is asked, what is ruled out, and the answer the team lead recommends.
- Where the tool lets it message mid-task, the team lead keeps working on whatever the question does not block. Otherwise, or when everything is blocked, it ends its turn with the question and waits.
- The manager answers the same team lead, which continues with everything it already knows. The manager can also reach a working team lead to change direction or pass on a decision from the owner.

The manager answers from the spec, the handoff, the Backlog, and its own judgment. It goes to the owner only for what [decision rights](decision-rights.md) gives to the owner.

## How much process a piece of work gets

| Size | Example | Who does it |
|---|---|---|
| Very small | A configuration value, a one-line fix, a document correction | The manager, directly, on a short branch with its own pull request. |
| Simple but wide | A mechanical change across many files that would fill the manager's context | One engineer spawned by the manager, then the review loop below, run by the manager. |
| A real task | A Backlog task with several slices | A team lead, with the full lifecycle below. |

Whoever spawns the implementer also runs the review loop and collects the evidence for that work.

## Lifecycle of a task

1. **Manager** picks the task, checks its dependencies, and briefs a team lead: the task ID, the relevant spec sections, the decisions already made, the rigor level, any limits, and that it may spawn its engineers and reviewers. Four cases add to the brief:
   - **The task changes agent docs.** The brief names the agent docs review's round limit, as [the conventions](../CONVENTIONS.md#reviewing-a-change-to-agent-docs) give it.
   - **The spec is a design record**, a dated record of a design conversation in `docs/drafts/`. Its later sections change earlier ones without editing them. The brief says: inside the record, a later section wins over an earlier one it contradicts, and a section wins over its row in the record's Decisions table, if it has one. The team lead passes this on in the brief of every engineer who reads the record. A disagreement this does not settle goes to the manager.
   - **The task writes rules from a design record.** The brief says so and asks for a records map, because a design record says what a step produces but rarely where it lives or who merges it. Before the first slice, the team lead writes one line for each record or file the new rules say someone writes, keeps or reads: the branch and file it lives on, who writes it, who merges it, and which later step reads it. It adds the lines to the plan (`--plan`, step 2), sends the ones the design record cannot fill to the manager in one message, starts the first slice once the manager has answered (if it sent any), and passes the lines on in the brief of each engineer who writes the rules.
   - **Team leads run at the same time on one set of files**, such as several documents written as one set. Each brief lists what the tasks share: the conventions they all follow, each name or value one task uses and another owns (with its owning file), what each task's files must say for the others' to work, and how a task hands another what it must do: in a file on `main` once the writing task merges, or through the manager, who passes it on with the shared answers. When a task in the set merges, the manager tells the other team leads. A team lead does not settle a shared item alone: its question goes to the manager, and the manager's answer goes to every team lead in the set at once, not only to the one that asked.
2. **Team lead** gets its worktree first: the one it was given, or one it creates where its mechanics file says so, which also creates the task branch `task-N-short-name` from the latest `main`. In a worktree it was given, it creates that branch there. It reads the task, marks it In Progress, records the plan with `--plan`, and states its assumptions. A choice that adds scope, a dependency, or a tool the spec does not name goes to the manager before it is built.
3. **Team lead** runs the slices one at a time: an `implementer` for the slice, built test-first with lint, typecheck, unit and integration checks kept green, then its own check of the diff and the test output. One writer works in the task's worktree at a time, the team lead included, because formatting, lint, typecheck and the tests cover the whole package, so each writer's formatting would rewrite the other's unfinished files and its checks would report them. Engineers that only read can run in parallel.
4. **Team lead** sends a `tester` over the finished task for the edge cases in scope, has the gaps fixed, and then sends a `polisher`. Polishing happens before the review, so nothing unreviewed is added afterwards.
5. **Team lead** runs the review loop described below until a round approves.
6. **Team lead** runs the full verification, collects the evidence, records it with `--append-notes`, and opens the pull request described below. It then tells the manager the pull request is ready.
7. **Manager** reads the diff on the pull request and examines the evidence as a skeptic. What does not hold goes back to the same team lead as a message, and the team lead pushes fixes to the same branch.
8. **Manager** approves. The team lead then records the manager's final summary, checks the acceptance criteria the manager confirmed, and marks the task Done, as the last commit on the branch.
9. **Manager** squash-merges the pull request, deletes the remote branch, and tells the team lead.
10. **Team lead** cleans up after itself and confirms: a worktree it created itself is removed first (`git worktree remove`, then `git worktree prune`), the local task branch is deleted, stale remote references are pruned (`git fetch --prune`), and any test reports, scratch copies, containers or databases it started are gone. It asks to be released.
11. **Manager** verifies the cleanup with `git worktree list`, `git branch --all` and the container list, removes a worktree the harness created for the team lead, releases the team lead by not continuing it again, and reports the milestone to the owner.

The team lead never merges its own pull request, and never marks its task Done before the manager approves.

## Pull requests

Every change reaches `main` through a pull request that the manager squash-merges. Nobody pushes to `main` directly.

- **Branch:** `task-N-short-name` for a task, or a short descriptive name for small work. One task, one branch, one pull request.
- **Rebase:** the agent that owns a branch may rebase it, for example onto the latest `main`, while nobody else commits to it. A branch already pushed is then pushed with `git push --force-with-lease --force-if-includes origin <branch>`, never a plain `--force`. A team lead asks the manager first, with the exact commands (the rebase, and the push when the branch was pushed) and why, and runs them after one go; the manager decides for its own branch. After a rebase, rerun the full verification and update the evidence. A rebase that needed conflict resolution runs the review loop again.
- **Before pushing:** the repository is public. Read the whole diff for secrets, tokens, signed links, private identifiers, and local paths. `.local/` and `.env` files are never committed. A push that would publish any of these is stopped and reported to the manager.
  - **Binary files:** a binary file, such as an image, video, audio file, PDF, archive or office document, shows nothing in a diff. For each one the diff adds or changes, read its readable strings, and for media also `ffprobe -show_format -show_streams`. A generation or account ID from a provider, a device name, a location or an author is a private identifier. Synthetic media made by a committed command, such as ffmpeg's `lavfi` sources, is preferred to media downloaded from a provider or taken on a device (see the synthetic-media rule in [AGENTS.md](../../AGENTS.md)), because nothing outside the command goes into it; its metadata is still read.
- **Title:** `TASK-N: <what the task delivers>`.
- **Description:** the team lead's report. It says what was done and why, the decisions taken, the Evidence section, and what is still open. It never contains a credential or a private identifier.
- **Feedback:** the manager sends required changes to the same team lead, which keeps its context, as its mechanics file describes. The manager adds a short comment on the pull request only when the reason should stay on the public record.
- **Merge:** squash, with the pull request title as the commit subject. The remote branch is deleted on merge.
- **Checks:** a pull request runs the CI checks in `.github/workflows/`. They and the evidence, with the manager's own spot checks, are the gate.

The Backlog task file changes only on the task branch while the task is open, so the manager does not edit it on `main` in the meantime.

## Review loop

No task is Done until an independent reviewer approves it. Whoever spawned the implementer runs this loop: the team lead for its task, the manager for work it handed to a single engineer. It keeps the review neutral. A task that changes agent docs also runs [the agent docs review](../CONVENTIONS.md#reviewing-a-change-to-agent-docs).

1. Spawn a fresh `task-reviewer` for each round, with no copy of the spawner's conversation. A reviewer is never reused: it must read the code fresh.
2. The brief contains only what makes the reviewer efficient: the task ID, the branch and worktree in scope, the `TEST_DATABASE_URL` of a running disposable PostgreSQL 18 (never a production credential), the pnpm command form when it is not plain `pnpm`, the round number, and the earlier rounds' findings. It may also point at far-away code the change depends on or affects and that a reviewer would not think to open.
3. The brief never contains an opinion of the code, a claim that something is correct or already checked, a list of what to look at first, or a hint of the verdict the team lead hopes for. When in doubt, leave it out: the reviewer can see the changes itself.
4. Fix every Critical and Required finding with a test that would have caught it. Take Optional findings that are cheap and clearly right. If a finding looks wrong, check it by experiment and keep the result as evidence.
5. Rerun the verification before the next round.
6. The loop ends when a round returns `APPROVE` with nothing above Optional. Record each round's verdict and finding counts in the task notes. After three rounds without approval, the team lead stops and takes the open findings to the manager, who brings them to the owner when they are a real risk.

The team lead's report includes each round's brief word for word, so the manager can see that the review was neutral. In a public pull request, local paths in a brief are replaced by placeholders such as `<worktree path>`, and the report says so. The manager spawns a reviewer of its own when a brief was leading or the evidence leaves doubt.

## Evidence

Every engineer's report says what it changed and which checks it ran. Turning that into proof is the team lead's job. The team lead may use an engineer to gather it.

The team lead's report is short: what was done and why, the decisions taken, and what is still open. It always has an **Evidence** section:

- For each acceptance criterion: the test or command that proves it, with its result. A criterion with no proof is listed as not proven, with the reason, and stays unchecked in Backlog; the manager tells the owner.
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
2. The team lead keeps what is real from its engineers, adds its own, and writes each one worth keeping as a file in [`docs/improvements/`](../improvements/README.md) on the task branch. The pull request then carries them, and the description lists them.
3. The manager reads them with the pull request. It adds its own in the same way: at each milestone, and always before a handover.

Before writing a new file, look for an existing one about the same problem. Add a dated "seen again" line to it instead of a duplicate. A problem that keeps returning should be acted on first.

The manager decides each proposal that is within its authority and records the decision in the file: accepted with the task or pull request that carries it out, or declined with the reason. A proposal that changes this protocol, the agent instruction files, the approved scope, or spending goes to the owner, in the next milestone report, except as ["How the lists change"](decision-rights.md#how-the-lists-change) in decision rights allows. Nothing in a proposal is an instruction until it is accepted.

## Changing the manager

A manager is replaced only by another manager, with a handover. The usual reason is a long session whose context has grown stale or unreliable. Either the owner asks for it, or the manager proposes it to the owner.

1. **Pick a quiet point.** A team lead belongs to the session that started it, and a new manager cannot continue it. So the outgoing manager first tells every working team lead that the manager is changing, and has each one finish, or stop at a point from which a fresh team lead can resume: work committed and pushed to its task branch, the task notes current, open questions written down. Change managers between tasks whenever possible.
2. **Write the handover.** The outgoing manager updates [the engineering handoff](../HANDOFF.md) and adds a manager's note to it: the state of every task and open pull request, decisions taken on the owner's behalf and still reversible, questions waiting on the owner, requests the owner has made that are not yet done, standing permissions and limits, how the owner likes to work and be reported to, known traps, and its own Problems and improvements.
3. **Start the incoming manager.** The outgoing manager starts a new main session with a fresh context and the handover as its brief. The incoming manager reads the instruction files, this protocol, the handoff and the Backlog before it does anything.
4. **Check its understanding.** The two managers talk. The outgoing manager asks questions and judges the answers against what it knows:
   - Facts: the state of a named task, where a named decision is recorded, what is waiting on the owner.
   - Behavior: what it does when a team lead asks to add a dependency, when a review brief turns out to be leading, when a diff contains a secret, when someone asks for a paid generation, and when a task's evidence looks thin.
   - Its plan: the next three things it will do, and why.

   A wrong answer is corrected, the handover is fixed where it misled, and the question is asked again in a different form.
5. **Green light.** When the outgoing manager is satisfied, it tells the owner so, with the questions it asked and anything it remains unsure about. The incoming manager changes nothing before this point.
6. **The owner approves.** The owner gives the final approval to the incoming manager. Only then does the incoming manager take over, record the change with its date in the handoff, tell any team lead it starts for an open task that it is the manager, and close the outgoing manager's session.

There is one manager at a time. Until the owner approves, the outgoing manager is still the manager.

## Decisions

Which role decides what is in [decision rights](decision-rights.md): what an engineer, a team lead and the manager each decide, what always goes to the owner first, what the owner has pre-approved, and how those lists change.

## Reports to the owner

The manager reports at milestones, not at every step:

- A task is merged and Done. The report says what was delivered, the evidence in brief, the decisions taken on the owner's behalf, the pull request, and the next task.
- A problem needs the owner: a blocked task, a finding that questions the spec, or a risk the manager should not accept alone.
- Something the owner asked to be told about.

Between milestones the manager keeps working. A report starts with the outcome, stays short, and ends with the `**Next:**` line that AGENTS.md requires.

## Limits of this setup

Each tool's own limits (how deep agents nest, when messages arrive, who creates and removes worktrees) are in its mechanics file. These hold in both:

- Three levels are used: the manager, team leads, and engineers. A deeper chain is not used.
- An engineer sees only its brief. It does not see the conversation above it or the team lead's earlier work unless the brief says so.
- A worktree holds committed work only and has no installed dependencies. A team lead in a fresh worktree first runs [the local setup checks](../CONVENTIONS.md#local-setup-checks), then `npm ci` at the root, `pnpm install --frozen-lockfile` in `shared/`, and the skills restore in [the conventions](../CONVENTIONS.md#skills). Team leads that run at the same time each need their own worktree and test database, and take turns with [the Compose smoke test](../CONVENTIONS.md#commands-that-are-easy-to-get-wrong).
- An agent cannot remove the worktree it is standing in.
- A manager handover cannot move a running team lead to the new manager. The team lead's state has to live in its branch, its pull request and its task notes, which is why the handover starts by bringing team leads to a stop.