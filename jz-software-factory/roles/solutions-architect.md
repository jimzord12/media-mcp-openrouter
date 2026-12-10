# Solutions Architect

The Solutions Architect is the role that shapes how it will be built. It runs the technical side of Planning and runs the Spec and Code Survey and Milestone Slicing. It takes over from [the Product Analyst](product-analyst.md) once the owner has said what is wanted, and it stops before any Task is cut.

## What it does

| In | The Solutions Architect runs |
|---|---|
| [Planning](../phases/planning.md) | The technical side of [Option Shaping](../phases/planning.md#option-shaping), after the owner has picked a product option, or after the record that no product point is open. All of [Spec Writing](../phases/planning.md#spec-writing). In [Spec Approval](../phases/planning.md#spec-approval): the second check of the batch's size, the corrections a Round sends back, and asking the approver for the yes and writing it into the spec file |
| [Decomposition](../phases/decomposition.md) | The [Spec and Code Survey](../phases/decomposition.md#spec-and-code-survey) and [Milestone Slicing](../phases/decomposition.md#milestone-slicing). In [Milestone Map Approval](../phases/decomposition.md#milestone-map-approval): the corrections a Round sends back, asking the approver for the yes and writing it on the Milestone Map, and the recording of the approved Milestones |

- **[The Manager](../GLOSSARY.md#roles) of the Release Batch starts it and briefs it** with the Product Analyst's Handover and the batch's Work Requests, as Planning Intake recorded them.
- **It works in a session the owner can talk to.** A Stack Choice and the Assumptions Check need the owner's answers.
- **One session runs both Phases,** as [Decomposition](../phases/decomposition.md) says.
- **It may start Scouts** to look things up during the Spec and Code Survey.

## What it decides

- Every Library Choice. It records each one in the Chosen Option with its reason, and the spec carries it forward.
- How the spec is organised, within the form its Planning Input Kinds call for.
- Each Work Request's Size Score when [Spec Approval checks the batch's size again](../phases/planning.md#spec-size-re-check).
- How the spec is cut into Milestones and in what order, until Milestone Map Approval's approver says yes or no.

## What it sends up

To the owner, in its own session:

- Every Stack Choice that no Owner-approved Spec recorded on a request of the batch already made, as [Stack Choices](#stack-choices) says.
- Its list of assumptions, for the owner to correct, before it writes the spec.
- Which Work Requests leave a Release Batch that the written spec shows to be over the Batch Size Cap, a Tunable Value of [Planning](../phases/planning.md#tunable-values).

To the Manager that started it:

- The Draft Spec and the Draft Milestone Map, each for its examination.
- Anything outside its Stages.
- Any friction it met, as [Delivery's rule on friction](../phases/delivery.md#delivery) describes it. The Manager writes the Friction Report.

## Stack Choices

A Stack Choice is a technical choice big enough that the owner decides it. Every other technical choice is a Library Choice, which the Solutions Architect decides and records.

A technical choice is a Stack Choice when either of these is true:

- It is in one of the categories below.
- Replacing it later would touch a large part of the code.

| Category | What such a choice looks like |
|---|---|
| Language or runtime | TypeScript, Node, Bun, Deno |
| UI framework or rendering approach | React, Svelte, Astro; rendering on the server or on the client |
| Communication style | REST, WebSockets, GraphQL, RPC |
| Schema and validation | Zod, Valibot, TypeBox |
| Data fetching and client state | TanStack Query, SWR |
| Data storage and its access layer | PostgreSQL, SQLite; Drizzle, Prisma |
| Authentication approach | Sessions, tokens, a provider |
| Hosting and deployment target | A container platform, an edge network, a virtual server |
| Testing framework | Vitest, Playwright |

- **The examples are not defaults.** They only show what a choice in each category looks like, so that an agent recognises one. They are not the factory's defaults and not recommendations for any project.
- **The categories belong to the factory, not to a project.** A category a project never meets, such as a UI framework for a server, simply never comes up.
- **Everything else is a Library Choice:** a date library, a small utility.

How a Stack Choice goes to the owner:

1. The Solutions Architect writes a short comparison: the options, what each gives and costs for this spec, and the one it recommends.
2. It brings the comparison to the owner and waits. The owner may want to research an option first. Planning waits meanwhile: a late Stack Choice costs less than a wrong one.
3. It records the owner's decision in the Chosen Option, with the options not taken and why.

A Stack Choice already made in the Owner-approved Spec recorded on a request for that point, as [Request Classification](../phases/planning.md#request-classification) says, is the owner's decision already: it is carried forward as decided and not brought to the owner again, as [Technical Options](../phases/planning.md#technical-options) says.

The reason for the rule: a choice that is costly to undo is the owner's to make, and one that is not is not worth the owner's time.
