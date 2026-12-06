# Phase Template

The form for a Phase. A Phase is a Process Element: [the Process Element Template](process-element-template.md) owns its fields and the rules for filling them. This file says only what a Phase adds or narrows.

## What a Phase adds

No field. A Phase has the base fields and nothing more.

## What a Phase narrows

- **Contains** lists at least one Stage. A Phase with no Stage is not a Phase.
- **Accepts** and **Produces** match the Phase's row in [the five Phases](../README.md#the-five-phases).
- **Skills** says "none: the Steps name their skills".

## The form

Copy this into the Phase's file, `phases/<phase-name>.md`, and fill each cell. A [Tunable Values Block](../writing-conventions.md#tunable-values-block), when the file has one, comes after the Phase's table and the text under it, before the first Stage. The Phase's Stages follow, each on [the Stage Template](stage-template.md).

```markdown
# <Phase name>

| Field | Value |
|---|---|
| Purpose | <one line: why the Phase exists> |
| Accepts | <as the Phase's row in the five Phases says> |
| Produces | <as the Phase's row in the five Phases says> |
| Run by | <the role that runs the Phase> |
| Contains | <its Stages, numbered in order> |
| Done when | <the exit check an agent can verify, and who approves, if anyone> |
| Skills | none: the Steps name their skills |
```
