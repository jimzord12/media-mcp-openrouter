---
id: TASK-22
title: Switch the project to the JZ Software Factory
status: Done
assignee: []
created_date: '2026-12-05T07:35:46Z'
updated_date: '2026-12-06T17:41:34Z'
labels: []
dependencies:
  - TASK-19
  - TASK-20
  - TASK-21
documentation:
  - docs/drafts/jz-software-factory-architecture-2026-12-04.md
type: docs
ordinal: 22000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Batch 3, the Switch (decision S9): the one pull request that puts the factory in force. Runs between batches, with no Milestone running. Changes only agent-facing files: AGENTS.md and CLAUDE.md point at jz-software-factory/; the agent profiles are updated and the new roles added (with the sync script); Media MCP's Project Choices file is written (Default Task Way, Skill Pack, Rigor Level, from the owner's recorded choices); the Stack Choices move to the owner's list in decision rights; the status line is removed from every factory file; the old protocol files are retired. Before it: the owner runs the M3 spike in the Codex app. The owner reads the pull request before it merges. Reverting it restores today's protocol.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The project's instruction files and profiles point at the factory, and the old protocol files are retired
- [x] #2 Media MCP's Project Choices file holds the owner's recorded choices, and no factory file carries the status line
- [x] #3 The agent docs review approves the change, and the owner approves the merge
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Team lead plan, 2026-12-06. Branch task-22-switch-to-the-factory, one pull request. Agent-facing files and docs only.

Slices (one writer at a time):
1. Finish the factory files: binary-metadata check where the factory pushes or attaches (Pull Request Opening, records-only pull requests, Release, Proof Walk "Where it is kept"); succession and HANDOFF-NOTE.md in roles/manager.md and roles/team-lead.md (glossary if a term is coined); three location rows in the Project Choices Template and the factory text that names them; the 2026-12-05 brief rules (design-record rule, records map, shared list) in Milestone Briefing with Repair Briefing pointing at them; the agent docs review round limit as two Tunable Values of the Form Check (5 and 10), named by the brief; any other Company protocol rule added since TASK-16 that the factory lacks; remove the status line from every factory file and reword README "The Switch" and writing-conventions "Status line".
2. Media MCP's project files in docs/project/: project-choices.md, decision-rights.md (re-pointed at the factory, Stack Choices on the owner's list, every pre-approval kept), claude-code.md and codex.md (factory steps and roles mapped to each tool). Machinery Friction Inbox at docs/machinery-friction-inbox/ with the open proposals carried over as Friction Reports; Evaluation Cases at docs/evaluation-cases/; docs/improvements/ frozen with a pointer.
3. Point everything at the factory: AGENTS.md, CLAUDE.md, docs/CONVENTIONS.md, docs/HANDOFF.md (pointer only), docs/OWNER-PREFERENCES.md (models table, dated), docs/NEXT-AGENT-PROMPT.md, docs/drafts/README.md; delete docs/company-protocol/; agent profiles updated and added (team-lead, implementer, tester (blind), edge-case-tester, polisher, reviewer, referee, scout, product-analyst, solutions-architect, release-engineer; agent-docs-reviewer kept), node scripts/sync-agents.mjs, .codex/agents/ committed; both pages in docs/explain/ marked out of date.
4. Link and anchor check by script, polisher pass, task review loop and agent docs review (round limit 10) side by side, evidence, pull request.

Records map (one line per record or file the new rules say someone writes, keeps or reads: where it lives; who writes; who merges; which later step reads it). "?" marks a line the design record cannot fill, sent to the manager before slice 1.
- Project Choices: docs/project/project-choices.md, main; written by this task; merged by the manager with the owner's approval; read by every agent through AGENTS.md, by Task Way Choice (Default Task Way), every brief (Rigor Level), the friction rule, Evaluation Case Recording and every Step that names the project's backlog. A later change is a change to the Machinery (Repair).
- Decision rights: docs/project/decision-rights.md, main; written by this task; later changed by the Manager under "How the lists change"; branch and merger of such a change: ?
- Tool mechanics: docs/project/claude-code.md and codex.md, main; written by this task; changed as Machinery; read by every role that starts or messages an agent.
- Machinery Friction Inbox: docs/machinery-friction-inbox/ (the Project Choice names it); Friction Reports written by the Team lead on the Milestone's branch, by the Manager on the Batch Branch or main in records-only pull requests, by the Product Analyst in Feedback, as the factory already says; read by Inbox Reading. Pit Stop log: pit-stop-log.md in that folder, first written by the first Pit Stop's Manager.
- Evaluation Cases: docs/evaluation-cases/ (the Project Choice names it); written by the Team lead in Evaluation Case Recording on the Milestone's branch; merged with the Milestone; read by the Evaluation Benchmark pick.
- Project's backlog: backlog/ (Backlog.md CLI); as the factory already says per Step.
- HANDOFF-NOTE.md of a Team lead: root of the Milestone's branch; written and pushed by the outgoing Team lead; never merged, because the successor deletes it in its first commit; read by the successor; Pull Request Opening checks it is gone.
- HANDOFF-NOTE.md of a Manager: branch and merger: ?
- What an outgoing Team lead holds only in its context before Evidence Writing (each Review Round's brief word for word, Referee Round counts, cost lines): where it is written at succession: ?
- What an outgoing Manager holds only in its context (decisions on the owner's behalf not yet in a milestone report, questions waiting on the owner): where it is written: ?
- Shared list for Team leads working at the same time on one set of files: in each Team lead's brief; written by its Manager; inside one Release Batch Milestones run one at a time, so the case arises across batches with two Managers: who settles a shared item: ?
- Records map of a Milestone that writes rules from a design record: in the Milestone's entry in the project's backlog, on the Milestone's branch; written by the Team lead in Research; read by each Engineer's brief and by the Manager in Task Examination.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-12-05, manager, owner's decisions to carry into the Switch: (1) Succession, replacing open PR #16 (closed): when a Manager or Team lead nears its context limit, checked before it starts the next Task or Milestone, it writes its state into the files the factory already keeps, and a fresh session of the same role continues from them; approval one level up (the owner for a Manager, the Manager for a Team lead). (2) Handoff note: the outgoing session also commits a short HANDOFF-NOTE.md on its branch with only what the files do not say (the exact next action, open questions, work in flight); the successor deletes it in its first commit after taking over; Git history keeps it. Write both into roles/manager.md and roles/team-lead.md. (3) Where the project's backlog, Machinery Friction Inbox and Evaluation Cases live become Project Choices. (4) The brief rules added to the Company protocol on 2026-12-05 (round limit 5 or 10, design-record rule, records map, shared list for parallel tasks) and the pre-approvals in decision rights must survive the Switch.

2026-12-06, manager, owner's decision on PR #29: the explanation pages in docs/explain/ (the Delivery Cycle Three-Minute Overview HTML and the Delivery Cycle Explainer HTML) show today's protocol. At the Switch, update them to the factory or mark them out of date, as docs/CONVENTIONS.md's 'Explanation pages' says.

2026-12-06, team lead, assumptions: (a) docs only, so the code checks (lint, typecheck, tests) are run once as a baseline and once at the end, and the checks that can fail on this change are node scripts/sync-agents.mjs --check, node --test tests/sync-agents.test.mjs and a link and anchor check over the changed Markdown; (b) pnpm runs as plain pnpm 12.25.1; (c) the design record and the machinery design draft stay in docs/drafts/, because they hold open items the factory has not written in; (d) Machinery Friction Inbox is docs/machinery-friction-inbox/ and Evaluation Cases is docs/evaluation-cases/ (team lead's pick, names that explain themselves).

2026-12-06, manager's decisions on the records map (each agreed as the team lead recommended, reasons as given):
1. A Manager's HANDOFF-NOTE.md lives at the root of the Batch Branch, in a pull request that holds only the note, which the outgoing Manager merges itself; the successor deletes it the same way. A Manager with no Batch Branch puts it on main in a records-only pull request it merges itself, and its successor deletes it the same way. Reason: a Manager has no branch of its own. A Team lead's note is at the root of the Milestone's branch.
2. At succession a Team lead writes the evidence so far (each Review Round's brief word for word, Referee Round counts, cost lines) into the Milestone's entry in the project's backlog on the Milestone's branch. Reason: no file the factory keeps holds these before Evidence Writing, and the note stays short.
3. What a Manager holds only in its context (decisions on the owner's behalf not yet reported, questions waiting on the owner, which roles are running) goes in its HANDOFF-NOTE.md; no new record. The successor carries unreported decisions into its next milestone report.
4. The shared list for Team leads working at the same time on one set of files goes in Milestone Briefing; a shared item's question goes to the Team lead's own Manager, which settles it with the other batch's Manager (itself where it can reach it, through the owner where it cannot), and each Manager passes the answer to its own Team lead. Reason: inside one batch Milestones run one at a time, so the case arises only across batches.
5. A change to the lists in the project's decision rights under "How the lists change" is an exception written in that file: a lists-only pull request, through the agent docs review, merged by the Manager itself into its Batch Branch when it has one, otherwise into main. Reason: the owner's answer is already the approval.
6. AGENTS.md: a session the owner starts without a role brief is a Manager; with no Release Batch open it helps the owner pick one from the Work Request Pool and then is that batch's Manager; a session started with a role's brief or profile is that role.
7. "How much process a piece of work gets" is not brought over. The need is recorded in the Machinery Idea Draft "Small Change Path" (pull request #49); until it lands, a change outside a batch is a records-only pull request or a Work Request. The manager lists this as a decision on the owner's behalf.
The team lead's own decisions stand: docs/machinery-friction-inbox/ with pit-stop-log.md; docs/evaluation-cases/; two Form Check pass limits (5 and 10); the records map in the Milestone's backlog entry; docs/improvements/ frozen, three open proposals carried over, the handover proposal closed; the drafts kept; task-reviewer renamed reviewer (Opus high); agent-docs-reviewer is the Form Check's Reviewer.

2026-12-06, team lead. The owner's decision on models, as the manager's brief gives it (2026-12-06): the roles that existed keep their models (Team lead Fable medium; Implementer Opus medium; Tester, Polisher, Reviewer Opus high); the roles new with the factory run Opus 5.5 at medium: Product Analyst, Solutions Architect, Release Engineer, Referee, Scout, Edge-case Tester. Task review round 2 pointed out that the old tester's job is now the Edge-case Tester's, so that job moves from high to medium; the manager's answer: keep the profiles as briefed, name the point in the pull request for the owner, who is being asked.
Team lead's decisions in the review fixes: (a) no tester and no polisher engineer was sent, because the change holds no code and both profiles work on code and tests; a link and anchor check by script and the two review loops take their place; (b) the factory's unblocking fix is named beside the lists change as the second change made outside Repair, because the factory already allows it and the project files denied it; (c) a lists-only pull request counts as records-only for the main branch's rules; (d) backlog entries are told apart by labels (work-request, product/idea, machinery/idea, machinery-improvement-order, batch:<name>), written in docs/CONVENTIONS.md, because a draft list shows Work Requests and Idea Drafts together; (e) how the open V1 tasks enter the factory is recorded as open in docs/HANDOFF.md.
Reviews so far. Task review: round 1 REQUEST CHANGES (2 Required, 2 Optional, 4 Nit), all fixed; round 2 REQUEST CHANGES (1 Required: the Edge-case Tester's effort, answered by the manager as above; 1 Optional and 1 Nit fixed; 2 FYI). Agent docs review (limit 10): round 1 FINDINGS (1 Blocking, 5 Material, 5 Minor, 3 Notes; Blocking, Material and Minor fixed, the Notes declined with reasons); round 2 FINDINGS (4 Material, 3 Minor, 1 Note; Material and Minor fixed, the Note left: the row is a dated record).

2026-12-06, manager's decision: the task review may run up to two more rounds (4 and 5), each with a fresh reviewer and a neutral brief; reason: the findings are shrinking and none is a real risk to the owner; if round 5 does not approve, the open findings go back to the manager. The Edge-case Tester's effort stays as briefed until the owner answers.
Reviews: task review round 3 REQUEST CHANGES (1 Required: the backlog-label rule did not reach the Manager; 3 Optional, 3 Nit; all fixed). Agent docs review round 3 FINDINGS (2 Material, 4 Minor, 1 Note; Material fixed, R3-5 declined: the status words are plain and every older profile uses the same form); round 4 FINDINGS (1 Material: AGENTS.md let a second session take an open batch beside its Manager; 2 Minor; 3 Notes; Material and Minor fixed, Notes left).
Team lead's decision: AGENTS.md's Manager line is split by case. With a Batch Branch, a session takes the batch over only on a Handoff Note or the owner's word, and otherwise asks the owner first, because a Release Batch has one Manager at a time. This narrows the manager's wording of decision 6 for the case of an open batch; reported to the manager with the pull request.

Evidence, 2026-12-06, at commit 403251e (before the pull request):
- Checks: node scripts/sync-agents.mjs --check: up to date. node --test tests/sync-agents.test.mjs: 5 pass, 0 fail. npm test at the root: 28 pass, 0 fail. Relative links and heading anchors, checked with a throwaway script: 123 Markdown and HTML files, 617 links, 0 broken. The diff against main touches only .md, .toml and .html files (26 added, 6 deleted, 52 changed), no binary file. Task reviewers also ran shared lint and typecheck (pass) and pnpm test (705 pass) in rounds 1 to 4. Integration tests not run: no database, and no code changed.
- Status line: no factory file carries it (searched jz-software-factory/). docs/company-protocol/ is gone; the remaining mentions are in dated records (drafts, closed improvement files, backlog).
- Task review: round 1 REQUEST CHANGES (2 Required, 2 Optional, 4 Nit); round 2 REQUEST CHANGES (1 Required, 1 Optional, 1 Nit, 2 FYI); round 3 REQUEST CHANGES (1 Required, 3 Optional, 3 Nit, 1 FYI); round 4 APPROVE at cc0bb29 (1 Nit, taken; 2 FYI). The commits after cc0bb29 are fixes from the agent docs review only.
- Agent docs review (limit 10), Blocking+Material / Minor / Notes: round 1 6/5/3; round 2 4/3/1; round 3 2/4/1; round 4 1/2/3; round 5 1/4/1; round 6 2/1/1; round 7 1/1/1; round 8 1/3/1; round 9 APPROVED at ad2f055 (0/3/2); round 10, a short round on the fixes taken after the approval, 1 Material: DRAFT-6 was created with one label "machinery idea". Fixed and checked with the CLI (labels machinery and idea).
- Not reviewed: after round 10, the last allowed, the label command in docs/CONVENTIONS.md and the inbox README was put in quotes, because PowerShell turns an unquoted machinery,idea into one label. Proven by creating a probe draft with the quoted form (two labels) and deleting it.
- Declined in the agent docs review, with reasons: R3-5 (status words without meanings in three profiles: plain words, same form as older profiles); R9-2 and R9-3 (two long bullets: correct text, a restructuring after approval would need a full round); the Notes of rounds 1, 2, 4 and 9.
- Decisions by the team lead in the review rounds: AGENTS.md splits the Manager line by whether a Batch Branch exists, and with one a session takes the batch over only on a Handoff Note or the owner's word (narrows the manager's answer 6; reason: one Manager for each batch). The Manager checks for succession before each Stage of a Pit Stop and before the next Stage or Round outside Delivery; no Team lead is left running across a Manager's succession, so in Repair the Team lead is let go and a fresh one started (reason: a successor session cannot be relied on to reach it). A Manager's note on main names its batch. Planning and Decomposition point at the rule on publishing. Decision rights name the V1 specification beside "an Approved Spec" (reason: how V1 enters the factory is open). No Tester or Polisher engineer was sent: no code; the link check and two review loops stood in.
- Friction: two Friction Reports in docs/machinery-friction-inbox/ (no committed link check; nine review rounds for one large change) and Machinery Idea Draft DRAFT-6.

Owner's decisions, 2026-12-06, through the manager: the owner approved PR #56 for merge ("yes, I do approve the PR"), and on the testers' efforts decided "Just swap the efforts": Edge-case Tester Opus high, Tester (blind) Opus medium. Changed in both profiles, the generated Codex profiles (sync-agents --check up to date, its tests 5 pass) and the table in docs/OWNER-PREFERENCES.md. This swap was not reviewed: the manager decided that a swap of two values the owner chose needs no new round. This replaces the earlier note that the Edge-case Tester runs at medium.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The Switch puts the JZ Software Factory in force: the factory files are finished (publishing rule with the binary-metadata check, succession and Handoff Note, location rows, the 5 December brief rules, status line removed), Media MCP's project files live in docs/project/, the instruction files and twelve profiles point at the factory, and the Company protocol is retired. Task review approved in round 4, agent docs review in round 9 of 10; CI green. The owner read the PR and approved the merge on 2026-12-06, and swapped the testers' efforts (Edge-case Tester Opus high, blind Tester Opus medium). Decisions taken on the owner's behalf: the very-small-change path waits for DRAFT 'Small Change Path'; a session without a role brief asks before taking over an open batch; the manager's own reviewer and 'How much process' were not carried over.
<!-- SECTION:FINAL_SUMMARY:END -->
