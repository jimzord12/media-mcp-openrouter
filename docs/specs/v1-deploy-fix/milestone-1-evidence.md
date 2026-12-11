# Milestone evidence: Milestone 1 of v1-deploy-fix, Read the service as Northflank reports it (TASK-64)

Written by the Team lead in Prove, on 11 December 2026, for the head `89638a4` plus the records commit that adds this file. Delivers spec sections 3, 4 and 5 of [the Approved Spec](spec.md), criteria C1 to C10. The Milestone Notes are [milestone-1-notes.md](milestone-1-notes.md).

## What changed

- `scripts/northflank-deploy.mjs`: one reading of the service answer, `serviceReading(data)`, used by every place that reads the service: the first reads of `deploy`, `rollback` and `restart`, the rollout poll and the restart poll. It sorts each answer into paused (`deployment.instances` `0`), waiting (`instances` 1 or more, no `status.deployment`), one of the four deployment statuses (with an instance), an unknown status string, or unknown. The old `serviceState()` is gone.
- Tests in `tests/northflank-deploy.test.mjs` and `tests/northflank-deploy-restart.test.mjs`: 76 more tests (2155 → 2231).
- `docs/NORTHFLANK-AND-B2.md`: a dated section with the live answers S1 to S5, the paused image change, the `COMPLETED` gap and the GHCR pruning finding.
- The Proof Walk: `docs/specs/v1-deploy-fix/proof-walk-milestone-1/` (`walk.mjs`, `output.txt`).

## Each acceptance criterion

| # | Proof | Result |
|---|---|---|
| C1 `deploy` on S1 reads paused and passes | Test `TASK-64.1 K3/K8: deploy on S1 …`; Proof Walk C1 (4 checks) | Green. Fails on `9b07e34` (`read-service (body)`) |
| C2 `deploy` on S3 reads paused, not `PENDING` | Test `TASK-64.1 K3/K8: deploy on S3 …`; Proof Walk C2 (3 checks) | Green. Fails on `9b07e34` (`deployment PENDING`) |
| C3 `rollback` on S1 and S3 | Tests `TASK-64.1 K3/K8: rollback on S1 / S3 …`; Proof Walk C3 (4 checks) | Green. Both fail on `9b07e34` |
| C4 unknown and S2 stop `deploy` and `rollback` at the first read | Tests over `FIRST_READ_BODY` (S2, U1 to U10) in both modes, each with no POST or PATCH; Proof Walk C4 (26 checks) | Green. The `instances` cases (missing, `1.5`, `'1'`, `-1`) fail on `9b07e34` |
| C5 `restart` refuses paused with `service-state (paused)` | Tests `TASK-64.1 K5/K6/K7/K8: restart on …` (S1, S3, `COMPLETED` with `0`; S2 and U1 to U10 end `read-service (body)`); the existing reference run still restarts; Proof Walk C5 (17 checks) | Green. The paused and `instances` cases fail on `9b07e34` |
| C6 the rollout poll waits through waiting and paused | Tests R1 to R6 and the moved `no status.deployment` test (`TASK-64.2 …`), and three `TASK-64 edge` tests; existing C16 cases keep `rollout (status)`; Proof Walk C6 (10 checks, the 10-minute limit through `main` with an injected clock) | Green |
| C7 the restart poll waits through waiting and paused | Tests T1 to T6 (`TASK-64.2 …`) and two `TASK-64 edge` tests; existing round case 8 keeps `restart (status)`; Proof Walk C7 (17 checks) | Green. T3 (`COMPLETED` with `0`) fails on `9b07e34` |
| C8 nothing from the body printed | `zzmark` markers in `reason`, `lastTransitionTime` and an extra `data.status` key, asserted absent by each harness; Proof Walk C8 (no marker, token, ID or address in 67 runs of the real script) | Green |
| C9 the provider notes | Read by the Round 1 Reviewer: the section holds section 3's table, the `COMPLETED` gap and the GHCR finding, with no project, service or job ID, no owner and no digest | Proven by reading |
| C10 existing tests hold | `npm test`: 2231 pass, 0 fail. The test files' diff changes only `instances: 1` in `SERVICE()`, `ROLL`, `serviceBody`, and moves `'no status.deployment'` out of `ROLL_BODY_FAILURES` into its own waiting-round test. The Reviewer ran the head's tests against `9b07e34`'s script: no existing test fails, 47 new ones do; one test name changed (the moved case) | Green |

Each Proof Walk section is shown able to fail: the walk breaks copies of the script (B1 the reading as before the fix, B2 paused read as unknown, B3 waiting read as `COMPLETED`, B5 the words carry `data.status`, B6 a paused restart round counted as seen, B7 a status outside the four read as body, B8 the image check skipped on waiting rounds, B9 an unknown answer read as paused, B11 a running service read as paused), and a section is green only when every check holds on the real script and goes red on a break.

## Full verification

Run by the Team lead on `89638a4`, at the root (nothing in `shared/` changed, so no `shared/` check applies):

| Command | Result |
|---|---|
| `npm test` | 2231 tests, 2231 pass, 0 fail (2155 on `9b07e34`) |
| `node scripts/check-links.mjs` | 668 files, 1556 links, all resolve |
| `node docs/specs/v1-deploy-fix/proof-walk-milestone-1/walk.mjs` | Exit 0, C1 to C8 and C10 green, each shown able to fail; 3 min 6 s; output matches the committed `output.txt` |

## Edge cases

- **Checked by mutation.** The Edge-case Tester ran 35 mutants of `serviceReading` and its callers with a throwaway runner (the project's runner reaches only `shared/`): 25 killed by the suite, 7 survivors killed by six new `TASK-64 edge` tests (`IN_PROGRESS`/`FAILED` with `0` are paused; `instances` 2 is running; paused rounds count against the clock and the 60-poll limit; restart's image check before an unknown status), 3 equivalent (`'deployment' in` for `Object.hasOwn`, and two truthiness checks that `JSON.parse` output cannot tell apart). The Round 1 Reviewer ran 25 more: all caught.
- **Left out on purpose** (balanced Rigor Level, and the contracts): combinations of two unknown fields; `instances: '1'` in the polls (the first reads cover it); rollout cases through `rollback`, which shares `runRollout`; the body-before-image order in the restart poll (the rollout poll pins it); paused to the limit by poll count in the restart poll (the clock limit is pinned).

## Review

**Round 1: APPROVE.** 1 finding, 0 must-fix. The nit: `readState` returns the state under the key `deploymentStatus`, which can now hold `paused`. Not taken: TASK-64.1's contract (K4) fixes that shape, and no caller reads the field. The Round's brief, word for word (the checkout and scratch paths replaced by placeholders):

> You are a Reviewer of the JZ Software Factory (role file `jz-software-factory/roles/reviewer.md`), started fresh for **Round 1** of the Review of Milestone TASK-64 ("Read the service as Northflank reports it") of Release Batch v1-deploy-fix. This is the first Round: there are no earlier findings.
>
> **What to review:** the branch `task-64-read-service-as-reported` in `<checkout path>`, head 89638a4, against the Batch Branch's commit before the Milestone, `9b07e34`: `git diff 9b07e34..89638a4`, and each commit in `git log 9b07e34..89638a4`. It changes `scripts/northflank-deploy.mjs`, `tests/northflank-deploy.test.mjs`, `tests/northflank-deploy-restart.test.mjs`, `docs/NORTHFLANK-AND-B2.md`, the Proof Walk in `docs/specs/v1-deploy-fix/proof-walk-milestone-1/`, the Milestone Notes, backlog entries and Friction Reports.
>
> **Reviewed against:** the Approved Spec `docs/specs/v1-deploy-fix/spec.md`, sections 3, 4 and 5 (criteria C1 to C10; C10 lists the only existing test expectation that may change), and the Milestone Map `docs/specs/v1-deploy-fix/milestone-map.md`. The Tasks' approved contracts are in `backlog task view TASK-64.1 --plain` and `backlog task view TASK-64.2 --plain`. Rigor Level: balanced (`docs/project/project-choices.md`). Repository rules: `AGENTS.md`, `docs/CONVENTIONS.md` (the root's checks, test support modules, publishing).
>
> **Checks, at the checkout root (the root's part; nothing in `shared/` changed, so no `shared/` check and no `TEST_DATABASE_URL`):**
> - `npm test`
> - One file: `node --test tests/northflank-deploy.test.mjs`, `node --test tests/northflank-deploy-restart.test.mjs` (`--test-reporter=tap --test-name-pattern=<pattern>` shows failures by name in these large files)
> - The Proof Walk: `node docs/specs/v1-deploy-fix/proof-walk-milestone-1/walk.mjs` (about 3 minutes; exit 0 when every proof is green)
> - `node scripts/check-links.mjs`
>
> Your scratch folder: `<scratch>/reviewer-TASK-64/`. Report your verdict and each finding, marked must-fix or optional, in your profile's format.

## Tasks

| Task | Task Way | Referee Rounds |
|---|---|---|
| TASK-64.1 Every first read of the service tells a paused service from a waiting or unknown one | Contract First | 1 |
| TASK-64.2 Both service polls treat waiting and paused rounds as not yet | Contract First | 1 |
| TASK-64.3 The provider notes record the service answers Northflank gave on 11 December 2026 | Build then Test (no Referee) | — |

## Cost of each agent

Model and effort are the profile's. Money is not reported by the tool. Brief sizes are not reported; each brief was one message of under a page.

| Role | For | Model, effort | Tokens | Tool calls | Duration |
|---|---|---|---|---|---|
| Implementer | TASK-64.1 contract | opus, medium | 80,000 | 11 | 132 s |
| Tester | TASK-64.1 blind tests | opus, medium | 87,673 | 30 | 184 s |
| Implementer | TASK-64.1 code | opus, medium | 52,843 | 31 | 127 s |
| Referee | TASK-64.1 Round 1 | opus, medium | 22,719 | 6 | 40 s |
| Implementer | TASK-64.2 contract | opus, medium | 81,054 | 16 | 143 s |
| Tester | TASK-64.2 blind tests | opus, medium | 91,849 | 29 | 248 s |
| Implementer | TASK-64.2 code | opus, medium | 37,875 | 16 | 66 s |
| Referee | TASK-64.2 Round 1 | opus, medium | 24,922 | 6 | 41 s |
| Implementer | TASK-64.3 provider notes | opus, medium | 30,375 | 5 | 28 s |
| Edge-case Tester | Edge-case Search and Proof Walk | opus, high | 215,809 | 47 | 1,499 s |
| Polisher | Milestone Tidying | opus, high | 70,163 | 30 | 492 s |
| Reviewer | Review Round 1 | opus, high | 154,797 | 51 | 376 s |
| **Total** | 12 agents | | **950,079** | **278** | **3,376 s** |

## What a test cannot show

- C9 is a document, checked by the Reviewer's reading.
- Live answers: the mock answers are built from spec section 3's shapes; no Northflank call was made.

## Decisions the Team lead took

- **Three Tasks, the polls apart from the first reads.** TASK-64.1 added the one reading for the first reads only, and TASK-64.2 moved the polls onto it, so each Task stood green on its own. The Manager approved the cut.
- **New tests in the two existing test files, not a new file.** The fix changes existing modes, not a separable part, and each file's harness is its own; a new file would copy the harness or force a large move into `tests/support/`. The Manager agreed.
- **TASK-64.2's contract changed at examination:** the draft deleted the `'no status.deployment'` test; spec C10 forbids removing a test, so it moved into its own waiting-round test with its name kept.
- **The Review nit not taken,** for the reason above.
- **The Polisher's test helper `expectRolloutPass`** makes one edge test stricter (it now also checks the calls and stderr); taken, since it only adds checks.

## Still open

- **Checked in Release, not Delivery** (spec section 5): the `v1.0.1` deploy run passing from S1; the smoke Proof Walk's `mode: restart` run, the first live first read of a running service by `restart`; the Release Engineer adding the running shapes seen, dated, to the provider notes. `COMPLETED` is first seen there.
- **The trap for Release:** a `FAILED` deployment with no instances is a paused round, so a poll goes on to its limit instead of failing at once (Milestone Notes).
- **Friction Reports** added on this branch: `2026-12-11-node-test-output-buries-failing-names-in-large-files.md`, `2026-12-11-no-reference-proof-walk-shows-its-proofs-able-to-fail.md`, `2026-12-11-reviewer-compares-with-evidence-not-yet-written.md`, and two "Seen again" lines on `2026-12-03-mutation-runner-follow-ups.md` (the Edge-case Tester and the Reviewer each wrote a throwaway root mutation runner).
