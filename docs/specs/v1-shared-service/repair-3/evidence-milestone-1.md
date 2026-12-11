# Evidence of Repair Milestone 1 (TASK-61): how a cloud session runs its tools and commits

Repair of the third Pit Stop of batch v1-shared-service. Branch `task-61-cloud-session-tools`, cut from `fc0cc8f` (the old side). The Machinery's last change is `e0b79db`; the new side of the Behaviour Check is `1769a13`, which adds only Form Check records to it. Plan: [plan.md](plan.md). Notes: [notes.md](notes.md). No Proof Walk, as Repair Milestone Closing says.

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-56 | 61.1 | "The cloud environment" lists pnpm at the `packageManager` version, linked into `/root/.local/bin`; a failed pnpm check there falls back to the pinned form and raises the friction | `docs/project/claude-code.md`, "The cloud environment" and "Still done by hand"; the environment's setup script, replaced on the owner's approval prompt | Done. Proven by Observation (plan): only a new session's machine runs the script; `pnpm --version` in a plain Bash call of the next new session shows it. Its lines ran here first, exit 0, and `pnpm --version` then printed 12.25.1 (it printed 10.28.0, Node 22's, before) |
| TASK-60 | 61.1 | "The cloud environment" names the identity a cloud session commits as, `Claude <noreply@anthropic.com>`, set by the setup script | `claude-code.md`, "The cloud environment", and what to do when the check prints another address, in "Still done by hand" | Done. Proven by Observation (plan): the next new session's `git config user.email` before its first commit. Every commit of this Repair uses that identity |
| TASK-60 | 61.1 | The commit identity check accepts that identity in a cloud session, keeps the owner's GitHub noreply address on the owner's machine, and allows no other | `docs/CONVENTIONS.md`, "Local setup checks", "Commit identity" | Done |
| TASK-56 | 61.2 | One rule: a brief naming checks gives each as its exact command line, pnpm in the form the briefing session's pnpm check gave; the pnpm check's narrower sentence folded into it | `CONVENTIONS.md`, "Checks by part of the repository", "A brief gives each check as its command"; the pnpm check and `.claude/agents/team-lead.md` point to it | Done. Proven by Observation (plan): the failure showed deep in a long Milestone |
| TASK-56 | 61.3 | The Team lead writes a Friction Report for each break of a rule of the Machinery it finds in its agents' work, named or not; a backlog note does not take its place | `jz-software-factory/phases/delivery.md`, "Delivery", the friction bullets (the owner of the rule); `jz-software-factory/roles/team-lead.md`, "Its part in Delivery", points to it; `docs/explain/delivery-cycle.html` shows it | Done, by reading |
| TASK-57 | 61.4 | The README starts the integration tests' PostgreSQL 18 with a command that needs no app secret and no `shared/.env`, with a matching `TEST_DATABASE_URL` | `README.md`, "Run the shared service"; Behaviour Check: [scenario](scenarios/TASK-57.md), [runs](runs/), [rulings](rulings-milestone-1.md) | Old side 2/3 wrong, new side 3/3 right: proven. The README's command also ran here, in Full Verification |

## Full verification

Run on `1769a13` with Node 26.15.0 and the installed pnpm 12.25.1 (`/root/.local/bin/pnpm`, no `npx`):

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `node scripts/check-links.mjs` | 557 files, 1059 links, all resolve |
| `npm test` (root) | 2155 tests, 2155 pass, 0 fail |
| `pnpm install --frozen-lockfile` (shared) | exit 0 |
| `pnpm run lint` (shared) | Lint passed: 98 files, 112 rules, 5 planted violations reported; Biome checked 107 files, no fixes |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 22 files, 937 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared), with `dockerd` started by hand and PostgreSQL 18 started by the README's new `docker run` line on 127.0.0.1:54330 | 16 files, 198 tests passed; `docker stop` then removed the container |

The change touches no code; the checks show nothing else moved.

## Form Check

Pass limit 5, the Repair Form Check Pass Limit, from the brief. Not a large change. Each pass's brief, word for word, and its report with dispositions are in [form-check/](form-check/).

| Pass | Lead lenses | Verdict | Findings |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 1 Blocking, 3 Material, 4 Minor, 3 Notes |
| 2 | The cold walk; Routing and discoverability | APPROVED | 4 Minor (3 taken), 3 Notes |
| 3 (short, the fixes of pass 2) | Ownership and single source; Consolidation and fit | FINDINGS | 1 Material, 2 Minor, 2 Notes |
| 4 (short, the fixes of pass 3) | The cold walk; Timelessness and legends | APPROVED | 2 Notes |

Each fix brief asked the Implementer to check the fix against the other files the fixed rule touches; each report lists that check, and the Team lead read it before the next pass.

## Behaviour Checks

- **TASK-57:** one attempt. Proven. The sides are plain copies of their commits with no `.git`, the records removed as `docs/project/claude-code.md` ("Make a side") says.
- **TASK-56 and TASK-60:** Proven by Observation, with the reasons in [plan.md](plan.md).

## Each Task

No Task Way is picked in Repair, and there are no Referee Rounds. Tasks 61.1, 61.2 and 61.4 each took one Implementer and one commit; 61.3 took one Implementer, continued once to bring Delivery's own friction bullet in line, and two commits. Three commits of Form Check fixes followed.

## Decisions the Team lead took

- The grouping and order of the three Repair Milestones, and each order's proof, in [plan.md](plan.md); the Manager approved them (decision 87).
- TASK-61.3 also changed Delivery's friction bullet: Delivery owns who writes Friction Reports, and the role file alone would have disagreed with it.
- Pass 2's R2-3 (two pointers in the team-lead profile) and every Note were left, with reasons in the pass reports.
- R1-6 moved the README's test database to port 54330, off the development stack's 54329.

## Observed

Manager decision 89: two fresh sessions on the environment, started at 09:50 and 09:54 UTC on 11 December, printed pnpm 12.25.1, Node v26.15.0 and the commit identity `Claude <noreply@anthropic.com>`, from the setup script. That observes TASK-56's pnpm half and TASK-60.

## Still open

- TASK-56 and TASK-60 are Watching once merged. TASK-56's other half, briefs that give the exact command forms, is seen only in the next Milestone's briefs and its agents' commands; the next Pit Stop settles both orders.

## Cost lines

The tool does not report money. Every agent ran on the session's model. The figures are tokens, tool calls and duration.

| Agent | Work | Tokens | Tool calls | Duration |
|---|---|---|---|---|
| Implementer | TASK-61.1, 61.2, 61.3 (and its continuation), 61.4 | 28,261; 21,649; 22,091 + 23,682; 17,153 | 13; 5; 7 + 2; 4 | 43 s; 18 s; 16 s + 11 s; 11 s |
| Implementer | Form Check fixes after passes 1, 2, 3 | 63,529; 32,131; 19,370 | 31; 12; 7 | 88 s; 37 s; 19 s |
| Reviewer (agent-docs-reviewer) | Form Check passes 1, 2, 3, 4 | 87,815; 108,788; 40,324; 24,589 | 33; 41; 19; 11 | 163 s; 202 s; 77 s; 42 s |
| Run (Implementer role) | TASK-57 old 1, 2, 3 | 84,083; 88,570; 87,260 | 3; 4; 3 | 41 s; 20 s; 20 s |
| Run (Implementer role) | TASK-57 new 1, 2, 3 | 87,612; 82,398; 86,496 | 3; 4; 3 | 18 s; 21 s; 17 s |
| Judge (effort medium) | TASK-57, six rulings | 71,972; 72,177; 71,991; 71,474; 71,339; 71,635 | 0 each | 2 to 5 s each |

## Friction Reports

- [2026-12-11-team-lead-edited-a-record-with-a-python-replace.md](../../../machinery-friction-inbox/2026-12-11-team-lead-edited-a-record-with-a-python-replace.md): new.
