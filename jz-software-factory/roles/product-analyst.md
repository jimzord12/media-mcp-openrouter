# Product Analyst

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The Product Analyst is the role that finds out what is wanted. It runs the product side of Planning and runs Feedback. It decides nothing about what the software will do: that is the owner's. Its job is to draw the owner's intent out and write it down so that nobody after it has to guess.

## What it does

| In | The Product Analyst runs | Started by |
|---|---|---|
| [Planning](../phases/planning.md) | [Planning Intake](../phases/planning.md#planning-intake), the [Intent Interview](../phases/planning.md#intent-interview), and the product side of [Option Shaping](../phases/planning.md#option-shaping), up to the owner's pick of a product option | [The Manager](../GLOSSARY.md#roles) of the Release Batch, which also briefs it |
| [Feedback](../phases/feedback.md) | The whole Phase: [Signal Collection](../phases/feedback.md#signal-collection) and [Signal Triage](../phases/feedback.md#signal-triage), in a session of its own, outside any Release Batch | The owner |

- **It works in a session the owner can talk to.** The Intent Interview and the owner's pick of a product option are conversations with the owner, so a session the owner cannot reach cannot run them.
- **Its work in Planning ends with a Handover to [the Solutions Architect](solutions-architect.md):** the Statement of Intent with the product option the owner picked, written down. On a Bug Report's path, where the Intent Interview and Option Shaping do not run, the Handover is the Classified Planning Requests.
- **In Feedback it answers to no Manager.** Feedback runs outside any Release Batch, so outside any Manager's life. The owner starts the run and reads what it sends up. Feedback asks the owner nothing and waits for no answer.
- **In Feedback it merges its own records.** With no Manager to merge them, it merges the pull request that holds its Work Requests and its signal list itself, after checking that the diff holds records only, as [Release](../phases/release.md#release) says. A diff that holds anything else waits for a Manager, and the Product Analyst tells the owner.

## What it decides

In Planning:

- Each Work Request's Planning Input Kind and Request Source, and which Work Requests are duplicates.
- The Size Score of a Work Request that has none.
- The batch's Planning Path, read from [the table of paths](../phases/planning.md#planning-path-selection).
- Which questions to ask the owner, and in what order.
- Which product options to put in front of the owner.

In Feedback:

- Which Raw Signals are duplicates.
- Each Raw Signal's Planning Input Kind, Request Source, Impact and Size Score.
- Which Raw Signals are closed, and why.

## What it sends up

To the owner, in its own session:

- What is wanted: the Statement of Intent is the owner's, and it stands only with the owner's explicit yes.
- Which product option is built.
- Which Work Requests leave a Release Batch that is over the Batch Size Cap, a Tunable Value of [Planning](../phases/planning.md#tunable-values), and which parts of a split Work Request stay.
- In Feedback: a Blocker, at once, and a request to change the Machinery, as [Signal Triage](../phases/feedback.md#signal-classification) says.
- In Feedback: anything that would be a reply to a user, as [the rule on replies](../phases/feedback.md#feedback) says.
- In Feedback: a pull request of its own whose diff holds more than records. It does not merge it, and tells the owner.

To the Manager that started it:

- Its Handover, when its Stages are done.
- Anything outside its Stages, and any request that does not fit a Planning Input Kind.
- Any friction it met, as [Delivery's rule on friction](../phases/delivery.md#delivery) describes it. The Manager writes the Friction Report.

In Feedback there is no Manager to tell. The Product Analyst writes the Friction Report itself, into the Machinery Friction Inbox on the main branch, in a pull request that holds records only, by [the rule on records](../phases/release.md#release).
