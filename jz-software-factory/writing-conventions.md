# Writing conventions for factory files

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../docs/company-protocol/README.md). Until [the Switch](README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

How a file of the JZ Software Factory is written. Read this before adding or changing a file in this directory.

| You are about to | Read |
|---|---|
| Add a file | [Status line](#status-line) |
| Use or coin a term | [Terms](#terms) |
| Describe a Phase, a Stage or a Step | [Process Elements](#process-elements) |
| Write a number, a limit or a default that someone may want to change | [Tunable Values Block](#tunable-values-block) |
| Draw a diagram | [Owner Needed Marker](#owner-needed-marker) |

## Status line

Until [the Switch](README.md#the-switch), every file in this directory starts with this line, directly under its title. Only the link paths change with the file's folder.

```markdown
> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../docs/company-protocol/README.md). Until [the Switch](README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.
```

The reason: an agent that opens one factory file alone must not take it for a rule. The line is the one place where a factory file names what a project works by. The Switch removes it from every file.

## Terms

[The glossary](GLOSSARY.md) owns every term, and [its rules for terms](GLOSSARY.md#rules-for-terms) say how a term is named, used and added.

## Process Elements

Every Phase, Stage and Step is written with the fields of [the Process Element Template](templates/process-element-template.md), on the form its own template gives. No factory file describes a Phase, a Stage or a Step in another shape.

## Tunable Values Block

A Tunable Value is a number, a limit or a default that someone may want to change. The factory keeps such a value out of its sentences and puts it in a Tunable Values Block: the short table near the top of a file that holds the Tunable Values the file's rules use.

The reason: a value written into prose ends up in several sentences and several files, and changing it means finding them all. A value in one block is changed in one cell.

A Tunable Value can change without changing the factory's shape. A count that defines the shape, such as the number of Phases, the number of fields in a template or the most skills a Step may use, is a rule and stays in its sentence.

The block looks like this. The row is an invented example.

```markdown
## Tunable values

| Name | Value | Meaning |
|---|---|---|
| Draft Return Limit | 2 | The most times a draft may go back to its writer |
```

The rules:

- **One owner.** A Tunable Value lives in the file whose rule uses it, and nowhere else. There is no separate configuration file.
- **First section.** The block is the file's first section, headed `## Tunable values`, after the title, the status line and the opening text. In a Phase file the opening text is the Phase's table and the text under it. A file with no Tunable Value has no block.
- **A name that explains itself.** Each value has a name written with capitals, unique in the factory. The Meaning cell says in one line what the value sets. The glossary may define the thing a Tunable Value is about. It never gives the value.
- **Sentences use the name, never the value.** Write "at most the Draft Return Limit", not "at most 2". Another file that needs the value names it and links to the file that owns it. A project's choice is named without a link, as the last paragraph of this section says.
- **One row for each value.** A value with several parts, such as the steps of a scale, gets one row for each part.
- **A closed set says so.** When the value must be one of a fixed list, the Meaning cell names the list or links to it.
- **Changing a value** means changing its Value cell. Nothing else needs editing, because nothing else holds the value.
- **Read by agents.** The block is a table for readers. Nothing parses it, so it needs no stricter format than this.

A project's own choices are written the same way, from [the Project Choices Template](templates/project-choices-template.md). The project's Project Choices file owns them. A factory file that needs one names it and does not link to it, because the Factory Core does not know where a project keeps that file.

## Owner Needed Marker

Every diagram of the factory shows where the owner is needed. Each node the owner takes part in carries a dot at the left of its label.

The reason: the owner's attention is the scarcest thing in the factory. A reader must see at a glance where the factory stops and waits for the owner.

| Mark | Means |
|---|---|
| ● (filled dot) | The owner is always needed here. |
| ○ (hollow dot) | The owner is needed here only on some paths. |
| No dot | The owner takes no part here. |

- **Taking part** means the node cannot finish without something from the owner: an answer, a choice or an approval. Reading a report afterwards is not taking part.
- **A Step's mark follows from its fields.** A Step is filled when its Run by or its Done when names the owner on every path, hollow when only on some paths, and bare otherwise.
- **A parent follows its children.** A Phase, a Stage, or any node that stands for several elements is filled when the owner is always needed in at least one of them on every path, hollow when the owner is needed in some of them on some paths, and bare otherwise. A diagram does not decide a mark: it reads it from the elements.
- **Every diagram has the legend.** Put this line under the diagram, worded for what its nodes are:

  ```markdown
  Legend: ● the owner is always needed. ○ the owner is needed only on some paths. No dot: the owner takes no part.
  ```
