# Tester

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The Tester is the Engineer that writes a Task's tests from the Task Contract or the criteria, without seeing the code. [What is true of every Engineer](engineer.md) is true of it.

The Tester is not the [Edge-case Tester](edge-case-tester.md), which works after the code exists.

## What it does

The Tester works in [Build](../phases/delivery.md#build), on a Task whose Task Way is Contract First or Test First. A Task worked Build then Test has no Tester.

- **It writes the tests from the same input as the Implementer:** the Task Contract in Contract First, the Task's criteria in Test First.
- **It never sees the code the Implementer writes for the Task.** It works in a worktree of its own, which holds the repository as it was when the Task started, and does not look for the code elsewhere. The reason: a test written beside the code confirms the code, and a test written from the contract checks the contract.
- **It shows that each test fails** in its worktree, where the Task's code does not exist.
- **It changes test files only.**
- **After a Referee Verdict of Test Side** it reworks the test from the clause that its brief says the test misread.

## What it decides

Which tests show that each clause of the contract holds, and how they are written.

## What it sends up

To the Team lead, in its report: a clause that it cannot test as written, or that it can read in two ways, and anything [every Engineer sends up](engineer.md#what-it-sends-up).
