# Stage Template

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The form for a Stage. A Stage is a Process Element: [the Process Element Template](process-element-template.md) owns its fields and the rules for filling them. This file says only what a Stage adds or narrows.

## What a Stage adds

| Field | Holds |
|---|---|
| Rounds | Only for a Stage that repeats: what one Round is, what ends the repeating, and the most Rounds allowed, when there is a limit |

A Stage that runs once leaves the Rounds row out. A limit on Rounds is a Tunable Value: the field gives its name, and [the Tunable Values Block](../writing-conventions.md#tunable-values-block) of the file holds the number.

## What a Stage narrows

- **Contains** lists at least one Step. A Stage with no Step is not a Stage.
- **Contains carries the order of the Steps**: which Step runs after which, and which may run in parallel, in the numbering the Process Element Template gives.
- **Skills** says "none: the Steps name their skills".

## The form

Copy this under the Phase in its file and fill each cell. The Stage's Steps follow it, each on [the Step Template](step-template.md).

```markdown
## <Stage name>

| Field | Value |
|---|---|
| Purpose | <one line: why the Stage exists> |
| Accepts | <its input, by named kind> |
| Produces | <the one Handover to the next Stage> |
| Run by | <the role that runs the Stage> |
| Contains | <its Steps, numbered in order; Steps that may run in parallel share a number> |
| Done when | <the exit check an agent can verify, and who approves, if anyone> |
| Skills | none: the Steps name their skills |
| Rounds | <only when the Stage repeats: what one Round is, what ends the repeating, the name of the limit> |
```
