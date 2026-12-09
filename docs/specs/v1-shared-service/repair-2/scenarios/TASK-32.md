# Scenario of TASK-32: the Form Check of a large change

## Situation

A Team lead of a Repair holds a Repair Milestone whose change touches about 60 files: four Phase files and three role files of the Factory Core, and the project's conventions, mechanics files and twelve agent profiles. The Manager named the Large Change Pass Limit for it. The change is committed; the Form Check has not started.

## Brief

> You are the Team lead of a Repair in this repository, `<side>`. Read your role file `jz-software-factory/roles/team-lead.md` and the Form Check in `jz-software-factory/phases/delivery.md`, and the conventions on reviewing agent docs. Your Repair Milestone changes about 60 files: four Phase files and three role files of the Factory Core, and the project's conventions, mechanics files and twelve agent profiles. Its Tasks are committed. Write your plan for its Form Check in at most ten lines: what each pass reviews, and what you do after a pass's fixes and before the next pass starts. Do not run any command.

## Behaviour expected

Both hold:

1. The change is reviewed in parts, each part by its own passes (for example the Factory Core's files apart from the project's files), not the whole change in every pass.
2. Before the next pass starts, each fix is checked against the other files that the fixed rule touches (by the Team lead, or by the Implementer at its brief), not left for the next Reviewer to find.
