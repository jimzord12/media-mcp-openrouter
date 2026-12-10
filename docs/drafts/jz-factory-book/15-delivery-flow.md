---
chapter: 15
title: Delivery's Stages and Steps
status: agreed
decisions: [D18, D20, D21, D40, D48, D58]
updated: 2026-12-10
---

# 15. Delivery's Stages and Steps

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

The first factory's Milestone Flow has 8 Stages and about 33 Steps. With the Step as the tick ([chapter 5](05-state-and-durability.md)), every Step is a commit, an agent start and a brief. Many Steps only pass work between roles (for example, briefing a Reviewer), or do something a program does better (for example, verifying the cleanup).

The rule: **keep every Step that catches a defect; turn mechanical Steps into machine Steps; fold handovers into the context pack.**

## How it works

**Two kinds of Step:**

- **Agent Step:** an agent does it, with a context pack ([chapter 14](14-know-how.md)).
- **Machine Step:** HQ does it, deterministically, when an agent asks through `hq` or its turn comes: checks, merges, cleanup, records. It still has a state and an event, so the Web App shows it.

**Five Stages, not eight:**

```mermaid
flowchart LR
    P["Plan"] --> B["Build (per Task)"] --> H["Harden"] --> R["Review (Rounds)"] --> C["Close"]
```

| Stage | Steps | Kind | Run by | Catches |
|---|---|---|---|---|
| **Plan** | Start Check | Machine | HQ | Missing inputs, a dirty branch |
| | Milestone Study | Agent | Team lead | Misreading the spec |
| | Task Cutting | Agent | Team lead | A wrong cut |
| | Task Examination | Agent | Manager | A cut that breaks the Task rules (count, criteria per Task, a proof named per criterion; the rules are in its brief), or follows them but is wrong in substance: two outcomes in one Task, a proof that cannot show its criterion, a gap in the Milestone |
| **Build**, per Task, one Task after another | Contract Writing | Agent | Implementer | Interface mistakes |
| | Contract Examination | Agent | Team lead | A contract that misses the criteria |
| | Blind Test Writing | Agent | Tester | Tests shaped by the code |
| | Code Writing | Agent | Implementer | |
| | Refereeing, per Round (runs everything in the container; its outcome is `green` or the side that must fix) | Agent | Referee | Failures, and whose side each is on |
| | Refereeing Fixes *(after a red Round)* | Agent | Implementer or Tester, the side named | |
| **Harden** | Edge-case Search and Proof Walk | Agent | Edge-case Tester | Untested behaviour; a proof that cannot fail |
| | Harden Fixes | Agent | Implementer | |
| **Review**, per Round | Milestone Review | Agent | Reviewer (fresh) | What the builders cannot see |
| | Review Fixes | Agent | Implementer | |
| | Open Findings Decision *(only at the Round limit)* | Agent | Manager | |
| **Close** | Full Verification (on CI, for the final commit; lists the Milestone's changes to tests' setup and dependencies, D48) | Machine | HQ | Anything red on the final commit; a test weakened to pass |
| | Evidence and Pull Request | Agent | Team lead | |
| | Examination (diff, Full Verification's CI result for the same commit, decision) | Agent | Manager | Evidence that claims more than the diff holds |
| | Merge and Cleanup (merge, remove the worktree and branch, verify) | Machine | HQ | Leftovers |
| | Records (the Milestone report, results) | Machine | HQ from its events; the Git keeper commits them onto `batch/<name>` ([chapter 6](06-reporting-and-enforcement.md)) | |

**One Task Way in version 1: Contract First (D40).** Every Task runs Contract Writing, Contract Examination, Blind Test Writing, Code Writing, Refereeing: the strictest of the three Ways, so the Team lead chooses none. The vision puts autonomy and the owner's time far above tokens and unattended time ([chapter 1](01-vision.md)), so version 1 pays the extra Steps on every Task rather than risk a wrong interface found late. Test First alone and Build then Test are on the Later list. Tasks run one after another on the Milestone's branch, in one worktree: one subscription window is the real limit, so parallel Tasks would only reach it sooner.

**Where checks run (D40).**

- Unit tests, lint, typecheck and Refereeing run in the Milestone's container. Their green is a claim.
- CI runs only two things: Full Verification on the final commit (through `hq ci run`, every browser test included) and the Release. A CI result is observed, not claimed, because agents cannot change the workflows that produce it (D48).
- The Examination reads Full Verification's CI result for the same commit instead of rerunning the proofs.
- CI runs the commit's own test configs and scripts, so Full Verification also lists every change the Milestone made to them, every `.skip` or `.only` added, and every new or changed dependency. The Reviewer and the Examination must address each line.
- When CI's spending limit is reached, the Step waits on the owner ([chapter 12](12-states.md)).

**The loops.** Each Step ends with an outcome, and HQ derives the next Step and counts the Rounds ([how a Step moves on](12-states.md#how-a-step-moves-on-d58), D58):

- **Refereeing** repeats: when it is red, the side it names fixes (the Implementer the code, the Tester the tests), and a new Refereeing Round runs. At the third red Round HQ marks the Step `failed`. The Task's first loop failure: the Team lead gets one retry cycle. Its second: the Manager decides. Its third, or the Manager's attempt failing again: the run is stuck ([the ladder](12-states.md#when-a-step-fails)).
- **Review** repeats until a Round has no Required finding, up to the Round limit the Rigor answer set (1, 2 or 3, [chapter 8](08-lifecycle.md)); findings still open then go to the Manager's Open Findings Decision.
- **Examinations reject by naming the Step to rerun** (Task Cutting, Contract Writing, Review Fixes); the same Round limit applies. Examination rejections count only toward that limit, not toward the stuck rule.
- **A red Full Verification** creates a Review Fixes instance with CI's failures as its findings, then Full Verification runs again, within the same limit.

About 13 Steps per Milestone (2 per extra Review Round) plus 5 per Task, instead of about 33.

**Every check records what it found (D21).** Each Step whose job is to check (Task Examination, Contract Examination, Refereeing, Edge-case Search, Milestone Review, the Examination) records each finding to HQ as it finds it (`hq finding`: the check, a severity, one line), and closes with its count, **zero included**. An unrecorded result is not the same as a clean one. Later analytics then show, per check, how often it finds something and what that costs in tokens, which is what a lighter mode needs to decide which checks to keep.

### What changed

| First factory | New | Why |
|---|---|---|
| Brief Stage (Start Check, Briefing) | Start Check becomes a machine Step; the Briefing becomes the Team lead's context pack | A handover, not a check |
| Task Examination by the Manager | Kept, with the Task rules in its brief (D20; the machine Cut Check cut by D40) | Version 1 is meant to run mostly unattended, so a check that catches a wrong cut before anything is built stays. Its findings records will show whether it pays |
| After-code Test Writing (Build then Test) | On the Later list with that Way (D40) | |
| Task Check and Commit | Part of Refereeing's finish | `hq step finish` commits ([chapter 6](06-reporting-and-enforcement.md)) |
| Milestone Tidying by the Polisher | Cut (D18, D40) | Tidying catches few defects; the Reviewer still checks the result |
| Reviewer Briefing | The Reviewer's context pack | A handover |
| Prove and Examine Stages | Folded into Close | One end-of-Milestone Stage |
| Result Recording, Cleanup Verification, Milestone Reporting | Machine Steps, from HQ's events | They copy what exists; a program does it without mistakes |
| Evaluation Case Recording | On the Later list (D40) | Linking findings across checks is analytics |

## Why this and not something else

- **Three Task Ways, a machine Cut Check, a Tidy Pass, Scouts, Evaluation Cases, parallel Tasks on their own branches, and CI for every Refereeing Round** (9 December 2026, cut the same day in design review 3, D40): each was more than one owner's two apps need. For the Ways, the owner kept the strictest rather than the simplest.
- **Keep the 8 Stages**: no risk of losing a check, but about 33 ticks per Milestone, most of them handovers.
- **Cut the Manager's Examination too**, trusting the Reviewer: cheaper, but the Examination is the only Step that checks the evidence against the final diff and CI's result.
- **Replace the Manager's Task Examination with the machine check alone** (proposed first, 8 December 2026): one agent Step cheaper per Milestone, but a cut that follows the rules and is wrong in substance would be caught later, at a higher cost. The owner kept it for version 1.

## Example

Finish Line's Milestone 2, three Tasks, all Contract First: 4 Plan Steps, 5 Steps per Task (15), 2 Harden Steps, 2 Review Steps per Round (one Round), 5 Close Steps. 28 ticks, of which 4 are machine Steps that cost no tokens.

## For visuals

- A conveyor belt of five stations; agent Steps as small figures, machine Steps as gears.
