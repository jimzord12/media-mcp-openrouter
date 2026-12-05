# Phase Template

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The form for a Phase. A Phase is a Process Element: [the Process Element Template](process-element-template.md) owns its fields and the rules for filling them. This file says only what a Phase adds or narrows.

## What a Phase adds

No field. A Phase has the eight base fields and nothing more.

## What a Phase narrows

- **Contains** lists at least one Stage. A Phase with no Stage is not a Phase.
- **Accepts** and **Produces** match the Phase's row in [the five Phases](../README.md#the-five-phases): a Phase accepts the Handover of the Phase before it and produces the Handover to the Phase after it.
- **Skills** says "none: the Steps name their skills".

## The form

Copy this into the Phase's file, `phases/<phase-name>.md`, and fill each cell. Until the Switch, [the status line](../writing-conventions.md#status-line) goes directly under the title. A [Tunable Values Block](../writing-conventions.md#tunable-values-block), when the file has one, comes after the Phase's table and before the first Stage. The Phase's Stages follow, each on [the Stage Template](stage-template.md).

```markdown
# <Phase name>

| Field | Value |
|---|---|
| Purpose | <one line: why the Phase exists> |
| Accepts | <the Handover of the Phase before it, by named kind> |
| Produces | <the one Handover to the Phase after it> |
| Run by | <the role that runs the Phase> |
| Contains | <its Stages, numbered in order> |
| Done when | <the exit check an agent can verify, and who approves, if anyone> |
| Skills | none: the Steps name their skills |
```
