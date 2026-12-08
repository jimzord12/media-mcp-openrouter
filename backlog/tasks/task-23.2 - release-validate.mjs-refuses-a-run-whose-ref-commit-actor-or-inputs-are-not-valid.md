---
id: TASK-23.2
title: >-
  release-validate.mjs refuses a run whose ref, commit, actor or inputs are not
  valid
status: In Progress
assignee: []
created_date: '2026-12-07T21:04:15Z'
updated_date: '2026-12-07T21:19:49Z'
labels: []
dependencies: []
parent_task_id: TASK-23
ordinal: 27000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 2 of Milestone 1 (TASK-23). Spec 4.1, validate; P1 and P10 (their node --test part). Files: scripts/release-validate.mjs; tests: tests/release-validate.test.mjs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 It passes only on a tag ref whose name matches ^v[0-9]+\.[0-9]+\.[0-9]+$, whose commit equals expected_commit and is on main, with both the actor and the triggering actor on RELEASE_ACTORS and every input matching its pattern. Proof: node --test tests/release-validate.test.mjs
- [ ] #2 It refuses, one case each: a branch ref, a branch named like a version, a bad tag pattern, a commit other than expected_commit, a tag not on main, an actor not on the list, a triggering actor not on the list, github-actions[bot], an unset and an empty RELEASE_ACTORS. Proof: the same test
- [ ] #3 It refuses each bad input: mode, checks, expected_commit, persist_from, rolled_back_from, since. Proof: the same test
- [ ] #4 The actor checks run first, then the others. A refusal exits non-zero and prints the name of the check that refused and no value (no actor, ref, commit or input). Proof: the same test, with marker values that must not appear in the output
- [ ] #5 It uses Node built-ins only and reads its inputs from environment variables only. Proof: the same test, and the file's imports
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-23.2, `scripts/release-validate.mjs`), approved by the Team lead on 2026-12-07

**C1. Module and dependencies.** `scripts/release-validate.mjs` is an ES module. It imports only `node:` built-ins. Importing it has no side effect: it reads no environment, runs no git, prints nothing and sets no exit code. It runs as a command only when `process.argv[1]` is this file, detected the same way as `scripts/sync-agents.mjs`. It takes no command-line arguments and ignores any it is given.

**C2. Exports.**
- `CHECKS`: a frozen array holding exactly these names, in this order: `['actor', 'triggering-actor', 'ref-type', 'ref-name', 'input-expected-commit', 'commit', 'on-main', 'input-mode', 'input-checks', 'input-persist-from', 'input-rolled-back-from', 'input-since']`.
- `validateRelease(env, isOnMain)`: `env` is a plain object of string values. A missing key, or `undefined`, counts as `''`. `isOnMain` is `(sha: string) => boolean`. The function returns `{ ok: true }` or `{ ok: false, check: <a name from CHECKS> }`, and the object has no other property. It reads only `env`, never `process.env`. It does not change `env`, prints nothing, and never throws for any `env` object.
- `gitIsOnMain(sha, cwd = process.cwd())`: runs `git merge-base --is-ancestor <sha> refs/remotes/origin/main` in `cwd`. It uses no shell, and git's stdout and stderr are discarded. Exit status 0 returns `true`. Status 1 returns `false`. Any other status, a signal, or git failing to start throws an Error whose message holds no `sha`.

**C3. Order.** The checks run in `CHECKS` order and stop at the first refusal. The result names that refusal, so when an env fails several checks, the earliest one in `CHECKS` is reported.

**C4. Environment variable names** (in `env` and in the command-line run): `GITHUB_REF_TYPE`, `GITHUB_REF_NAME`, `GITHUB_SHA`, `GITHUB_ACTOR`, `GITHUB_TRIGGERING_ACTOR`, `RELEASE_ACTORS`, `INPUT_MODE`, `INPUT_EXPECTED_COMMIT`, `INPUT_CHECKS`, `INPUT_PERSIST_FROM`, `INPUT_ROLLED_BACK_FROM`, `INPUT_SINCE`. Values are used as given, with no trimming or case folding, except as C5 says.

**C5. The allow-list and the actor checks.**
- The allow-list is `RELEASE_ACTORS` split on `,`, with each entry trimmed and empty entries dropped.
- `actor` passes only when all of these hold: `GITHUB_ACTOR` is non-empty; it does not end in `[bot]` (ignoring case); and it equals some allow-list entry when both are compared in lower case. Otherwise `actor` refuses.
- `triggering-actor` applies the same rule to `GITHUB_TRIGGERING_ACTOR`.
- So these each refuse on `actor`: `RELEASE_ACTORS` unset, `''`, or only separators and spaces (such as `' , ,'`), with any actor; an actor that is not on the list; an empty actor; and `github-actions[bot]`, even when `RELEASE_ACTORS` is `'owner-user,github-actions[bot]'`.
- With a listed actor, the same cases for the triggering actor refuse on `triggering-actor`.
- Matching examples: `RELEASE_ACTORS=' Owner-User , '` matches the actor `owner-user`. The actor `' owner-user'`, with its leading space, is not on that list.

**C6. Ref and commit checks.**
- `ref-type`: `GITHUB_REF_TYPE === 'tag'`. So a branch ref refuses here, including a branch named like a version (`GITHUB_REF_TYPE=branch`, `GITHUB_REF_NAME=v1.0.0`).
- `ref-name`: `GITHUB_REF_NAME` matches `/^v[0-9]+\.[0-9]+\.[0-9]+$/`. These refuse: `v0.0.0-probe`, `1.0.0`, `v1.0`, `v1.0.0.1`, `V1.0.0`, `v1.0.0\n`, and `''`. With listed actors, `GITHUB_REF_TYPE=tag` and `GITHUB_REF_NAME=v0.0.0-probe`, the result is `{ ok: false, check: 'ref-name' }`.
- `input-expected-commit`: `INPUT_EXPECTED_COMMIT` matches `/^[0-9a-f]{40}$/`. These refuse: 39 or 41 characters, upper-case hex, a non-hex character, and `''`.
- `commit`: `GITHUB_SHA === INPUT_EXPECTED_COMMIT`.
- `on-main`: `isOnMain(GITHUB_SHA)` returns exactly `true`. A return of `false` or of any other non-`true` value refuses, and so does a throw. `isOnMain` is called at most once, and only when every check before `on-main` has passed. When an earlier check refuses, it is not called.

**C7. Input checks.**
- `input-mode`: one of `deploy`, `rollback`, `pause`, `restart`, `smoke`, `logs`, exactly. `''` and any other value refuse.
- `input-checks`: `basic` or `full`, exactly. `''` refuses.
- `input-persist-from`: `''`, or the C6 version pattern.
- `input-rolled-back-from`: `''`, or the version pattern. It also refuses `''` when `INPUT_MODE` is `rollback`. A non-empty valid value is allowed with any mode.
- `input-since`: `''`, or a valid ISO 8601 time. It also refuses `''` when `INPUT_MODE` is `logs`. A valid time is allowed with any mode.
  - Pattern: `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$`. `T` and `Z` must be upper case.
  - It must also be a real date and time: month 01 to 12, a day that exists in that month (with leap years, so `2024-02-29` passes and `2023-02-29` refuses), hour 00 to 23, minute and second 00 to 59, and an offset with hours 00 to 23 and minutes 00 to 59.
  - Pass examples: `2026-12-07T10:00:00Z`, `2026-12-07T10:00:00.123+01:00`.
  - Refuse examples: `2026-12-07`, `2026-12-07T10:00:00` (no zone), `2026-13-01T00:00:00Z`, `2026-04-31T00:00:00Z`, `2026-12-07T24:00:00Z`, `2026-12-07 10:00:00Z`, and `2026-12-07t10:00:00z`.

**C8. The reference valid env.** Tests derive every case from this env by changing one key (or two, to test order). With it, and `isOnMain` returning `true`, the result is `{ ok: true }`:
`GITHUB_REF_TYPE=tag`, `GITHUB_REF_NAME=v1.2.3`, `GITHUB_SHA=INPUT_EXPECTED_COMMIT=0123456789abcdef0123456789abcdef01234567`, `GITHUB_ACTOR=GITHUB_TRIGGERING_ACTOR=owner-user`, `RELEASE_ACTORS=owner-user`, `INPUT_MODE=deploy`, `INPUT_CHECKS=full`, and `INPUT_PERSIST_FROM`, `INPUT_ROLLED_BACK_FROM`, `INPUT_SINCE` all `''`.
These also pass: mode `rollback` with `INPUT_ROLLED_BACK_FROM=v1.2.2`; mode `logs` with a valid `INPUT_SINCE`; and `INPUT_PERSIST_FROM=v1.2.2`.

**C9. The command-line run.** `node scripts/release-validate.mjs` reads `process.env` and calls `validateRelease(process.env, (sha) => gitIsOnMain(sha))`, where git runs in the process's current directory. Then:
- **Pass:** stdout gets exactly `release-validate: passed\n`, stderr gets nothing, and the exit code is 0.
- **Refusal:** stderr gets exactly `release-validate: refused: <check>\n`, stdout gets nothing, and the exit code is 1.
- **Any unexpected throw** (outside `isOnMain`, which C6 already covers): stderr gets exactly `release-validate: refused: error\n` and the exit code is 1, with no stack trace or message. This is shown by review, not by a test.
- **No value is printed.** No value from the environment ever appears on either stream: no actor, ref, SHA, list or input.
- **Git's output** never reaches either stream.

**C10. How the tests drive it.**
- **The function:** import `validateRelease` and `CHECKS`. Pass a C8-derived object and a stub `isOnMain` that records its calls and returns or throws as the case needs. Assert the result with `deepEqual`.
- **`gitIsOnMain` and the command-line run:** build a scratch git repository in a temp directory.
  - Make commit A, then commit B as a child of A, and set `git update-ref refs/remotes/origin/main A`.
  - `gitIsOnMain(A, dir)` returns `true`, and `gitIsOnMain(B, dir)` returns `false`. A directory that is not a git repository, or a repository with no `refs/remotes/origin/main`, makes it throw.
  - Run the script by its absolute path as a child process with `cwd` set to the scratch repository. Build its env from scratch: `PATH`, plus `HOME` or `SystemRoot` where the platform needs them, plus the C4 variables. Inherit no other `GITHUB_*`, `INPUT_*` or `GIT_*` variable.
  - Cases: C8 with SHA A passes (exit 0, C9's pass line). C8 with SHA B refuses on `on-main` (exit 1). The same env run in a directory that is not a repository refuses on `on-main` with no other output. One refusal by an actor check and one by an input check show C9's refusal line.
- **No-leak assertions:** use distinctive marker values, for example the actor `zz-marker-actor-91`, the ref name `zz-marker-ref-92`, and a marker SHA or input. Assert that neither stdout nor stderr contains any of them, in both the refusal and the pass runs. Short enumerated values such as `tag` or `full` are not asserted.

**Traceability.** Criterion 1: C5, C6, C7, C8, C10's pass cases. Criterion 2: C5 and C6; C10 covers on-main against git. Criterion 3: C7, plus C6's `input-expected-commit`. Criterion 4: C2 (`CHECKS`), C3, C6, C9, C10's no-leak assertions. Criterion 5: C1, C2, C4, C9.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 yes (release.yml runs the script in every dispatched job; its check names are read in P14). 2 yes (it is the authorization of a production run). 3 yes (what a refused run prints). 4 yes. 5 no. Task Way: Contract First (signals 1, 2, 3).

Task start: commit 83e8d84cfd4e5eb87375d56f67aa67d0655e271e of task-23-release-workflow, 2026-12-07T21:10Z (the first Assignment, Task Contract Writing).

Referee Rounds: 1 (green). Joined work brought onto the Milestone's branch as one commit. Checks by the Team lead: the script read in full; npm test at the root, 91 tests, 91 pass. Agents (role, Assignment, model, tokens, money, tool calls, duration): Implementer, Task Contract Writing, opus, 99211, not reported, 4, 86 s. Tester, Blind Test Writing, opus, 122710, not reported, 15, 344 s. Implementer, Code Writing, opus, 89532, not reported, 8, 96 s. Referee, Round 1, opus, 81028, not reported, 6, 21 s.
<!-- SECTION:NOTES:END -->
