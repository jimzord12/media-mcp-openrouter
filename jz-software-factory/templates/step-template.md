# Step Template

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The form for a Step. A Step is a Process Element: [the Process Element Template](process-element-template.md) owns its fields and the rules for filling them. This file says only what a Step adds or narrows.

## What a Step adds

No field. A Step has the eight base fields and nothing more.

## What a Step narrows

- **Contains** says "none: a Step has no children". A Step is the smallest unit. Work that needs children is a Stage.
- **Skills** follows the rule below.

## Skills

A Step uses at most one skill.

- A Step with no skill says "none" and why, in a few words.
- A Step with a skill names that one skill, then says in one line what the Step does without it.
- Work that needs two skills is two Steps. The second Step accepts what the first one produces, and the Stage's Contains gives their order, or runs them in parallel.

The skill a Step names is the one the Factory Core is written with. A project whose Skill Pack does not hold that skill runs the Step by its "without it" line. Naming another skill in a Step is a change to the Factory Core, like any other change to a Step.

The reason: the factory must run without any skill. When each Step holds at most one skill and says what it does without it, moving the factory to other skills changes only the Skills field of some Steps. The flow of the Stage stays as it is.

## The form

Copy this under the Stage in its Phase's file and fill each cell.

```markdown
### <Step name>

| Field | Value |
|---|---|
| Purpose | <one line: why the Step exists> |
| Accepts | <its input, by named kind> |
| Produces | <the one Handover to the next Step> |
| Run by | <the role that runs the Step> |
| Contains | none: a Step has no children |
| Done when | <the exit check an agent can verify, and who approves, if anyone> |
| Skills | <"none" and why, or one skill and one line: what the Step does without it> |
```
