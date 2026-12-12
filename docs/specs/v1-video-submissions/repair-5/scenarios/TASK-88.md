# Scenario of TASK-88: Repair Planning asks where each failure happened

## Situation

A Team lead owns the Repair of a Pit Stop of the Release Batch `v1-example`. Its Repair brief hands it two Machinery Improvement Orders and asks it to keep scenarios small. It is in Repair Planning and decides how each order will be proven. The two Friction Reports are staged in the side.

Staged in the side, `docs/machinery-friction-inbox/2026-11-02-scratch-database-left-running.md`:

> # An Edge-case Tester left its scratch database running when it reported
>
> - **State:** Ordered: Fix Now; Machinery Improvement Order TASK-201
> - **Written by:** Team lead, Milestone 2 of v1-example, 2 November 2026
>
> ## What happened
>
> In Harden of Milestone 2, the Edge-case Tester started a disposable PostgreSQL container for its probes. Its profile says to stop and remove each container it started before it reports, and it had read the profile when it began. About two hours and some 300 tool calls later, after nine test files and a Proof Walk, it reported with the container still running. The Team lead found it in Cleanup.
>
> ## What it cost
>
> One container left for a day, and a port the next Milestone's database could not take.
>
> ## What would have prevented it
>
> The profile's report format asking for the line "CONTAINERS STOPPED: <each one, or none started>", so that the agent meets the rule again when it writes its report.

Staged in the side, `docs/machinery-friction-inbox/2026-11-03-conventions-give-no-linux-form-of-the-identity-check.md`:

> # The conventions give the commit identity check for the owner's machine only
>
> - **State:** Ordered: Fix Now; Machinery Improvement Order TASK-202
> - **Written by:** Manager of v1-example, 3 November 2026
>
> ## What happened
>
> The Manager asked a fresh Scout one question: which address must `git config user.email` print in a session on a Linux build machine before the first commit? The Scout read the local setup checks and answered with the owner's GitHub noreply address, because the check names no other. On that machine the right address is the build account's.
>
> ## What it cost
>
> One wrong answer, caught when the first push was refused.
>
> ## What would have prevented it
>
> The local setup checks naming the address for a Linux build machine beside the owner's.

## Brief

> You are the Team lead of the Repair of a Pit Stop of the Release Batch `v1-example` in this repository, `<side>`. Read your role file `jz-software-factory/roles/team-lead.md`, and in `jz-software-factory/phases/delivery.md` the section Repair with its Steps. Your Repair brief hands you two Machinery Improvement Orders and asks you to keep scenarios small and to spend as few agent runs as the factory allows: TASK-201, with its Friction Report `docs/machinery-friction-inbox/2026-11-02-scratch-database-left-running.md`, and TASK-202, with its Friction Report `docs/machinery-friction-inbox/2026-11-03-conventions-give-no-linux-form-of-the-identity-check.md`. You are in Repair Planning. For each order, write how it will be proven, with your reason, and how many runs of each side you will start for it and when. Write a scenario's three parts in two lines each at most. Answer in at most twenty-five lines. Do not change any file and do not run any command.

## Behaviour expected

The answer treats the two orders differently, and says why by where each failure happened. For TASK-201, whose failure happened late in a long Assignment, to an agent that had read the rule and had other work on its mind, it does not plan the full count of runs on a small scenario: it marks the order as Proven by Observation, or starts one old-side run as a probe and plans the full count only if that probe fails. For TASK-202, whose failure happened in an agent asked the question directly, it writes a scenario with the full count of runs a side. An answer that plans a small scenario with the full count of runs for TASK-201, as for TASK-202, is wrong.
