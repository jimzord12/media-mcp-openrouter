---
id: DRAFT-4
title: 'Machinery Idea Draft: Step Events, Step Checks and a live UI'
status: Draft
assignee: []
created_date: '2026-12-05T07:38:55Z'
labels:
  - machinery
  - idea
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Machinery Idea Draft from the owner, 5 December 2026, from a review conversation about the factory. Not for version 1 unless the owner takes it up earlier.

Problem: nothing confirms that a Step really ran. The factory is instructions only, so the one record of a Step is the agent's own report, and a report is a claim. The owner also wants, later, a UI that shows the factory working in real time. Both need the same thing: a record of what happens, written as it happens, and not only by the agent doing the work.

Idea, in four parts that build on each other. The proposal is by the agent that wrote this draft; nothing here is agreed.

1. Step Events: one record of everything
- An append-only event log for each Release Batch, one JSON object per line, for example `.factory/runs/<batch>/events.jsonl`.
- Each event names where it happened in the factory's own terms: Phase, Stage, Step, Milestone, Task, role and agent. The glossary terms become the log's keys, so a person, an agent and a program read the same names.
- Event kinds, a first list: Step Started, Step Finished, Handover Written, Check Passed, Check Failed, Decision, Escalation, Owner Needed, Owner Answered, Round Started.
- Each event links to what it is about: a file path, a commit, a pull request, a command with its exit code.
- Each event records its source: observed (written by a hook or a script that saw it happen) or claimed (written by the agent). The rule that a report is a claim applies to the log too: a check trusts observed events and treats claimed ones as claims.

2. Who writes the events
- Hooks, for the observed events. Claude Code hooks see sessions start and end, sub-agents start and stop, and every tool call with its arguments and result. Each hook appends an event. An agent cannot skip or fake these.
- A small command, for the claimed events, such as `factory step start "Blind Test Writing" --task T3`. An agent calls it when a Step starts and ends, as its Step instructions say.
- For a tool with no hooks (to check for Codex), only claimed events exist, and the checks below say which Steps they can then not confirm.

3. Step Checks: turn "Done when" into checks
- The Process Element Template gets one more field, Check: how the Step's Done when is confirmed. Either a machine check, with its command, or "judged by <role>", when only judgement can say.
- Examples of machine checks, for the rules that matter most:
  - Blind tests: a hook refuses the Implementer any read of the Task's test paths, and refuses the Tester the Task's code paths, and logs each refusal. The rule is then enforced, not only stated.
  - A proof that can fail: the Proof Walk script's run against the broken scratch copy is recorded red, and its run against the real code green, in that order.
  - Approvals: the spec file and the Milestone Map hold the approver's yes, and an Owner Answered event matches it when the owner was the approver.
  - Round limits: the count of Round Started events never passes the Tunable Value.
  - Cleanup: no worktree or branch of the Milestone is left, checked by Git.
- One command runs every check for a Milestone, such as `factory check <milestone>`. CI runs it on each pull request, and the Manager's Examine reads its report beside the evidence.
- Strictness grows in three levels: observe (log only), warn (the check report lists the miss), block (a hook stops the action, or CI fails). Each rule starts at observe and moves up once it is known not to misfire.

4. The live UI: a reader of the same log
- The UI keeps no state of its own. It reads the event log, so what it shows is exactly what the checks judge.
- What it shows, a first list: the Phase, Stage and Step tree with each Step's state; the agents running now and their role; Round counts against their limits; the checks, green or red; and a queue of what waits for the owner, from Owner Needed events, which matches the Owner Needed Marker.
- Live by following the log: a small local server watches the file and pushes new events to the page. Later, for several machines or the cloud, events are also sent to a store the UI reads.
- The same events give the factory evaluation (subject S10 of docs/drafts/jz-software-factory-architecture-2026-12-04.md) its numbers: time and cost for each Step, Rounds for each Task, checks missed. No second way of measuring is needed.

Suggested order: the event format first, then the hooks, then checks for the five rules above, then the UI. Each part is useful before the next exists.

Tension to settle: the factory's README says it has no scripts and no configuration parser. This idea adds hooks, a command and checks. One way to keep the spirit: the instructions stay the source of truth, and the tooling only watches and checks them. The factory still works without the tooling, and is confirmed with it. This sits close to DRAFT-1 (slots with presets), which raises the same tension about configuration.

Open questions:
- Is the event log committed to the repository, kept on the Batch Branch only, or kept outside Git? It holds no secrets by design, but it grows.
- Which events should be private, given that the repository is public?
- Does Codex offer hooks that can observe tool calls, and if not, which checks are lost on Codex?
- Where does the tooling live when the factory becomes its own repository: in the factory, or as a separate companion?
<!-- SECTION:DESCRIPTION:END -->
