---
chapter: 12
title: States
status: agreed
decisions: [D17]
updated: 2026-12-09
---

# 12. States

## The problem

The Web App, the watchdog and a restart after a crash all need one answer to "where is the run, exactly?". The first factory had no states: only files and an agent's word. With the Step as the tick (chapter 5), the state of a run is the state of its Steps.

## How it works

**A Step instance.** Each time a Step runs it is an instance: the Step's name, where it sits (Phase, Stage, Milestone, Task), and its attempt number. A repeating Step or Stage (a Refereeing Round, a Review Round) creates new instances, so nothing is overwritten.

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> ready: its inputs exist
    pending --> skipped: not needed on this path (reason)
    ready --> running: jzf step start
    running --> done: jzf step finish (commit pushed)
    running --> waiting: needs the user, the engine's usage window, or an external system
    waiting --> running: answered, window reset, or system back
    running --> failed: gave up, or a check failed
    running --> ready: crash or reboot, run again from the last commit (attempt + 1)
    failed --> ready: a new attempt, decided by the Team lead or Manager
    done --> [*]
    skipped --> [*]
```

| State | Means | Example |
|---|---|---|
| pending | Its inputs do not exist yet | Review waits for Harden |
| ready | It could start now | Task 3's Code Writing, once its tests exist |
| running | An agent is on it | The Implementer is coding |
| waiting | Paused for a named reason, with an expected end when known | `blocker` (the user), `usage-limit` (until 14:05), `external` (CI running) |
| done | Finished; its commit is pushed | |
| failed | Gave up after its attempts, or a check failed; needs a decision | The third Refereeing Round still red |
| skipped | Not needed on this path, with a reason | No contract for a trivial Task |

**Health is not a state.** HQ also flags a running Step as **silent** when Herdr shows its agent idle with no `jzf step finish`, or **stuck** when it runs far past its usual time. The watchdog acts on flags (chapter 6); the Step keeps its state.

**Roll-up.** A Task, Stage, Milestone, Phase and the whole run take their state from their Steps: failed if any Step is failed and undecided; running if any is running; waiting if some wait and none run; done when all are done or skipped; otherwise pending or ready.

**Events, not edits.** HQ never edits a state. Each change is an event in the log (`step.ready`, `step.started`, `step.waiting` with its reason and expected end, `step.resumed`, `step.finished` with its commit, `step.failed`, `step.skipped`), and the state is what the events add up to. That is what makes rebuilding from Git possible (chapter 5).

**Guards.** HQ refuses a transition that does not fit: `jzf step start` only on a ready Step; `jzf step finish` only on a running one, with a pushed commit.

**After a crash or reboot.** HQ rebuilds from Git; any Step still running with no finish goes back to ready with its attempt number raised, and runs again from its last commit. So every Step must be safe to run again.

**The usage window.** All agents usually share one subscription, so they hit its limit together, the Manager included. No agent can wake the others. HQ, which uses no model, sees the limit message through Herdr, marks the Steps `waiting: usage-limit` until the reset time, and at that time prompts each agent to continue (D17). The same after a reboot. HQ only keeps time and prompts; it takes no decisions. It is the first, small piece of HQ driving the flow (D2's option B).

## Why this and not something else

- **Agents report their own state only**: no one notices a silent or crashed agent, and nothing resumes after a usage window.
- **A paused agent is just "running"**: the Web App could not tell the user "waiting for you" from "working", or show when a usage window ends.

## Example

At 13:10 the account hits its usage limit, mid-way through Task 4's tests. HQ marks the two running Steps `waiting: usage-limit, until 15:00`; the Web App shows a clock on them. At 15:00 HQ prompts both agents through Herdr; they continue, and the Steps return to running. No one was asked.

## For visuals

- Each Step as a coloured bead: grey pending, white ready, blue pulsing running, amber waiting (with a small clock or a person icon), green done, red failed, striped skipped.
