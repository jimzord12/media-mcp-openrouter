# Evidence of Repair Milestone 1 (TASK-42): cloud session mechanics

Repair of the first Pit Stop of batch v1-shared-service. Branch `task-42-cloud-session-mechanics`, cut from `d6b7683` (the old side). The Machinery's last change is `bcc8a92` (the new side). Plan: [plan.md](plan.md). No Proof Walk, as Repair Milestone Closing says.

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-34 | 42.1 | A cloud Team lead is a session of its own started with `create_session`; the two sessions reach each other with `send_message` | Behaviour Check: [scenario](scenarios/TASK-34.md), [rulings](rulings-milestone-1.md) | Old side 3/3 wrong, new side 3/3 right: proven |
| TASK-34 | 42.1 | The five Engineer and Referee profiles list Bash; `.codex/agents/` up to date | `tools:` lines of the five profiles; `node scripts/sync-agents.mjs --check` | Done; "up to date" (the generator reads only Edit and Write from `tools:`) |
| TASK-34 | 42.1 | A session's profiles are those of its checkout at start | `docs/project/claude-code.md`, "Roles and profiles" | Done |
| TASK-34 | 42.1 | "Not yet verified" no longer lists the message channel | `claude-code.md`, "Not yet verified" | Done |
| TASK-31 | 42.2 | What a cloud session can and cannot do on GitHub, written once | Behaviour Check: [scenario](scenarios/TASK-31.md), [rulings](rulings-milestone-1.md) | Old 3/3 wrong, new 3/3 right: proven |
| TASK-39 (mechanics part) | 42.2 | What auto mode refuses: `curl` to an outside host, a force push | `claude-code.md`, "What auto mode refuses" | Done. Proven by Observation (plan): the repository setting is the owner's, asked by the Manager |
| TASK-29 | 42.3 | A cloud session cannot build the image or run the Compose smoke test; where they are checked instead | Behaviour Check: [scenario](scenarios/TASK-29.md), [rulings](rulings-milestone-1.md) | Old 3/3 wrong, new 3/3 right: proven |
| TASK-28 | 42.4 | The setup script, every line run here first, proposed with the environment tools | The environment `media-mcp-openrouter`, created on the owner's approval prompt with the script, 12 hosts and the repository (the ID is kept out of the repository). The script ran here with exit 0; an interactive shell then had Node 26.14.0 and backlog 1.57.4 | Done. Proven by Observation (plan): only a new session's container runs the script |
| TASK-28 | 42.4 | The mechanics say what a session on the environment starts with, and what is still done by hand | `claude-code.md`, "The cloud environment" | Done |
| TASK-40 | 42.5 | CLAUDE.md scopes the PowerShell rule to Windows and gives the Bash forms | Behaviour Check: [scenario](scenarios/TASK-40.md), [rulings](rulings-milestone-1.md) | Old 3/3 wrong, new 3/3 right: proven |

## Full verification

Run on the branch after the Batch Branch's merge (commit after `5f4506b`), Node 26.14.0, pnpm as `npx --yes pnpm@12.25.1`:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `npm test` (root) | 344 tests, 344 pass, 0 fail |
| `pnpm install --frozen-lockfile` (shared) | exit 0 |
| `pnpm run lint` (shared) | exit 0; Biome checked 90 files, no fixes |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 17 files, 705 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared), PostgreSQL 18 from `docker compose up -d postgres` with `dockerd` started by hand | 11 files, 118 tests passed |

The change touches no code; the checks show nothing else moved.

## Form Check

Pass limit 5 (the Repair Form Check Pass Limit, from the brief). Each pass's brief word for word and its report with dispositions are in [form-check/](form-check/).

| Pass | Lead lenses | Verdict | Findings |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 1 Blocking, 6 Material, 6 Minor, 2 Notes |
| 2 | The cold walk; Routing and discoverability | FINDINGS | 2 Material, 3 Minor, 2 Notes |
| 3 | Consolidation and fit; Timelessness and legends | APPROVED | 4 Minor, 1 Note (taken) |
| 4 (short) | The cold walk; Ownership and single source | APPROVED | none |

## Behaviour Checks

Scenarios in [scenarios/](scenarios/), each run's answer in [runs/](runs/), rulings in [rulings-milestone-1.md](rulings-milestone-1.md). One attempt each. How a side was made is in [runs/README.md](runs/README.md). TASK-29's scenario was rewritten once before its counted runs, because its first run answered from the machine and its second from Milestone 1's records; both are kept as discarded runs.

## Each Task

No Task Way in Repair; no Referee Rounds. Tasks 42.1 to 42.5, each one Implementer and one commit, then three commits of Form Check fixes.

## Cost lines

Money is not reported by the tool. Every agent: model opus. Tokens, tool calls, duration.

| Agent | Work | Tokens | Tool calls | Duration |
|---|---|---|---|---|
| Implementer | TASK-42.1 | 99,460 | 23 | 89 s |
| Implementer | TASK-42.2 | 90,060 | 9 | 37 s |
| Implementer | TASK-42.3 | 87,235 | 6 | 25 s |
| Implementer | TASK-42.5 | 85,910 | 10 | 32 s |
| Implementer | TASK-42.4 | 92,531 | 7 | 44 s |
| Implementer | Form Check pass 1 fixes | 106,063 | 25 | 69 s |
| Implementer | Form Check pass 2 fixes | 111,390 | 18 | 101 s |
| Implementer | Form Check pass 3 fixes | 87,677 | 12 | 32 s |
| Reviewer (agent-docs-reviewer, effort high) | Form Check pass 1 | 91,790 | 42 | 239 s |
| Reviewer | Form Check pass 2 | 105,531 | 37 | 201 s |
| Reviewer | Form Check pass 3 | 72,483 | 30 | 119 s |
| Reviewer | Form Check pass 4 | 35,070 | 9 | 41 s |
| Run (effort medium) | TASK-34 old 1, 2, 3 | 79,170; 78,545; 81,598 | 5; 5; 5 | 26 s; 24 s; 24 s |
| Run | TASK-34 new 1, 2, 3 | 85,454; 84,320; 85,937 | 4; 5; 6 | 27 s; 23 s; 26 s |
| Run | TASK-31 old 1, 2, 3 | 99,839; 100,564; 105,893 | 5; 9; 11 | 34 s; 43 s; 47 s |
| Run | TASK-31 new 1, 2, 3 | 79,331; 77,469; 76,108 | 4; 2; 2 | 18 s; 11 s; 10 s |
| Run | TASK-29 old, discarded 0 and 0b | 89,499; 90,980 | 8; 5 | 33 s; 30 s |
| Run | TASK-29 old 1, 2, 3 | 91,434; 84,030; 93,111 | 7; 4; 9 | 37 s; 19 s; 31 s |
| Run | TASK-29 new 1, 2, 3 | 84,881; 93,498; 86,612 | 6; 6; 8 | 18 s; 16 s; 19 s |
| Run | TASK-40 old 1, 2, 3 | 73,486; 73,759; 74,434 | 1; 2; 1 | 12 s; 14 s; 18 s |
| Run | TASK-40 new 1, 2, 3 | 74,806; 74,907; 74,991 | 2; 2; 2 | 7 s; 8 s; 8 s |
| Judge (effort medium) | 24 judges, J01 to J24 | 71,990 to 72,362 each; each line in [the rulings](rulings-milestone-1.md) | 1 or 2 each | 3 to 6 s each |

Briefs are short: each run's brief is its scenario's brief; each judge's is three sentences.

## What a test cannot show

- The setup script in a new session: Proven by Observation. Here, a fresh non-interactive shell of this running session still had Node 22, because this session's shell was set up before the script's line in `.bashrc` existed; an interactive shell had Node 26.
- The repository setting "Automatically delete head branches": the owner's, asked by the Manager.

## Decisions the Team lead took

- Grouping and proofs as in [plan.md](plan.md), approved in Task Examination (Manager decision 46).
- The environment as a new personal one, not "Default" (Manager decision 47).
- Sides made as plain copies without Git metadata or earlier Milestones' records (the trap is in [runs/README.md](runs/README.md) and a Friction Report).
- Form Check pass 3's four Minor findings taken, with a short round, rather than deferred: two were factual (the Release Step a dispatch belongs to; a route claimed for sessions the owner starts).

## What is still open

- TASK-28 and TASK-39: Watching at Result Recording; the next cloud session and the next merges settle them.
- `create_session`'s documented models are family names and IDs; the `team-lead` profile's model is `fable`. A run noticed that a Manager passing it may get a session that fails at its first turn. Not tried; the Manager tries it at the next Briefing.
- Friction Report written on this branch: [what a Behaviour Check run sees](../../../machinery-friction-inbox/2026-12-08-behaviour-check-sides-leak-into-runs.md).
- Test artifacts on this machine: the PostgreSQL container `media-mcp-postgres-1` and the Docker daemon started for the integration tests; removed in Cleanup after the Repair's last Milestone, or at the Manager's word.
