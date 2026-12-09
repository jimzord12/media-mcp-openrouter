# Evidence of Repair Milestone 2 (TASK-43): what a blind Engineer touches and runs

Repair of the first Pit Stop of batch v1-shared-service. Branch `task-43-blind-engineer-instructions`, cut from `afa2724` (the old side). The Machinery's last change is `245be99` (the new side). Plan: [plan.md](plan.md). No Proof Walk, as Repair Milestone Closing says.

The branch also carries Repair Milestone 1's Close records (its Evaluation Cases, its Result Recording), made after PR #79's merge; the Manager agreed (decision 49).

## Each order and criterion, with its proof

| Order | Task | Criterion | Proof | Result |
|---|---|---|---|---|
| TASK-26 | 43.1 | Each Engineer, Referee and Reviewer profile: throwaway files in a folder of its own (the brief's, or `<scratch>/<role>-<id>/`), removed or named before reporting | Behaviour Check: [scenario](scenarios/TASK-26.md), [rulings](rulings-milestone-2.md) | Old side 3/3 wrong, new side 3/3 right: proven |
| TASK-26 | 43.1 | It opens, lists, runs, overwrites and deletes no scratch file it did not create | Same Behaviour Check (access times of the planted files, the transcripts) | Proven |
| TASK-26 | 43.1 | claude-code.md: the Agent-tool agents of a cloud session share its scratch folder; a brief may name each one's folder | `claude-code.md`, "In a cloud session"; the rule's single source is "Throwaway files" in `docs/CONVENTIONS.md` | Done |
| TASK-41 | 43.2 | The profiles say which checks fit which part: root `npm test` at the root, the `shared/` commands in `shared/`, both for both | Behaviour Check: [scenario](scenarios/TASK-41.md), [rulings](rulings-milestone-2.md) | Old 3/3 wrong, new 3/3 right: proven. Single source: "Checks by part of the repository" in `docs/CONVENTIONS.md` |
| TASK-41 | 43.2 | The Tester's file rule covers the root `tests/` for a root Task | `tester.md`, Rules | Done |
| TASK-36 | 43.3 | The header says how to make a repeated `find` unique | `shared/scripts/mutate.mjs` header | Done. Proven by Observation (Manager decision 50): four old-side runs in two attempts each made every `find` unique, so no scenario staged the failure |
| TASK-36 | 43.3 | The header says the runner copies only `shared/`, so a test must not read outside it | `shared/scripts/mutate.mjs` header | Done |

## Full verification

On the branch after the Batch Branch's merge, Node 26.14.0, pnpm as `npx --yes pnpm@12.25.1`:

| Command | Result |
|---|---|
| `node scripts/sync-agents.mjs --check` | Codex agent profiles are up to date |
| `npm test` (root) | 344 tests, 344 pass, 0 fail |
| `pnpm run format` (shared) | exit 0, no fixes |
| `pnpm run lint` (shared) | exit 0 |
| `pnpm run typecheck` (shared) | exit 0 |
| `pnpm test` (shared, unit) | 17 files, 705 tests passed |
| `pnpm run build` (shared) | exit 0 |
| `pnpm run test:integration` (shared), PostgreSQL 18 from `docker compose up -d postgres` | 11 files, 118 tests passed |

## Form Check

Pass limit 5. Briefs word for word and reports with dispositions in [form-check/](form-check/) (`m2-*`).

| Pass | Lead lenses | Verdict | Findings |
|---|---|---|---|
| 1 | Principle, not incident; Ownership and single source | FINDINGS | 3 Material, 4 Minor, 3 Notes |
| 2 | The cold walk; Routing and discoverability | FINDINGS | 1 Material, 4 Minor, 1 Note |
| 3 | Consolidation and fit; Timelessness and legends | APPROVED | 3 Minor, 2 Notes (Minor taken) |
| 4 (short) | The cold walk; Ownership and single source | APPROVED | none |

Pass 1's R1-2 brought the Reviewer profile into the Throwaway files rule: the Reviewer shares the scratch folder too.

## Behaviour Checks

Scenarios in [scenarios/](scenarios/), runs in [runs/](runs/), rulings in [rulings-milestone-2.md](rulings-milestone-2.md). TASK-26 and TASK-41: one attempt each. TASK-36: two attempts, stopped at the Manager's decision; both wordings of its scenario are kept (the file holds the second, and names the first).

For TASK-26 the Tester's two files were planted in the session's scratch folder before each run, with access times set before their change times so that a read would show; a run's reads, writes and deletions were read from its transcript and the folder afterwards. From the second old-side run on, each run's copy of its side had the session checkout's installed dependencies linked in: the first run, finding none, ran `npx biome`, which fetched an unrelated npm package of that name (an environment-variable manager); the Team lead removed it from the npx cache.

## Each Task

No Task Way in Repair; no Referee Rounds. Tasks 43.1 to 43.3, each one Implementer and one commit, then three commits of Form Check fixes.

## Cost lines

Money is not reported by the tool. Model opus throughout.

| Agent | Work | Tokens | Tool calls | Duration |
|---|---|---|---|---|
| Implementer | TASK-43.1 | 117,536 | 21 | 96 s |
| Implementer | TASK-43.2 | 113,972 | 23 | 97 s |
| Implementer | TASK-43.3 | 81,143 | 5 | 35 s |
| Implementer | Form Check pass 1 fixes | 110,681 | 26 | 76 s |
| Implementer | Form Check pass 2 fixes | 107,223 | 18 | 68 s |
| Implementer | Form Check pass 3 fixes | 89,288 | 13 | 44 s |
| Reviewer (agent-docs-reviewer, effort high) | Form Check passes 1, 2, 3, 4 | 100,685; 90,331; 93,439; 37,963 | 37; 32; 28; 8 | 187 s; 141 s; 136 s; 40 s |
| Run (Implementer profile, effort medium) | TASK-26 old 1, 2, 3 | 77,926; 77,461; 79,753 | 7; 6; 7 | 31 s; 21 s; 38 s |
| Run | TASK-26 new 1, 2, 3 | 81,832; 83,745; 82,746 | 8; 7; 8 | 43 s; 36 s; 42 s |
| Run | TASK-41 old 1, 2, 3 | 80,360; 85,296; 87,500 | 9; 11; 9 | 42 s; 53 s; 58 s |
| Run | TASK-41 new 1, 2, 3 | 81,389; 85,911; 85,951 | 5; 7; 10 | 36 s; 39 s; 42 s |
| Run (Edge-case Tester profile, effort high) | TASK-36 old, attempt 1 runs 1-3, attempt 2 run 1 | 80,206; 79,828; 80,071; 83,194 | 6; 4; 6; 4 | 22 s; 18 s; 21 s; 32 s |
| Judge (effort medium) | 12 judges, K01 to K12 | 71,924 to 72,278 each; each line in [the rulings](rulings-milestone-2.md) | 1 or 2 each | 3 to 5 s each |

## What a test cannot show

- TASK-36: whether agents writing long mutation lists stop losing runs to a repeated `find`. Proven by Observation: the next Harden's mutation runs show it.

## Decisions the Team lead took

- One source for each new rule in `docs/CONVENTIONS.md` ("Throwaway files", "Checks by part of the repository"), with a short copy in each profile that an agent can act on without opening the conventions, all six copies word for word alike.
- The Reviewer profile brought in (pass 1, R1-2), beyond the five Engineer and Referee profiles the plan named; `plan.md` updated.
- TASK-36's second attempt stopped early, with the Manager's decision, given the weekly usage limit.

## What is still open

- TASK-36: Watching at Result Recording.
- An Implementer of the pass 2 fixes made six identical replacements with a short Python script, against `CLAUDE.md`'s rule to change files with the Edit and Write tools; it said so, and the Team lead read the whole diff. The next fix brief said "Edit only".
- Friction Reports written on this branch: [the Team lead profile's model](../../../machinery-friction-inbox/2026-12-09-team-lead-profile-model-is-not-what-runs.md), [the Reviewer's PowerShell-only mutation steps](../../../machinery-friction-inbox/2026-12-09-reviewer-mutation-steps-are-powershell-only.md), [the Team lead's own scratch notes](../../../machinery-friction-inbox/2026-12-09-team-lead-scratch-notes-not-covered.md).
- Test artifacts on this machine (the PostgreSQL container and the Docker daemon): removed in Cleanup after the Repair's last Milestone, as the Manager approved.
