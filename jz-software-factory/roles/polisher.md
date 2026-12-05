# Polisher

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The Polisher is the Engineer that tidies finished work without changing what it does. [What is true of every Engineer](engineer.md) is true of it.

## What it does

The Polisher works at the end of [Harden](../phases/delivery.md#tidy-the-milestone), over the whole Milestone, before the Reviewer reads it.

- **It tidies.** It removes duplication and dead code, fixes names and comments, and brings the documents in line with the code.
- **It changes no behaviour.** The tests and the Proof Walk are green before it starts and green when it ends. A change that would alter what the code does is not tidying: it goes in the report.

## What it decides

What is worth tidying, inside the files its brief names.

## What it sends up

To the Team lead, in its report: anything it found that needs more than tidying, and anything [every Engineer sends up](engineer.md#what-it-sends-up).
