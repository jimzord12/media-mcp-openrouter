---
id: DRAFT-4
title: 'Machinery Idea Draft: Step Events, Step Checks and a live UI'
status: Draft
assignee: []
created_date: '2026-12-05T07:38:55Z'
labels:
  - machinery
  - idea
  - after-v1
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
**Absorbed, 9 December 2026:** this idea is now part of the JZ Factory design book, `docs/drafts/jz-factory-book/` (see its chapter 7). Read the book, not this draft, for the current design.

Machinery Idea Draft, 5 December 2026, from a review conversation about the factory. The need is the owner's; the design below is the proposal of the agent that wrote this draft, and nothing in it is agreed. Not for version 1 unless the owner takes it up earlier.

Problem: nothing records that each Step ran and that its rules held. Most Steps leave commits or files, and whoever receives a report checks the work behind it, but there is no record of the run itself: which Step started and ended, which agent did it, and whether a rule such as the blind tests held throughout. The owner also wants, later, a UI that shows the factory working in real time. Both need the same thing: a record of what happens, written as it happens, and not only by the agent doing the work.

Idea, in four parts that build on each other.

1. Step Events: one record of the run
- An append-only event log for each Release Batch, one JSON object per line, for example `.factory/runs/<batch>/events.jsonl`.
- Each event names where it happened in the factory's own terms: Phase, Stage, Step, Milestone, Task, role and agent. The glossary terms become the log's keys, so a person, an agent and a program read the same names.
- Event kinds, a first list: Step Started, Step Finished, Handover Written, Check Passed, Check Failed, Decision, Escalation, Owner Needed, Owner Answered, Round Started.
- Each event links to what it is about: a file path, a commit, a pull request, a command with its exit code.
- Each event records its source: observed (written by a hook or a script that saw it happen) or claimed (written by the agent). The rule that a report is a claim applies to the log too: a check gives observed events more weight than claimed ones.

2. Who writes the events
- Hooks, for the observed events. Claude Code hooks see sessions start and end, sub-agents stop, and every tool call with its arguments and result (whether a hook also sees a sub-agent start is to be checked). Each hook appends an event.
- A small command, for the claimed events, such as `factory step start "Blind Test Writing" --task T3`. An agent calls it when a Step starts and ends, as its Step instructions say.
- This is a guardrail, not hard enforcement. An agent with a shell can append to the log or change the hook settings. Observed events are stronger than claims only while the agent cannot write the log or the settings; making that true is a later step, as DRAFT-5's Boundary also says.
- For a tool with no such hooks (to check for Codex), only claimed events exist, and the checks below say which Steps they can then not confirm.

3. Step Checks: turn "Done when" into checks
- The Process Element Template gets one more field, Check: how the Step's Done when is confirmed. Either a machine check, with its command, or "judged by <role>", when only judgement can say.
- Examples of machine checks, for the rules that matter most:
  - Blind tests: separate worktrees already keep the Implementer and the Tester apart (Build, in jz-software-factory/phases/delivery.md). A hook adds to that: it refuses the Implementer any read of the tests the Tester writes for the Task, and the Tester any read of the code the Implementer writes for it, and logs each refusal. Code that existed before the Task stays readable to both, so the hook has to tell new work from old.
  - A proof that can fail: the Proof Walk script's run against the broken scratch copy is recorded red, and its run against the real code green, in that order.
  - Approvals: the spec file and the Milestone Map hold the approver's yes, and an Owner Answered event matches it when the owner was the approver.
  - Limits: the count of Referee Rounds for a Task, and of Rounds of a Stage, is compared with its limit, and a count past the limit must have a matching Decision event (the owner may grant more Rounds after the Approval Round Limit, the Manager settles what is open after the Review Round Limit, and the Team lead decides after the Referee Round Limit).
  - Cleanup: no worktree or branch of the Milestone is left, checked by Git.
- One command runs every check for a Milestone, such as `factory check <milestone>`. CI runs it on each pull request, and the Manager's Examine reads its report beside the evidence.
- Strictness grows in three levels: observe (log only), warn (the check report lists the miss), block (a hook stops the action, or CI fails). Each rule starts at observe and moves up once it is known not to misfire.

4. The live UI: a reader of the same log
- The UI keeps no state of its own. It reads the event log, so what it shows is exactly what the checks judge.
- What it shows, a first list: the Phase, Stage and Step tree with each Step's state; the agents running now and their role; Round counts against their limits; the checks, green or red; and a queue of what waits for the owner, from Owner Needed events. The queue is the live side of what the Owner Needed Marker shows on the diagrams: which Stages may need the owner.
- Live by following the log: a small local server watches the file and pushes new events to the page. Later, for several machines or the cloud, events are also sent to a store the UI reads.

How it meets Factory Evaluation (jz-software-factory/factory-evaluation.md): Evaluation Cases already record Hidden Checks, Referee Rounds, Review findings, time, and cost copied from the milestone evidence's cost lines. Step Events would not replace that. They could feed it: the time and the Rounds of each Task read from the log instead of written by hand, and timing for each Step, which no Evaluation Case records today. Which record owns each number has to be decided, so that no number is kept twice.

Related drafts:
- DRAFT-5 (Local Factory Harness) proposes a `factory` command too, with its state in SQLite. One of the two must own the state: for example, the harness's audit entries are the event log that the checks and the UI read. Never two editable copies of the same state, as DRAFT-5 itself says.
- DRAFT-2 (lanes and targeted runs): a view of each lane is a natural page of the UI.
- DRAFT-1 (slots with presets) raises the same question about configuration as the tension below.

Suggested order: the event format first, then the hooks, then checks for the rules above, then the UI. Each part is useful before the next exists.

Tension to settle: the owner's rule that a project chooses its ways "by instructions, not by a harness or config files" (docs/drafts/jz-software-factory-architecture-2026-12-04.md, lines 262 and 281, and docs/drafts/machinery-design-2026-12-04.md, line 80), the factory README's "no scripts and no configuration parser", and the writing conventions' rule that nothing parses the Tunable Values Block (jz-software-factory/writing-conventions.md). This idea adds hooks, a command and checks, and the limit check would read Tunable Values. One way to keep the spirit: the instructions stay the source of truth, and the tooling only watches and checks them. The factory still works without the tooling, and is confirmed with it.

Open questions:
- Is the event log committed to the repository, kept on the Batch Branch only, or kept outside Git? It holds no secrets by design, but it grows.
- Which events should be private, given that the repository is public?
- Does Codex offer hooks that can observe tool calls, and if not, which checks are lost on Codex?
- Where does the tooling live when the factory becomes its own repository: in the factory, or as a separate companion?
<!-- SECTION:DESCRIPTION:END -->
