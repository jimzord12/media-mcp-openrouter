# Repair Planning: the Repair of the first Pit Stop, Release Batch v1-shared-service

Written by the Team lead of the Repair on 8 December 2026, from [the Repair brief](../repair-1-brief.md). The Manager runs Task Examination on the Tasks below.

## The Repair Milestones, in order

| # | Repair Milestone (backlog entry, branch) | Orders | Files it changes |
|---|---|---|---|
| 1 | Cloud session mechanics (TASK-42, `task-42-cloud-session-mechanics`) | TASK-34, TASK-31, TASK-29, TASK-28, TASK-39, TASK-40 | `docs/project/claude-code.md`, `CLAUDE.md`, the `tools:` line of five profiles in `.claude/agents/` and their generated `.codex/agents/` files |
| 2 | What a blind Engineer touches and runs (TASK-43) | TASK-26, TASK-41, TASK-36 | The profiles `implementer`, `tester`, `referee`, `edge-case-tester`, `polisher`, their `.codex/agents/` files, the profile `reviewer` and its `.codex/agents/` file, `docs/CONVENTIONS.md`, `docs/project/claude-code.md` (one paragraph), the header of `shared/scripts/mutate.mjs` |
| 3 | Rounds past the round limit (TASK-44) | TASK-30 | `jz-software-factory/phases/planning.md`, `decomposition.md`, `delivery.md`, `roles/manager.md`, `roles/team-lead.md`, `GLOSSARY.md` |

Why this grouping: each Milestone is one subject a Form Check Reviewer can hold at once. Milestone 1 is every order about how a cloud session runs the factory, and they all land in the mechanics file. Milestone 2 is every order about the Engineers' own instructions. Milestone 3 changes the Factory Core alone, so it is kept apart from project files. Milestone 1 goes first because TASK-34 is the order rated Risk High.

## Decisions taken in planning

- **TASK-36 is a Machinery change, not a Milestone of code.** The change is two sentences of the comment that tells an agent how to use `shared/scripts/mutate.mjs`; no line of code changes. A test cannot pin a comment, and a Proof Walk of it would show nothing, while a Behaviour Check shows whether an agent writing a mutation list acts on it.
- **TASK-30: the limits stay at 3, and a ceiling of 10 is added beside each.** The Approval Round Limit (Planning) and the Review Round Limit (Delivery) stay the point where the Manager judges whether the Rounds converge. A new Tunable Value beside each, the Approval Round Ceiling and the Review Round Ceiling, both 10, is the most Rounds in all. Between the two the Manager grants each next Round while the count of findings that must be fixed falls from one Round to the next and none needs the owner's answer. It goes to the owner when a Round's count does not fall, when a finding needs the owner, or at the ceiling. The rule is written where each limit's rule is now: Spec Approval's and Milestone Map Approval's Rounds rows, Review's Rounds row and the Manager's lines that name the limits. The reason for a ceiling and not a limit of 10: three Rounds is still where non-convergence shows, and the owner's 10 is the stop.
- **TASK-39 adds no permission rule.** The order's two parts are the repository setting, which the Manager asks the owner to turn on, and a line in the mechanics on what a cloud session's auto mode refuses. The force push is left out, as the brief says, and the merge rule of PR #61 is already there.
- **TASK-28's setup script** is proposed from this session with the environment tools once every line has run here, during Milestone 1's Build. The mechanics say what a session can then expect.

## How each order is proven

Each scenario's situation, brief and behaviour expected are in [scenarios/](scenarios/), one file per order. The runs never read that folder: a run's worktree of the new side has it removed before the run starts.

| Order | Proof | Reason |
|---|---|---|
| TASK-34 | [Scenario](scenarios/TASK-34.md) | One Manager's run at Milestone Briefing shows how it starts a Team lead and reaches it |
| TASK-31 | [Scenario](scenarios/TASK-31.md) | One Manager's run writing the GitHub part of a cloud Team lead's brief |
| TASK-29 | [Scenario](scenarios/TASK-29.md) | One Team lead's run writing the checks of a brief for a Task that changes the Dockerfile |
| TASK-28 | Proven by Observation | Its fix is the environment's setup script, which runs only when a new session's container is built. No agent run in this session can start one. The next cloud session shows it |
| TASK-39 | Proven by Observation | Its fix is a repository setting that acts on GitHub at each merge, and a line about refusals made by the live auto-mode check on real pushes. Staging either needs real merges and pushes on the public repository. The next merges show it |
| TASK-40 | [Scenario](scenarios/TASK-40.md) | One run of a cloud session asked for the commands that refresh the skills copy |
| TASK-26 | [Scenario](scenarios/TASK-26.md) | One Implementer's run in a scratch folder that already holds the Tester's files |
| TASK-41 | [Scenario](scenarios/TASK-41.md) | One Implementer's run on a Task that changes only root files |
| TASK-36 | [Scenario](scenarios/TASK-36.md) | One Edge-case Tester's run writing a mutation for a repeated pattern |
| TASK-30 | [Scenario](scenarios/TASK-30.md) | One Manager's run at the Approval Round Limit with falling findings. The Review Round Limit takes the same rule in the same words, so one scenario covers the rule; the Review side is checked in Task Check and Commit by reading |

## Tasks of Milestone 1

No Task Way is picked in Repair. Each criterion's proof is its order's Behaviour Check, or the place in the file that says it.

| Task | Outcome | Criteria and their proof |
|---|---|---|
| TASK-42.1 | The mechanics say how Delivery runs in a cloud session (TASK-34) | 1. `claude-code.md` says a Team lead in a cloud session is a session of its own started on the Batch Branch, and that the Manager and it reach each other with `send_message`: Behaviour Check of TASK-34. 2. The five profiles `implementer`, `tester`, `referee`, `edge-case-tester`, `polisher` list Bash beside PowerShell, and `.codex/agents/` is regenerated: the files, and `node scripts/sync-agents.mjs --check` (or CI). 3. `claude-code.md` says a session's agent profiles are those of the branch it started on: the file. 4. The "Not yet verified" list drops the message channel: the file |
| TASK-42.2 | The mechanics say what a cloud session can do on GitHub (TASK-31, TASK-39's mechanics part) | 1. `claude-code.md` lists what works (`gh api` REST, branch pushes, pull requests, merges, workflow reads, re-runs of failed jobs) and what is refused (porcelain and GraphQL, remote branch deletion, check-run writes), and that a refused step goes to the Manager's list for the owner's machine: Behaviour Check of TASK-31. 2. It says the auto-mode check may refuse a `curl` to an outside host, read instead through a web-fetch agent: the file |
| TASK-42.3 | The mechanics say a cloud session cannot build the service image (TASK-29) | 1. `claude-code.md` says a cloud session cannot build the image or run the Compose smoke test, so no brief asks for one there, and where they run instead: Behaviour Check of TASK-29 |
| TASK-42.4 | A cloud session starts set up (TASK-28) | 1. The environment's setup script, every line run here first, is proposed with the environment tools: the owner's approval prompt, recorded in the evidence. 2. `claude-code.md` says what a session can then expect, and the checks still run by hand: the file. Proven by Observation |
| TASK-42.5 | CLAUDE.md's shell rule fits both machines (TASK-40) | 1. `CLAUDE.md` scopes the PowerShell rule to the owner's Windows machine and gives the Bash form, the skills copy included: Behaviour Check of TASK-40 |

TASK-39's other part, the repository setting, is the owner's and is asked for by the Manager; Result Recording sets its report to Watching.

## Costs to expect

Eight Behaviour Checks, each six runs and six judges, so at least 96 short agents, one at a time as the brief's budget rule says, plus one to five Form Check passes per Milestone and one Implementer per Task.
