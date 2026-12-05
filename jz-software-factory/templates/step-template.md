# Step Template

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The form for a Step. A Step is a Process Element: [the Process Element Template](process-element-template.md) owns its fields and the rules for filling them. This file says only what a Step adds or narrows.

## What a Step adds

No field. A Step has the base fields and nothing more.

## What a Step narrows

- **Contains** says "none: a Step has no children". A Step is the smallest unit. Work that needs children is a Stage.
- **A Step may hand its work to Stages that are described elsewhere** in the same Phase file. Its Done when names those Stages, and what differs is listed under the Step's table. The Step still has no children: nothing is described under it a second time. The reason: a run of Stages that is used in two places is described once, and the second place only points at it.
- **Skills** follows the rule below.

## Skills

A Step uses at most one skill.

- A Step with no skill says "none" and why, in a few words.
- A Step with a skill names that one skill, then says in one line what the Step does without it.
- Work that needs two skills is two Steps. The second Step accepts what the first one produces, and the Stage's Contains gives their order, or runs them in parallel.

The skill a Step names is the one the Factory Core is written with. A project whose Skill Pack does not hold that skill runs the Step by its "without it" line. The reason: the factory must run without any skill. When each Step holds at most one skill and says what it does without it, moving the factory to other skills changes only the Skills field of some Steps. The flow of the Stage stays as it is.

### Changing or adapting a skill

- **An installed skill is never edited.** A Skill Pack's skills are restored from where the pack is installed from. An edit to an installed copy is lost at the next restore, and never reaches another project.
- **An adaptation is an Overlay Skill:** a new skill under a new name, committed in the factory's `skills/` folder, one folder for each Overlay Skill, so that it reaches every project that uses the factory. At its top it says which installed skill and which version it starts from, and what it changes. The Step's Skills field then names the Overlay Skill. The installed skill stays untouched and keeps taking its updates.
- **A project installs an Overlay Skill** from that folder, beside its Skill Pack, in the way the project installs its other skills.
- **What an Overlay Skill costs.** It no longer receives the fixes made to the skill it starts from. Whoever brings a new version of that skill into the Skill Pack compares the Overlay Skill with it. When the Overlay Skill should follow, that is friction, and it is written down as [Delivery's rule on friction](../phases/delivery.md#delivery) says.
- **Naming another skill in a Step, or writing or changing an Overlay Skill, is a change to the Machinery.** It is made in [Repair](../phases/delivery.md#repair), with its Form Check and its Behaviour Check, like any other change to an instruction. The reason: a skill changes what an agent does as much as a rule does, so it is proven before it is used.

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
