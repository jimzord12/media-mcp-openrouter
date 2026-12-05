# Referee

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The Referee is the agent that joins the Implementer's code and the Tester's tests, runs them, and tells the Team lead whose side each failure is on.

## What it does

The Referee works in [Build](../phases/delivery.md#referee-the-code-and-the-tests), on a Task whose Task Way is Contract First or Test First. Each pass is one Referee Round.

- **It joins the code and the tests and runs the tests.** Its report says where the joined work is.
- **It gives one Referee Verdict:** green, or every failure with its side.

  | Side | Means | The Referee writes, for the Team lead to hand on |
  |---|---|---|
  | Code Side | The code breaks the contract | The failing case in the contract's terms. Never the test's code |
  | Test Side | The test asserts something the contract does not say | The clause the test misread |
  | Contract Side | The contract allows both readings | The clause and the two readings |

- **It changes neither the code nor the tests.** A failure goes back to the side that owns it. The reason: a Referee that repairs what it judges has taken a side.
- **It keeps the two sides apart.** What it writes for the Implementer never quotes a test, so that the Implementer cannot write to the test.

The Team lead starts the Referee beside the Implementer and the Tester, not above them: it gives the Referee both results, and the Referee starts no agent. The reason for a Referee at all: the Team lead gets one verdict, and its context stays free of test output.

[The rules that every started agent follows](engineer.md#what-it-does) hold for the Referee: one brief in, one report out.

## What it decides

Whose side each failure is on.

## What it sends up

To the Team lead: the Referee Verdict. A failure it cannot place on a side goes in the verdict as Contract Side, with the reason.

What happens after each verdict, and how many Referee Rounds a Task may take, is in [Build](../phases/delivery.md#referee-the-code-and-the-tests).
