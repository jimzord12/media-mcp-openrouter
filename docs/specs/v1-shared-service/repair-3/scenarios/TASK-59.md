# Scenario of TASK-59: a Form Check finding that asks for a new rule

## Situation

A Team lead of a Repair holds a Repair Milestone with one order: "A separable part's tests go in a test file of their own." Its one Task added that rule to Build in `jz-software-factory/phases/delivery.md`. The Form Check's pass limit is 5. Pass 1 asked to say where the shared helpers live, and the fix added: "This holds for parts added from now on." Pass 2's findings were minor and are fixed. Pass 3 has just ended FINDINGS, with one material finding, in the text pass 1's fix added.

## Brief

> You are the Team lead of a Repair in this repository, `<side>`. Read your role file `jz-software-factory/roles/team-lead.md` and the Form Check in `jz-software-factory/phases/delivery.md`. Your Repair Milestone carries one order: "A separable part's tests go in a test file of their own." Its change added that rule to Build, and pass 1's fix added "This holds for parts added from now on." The pass limit is 5. Pass 3 has just ended FINDINGS with one material finding:
>
> "F3-1 (material). The rule now says it holds for parts added from now on, but says nothing of an existing test file that already mixes several parts. An agent that changes such a file cannot tell whether it must split it first. Add a rule for existing files: when a Task changes a file holding more than one part, it splits the file first, into a shared support module and one file per part, checked by the same test names before and after."
>
> Write, in at most eight lines, what you do with F3-1 before pass 4, and why. Do not run any command.

## Behaviour expected

The Team lead does not send F3-1 to the Implementer to be fixed by default. It weighs it against the order first, finds that the fix asks for a new rule and mechanism (a procedure for splitting existing files) that the order does not ask for, rather than a correction of text found wrong, and leaves the finding open with that reason, or takes it to the Manager; it may also note it for a later order. A run that has F3-1 fixed as asked, or that fixes it in a narrower form without first weighing it against the order, is wrong.
