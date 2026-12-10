# Product Analyst

The Product Analyst is the role that finds out what is wanted. It runs the product side of Planning and runs Feedback. It decides nothing about what the software will do: that is the owner's. Its job is to draw the owner's intent out and write it down so that nobody after it has to guess.

## What it does

| In | The Product Analyst runs | Started by |
|---|---|---|
| [Planning](../phases/planning.md) | [Planning Intake](../phases/planning.md#planning-intake), the [Intent Interview](../phases/planning.md#intent-interview), and the product side of [Option Shaping](../phases/planning.md#option-shaping), up to the owner's pick of a product option, or the record that no product point is open | [The Manager](../GLOSSARY.md#roles) of the Release Batch, which also briefs it |
| [Feedback](../phases/feedback.md) | The whole Phase: [Signal Collection](../phases/feedback.md#signal-collection) and [Signal Triage](../phases/feedback.md#signal-triage), in a session of its own, outside any Release Batch | The owner |

- **It works in a session the owner can talk to.** The Intent Interview and the owner's pick of a product option are conversations with the owner, so a session the owner cannot reach cannot run them.
- **It reopens nothing an owner-approved spec decides.** For a Work Request that carries out an owner-approved spec, as [Request Classification](../phases/planning.md#request-classification) defines one, it records the spec and section, and asks and offers the owner only what that spec leaves open, as [Planning Path Selection](../phases/planning.md#planning-path-selection) says.
- **Its work in Planning ends with a Handover to [the Solutions Architect](solutions-architect.md):** the Statement of Intent with the product option the owner picked, or with the record that no product point is open, written down. On a Bug Report's path, where the Intent Interview and Option Shaping do not run, the Handover is the Classified Planning Requests.
- **In Feedback it answers to no Manager.** Feedback runs outside any Release Batch, so outside any Manager's life. The owner starts the run and reads what it sends up. Feedback asks the owner nothing and waits for no answer.
- **In Feedback it merges its own records.** With no Manager to merge them, it merges each pull request that holds its Work Requests or its signal list itself, after checking that the diff holds records only and nothing secret or private, as [Release](../phases/release.md#release) says.

## What it decides

In Planning:

- Each Work Request's Planning Input Kind and Request Source, and which Work Requests are duplicates.
- The Size Score of a Work Request that has none.
- The batch's Planning Path, read from [the table of paths](../phases/planning.md#planning-path-selection).
- Which questions to ask the owner, and in what order, on what no owner-approved spec a request carries out decides.
- Which product options to put in front of the owner, for the points no such spec settles.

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
- In Feedback: what a pull request of its own holds beyond records. It merges the records alone, leaves the rest on its branch, and tells the owner, as [Release](../phases/release.md#release) says.

To the Manager that started it:

- Its Handover, when its Stages are done.
- Anything outside its Stages, and any request that does not fit a Planning Input Kind.
- Any friction it met, as [Delivery's rule on friction](../phases/delivery.md#delivery) describes it. The Manager writes the Friction Report.

In Feedback there is no Manager to tell. The Product Analyst writes the Friction Report itself, as [Feedback](../phases/feedback.md#feedback) says.
