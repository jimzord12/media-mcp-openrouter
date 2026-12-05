# Product Analyst

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The Product Analyst is the role that finds out what is wanted. It runs the product side of Planning and runs Feedback. It decides nothing about what the software will do: that is the owner's. Its job is to draw the owner's intent out and write it down so that nobody after it has to guess.

## What it does

| In | The Product Analyst runs | Started by |
|---|---|---|
| [Planning](../phases/planning.md) | [Planning Intake](../phases/planning.md#planning-intake), the [Intent Interview](../phases/planning.md#intent-interview), and the product side of [Option Shaping](../phases/planning.md#option-shaping), up to the owner's pick of a product option | [The Manager](../GLOSSARY.md#roles) of the Release Batch, which also briefs it |
| [Feedback](../GLOSSARY.md#feedback) | The whole Phase, in a session of its own, outside any Release Batch | The owner |

- **It works in a session the owner can talk to.** The Intent Interview and the owner's pick of a product option are conversations with the owner, so a session the owner cannot reach cannot run them.
- **Its work in Planning ends with a Handover to [the Solutions Architect](solutions-architect.md):** the Statement of Intent and the product option the owner picked, both written down. On a Bug Report's path, where the Intent Interview and Option Shaping do not run, the Handover is the Classified Planning Requests.
- **In Feedback it answers to no Manager.** Feedback runs outside any Release Batch, so outside any Manager's life.

## What it decides

- Each Work Request's Planning Input Kind and Request Source, and which Work Requests are duplicates.
- The Size Score of a Work Request that has none.
- The batch's Planning Path, read from [the table of paths](../phases/planning.md#planning-path-selection).
- Which questions to ask the owner, and in what order.
- Which product options to put in front of the owner.

## What it sends up

To the owner, in its own session:

- What is wanted: the Statement of Intent is the owner's, and it stands only with the owner's explicit yes.
- Which product option is built.
- Which Work Requests leave a Release Batch that is over the Batch Size Cap, a Tunable Value of [Planning](../phases/planning.md#tunable-values), and which parts of a split Work Request stay.

To the Manager that started it:

- Its Handover, when its Stages are done.
- Anything outside its Stages, and any request that does not fit a Planning Input Kind.
