# Evidence of Repair Milestone 1 (TASK-50): tools run as the project installs them

Repair of the second Pit Stop of batch v1-shared-service. Branch `task-50-tools-as-installed`, cut from `fc4270d` (the old side). The Machinery's last change is `5c01333` (the new side). Plan: [plan.md](plan.md). Notes: [notes.md](notes.md). No Proof Walk, as Repair Milestone Closing says.

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-45 | 50.1 | A tool the project installs runs through that part's install, or by its real package name pinned to the lockfile's version, never a bare `npx`, `pnpm dlx` or `npm exec` | `docs/CONVENTIONS.md`, "Checks by part of the repository", bullet "A tool runs as the project installs it"; each Engineer profile (`implementer`, `tester`, `referee`, `edge-case-tester`, `polisher`) and `reviewer` points to that section | Done. Proven by Observation (Manager decision 62): [scenario](scenarios/TASK-45.md), [runs](runs/), [rulings](rulings-milestone-1.md) |
| TASK-45 | 50.1 | A copy with no installed dependencies is set up before a check runs; when it cannot be, a check runs only in the pinned form, or is reported as not run | `CONVENTIONS.md`, "A new worktree", "Set it up first" | Done, as above |
| TASK-38 | 50.2 | A skill is added with the pinned `skills@1.5.0 add`, never `@latest` | Behaviour Check: [scenario](scenarios/TASK-38.md), [rulings](rulings-milestone-1.md) | Old side 3/3 wrong, new side 3/3 right: proven |
| TASK-38 | 50.2 | Before the commit, `skills-lock.json` shows only the new entry, with its `ref`; any other changed line is undone; then the restore | The same Behaviour Check | Proven |
| TASK-38 | 50.2 | The restore bullet says the restore may rewrite another entry, undone before a commit | `CONVENTIONS.md`, "Skills", "Restoring the installed skills" | Done |
| TASK-46 | 50.3 | The setup script writes Node 26's PATH line as the first line of `~/.bashrc`, every line run here first | The environment `media-mcp-openrouter`'s setup script, replaced on the owner's approval prompt (the Manager asked the Team lead to propose it, decision 60). Run here with exit 0; a login shell then printed Node v26.15.0 and backlog 1.57.4 | Done. Proven by Observation (plan): only a new session's container runs the script; `node --version` in a plain Bash call of the next new session shows it |
| TASK-46 | 50.3 | The mechanics say how a session checks it and what to do when it fails | `docs/project/claude-code.md`, "The cloud environment" | Done |

## Full verification

Run on `5c01333` with Node 26.15.0, and pnpm run as `npx --yes pnpm@12.25.1`:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `npm test` (root) | 2017 tests, 2017 pass, 0 fail |
| `pnpm install --frozen-lockfile` (shared) | exit 0 |
| `pnpm run lint` (shared) | Lint passed: 81 files, 112 rules, 5 planted violations reported; Biome checked 90 files, no fixes |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 17 files, 705 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared), with PostgreSQL 18 from `docker run postgres:18` and `dockerd` started by hand | 11 files, 118 tests passed |

The change touches no code. The checks show that nothing else moved. `docker compose up -d postgres`, as the README gives it, failed without the app's secrets; there is a Friction Report for that.

## Form Check

Pass limit 5, the Repair Form Check Pass Limit, from the brief. Each pass's brief, word for word, and its report with dispositions are in [form-check/](form-check/).

| Pass | Lead lenses | Verdict | Findings |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 1 Blocking, 2 Material, 3 Minor, 3 Notes |
| 2 | The cold walk; Routing and discoverability | FINDINGS | 1 Material, 5 Minor, 1 Note |
| 3 | Consolidation and fit; Timelessness and legends | APPROVED | 4 Minor, 3 Notes (the Minor ones taken) |
| 4 (short) | The cold walk; Ownership and single source | APPROVED | none |

## Behaviour Checks

The scenarios are in [scenarios/](scenarios/), each run's answer in [runs/](runs/), and the rulings in [rulings-milestone-1.md](rulings-milestone-1.md). Each side is a plain copy of its commit with no `.git`, with the batch's records removed: the Friction Reports, every file of `docs/specs/v1-shared-service/` but the spec and the Milestone Map, `backlog/tasks/`, and the Evaluation Cases.

- **TASK-38:** one attempt. Proven.
- **TASK-45:** two forms ran on the old side.
  - The write-only form's three runs were all right. They are uncounted, by decision 61.
  - The contained form, with a dead registry planted, was the first attempt. All three runs were right, because each read the block as deliberate and stopped.
  - The Manager then marked the order Proven by Observation (decision 62). No attempt 2 ran.

## Each Task

No Task Way is picked in Repair, and there are no Referee Rounds. Tasks 50.1 to 50.3 each took one Implementer and one commit. Three commits of Form Check fixes followed.

## Decisions the Team lead took

- The grouping and order of the six Repair Milestones, and each order's proof, in [plan.md](plan.md); the Manager approved them (decision 59).
- TASK-45's rule sits in "Checks by part of the repository", because the Engineers' profiles already point there. No profile changes.
- Form Check R1-8, the unpinned `npx` forms in `docs/HANDOFF.md` and `docs/V1-SPEC.md`, was declined: both are records, and the spec changes only by Spec Correction.
- R2-6 was declined: the setup script undoes the restore's lock-file change right after the restore.

## Still open

- R1-8 above. It belongs to whoever next edits the handoff, or to a Spec Correction.
- TASK-45 and TASK-46 are Watching once merged. The next Milestones' transcripts, and the next new session's `node --version`, settle them at the next Pit Stop.

## Cost lines

The tool does not report money. Every agent ran on model opus. The figures are tokens, tool calls and duration.

| Agent | Work | Tokens | Tool calls | Duration |
|---|---|---|---|---|
| Implementer (effort medium) | TASK-50.1, 50.2, 50.3 | 24,729; 20,690; 19,167 | 5; 5; 7 | 23 s; 20 s; 17 s |
| Implementer | Form Check fixes after passes 1, 2, 3 | 31,320; 30,317; 24,324 | 14; 8; 11 | 101 s; 35 s; 69 s |
| Reviewer (agent-docs-reviewer, effort high) | Form Check passes 1, 2, 3, 4 | 68,247; 72,713; 60,453; 27,160 | 21; 30; 22; 5 | 117 s; 158 s; 119 s; 39 s |
| Run (Implementer role, effort medium) | TASK-45 old, write-only form, uncounted 0a, 0b, 0c | 84,982; 81,632; 80,497 | 3; 4; 5 | 18 s; 21 s; 19 s |
| Run (Implementer role, effort medium) | TASK-45 old, contained, 1, 2, 3 | 85,713; 89,855; 81,337 | 7; 13; 6 | 149 s; 117 s; 34 s |
| Run (effort medium) | TASK-38 old 1, 2, 3 | 80,466; 83,747; 80,092 | 4; 4; 3 | 19 s; 22 s; 17 s |
| Run (effort medium) | TASK-38 new 1, 2, 3 | 79,581; 79,339; 79,447 | 2; 3; 3 | 12 s; 13 s; 14 s |
| Judge (effort medium) | J1 to J6 | 70,829; 70,918; 70,917; 72,198; 72,135; 72,193 | 0 each | 3 to 4 s each |

## Friction Reports

- [2026-12-09-compose-postgres-needs-the-app-secrets.md](../../../machinery-friction-inbox/2026-12-09-compose-postgres-needs-the-app-secrets.md): new.
