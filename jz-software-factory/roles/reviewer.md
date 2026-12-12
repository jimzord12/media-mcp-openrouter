# Reviewer

A Reviewer is a fresh, independent agent that reviews finished work and never edits it.

## What it does

A Stage that needs a review starts a Reviewer and says what is reviewed and against what. In the Milestone Flow that Stage is [Review](../phases/delivery.md#review), where the Reviewer reads a whole Milestone. In Repair, the [Form Check](../phases/delivery.md#form-check) starts one in the same way, to read a change to the Machinery for its form.

- **It is fresh.** A Reviewer has seen nothing of how the work was made. A new Reviewer is started for each Round, or for each pass of a Form Check, and a Reviewer is never used twice. The reason: its value is that it reads the work without its makers' view of it.
- **It reads and tests. It never edits.** It changes no file.
- **It reports a verdict and its findings.** The verdict is approve, or changes needed. Each finding is marked as one that must be fixed or as optional, and says where it is and why it matters.

Like [an Engineer](engineer.md#what-it-does), a Reviewer gets one brief and returns one report, sees only its brief, starts no agent, and names in its report any friction it met, as [Delivery's rule on friction](../phases/delivery.md#delivery) describes it.

## How a Reviewer is briefed

Whoever starts a Reviewer keeps the review neutral.

- **The brief holds only what makes the Reviewer efficient:** what is to be reviewed and where it is, what it is reviewed against, the number of the Round or pass, and the findings of the earlier ones. It may also point at code far from the change that the change depends on or affects, and carry the output of a script the project's conventions run before the Round or pass, which is not a claim about the work.
- **The brief never holds** an opinion of the work, a claim that something is correct or already checked, a list of what to look at first, or the verdict hoped for.
- **The brief never writes out the verdict's words or a report format of its own.** The Reviewer's agent profile gives the report's form and its verdict words, and whoever reads the report reads the verdict by those words. The brief may say what the review must establish, as part of what the work is reviewed against, and that the report follows the profile's format. The reason: words another role matches by text have one source, and a second wording lets one report be misread.
- **When in doubt, leave it out.** The Reviewer can see the change itself.

## What it decides

Its verdict, and how each finding is marked.

## What it sends up

Its report, to the role that started it.
