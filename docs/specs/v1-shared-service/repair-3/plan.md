# Repair Planning: the Repair of the third Pit Stop, Release Batch v1-shared-service

Written by the Team lead of the Repair on 11 December 2026, from [the Repair brief](../repair-3-brief.md). The Manager runs Task Examination on each Repair Milestone's Tasks once that Milestone's Research has cut them.

## The Repair Milestones, in order

| # | Repair Milestone (backlog entry, branch) | Orders | Files it is expected to change |
|---|---|---|---|
| 1 | How a cloud session runs its tools and commits (TASK-61, `task-61-cloud-session-tools`) | TASK-56, TASK-60, TASK-57 | `docs/project/claude-code.md` ("The cloud environment"), `docs/CONVENTIONS.md` ("Local setup checks"), `README.md` (the integration tests' database line), the team-lead role or profile for the command forms a brief gives; the environment's setup script, by `update_environment` |
| 2 | How the Repair's checks are run (TASK-62) | TASK-58, TASK-59 | `docs/project/claude-code.md` ("Make a side of a Behaviour Check"), `jz-software-factory/phases/delivery.md` (Form Check) |
| 3 | A checked mechanical move (TASK-63) | TASK-49 | `CLAUDE.md` ("Editing") or `docs/CONVENTIONS.md`, and the line the Engineer and other profiles repeat, in `.claude/agents/` and `.codex/agents/` |

TASK-61 to TASK-63 are the next free IDs today; each is created in its Milestone's first commit.

Why this grouping and order:

- **One subject per Milestone,** so a Form Check Reviewer holds one subject, and a late fix in one does not reopen the others (the second Repair's lesson).
- **1 first:** TASK-56 is rated Impact Critical, and its setup script and TASK-60's identity go to the owner in one `update_environment` proposal. TASK-57 is the same subject: what a cloud session runs.
- **2 second:** both orders change how a Repair's checks run, and Milestone 3's Behaviour Check runs under them.
- **3 last:** it changes `CLAUDE.md`, which every Agent-tool run in this session loads from this checkout. Its old-side runs go right after its branch is cut, before the change is committed, as `docs/project/claude-code.md` ("Run a side") says.

## Decisions taken in planning

- **No Milestone is a large change.** Each changes existing Machinery files. The Repair Form Check Pass Limit, 5, holds for each.
- **TASK-57 changes `README.md` only,** with a `docker run` of `postgres:18`, as the report found working. `shared/compose.yaml` is not touched, so the Compose smoke test need not run again.
- **TASK-56's setup script lines were run here first:** under Node 26, `npm install --global pnpm@12.25.1`, then links of `pnpm` and `pnpx` into `/root/.local/bin`. After them, `pnpm --version` prints 12.25.1 in a plain Bash call, and `pnpm install --frozen-lockfile` in `shared/` runs. Before them it printed 10.28.0, Node 22's pnpm.
- **TASK-60's identity is the owner's choice,** given in the brief. This Repair commits as `Claude <noreply@anthropic.com>` from its first commit.
- **The 2026-12-10 report on an Implementer's Python edit is not an order.** It informs TASK-49: a sanctioned, checked way of moving text takes away one reason to reach for a script.

## How each order is proven

Each scenario is in [scenarios/](scenarios/), one file per order. A run never reads this folder: each side is a plain copy of its commit, made as `docs/project/claude-code.md` ("Make a side") says, with the records removed. Each brief asks the run to write, not to run.

| Order | Proof | Reason |
|---|---|---|
| TASK-56 | Proven by Observation; the mechanics and conventions lines by reading | pnpm on the `PATH` comes from the setup script, which runs only when a new session's machine is built; no run in this session can start one. The next new session shows it with `pnpm --version` in a plain Bash call. The other half, briefs that give the exact command forms, failed deep in a long Milestone, in Review Fixes Round 2: that needs a whole Milestone to show |
| TASK-60 | Proven by Observation; the mechanics line by reading | The identity is set by the setup script, in a new session's checkout. The next new session shows it with `git config user.email` before its first commit, and the stop hook asks for no amend |
| TASK-57 | [Scenario](scenarios/TASK-57.md) | One run in a cloud session with no `shared/.env`, writing how it starts the database and runs the integration tests |
| TASK-58 | [Scenario](scenarios/TASK-58.md) | One Team lead's run writing how it makes the two sides for an order whose behaviour turns on a skill a profile names |
| TASK-59 | [Scenario](scenarios/TASK-59.md) | One Team lead's run deciding what to do with a Form Check finding that asks for a new rule |
| TASK-49 | [Scenario](scenarios/TASK-49.md) | One Polisher's run planning the split of a 6,500-line test file |

## Costs to expect

Four Behaviour Checks, each three runs and three judges a side: 48 short agents, one at a time, judges at medium effort. One to five Form Check passes for each of the three Milestones, each with an Implementer fix between passes.
