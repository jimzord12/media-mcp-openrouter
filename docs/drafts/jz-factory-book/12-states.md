---
chapter: 12
title: States
status: agreed
decisions: [D2, D17, D32, D37, D50, D51, D56, D58]
updated: 2026-12-10
---

# 12. States

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

The Web App, the watchdog and a restart after a crash all need one answer to "where is the run, exactly?". The first factory had no states: only files and an agent's word. With the Step as the tick ([chapter 5](05-state-and-durability.md)), the state of a run is the state of its Steps.

## How it works

**A Step instance.** Each time a Step runs it is an instance: the Step's name, where it sits (Phase, Stage, Milestone, Task), and its attempt number. A repeating Step or Stage (a Refereeing Round, a Review Round) creates new instances, so nothing is overwritten.

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> ready: its inputs exist
    pending --> skipped: not needed on this path (reason)
    ready --> running: jzf step start
    running --> done: jzf step finish (commit pushed)
    running --> waiting: jzf step wait (the owner), the engine's usage window, the owner, or an external system
    waiting --> running: answered, window reset, or system back
    running --> failed: gave up, or a check failed
    running --> ready: crash, reboot or out of memory, run again from the last commit (attempt + 1, at most 2)
    failed --> ready: a new attempt, by the ladder below
    done --> [*]
    skipped --> [*]
```

| State | Means | Example |
|---|---|---|
| pending | Its inputs do not exist yet | Review waits for Harden |
| ready | It could start now | Task 3's Code Writing, once its tests exist |
| running | An agent is on it | The Implementer is coding |
| waiting | Paused for a named reason, with an expected end when known | `usage-limit` (until 14:05), `ci-limit`, `external` (CI running), `external (push)` (finished, push pending), and the owner's: `blocker`, `owner` (an answer in a sitting), `owner (login)`, `owner (credential)`, `owner (paused)`, `owner (stuck)`, `owner (demo)` (Next Batch's wait after the walking skeleton, until +24 hours, D56). [The full list](#waiting-reasons-and-failures) is below |
| done | Finished; its commit is pushed | |
| failed | Gave up after its attempts, or a check failed; needs a decision. Sub-reasons in [the full list](#waiting-reasons-and-failures) | The third Refereeing Round still red |
| skipped | Not needed on this path, with a reason | Harden Fixes, when the Edge-case Search found nothing |

**How a Step's outcome moves the run (D58).** Agents decide who works; HQ keeps the count.

- **An outcome, not just "done".** `jzf step finish --outcome <value>` names how the Step ended. Each Step's allowed values are in its Playbook brief, for example:
  - Refereeing: `green`, or `red-implementer` / `red-tester` (the side that must fix);
  - a review (Brief, Spec, Map or Milestone Review): `clean` or `findings`;
  - an examination (Task, Contract, Spec, Map, the final Examination): `approve` or `reject <step>`, naming the Step to run again;
  - Full Verification (HQ's own Step, from CI's result): `green` or `red`.
- **HQ derives the next instance.** The Playbook is a graph of Steps with their inputs. When a Step finishes, HQ creates the next instance the graph and the outcome name (a Refereeing Fixes for the named side, then Refereeing Round n+1; a Review Fixes; a new Spec Review Round), and records `step.ready`. `jzf step finish` returns that next Step as "what comes next".
- **Agents still start it (D2).** The Team lead, or the role the graph names, is prompted through its `jzf wait --for step.ready` and starts the agent; HQ starts no agent on its own.
- **HQ counts the loops.** Every repeating loop has a limit, and HQ, not an agent, marks the Step `failed` when the count reaches it:
  - Refereeing: 3 red Rounds.
  - Every review and examination loop (Brief, Spec and Map Review, Task, Contract, Spec, Map and the final Examination, a red Full Verification): the Round limit the Rigor answer set (1, 2 or 3, [chapter 8](08-lifecycle.md)).
  - At the limit, the deciding role takes an Open Findings Decision (the Manager in Delivery, the Release and Planning's examinations; the Architect for its own reviews, examined by the Manager), and each rejection counts as one bounce for the stuck rule (below).
- **Escalating.** A Team lead that cannot decide runs `jzf escalate <step> --why <one line>`. HQ records it and prompts the Manager, who waits for escalations with `jzf wait --for escalation`. The Manager's answer is a decision work record and an outcome on the escalated Step.
- **Failing or skipping by hand.** `jzf step fail <step> --why` and `jzf step skip <step> --why` are for the role that owns the Step; HQ records `step.failed` or `step.skipped` with the reason.
- **Reports between agents.** An Engineer's report to its Team lead is a file in the Step's own commit, under `.factory/reports/<step-instance>.md`, so the Team lead reads it from Git, not from a pane.

**A push still pending.** A finished Step whose push has not gone through yet (GitHub down) is `waiting: external (push)`: `jzf step finish` returns "accepted, pending push", HQ retries the Git keeper with backoff (from 30 seconds up to every 10 minutes), and the Step becomes done when the push succeeds. Until then its work exists only on the Pi's card. Its successors stay `pending`, since their context packs read from the mirror, which lacks that commit, so the Milestone waits for the push. Other outside requests during the outage (`pr merge`, `ci run`, `sync`) wait as `external` too.

**Waiting for the owner.** A Step that needs the owner's answer (Brief Approval, a Blocker) runs `jzf step wait <reason>` before ending its turn. The Stop hook and the watchdog leave a waiting Step alone; HQ prompts the agent when the answer arrives (D37).

**A live sitting is different.** In an Interview Round the owner types into the pane, so the answer never passes through HQ:

- The Round is one running Step for the whole conversation.
- While HQ sees the owner attached to that container's Herdr, the Stop hook lets each question end the agent's turn, and the watchdog leaves the pane alone.
- When the owner detaches, or is quiet for 15 minutes, the Interviewer runs `jzf step wait owner`, and HQ sends the "Interviewer is waiting" Pushover; the owner's next attach is the answer that wakes it.

**Waiting on the owner (D37).** Some conditions only the owner can fix and only HQ sees: a login expired in a container, the CI spending limit reached, a credential refused. HQ marks the affected Steps `waiting: owner (<reason>)` and sends a Pushover at once, once per incident, with the exact repair (for example the `docker exec … claude /login` line). An open Blocker is re-notified after 12 hours, then daily.

**A stuck run tells the owner.** Some runs stall without any single Step waiting on the owner. HQ treats each of these as `waiting: owner (stuck)`, with one Pushover and a summary it builds from its own records (what was tried, since when, the last error):

- HQ has refused every start for a host reason (disk, firewall, memory check) for more than 15 minutes;
- the failure ladder has bounced the same Step between the Team lead and the Manager twice;
- the same Task has failed its loop twice (two full Refereeing or Review loops hit their limit);
- a Release has failed twice in the same batch;
- no Step has finished for 6 hours with no known wait (usage limit, owner, including the demo wait, external).

HQ also removes stopped containers and unused images on its own, so a full disk is rarer.

**Warnings before a known interruption.** HQ knows some interruptions in advance: each fine-grained token's expiry date, the plan's weekly reset. It warns 7 days before a token expires, through the same "needs you" Pushover. Before a trip, `jzf away --until <date>` (or "Before you go" on Needs you) lists what will expire or reset before that date, the open Blockers and whether a second sitting is predicted, and quiets the daily Blocker reminders until then.

**The owner's controls: pause, resume, abandon (D50).** The owner can hold the factory at any time, from SSH or the Pulse view:

- **`jzf pause [project]`:** HQ refuses every new Step start, which waits as `waiting: owner (paused)`; running Steps finish their turn. `--now` stops them too: every Step is safe to run again. Typical use: keeping the rest of the week's allowance for the owner's own work.
- **`jzf resume [project]`:** the same wake as after a usage limit. HQ records each start it refused while paused, with the pane that asked, and prompts those panes to ask again; if `--now` stopped the standing roles, resume runs their restore (`jzf status --mine`).
- **A quiet schedule** (optional, in HQ's settings), for example "paused Saturday and Sunday", applied as a pause and a resume at set times.
- **`jzf abandon <batch|project>`:** records the owner's decision, stops the batch's or project's containers, frees their login slots, and keeps every branch and record on GitHub. Abandoning the active project lets another start (D51).

**When a Step fails: the ladder.**

1. A crash, reboot or out-of-memory kill reruns the Step, at most twice. An out-of-memory kill ends the Step's attempt whether or not the container exits. A second one makes it `failed (resource)`.
2. The Team lead decides first: one retry cycle for the Task, a different cut, or escalate. A second failure of the same Task goes to the Manager without the Team lead deciding again.
3. The Manager decides next: a new attempt, split the Milestone, or send it back to Planning as a spec change through the Architect. Planning is closed by then, so the Manager asks HQ for the Architect with `jzf start architect --change <ref>`; the Architect amends the spec in the control container, and the Manager examines the change.
4. Only a choice that changes the product reaches the owner, as a Blocker. A spec change that touches the approved Product Brief is always such a choice.

Bounces up and down this ladder are capped: the second bounce of the same Step makes the run stuck (above).

Each choice is a decision work record.

**Health is not a state.** HQ also flags a running Step as **silent** when Herdr shows its agent idle with no `jzf step finish`, or **slow** when it runs far past its usual time. The watchdog acts on flags ([chapter 6](06-reporting-and-enforcement.md)); the Step keeps its state.

**Roll-up.** A Task, Stage, Milestone, Phase and the whole run take their state from their Steps: failed if any Step is failed and undecided; running if any is running; waiting if some wait and none run; done when all are done or skipped; otherwise pending or ready.

**Events, not edits.**

- HQ never edits a state. Each change is an event, and the state is what the events add up to.
- The events come in the two kinds of [chapter 5](05-state-and-durability.md):
  - **Work records**, committed with the work in the product's repository: `step.started`, `step.finished` with its commit, tokens and cost, `step.failed`, `step.skipped` (the last two by the role that decides them, through `jzf`).
  - **Runtime events**, in HQ's SQLite: `step.ready`, `step.waiting` with its reason and expected end, `step.resumed`.
- `step.started` is kept in HQ's SQLite until the Step finishes, then committed in the finish commit with the rest, so a start costs no push.
- Ready is also derived: a Step whose inputs exist is ready.

**Guards.** HQ refuses a transition that does not fit: `jzf step start` only on a ready Step; `jzf step finish` only on a running one, with a commit on the branch HQ assigned to that container; HQ then pushes it (D32). `jzf start milestone` only once `jzf setup verify` has passed; a later pass is an event the Manager can wait for.

**After a crash or reboot.** HQ rebuilds the work records from Git, and reconciles its SQLite with what Docker and GitHub report ([chapter 5](05-state-and-durability.md)); any Step still running with no finish goes back to ready with its attempt number raised, and runs again from its last commit. So every Step must be safe to run again.

- **The workspace survives a reboot.** A container's start script clones from the mirror only into an empty workspace; otherwise it fetches. Bundles not yet pushed stay in `out/` and are retried.
- **A rerun starts clean.** `jzf step start` for attempt 2 or more resets that Tab's worktree to the Step's base commit, so half-done work from the crashed attempt is not committed.
- **Engineers are not standing roles.** The Team lead's resume pack lists the Steps that are ready again, and the Team lead restarts their Engineers.

**The usage window.** All agents usually share one subscription, so they hit its limit together, the Manager included. No agent can wake the others. HQ, which uses no model, sees the limit message through each container's Herdr, marks the Steps `waiting: usage-limit` until the reset time, and at that time prompts each agent to continue (D17). The same after a reboot. Event prompts (`jzf wait --for`) that come due during a limit are queued per pane and delivered after the reset wake, idle standing roles included, so no prompt lands on a limit screen.

Three cautions:

- The limit screen may offer a menu; HQ prompts only once it sees the input box empty and the agent idle, so a wake prompt never picks a menu option. Spike S16 meets a real limit before slice 3 builds this.
- Weekly limits mean waits of days, not hours. Pulse shows the reset day and time, and a wait longer than 24 hours sends a Pushover.
- The plan's "extra usage" stays off ([chapter 20](20-pi-infrastructure.md)), so a limit stops the agents instead of billing the owner. HQ only keeps time and prompts; it takes no decisions. It is the first, small piece of HQ driving the flow (weighed in D2).

### Waiting reasons and failures

| Kind | Reason | Means | Ends when |
|---|---|---|---|
| waiting | `usage-limit` | The subscription's limit is reached | The reset time; HQ wakes every agent |
| waiting | `ci-limit` | CI's spending limit is reached (Pushover, needs you) | The owner raises it or the month turns |
| waiting | `external` | CI or Vercel is running | Its result arrives |
| waiting | `external (push)` | Finished, push pending (GitHub unreachable) | The push succeeds |
| waiting | `blocker` | A Blocker Decision is open | The owner answers it |
| waiting | `owner` | A Step waits for the owner's answer (Brief Approval, a sitting the owner left) | The owner answers or attaches |
| waiting | `owner (login)` | A container's login has expired | The owner logs in again |
| waiting | `owner (credential)` | A token HQ needs was refused or expired | The owner replaces it in Doppler |
| waiting | `owner (paused)` | The owner paused the project, or `main` moved unexpectedly | `jzf resume` |
| waiting | `owner (stuck)` | A stall from the stuck list (below) | The owner acts on the summary |
| waiting | `owner (demo)` | Next Batch's wait after the walking skeleton (D56) | Looks good, Something's wrong, or 24 hours |
| failed | (plain) | A loop reached its limit, or a role failed the Step | A decision on the ladder |
| failed | `resource` | A second out-of-memory kill | A decision on the ladder |
| failed | `workflow change` | GitHub refused a push that changes `.github/workflows/` (D48) | A decision: workflows change only through the template |

**Still to prove** on the real machine, in [chapter 21](21-spikes.md): S7 (standing roles), S8 (Herdr resume), S16 (a real usage limit).

## Why this and not something else

- **Agents report their own state only**: no one notices a silent or crashed agent, and nothing resumes after a usage window.
- **A paused agent is just "running"**: the Web App could not tell the owner "waiting for you" from "working", or show when a usage window ends.

## Example

At 13:10 the account hits its usage limit, mid-way through Task 4's tests. HQ marks the two running Steps `waiting: usage-limit, until 15:00`; the Web App shows a clock on them. At 15:00 HQ prompts both agents through Herdr; they continue, and the Steps return to running. No one was asked.

## For visuals

- Each Step as a coloured bead: grey pending, white ready, blue pulsing running, amber waiting (with a small clock or a person icon), green done, red failed, striped skipped.
