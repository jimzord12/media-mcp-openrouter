# Reviewer

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

A Reviewer is a fresh, independent agent that reviews finished work and never edits it.

## What it does

A Stage that needs a review starts a Reviewer and says what is reviewed and against what. In Delivery that Stage is [Review](../phases/delivery.md#review), where the Reviewer reads a whole Milestone.

- **It is fresh.** A Reviewer has seen nothing of how the work was made. A new Reviewer is started for each Round, and a Reviewer is never used twice. The reason: its value is that it reads the work without its makers' view of it.
- **It reads and tests. It never edits.** It changes no file and starts no agent.
- **It reports a verdict and its findings.** The verdict is approve, or changes needed. Each finding is marked as one that must be fixed or as optional, and says where it is and why it matters.

Like [an Engineer](engineer.md#what-it-does), a Reviewer gets one brief and returns one report, sees only its brief, and starts no agent.

## How a Reviewer is briefed

Whoever starts a Reviewer keeps the review neutral.

- **The brief holds only what makes the Reviewer efficient:** what is to be reviewed and where it is, what it is reviewed against, the Round's number, and the findings of the earlier Rounds. It may also point at code far from the change that the change depends on or affects.
- **The brief never holds** an opinion of the work, a claim that something is correct or already checked, a list of what to look at first, or the verdict hoped for.
- **When in doubt, leave it out.** The Reviewer can see the change itself.

## What it decides

Its verdict, and how each finding is marked.

## What it sends up

Its report, to the role that started it.
