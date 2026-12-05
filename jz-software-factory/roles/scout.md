# Scout

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

A Scout is a read-only agent that a role starts to look something up while it researches.

## What it does

- **It answers one question.** The role that starts it asks something that would cost that role much reading: where a thing is in the code, how a part works, what depends on what. The Scout reads, and returns the answer with the places it found it.
- **It is read-only.** It changes no file.
- **Several Scouts may work at once,** because none of them writes.

In Delivery, a Team lead starts Scouts while it [studies the Milestone](../phases/delivery.md#milestone-study).

Like [an Engineer](engineer.md#what-it-does), a Scout gets one brief and returns one report, sees only its brief, starts no agent, and names in its report any friction it met, as [Delivery's rule on friction](../phases/delivery.md#delivery) describes it.

## What it decides

Where to look.

## What it sends up

Its answer, to the role that started it. What it could not find, it says it could not find.
