# Evaluation Case Template

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The form for one Evaluation Case's file. [Factory evaluation](../factory-evaluation.md) owns the rules: what a case is, what it holds, and where it lives. This file gives only the form.

## How it is used

- **Who fills it:** the Team lead, in [Evaluation Case Recording](../phases/delivery.md#evaluation-case-recording).
- **One file for each case.** Copy the form for a Task into one file in the project's folder of Evaluation Cases, named after the Task's entry in the project's backlog. For a scenario of a Behaviour Check, copy the form for a scenario, and name the file after the entry of the scenario's Machinery Improvement Order.
- **Fill every cell.** Write "not reported" where the tool reports no number. Never estimate one.
- **References and numbers only.** Nothing else goes in a cell, as [Factory evaluation](../factory-evaluation.md#where-a-case-lives) says.
- **Only the Input table is ever given to a Replay.**
- **"How it ended"** in the form for a scenario is one of the three ways [the Behaviour Check](../phases/delivery.md#behaviour-check) can end for an order.

## The form for a Task

```markdown
# Evaluation Case: <the Task's entry>

## Input

| Item | Value |
|---|---|
| The Task's entry | <its path, read at the commit the Manager approved> |
| Task Way | <the Task Way> |
| Task Contract | <where it is, or "none: <the Task Way>"> |
| Starting commit | <the commit the Task started from> |

## Hidden Checks, never given to a Replay

| Item | Value |
|---|---|
| Tests | <each test's file, and the test's name where the file also holds another Task's tests> |
| Read at | <the commit the Manager approved> |
| Number of tests | <how many> |

## Measures

| Item | Value |
|---|---|
| Referee Rounds | <every Referee Round the Task took, those before a count started anew included> |
| The Milestone's Review | <the Milestone's numbers: its count of Rounds, and each Round's count of findings> |
| First Assignment started | <date and time> |
| The Milestone's pull request | <its reference: its merge ends the time measured, and its evidence holds the Milestone's own cost lines> |
| The Manager's model | <model> |
| The Team lead's model | <model> |

## Agents started for the Task

| Role | Model | Tokens | Money | Duration |
|---|---|---|---|---|
| <each Assignment and each Referee Round of the Task, one row each> | <model> | <tokens> | <money> | <duration> |
```

## The form for a scenario

```markdown
# Evaluation Case: scenario of <the Machinery Improvement Order's entry>

## Input

| Item | Value |
|---|---|
| Situation and brief | <the scenario's path, and which parts of it> |
| Old side's commit | <the commit> |

## Judge, never given to a run

| Item | Value |
|---|---|
| Behaviour expected | <the scenario's path, and which part of it> |

## Measures

| Item | Value |
|---|---|
| New side's commit | <the commit> |
| Rulings | <their path> |
| Runs on each side | <how many> |
| Old side red | <yes or no> |
| New side green | <yes or no> |
| Attempts | <how many runs of the Behaviour Check this order took in this Repair Milestone> |
| How it ended | <proven, Proven by Observation, or left for the next Pit Stop> |

## Agents

| Run or judge | Side | Model | Tokens | Money | Duration |
|---|---|---|---|---|---|
| <each run and each judge of those attempts, one row each> | <old or new> | <model> | <tokens> | <money> | <duration> |
```
