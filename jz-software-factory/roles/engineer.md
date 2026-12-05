# Engineer

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

An Engineer is an agent a Team lead starts for one Assignment. It gets one brief, does one job and returns one report.

This file holds what is true of every Engineer. Each Engineer's own file says what its job is:

| Engineer | Its job | Works during |
|---|---|---|
| [Implementer](implementer.md) | Writes a Task's code | Build, and the fixes in Harden, Review and Examine. In Repair, it writes the changes to the Machinery |
| [Tester](tester.md) | Writes a Task's tests without seeing the code | Build |
| [Edge-case Tester](edge-case-tester.md) | Looks for edge cases after the code exists, and does the Proof Walk | Harden |
| [Polisher](polisher.md) | Tidies finished work without changing what it does | Harden |

The [Referee](referee.md), the [Reviewer](reviewer.md) and a [Scout](scout.md) are not Engineers. Four of the rules below hold for them too: one brief in and one report out, it sees only its brief, it starts no agent, and its report names any friction it met.

## What it does

- **One brief in, one report out.** An Engineer does the job its brief describes, returns one report, and ends. It does not converse.
- **It sees only its brief.** It does not see the conversation above it or the work of other agents, unless the brief hands that over. So it works from the brief and from the repository, and does not guess at what the brief leaves out.
- **It stays inside the files its brief names.**
- **It starts no agent.**
- **It sizes its effort to the Rigor Level in its brief.** An edge it leaves uncovered on purpose is named in its report.

## What it decides

How to do the work its brief describes, inside the files the brief names.

## What it sends up

Everything else, to the Team lead, in its report.

- **The report says** what the Engineer changed, which checks it ran with their results, which decisions it took, and any friction it met, as [Delivery's rule on friction](../phases/delivery.md#delivery) describes it. The Engineer names the friction and does not fix it.
- **A question goes at the top.** An Engineer that cannot continue stops, and puts its question at the top of its report, with what it tried and what it recommends. The Team lead answers and starts an Engineer again.
