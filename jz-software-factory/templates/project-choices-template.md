# Project Choices Template

The form for a project's Project Choices: the few things a project chooses for itself, as [Factory Core and Project Choices](../README.md#factory-core-and-project-choices) describes. Everything else is the Factory Core and is the same in every project.

## How a project uses it

- Copy the form below into one file in the project, outside the factory's directory. The project's root instruction file points at it.
- Fill every Value cell. The choices are a [Tunable Values Block](../writing-conventions.md#tunable-values-block), and its rules apply. A change to a value also updates its line under "Why these choices".
- Keep the rows as they are. The rows of the form are the full list of Project Choices, and this file owns that list. A project does not add a row: a new kind of choice is a change to the Factory Core, made in this template.

## The form

```markdown
# Project Choices

What this project chooses within the JZ Software Factory.

## Tunable values

| Name | Value | Meaning |
|---|---|---|
| Skill Pack | <the pack and where it is installed from, or "none"> | Which Skill Pack this project installs, and from where |
| Default Task Way | <one Task Way> | The Task Way a Team lead starts from for each Task. The Delivery Phase says when another may be picked. One of the Task Ways in the factory glossary |
| Rigor Level | <the level, in a word or two> | How much robustness the work must buy. "What the Rigor Level means here" says what it covers |
| Project Backlog | <the tool, and where its entries are kept> | Where the project's backlog lives: the entries of the Milestones and the Tasks, the Work Request Pool, the Idea Drafts and the Machinery Improvement Orders |
| Machinery Friction Inbox | <a folder in the repository> | Where the Friction Reports and the Pit Stop log are kept |
| Evaluation Cases Folder | <a folder in the repository> | Where the project's Evaluation Case files are kept |
| Deploy Grant | <where the project records it, or "none"> | Whether the owner lets the Manager give the deploy's yes itself, and where that grant and its limits are recorded |
| Specs Approved Outside Planning | <each spec file the owner approved outside Planning, or "none"> | The specs that Planning treats as owner-approved beside the Approved Specs the owner approved: a Work Request that carries one out reopens nothing it decides, as Request Classification in the Planning Phase says |

## What the Rigor Level means here

<What is always in scope at full depth, what is in scope but kept shallow, and what is out of scope unless a Task says otherwise.>

## Why these choices

<One line for each choice: the reason, so a later reader can tell whether it still holds.>
```
