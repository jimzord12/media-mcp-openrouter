---
chapter: 15
title: Delivery's Stages and Steps
status: proposed
decisions: [D20]
updated: 2026-12-08
---

# 15. Delivery's Stages and Steps

## The problem

The first factory's Milestone Flow has 8 Stages and about 33 Steps. With the Step as the tick (chapter 5), every Step is a commit, an agent start and a brief. Many Steps only pass work between roles (Reviewer Briefing, Result Recording), or do something a program does better (Cleanup Verification, Evaluation Case Recording, which "starts no agent and runs nothing again").

The rule: **keep every Step that catches a defect; turn mechanical Steps into machine Steps; fold handovers into the context pack.**

## How it works

**Two kinds of Step:**

- **Agent Step:** an agent does it, with a context pack (chapter 14).
- **Machine Step:** `jzf` does it, deterministically, when an agent or HQ calls it: checks, merges, cleanup, records. It still has a state and an event, so the Web App shows it.

**Five Stages, not eight:**

```mermaid
flowchart LR
    P["Plan"] --> B["Build (per Task)"] --> H["Harden"] --> R["Review (Rounds)"] --> C["Close"]
```

| Stage | Steps | Kind | Run by | Catches |
|---|---|---|---|---|
| **Plan** | Start Check | Machine | `jzf` | Missing inputs, a dirty branch |
| | Milestone Study | Agent | Team lead (+ Scouts) | Misreading the spec |
| | Task Cutting (with each Task's Way) | Agent | Team lead | A wrong cut |
| | Task Check | Machine | `jzf` | A cut that breaks the Task rules (count, criteria per Task, a proof named per criterion) |
| **Build**, per Task | Contract Writing *(Contract First only)* | Agent | Implementer | Interface mistakes |
| | Contract Examination *(Contract First only)* | Agent | Team lead | A contract that misses the criteria |
| | Blind Test Writing *(Test First, Contract First)* | Agent | Tester | Tests shaped by the code |
| | Code Writing | Agent | Implementer | |
| | Refereeing (runs everything, commits the Task) | Agent | Referee | Failures, and whose side each is on |
| **Harden** | Edge-case Search and Proof Walk | Agent | Edge-case Tester | Untested behaviour; a proof that cannot fail |
| | Harden Fixes | Agent | Implementer | |
| | Tidy Pass | Agent | Implementer | Duplication, dead code, stale docs |
| **Review**, per Round | Milestone Review | Agent | Reviewer (fresh) | What the builders cannot see |
| | Review Fixes | Agent | Implementer | |
| | Open Findings Decision *(only at the Round limit)* | Agent | Manager | |
| **Close** | Full Verification | Machine | `jzf` | Anything red on the final commit |
| | Evidence and Pull Request | Agent | Team lead | |
| | Examination (diff, proofs rerun, decision) | Agent | Manager | Evidence that claims more than the diff holds |
| | Merge and Cleanup (merge, remove worktrees and branches, verify) | Machine | `jzf` | Leftovers |
| | Records (Evaluation Cases, the Milestone report, results) | Machine | `jzf` from HQ's events | |

About 11 Steps per Milestone plus 2 to 5 per Task, instead of about 33.

### What changed

| First factory | New | Why |
|---|---|---|
| Brief Stage (Start Check, Briefing) | Start Check becomes a machine Step; the Briefing becomes the Team lead's context pack | A handover, not a check |
| Task Examination by the Manager | **Task Check**, a machine Step against the Task rules | The Manager's context stays small; the rules are checkable. The judgement part moves to the Reviewer and the Examination |
| After-code Test Writing (Build then Test) | Kept only inside that Way | |
| Task Check and Commit | Part of Refereeing's finish | `jzf step finish` commits (chapter 6) |
| Milestone Tidying by the Polisher | Tidy Pass by the Implementer | The Polisher is cut (chapter 13) |
| Reviewer Briefing | The Reviewer's context pack | A handover |
| Prove and Examine Stages | Folded into Close | One end-of-Milestone Stage |
| Evaluation Case Recording, Result Recording, Cleanup Verification, Milestone Reporting | Machine Steps, from HQ's events | They copy what exists; a program does it without mistakes |

## Why this and not something else

- **Keep the 8 Stages**: no risk of losing a check, but about 33 ticks per Milestone, most of them handovers.
- **Cut the Manager's Examination too**, trusting the Reviewer: cheaper, but the Examination is the only Step that reruns the proofs against the final diff.
- **The risk taken:** without the Manager's Task Examination, a cut that follows the rules but is wrong in substance is caught later, by the Reviewer or the Examination, at a higher cost.

## Example

Finish Line's Milestone 2, three Tasks, all Test First: 4 Plan Steps, 3 Steps per Task (9), 3 Harden Steps, 2 Review Steps per Round (one Round), 5 Close Steps. 23 ticks, of which 9 are machine Steps that cost no tokens.

## For visuals

- A conveyor belt of five stations; agent Steps as small figures, machine Steps as gears.
