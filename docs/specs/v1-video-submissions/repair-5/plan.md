# Repair Planning: the Repair of Pit Stop 5, Release Batch v1-video-submissions

Written by the Team lead of the Repair on 12 December 2026, from [the Repair brief](../repair-5-brief.md). The Manager runs Task Examination on each Repair Milestone's Tasks once that Milestone's Research has cut them.

## The Repair Milestones, in order

| # | Repair Milestone (backlog entry, branch) | Orders | Way | Files it is expected to change |
|---|---|---|---|---|
| 1 | A contract's unrun facts, and where a failure happened (TASK-92, `task-92-contract-facts-and-repair-planning`) | TASK-87, TASK-88 | Machinery: Form Check and Behaviour Check | `jz-software-factory/phases/delivery.md` (Task Contract Writing, Task Contract Examination, Repair Planning, Behaviour Check), and the lines of `jz-software-factory/roles/` and `docs/explain/` that repeat a changed rule |
| 2 | The mutation runner (the next free ID) | TASK-71, TASK-89 | Code: the Milestone Flow from Research to Close, with tests and a Proof Walk | `shared/scripts/mutate.mjs`, and new test files for it |
| 3 | The Editing rule, the skills copy and the Reviewer's shell steps (the next free ID) | TASK-72, TASK-82, TASK-83, TASK-74 | Machinery: Form Check and Behaviour Check | `CLAUDE.md` ("Editing", "Skills"), `.claude/agents/team-lead.md` and `.claude/agents/reviewer.md` with their generated `.codex/agents/` files, `docs/project/codex.md`, `docs/project/claude-code.md` (the row "Run a side of a Behaviour Check"), and each profile or convention line that repeats a changed rule |

Each later Milestone's entry is created in its first commit, on its branch, cut from the Batch Branch once the one before it is merged. TASK-70 is not in this Repair (decision 29), and TASK-90 and TASK-91 are not due.

Why this grouping and order:

- **One subject per Milestone,** so a Form Check Reviewer holds one subject, and a late fix in one does not reopen the others.
- **1 first:** it is the Factory Core's two small changes, and Milestone 2 is Contract First, so its Task Contract Examination already works by TASK-87's rule.
- **2 second:** the code Milestone, the longest. The brief asks for TASK-71 and TASK-89 together.
- **3 last:** TASK-74 changes the Reviewer's mutation steps, which name the runner's options, so it follows the runner. The three orders on `CLAUDE.md` go with it: all four change what a project file tells an agent about its shell and its editing.
- **TASK-74 is a Machinery change,** not calls to the runner. Its steps are the list written to a file, and a leftover copy found and removed; a leftover copy is what the runner could not remove, so the runner cannot be the one to remove it.

## What TASK-71 takes

TASK-71's entry asks for "the gaps in the report's Seen again lines that are still open". The two header traps the brief's table names (a `find` text found twice, a test that reads outside `shared/`) are already in the header of `shared/scripts/mutate.mjs`, since `fc9aa56`. Still open, and what Milestone 2 does with each:

| Gap in the report | In Milestone 2 |
|---|---|
| The runner cannot reach root code: four Milestones wrote throwaway runners for root scripts | Taken: mutations of files outside `shared/`, run against root test files with `node --test` |
| The runner handles no signal: a stopped run leaves its copy, and an integration run a scratch database and roles | Taken: a stopped run restores and removes its copy, and the header says what a stopped integration run can leave on the test server |
| Each mutation reruns both projects whole (TASK-89 too) | Taken: one project only, or named test files |
| Only the first killing project is reported; the header does not say so (TASK-89 too) | Taken: the header line, and the integration-only run shows an integration kill |
| A suite that fails for an unrelated reason counts as a kill | Left out: the runner cannot tell which failure a mutation caused. The kill line already names each failed test, and a run of named test files leaves the unrelated suites out |
| Lint on a copy needs a recipe | Left out: it is no gap of the runner, which runs tests. A recipe for lint on a copy is a convention, and no order asks for it |

Milestone 2's Research cuts the Tasks and may narrow this; the Manager sees them in Task Examination.

## Decisions taken in planning

- **No Milestone is a large change.** The Repair Form Check Pass Limit, 5, holds for Milestones 1 and 3, as the brief says. Milestone 2 has no Form Check.
- **TASK-72 follows decision 28:** a change to the rule, no guard. The rule stays in `CLAUDE.md` "Editing". TASK-82 makes it reach a Codex session by the same line the other seven profiles carry, in the Team lead's profile, and a pointer in `docs/project/codex.md`.
- **TASK-83 changes the Bash form only.** This session has no PowerShell, and the Manager settled, on 12 December 2026, that the conventions hold only commands that were run: the PowerShell line stays as it is. The Bash form is run in a scratch copy of the repository, as the brief asks. A new Friction Report says that the PowerShell form still merges into the copy and waits for a session on the owner's Windows machine, with TASK-70 and TASK-91. TASK-83 is marked done for what it changed.
- **TASK-71's scope is the Manager's too,** accepted on 12 December 2026 as [What TASK-71 takes](#what-task-71-takes) gives it: Milestone 2 keeps to those items.
- **The cloud environment's setup script is not changed.** It also refreshes `.claude/skills/`, and it is a setting of the environment, not a file. On a fresh machine the copy is empty, so the merging form does no harm there, and the owner is away to approve a change. The Manager agreed.
- **The old-side runs of Milestone 1 go early,** once its branch is cut. Neither of its orders changes `CLAUDE.md`, `AGENTS.md` or a skill. Milestone 3's orders do, and none of them has a run.

## How each order is proven

For each Machinery order, where its failure happened decides the proof, as the brief asks: in an agent asked the question directly, or deep in a long Assignment with a Task on its mind.

| Order | Where the failure happened | Proof | Reason |
|---|---|---|---|
| TASK-88 | Asked directly: a Team lead in Repair Planning, whose whole Step is to decide how each order is proven | [Scenario](scenarios/TASK-88.md), three runs a side | One Team lead's run deciding how two orders are proven, one of each kind |
| TASK-87 | Deep in a long Assignment: a Team lead in Build of a Milestone, examining one of six Task Contracts | [Scenario](scenarios/TASK-87.md), one old-side run as a probe; three runs a side only if the probe is ruled wrong; otherwise Proven by Observation | The Step is short and its inputs, the draft and the writer's report, can be staged, so one probe is worth its cost. Milestone 2 of this Repair, and Milestone 3 of the batch, show it |
| TASK-72 | Deep in a long Assignment, in every case of its report | Proven by Observation; the rule's text by reading | The report's own case is a rule known and broken under the pull of a quick fix in a shell call already open, which no small scenario stages. The reach of the rule, a throwaway copy, was a Tester's question in the middle of a Task. Decision 28 already says the order is watched |
| TASK-82 | Not seen yet: a Codex session never loads `CLAUDE.md` | Proven by Observation; the profile line, its generated Codex copy and the pointer by reading | A run here is a Claude Code agent, which loads `CLAUDE.md` whatever side it reads, so it cannot show what a Codex session sees |
| TASK-83 | Not seen yet: the failure is what a command leaves on disk, not what an agent does | Proven by Observation; the Bash form run in a scratch copy of the repository, showing that a removed skill file goes and nothing else does | An agent runs the copy step as written, so the proof is the command's result. The PowerShell form is not changed |
| TASK-74 | Not seen yet; it would happen deep in a Review, when a cloud Reviewer translates the steps | Proven by Observation; each Bash command run once in this session on a leftover copy made for it | An agent asked directly for the Bash form of two commands finds it. The risk is a wrong removal late in a long Review, which a small scenario does not stage |
| TASK-71, TASK-89 | Code | Milestone 2's tests and Proof Walk | A fix that is code is delivered as code |

## Costs to expect

One Behaviour Check of three runs and three judges a side, and one probe with its judge: 14 short agents at most, at medium effort, unless the probe goes red. One to five Form Check passes for each of Milestones 1 and 3. Milestone 2 runs the whole Milestone Flow: its Engineers, a Referee for each Task, an Edge-case Tester, a Polisher and at least one Reviewer.
