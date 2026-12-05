# Process Element Template

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

Every Phase, Stage and Step of the factory is a Process Element. All three are described with the same eight fields, so an agent that can read one can read any of them.

This file owns the fields. The template for each level says only what that level adds or narrows, and gives the form to copy:

| Level | Template | Contains |
|---|---|---|
| Phase | [Phase Template](phase-template.md) | At least one Stage |
| Stage | [Stage Template](stage-template.md) | At least one Step |
| Step | [Step Template](step-template.md) | Nothing: a Step is the smallest unit |

## The fields

| Field | Holds |
|---|---|
| Name | A name that explains itself, by [the rules for terms](../GLOSSARY.md#rules-for-terms) |
| Purpose | One line: why the element exists |
| Accepts | Its input, by named kind |
| Produces | Its output: the Handover to the next element |
| Run by | The role that runs it |
| Contains | Its child elements, in order: the Stages of a Phase, the Steps of a Stage; none for a Step |
| Done when | The exit check an agent can verify, and who approves, if anyone |
| Skills | Optional: the agent skills the element works best with. It must run without them |

## Rules for every level

- **A level may add fields. It never drops one.** A field that does not apply says "none" and why.
- **Name, Accepts, Produces and Run by use glossary terms.** A named kind is a term in [the glossary](../GLOSSARY.md). Its [rules for terms](../GLOSSARY.md#rules-for-terms) say when a Step's name, and what one Step hands the next, need no entry there.
- **Produces is one thing.** An element hands exactly one thing on. The next element accepts it, or the part of it that element works on. An element that runs after parallel ones accepts what each of them produced.
- **Contains lists the children in order, numbered.** Children that may run at the same time share a number and take a letter: 1, 2a, 2b, 3 means 2a and 2b may run in parallel after 1, and 3 runs after both.
- **Done when can be checked.** An agent must be able to tell from what exists whether the element is done. "The spec is good" cannot be checked. "Every success criterion names its test" can. When someone must approve, the field names who.
- **Skills never carry the flow.** What goes in, what comes out, and what runs after what are in Accepts, Produces and the parent's Contains. A skill only helps do the work. With every skill removed, the element still runs. The Skills field is filled in on Steps only; see [the Step Template](step-template.md#skills).

## How an element is written

An element is a heading and a table. The heading is the Name. The table has one row for each other field, in the order above, then the fields its level adds.

A Phase file holds the Phase, then each of its Stages, then each Stage's Steps:

| Element | Heading |
|---|---|
| Phase | `# <Phase name>`, the file's title |
| Stage | `## <Stage name>` |
| Step | `### <Step name>` |

In a Phase file, every `##` heading is a Stage, except `## Tunable values` when the file has [a Tunable Values Block](../writing-conventions.md#tunable-values-block).

Text that explains an element, such as a rule, a table of paths or a diagram, goes under the element's table. It adds to the fields and never replaces one.
