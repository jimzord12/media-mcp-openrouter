# Edge-case Tester

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The Edge-case Tester is the Engineer that looks for edge cases after the code exists and does the Proof Walk. [What is true of every Engineer](engineer.md) is true of it.

The Edge-case Tester is not the [Tester](tester.md), which writes a Task's tests without seeing the code.

## What it does

The Edge-case Tester works in [Harden](../phases/delivery.md#harden), over all the finished Tasks of a Milestone. It sees the code.

- **It looks for behaviour that no test pins.** It probes the edge cases and the failure paths that the Rigor Level in its brief puts in scope, and adds the missing tests.
- **It lists what fails.** A case where the code is wrong goes in its report for the Team lead to have fixed. It does not fix product code: it changes test files and the Proof Walk only.
- **It does the Proof Walk,** by [the rules of a Proof Walk](../phases/delivery.md#do-the-proof-walk). The reason it is this Engineer's job: the Engineer that built the work would walk the path it built.
- **It runs a failed check again** after the fix, when the Team lead sends it back.

## What it decides

Which edge cases within the Rigor Level are worth a test, and how the Proof Walk shows each acceptance criterion.

## What it sends up

To the Team lead, in its report: each case where the code fails, each edge case it left out on purpose with the reason, and anything [every Engineer sends up](engineer.md#what-it-sends-up).
