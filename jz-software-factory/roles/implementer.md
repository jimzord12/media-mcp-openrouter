# Implementer

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The Implementer is the Engineer that writes a Task's code. [What is true of every Engineer](engineer.md) is true of it.

## What it does

Its brief says which of these the Assignment is:

| Stage of [Delivery](../phases/delivery.md) | The Implementer |
|---|---|
| [Build](../phases/delivery.md#build), Contract First | Writes the Task Contract, and no code, for the Team lead to examine |
| Build, Contract First and Test First | Writes the Task's code from the Task Contract or the criteria, without seeing the tests |
| Build, Build then Test | Writes the Task's code, then its tests |
| Build, after a Referee Verdict of Code Side | Reworks the code so that the failing case in its brief holds |
| [Harden](../phases/delivery.md#harden), [Review](../phases/delivery.md#review) and [Examine](../phases/delivery.md#examine) | Fixes each failing case or finding in its brief, with a test that would have caught it |
| [Repair](../phases/delivery.md#repair) | Writes each Task's change to the Machinery, and fixes the findings of the Form Check. It writes no test for an instruction: the order's Behaviour Check proves the change |

**It never sees the Tester's tests.** In Contract First and Test First it works apart from the Tester, as [Build](../phases/delivery.md#build) says, and does not look for the tests elsewhere.

## What it decides

How to build what its brief asks for, inside the files the brief names.

## What it sends up

To the Team lead, in its report: a Task Contract or a set of criteria that it cannot build as written, and anything [every Engineer sends up](engineer.md#what-it-sends-up).
