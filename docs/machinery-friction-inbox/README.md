# Machinery Friction Inbox

This folder is this project's Machinery Friction Inbox. [Delivery's rule on friction](../../jz-software-factory/phases/delivery.md#delivery) says what friction is, who writes a Friction Report, and on which branch. [Agent Quick Triage](../../jz-software-factory/phases/delivery.md#agent-quick-triage) says what the four states of a report mean and how a report is rated.

The folder holds:

- **One file for each Friction Report,** named `YYYY-MM-DD-short-title.md`, with the date it was written.
- **The Pit Stop log,** `pit-stop-log.md`, which the Manager of the first Pit Stop creates.

Search this folder before writing a report. When the friction is already here, add a "Seen again" line to that report instead of writing a new one. The reason: one report keeps the whole history of one friction, and [Inbox Reading](../../jz-software-factory/phases/delivery.md#inbox-reading) would close the new one as a duplicate anyway.

## The form of a report

```markdown
# <The friction in one line>

- **State:** Open
- **Written by:** <role>, <Milestone or context>, <date>
- **Seen again:** <date, role, where>

## What happened

<Concrete: the command, the file or the rule.>

## What it cost

## What would have prevented it

<When the writer knows.>
```

Leave out "Seen again" until it applies. The Pit Stop adds the ratings, the count of Skips, the outcome and the closing reason to the same file, as [Agent Quick Triage](../../jz-software-factory/phases/delivery.md#agent-quick-triage) and [Owner Decision](../../jz-software-factory/phases/delivery.md#owner-decision) describe.

An idea nobody has met as a problem is not friction. It is a Machinery Idea Draft in the project's backlog (`backlog draft create <title> -l "machinery,idea"`, in quotes because PowerShell joins an unquoted list into one label, with the labels that [the conventions](../CONVENTIONS.md#kinds-of-entry-in-the-backlog) give), not a file here.
