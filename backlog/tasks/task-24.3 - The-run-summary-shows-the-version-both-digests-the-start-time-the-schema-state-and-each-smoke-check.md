---
id: TASK-24.3
title: >-
  The run summary shows the version, both digests, the start time, the schema
  state and each smoke check
status: In Progress
assignee: []
created_date: '2026-12-09T13:01:15Z'
updated_date: '2026-12-09T13:57:51Z'
labels: []
dependencies: []
parent_task_id: TASK-24
type: feature
ordinal: 64000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 3 of Milestone 2 (TASK-24). Spec 4.1 deploy step 5 and rollback's summary. Criterion P13, P12 for this path. Files: scripts/northflank-deploy.mjs; tests: tests/northflank-deploy.test.mjs, fixture journals under tests/.
Way: Contract First. Way Signals: 1 yes (reads the smoke script's output lines, the contract Milestone 3 builds to; writes the step summary); 2 no; 3 no; 4 yes; 5 no. Contract First by Signal 1.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 For deploy, the schema state is the tag of the last entry of shared/migrations/meta/_journal.json at the deployed commit. Proof: node --test tests/northflank-deploy.test.mjs with fixture journals
- [ ] #2 For rollback, the schema state is the last tag of rolled_back_from's journal (git show <rolled_back_from>:shared/migrations/meta/_journal.json, injected). Proof: the same test
- [ ] #3 The summary holds the version, the new and previous digest, the run's start time, and each smoke check's pass or fail read from the smoke output lines; an unreadable journal or smoke output is named as such, never guessed. Proof: the same test
- [ ] #4 Nothing read from Northflank or the smoke output other than the fixed-format result lines reaches the summary. Proof: the same test, marker strings
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-24.3, `scripts/northflank-deploy.mjs`), approved by the Team lead on 2026-12-09

This contract extends the approved contracts of TASK-24.1 (C1 to C10, with A1 to A3) and TASK-24.2 (C11 to C18, with A4 to A6). Everything in them still holds except the amendments in C19. Clause numbers continue from C18.

**C19. What this changes in the earlier contracts, and nothing else.**
- C1:
  - The script may also import `node:fs/promises` (`readFile`, `appendFile`) and `node:child_process` (`execFile`). It uses them only in `realDeps`.
  - Add `summary` and the three parsers of C21 to the list of functions whose outside effects come only through `deps`.
- C2:
  - The accepted words are now `deploy` and `summary`. Anything else still fails `usage`.
  - `realDeps` gains three members:
    - `readFile: (path) => fsReadFile(path, 'utf8')`
    - `appendFile: (path, text) => fsAppendFile(path, text, 'utf8')`
    - `git: (args) => new Promise((resolve) => execFile('git', args, { encoding: 'utf8', maxBuffer: MAX_INPUT_CHARS, timeout: 30000, windowsHide: true }, (error, stdout) => resolve({ status: error ? (Number.isInteger(error.code) ? error.code : 1) : 0, stdout: typeof stdout === 'string' ? stdout : '' })))`
  - No shell is used anywhere. Git's stderr is never read or printed.
- C3:
  - `main(argv, env, deps)` calls `summary(env, deps)` for `summary`, and `deploy` for `deploy`. It resolves to 0 when the mode passed and 1 otherwise, and never rejects.
  - `deploy` and its `deps` check (A1) are unchanged.
- C9: a failure line of the summary steps (C20) has no suffix. `error` stays exactly `northflank-deploy: failed: error`.
- C12: `STEPS` gains `'summary-config'`, `'summary'` and `'summary-write'`, appended in that order after `'rollout'`. Every earlier entry and constant is unchanged.

**C20. The mode `summary`, its deps and its result.**
- The command is `node scripts/northflank-deploy.mjs summary`.
- It makes no network call. It never calls `deps.fetch`, `deps.now` or `deps.sleep`.
- It reads only the env names of C22, and never a `NORTHFLANK_*`, `DEPLOY_*` or `SMOKE_*` name.
- `summary(env, deps)` first checks that each of `readFile`, `appendFile`, `git`, `out` and `err` is a function. If one is not, it fails `error` before reading the env or calling anything (as A1).
- The member shapes:
  - `readFile(path)` resolves to a string, or rejects.
  - `appendFile(path, text)` resolves, or rejects.
  - `git(args)` resolves to `{ status, stdout }`, or rejects.
  - `out(line)` and `err(line)` take one line with no newline.
- It resolves to `{ ok: true, step: null, detail: null }` or `{ ok: false, step, detail }`.
  - `step` is `summary-config`, `summary`, `summary-write` or `error`.
  - `detail` is the env name for `summary-config`, a fact word (C27) for `summary`, and `null` for `summary-write` and `error`.
- It never rejects. Any throw becomes `{ ok: false, step: 'error', detail: null }`, with the `error` line printed.

**C21. New exports.**
- Constants:
  - `JOURNAL_PATH = 'shared/migrations/meta/_journal.json'`
  - `MAX_INPUT_CHARS = 1048576`
  - `SMOKE_CHECK_COUNTS`, frozen `{ basic: 3, full: 11 }`
- `parseDigests(text)` returns `{ previous, next }`. Each is a `sha256:<64 hex>` string, `'missing'` or `'unreadable'` (C24). It never throws.
- `parseJournal(text)` returns the tag or `'unreadable'` (C25). It never throws.
- `parseSmokeOutput(text, count)` returns one of:
  - `{ ok: false }`
  - `{ ok: true, checks, final }`, where `checks` lists `{ n, name, outcome }` in ascending `n`, holding only the checks present, with `outcome` `'pass'` or `'fail'`; and `final` is `'passed'`, `'failed'`, `'refused'` or `null` (C26).
  - It never throws.
- `summary(env, deps)` is as C20 says.

**C22. The env names, in the order they are checked.** The first that fails gives the detail of `summary-config (<NAME>)`.
- Values are used as given, with no trimming.
- Unset or `undefined` counts as `''`. A value that is not a string is invalid.
- `missing` means `''` where the value is required. `unreadable` means a value that fails its rule.
- A failing name does not stop the run: the facts that do not depend on it are still read and written (C27).

| Name | Read for | Rule |
|---|---|---|
| `SUMMARY_MODE` | always | `deploy`, `rollback` or `smoke` |
| `SUMMARY_VERSION` | always | `^v[0-9]+\.[0-9]+\.[0-9]+$` (the tag the run is on) |
| `SUMMARY_STARTED_AT` | always | `release-validate.mjs`'s `input-since` rule: its `ISO_TIME` pattern plus the calendar checks (month, day by month and leap year, hour, minute, second, offset). The rule is copied, not imported |
| `SUMMARY_ROLLED_BACK_FROM` | `rollback` only | `^v[0-9]+\.[0-9]+\.[0-9]+$`. For `deploy` and `smoke` it is never read |
| `SUMMARY_DEPLOY_OUTPUT` | `deploy` and `rollback` | A path: 1 to 4096 characters, none in 0x00 to 0x1f or equal to 0x7f. For `smoke` it is never read |
| `SUMMARY_CHECKS` | always | `basic` or `full` |
| `SUMMARY_SMOKE_EXIT` | always | `''` (the smoke step did not run) or `^[0-9]{1,3}$` |
| `SUMMARY_SMOKE_OUTPUT` | only when `SUMMARY_SMOKE_EXIT` is not `''` | A path, with the same rule as above |
| `GITHUB_STEP_SUMMARY` | always | A path, with the same rule as above |

- When `SUMMARY_MODE` fails, nothing mode-dependent is read. That covers the rows from `SUMMARY_ROLLED_BACK_FROM` to `SUMMARY_SMOKE_OUTPUT`: no file read and no git call. Only `SUMMARY_VERSION`, `SUMMARY_STARTED_AT` and `GITHUB_STEP_SUMMARY` are still checked.
- A path is never printed.

**C23. Reads, in this order. Each is made at most once.**
1. `deploy` and `rollback`, when `SUMMARY_DEPLOY_OUTPUT` is valid: `readFile(<SUMMARY_DEPLOY_OUTPUT>)`, then C24.
2. Schema:
   - `deploy`: `readFile('shared/migrations/meta/_journal.json')`, exactly the relative `JOURNAL_PATH`.
   - `rollback`, only when `SUMMARY_ROLLED_BACK_FROM` is valid: `git(['show', 'refs/tags/<SUMMARY_ROLLED_BACK_FROM>:shared/migrations/meta/_journal.json'])`. The argument list is exactly these two strings. The git answer counts as `unreadable` when the call rejects, or `status !== 0`, or `stdout` is not a string. Otherwise `stdout` goes to C25.
   - `smoke`: no schema read.
3. When `SUMMARY_SMOKE_EXIT` is not `''` and both `SUMMARY_CHECKS` and `SUMMARY_SMOKE_OUTPUT` are valid: `readFile(<SUMMARY_SMOKE_OUTPUT>)`, then C26.

- In each case, a rejection or a value that is not a string counts as `unreadable`. So does a string longer than `MAX_INPUT_CHARS`.
- Then `appendFile` is called exactly once, when `GITHUB_STEP_SUMMARY` is valid (C28).

**C24. The digests (`parseDigests`).**
- The text is split on `\n`, and one trailing `\r` is dropped from each line.
- Only lines that match exactly `^northflank-deploy: previous digest: (sha256:[0-9a-f]{64})$` and `^northflank-deploy: new digest: (sha256:[0-9a-f]{64})$` are used (TASK-24.1, C7).
- For each of the two: no match gives `missing`, exactly one gives its digest, and two or more give `unreadable`.
- Text that is not a string, or is longer than `MAX_INPUT_CHARS`, gives `unreadable` for both.
- No other line is used or printed.
- TASK-24.5's rollback must print the same two lines.

**C25. The schema tag (`parseJournal`).**
- `JSON.parse`. The tag is `unreadable` unless all of these hold:
  - The value is an object (A3).
  - `entries` is a non-empty array.
  - Every entry is an object whose `idx` is a non-negative safe integer.
  - The `idx` values are distinct.
  - The entry with the highest `idx` (not necessarily the last in the array) has a string `tag` matching `^[0-9]{4}_[a-z0-9_]{1,60}$`.
- The result is that tag. No other field or entry is printed. A value is never guessed.

**C26. The smoke output format, fixed by this Milestone for Milestone 3's `shared/scripts/smoke-live.mjs`.** TASK-24.4 and Milestone 3 cite this clause.

What the smoke script prints:
- One line per check run, in check order, exactly `smoke: check <n> <name>: pass` or `smoke: check <n> <name>: fail`. `<n>` is 1 to 11 in decimal with no leading zero. `<name>` matches `^[a-z0-9-]{1,40}$`.
- Then one last line, `smoke: passed` or `smoke: failed`.
- `basic` runs checks 1 to 3, and `full` runs 1 to 11.
- Exit codes: 0 when every check run passed; 1 when one failed; 2 when it refused to run (for example `checks: full` with no smoke token), printing `smoke: refused: <word>` with `<word>` matching `^[a-z0-9-]{1,40}$`.
- Other lines may appear, such as `::add-mask::`.

How `parseSmokeOutput(text, count)` reads it:
- Lines are split as in C24.
- Only lines matching these exactly are recognized; every other line is ignored and never printed:
  - `^smoke: check ([1-9]|1[01]) ([a-z0-9-]{1,40}): (pass|fail)$`
  - `^smoke: (passed|failed)$`
  - `^smoke: refused: [a-z0-9-]{1,40}$`
- It returns `{ ok: false }` when any of these holds:
  - a check line's `n` is above `count`;
  - the check numbers are not strictly increasing;
  - there is more than one final line (passed, failed or refused);
  - a check line comes after the final line;
  - the text is not a string, or is longer than `MAX_INPUT_CHARS`.
- Otherwise it returns `{ ok: true, checks, final }`, with `final` `null` when there is no final line.
- The refusal word is never returned or printed.

The smoke result word in `summary`, the first that applies:
1. `SUMMARY_SMOKE_EXIT` is `''`: `not run`. No file is read.
2. `SUMMARY_SMOKE_EXIT` is invalid, or `SUMMARY_CHECKS` is missing or invalid: `unreadable`.
3. `SUMMARY_SMOKE_OUTPUT` is `''`: `missing`. If it is invalid: `unreadable`.
4. The read fails (C23), or the parse returns `ok: false`: `unreadable`.
5. The exit is exactly `'2'`: `refused`.
6. The exit is exactly `'0'`, `final` is `'passed'`, and every `n` from 1 to `count` is present with `pass`: `passed`.
7. Otherwise: `failed`.

**C27. The `deps.out` lines, in this order, each with the `northflank-deploy: ` prefix.** `<V>` is the value, or the word `missing` or `unreadable`.
1. `summary mode: <deploy|rollback|smoke|missing|unreadable>`
2. `summary version: <V>`
3. `summary rolled back from: <V>` (rollback only)
4. `summary started: <V>`
5. `summary previous digest: <V>` (deploy and rollback)
6. `summary new digest: <V>` (deploy and rollback)
7. `summary schema state: <V>` (deploy and rollback)
8. `summary smoke checks: <basic|full|missing|unreadable>`
9. Only when the smoke result is `passed` or `failed`: for each `n` from 1 to `count`, either `summary smoke check <n> <name>: <pass|fail>`, or `summary smoke check <n>: missing` when that check is absent.
10. `summary smoke result: <passed|failed|refused|not run|missing|unreadable>`

- When the mode is `missing` or `unreadable`, only lines 1, 2 and 4 are printed.
- Then the final line:
  - On success, `northflank-deploy: summary passed` to `deps.out`.
  - Otherwise one line to `deps.err`, with nothing after it. The first of these that applies is printed:
    - `northflank-deploy: failed: summary-config (<NAME>)`: the first failing name in C22's order.
    - `northflank-deploy: failed: summary (<fact>)`: the first fact that is not a value, in this order: `previous-digest`, `new-digest`, `schema`, then `smoke`. `smoke` applies whenever the result is not `passed`.
    - `northflank-deploy: failed: summary-write`: `appendFile` rejected.
- Exit code 0 only on `summary passed`, and 1 otherwise. The summary still prints and appends everything it could read before the final line.

**C28. The Markdown.**
- One `appendFile(<GITHUB_STEP_SUMMARY>, text)` call, made after the `out` lines 1 to 10 and before the final line.
- `text` is the lines below, joined with `\n`, ending with `\n`. Values are in backticks; words are bare.
- Line presence follows C27: rollback, digest and schema lines by mode, and only the mode, version and started lines when the mode fails.

```
## Release run summary

- Mode: <mode or word>
- Version: `<version>` | missing | unreadable
- Rolled back from: `<version>` | ...        (rollback only)
- Started: `<iso>` | ...
- Previous digest: `<sha256:…>` | ...        (deploy, rollback)
- New digest: `<sha256:…>` | ...
- Schema state: `<tag>` | ...
- Smoke checks: basic | full | missing | unreadable
- Smoke result: <word>
```

- Only when the smoke result is `passed` or `failed`, these lines follow:
  - a blank line;
  - `| # | Check | Result |`;
  - `|---|---|---|`;
  - one row per `n` from 1 to `count`: `| <n> | <name> | <pass|fail> |`, or `| <n> | - | missing |` when the check is absent.
- `GITHUB_STEP_SUMMARY` missing or invalid: there is no append, and the failure line is `summary-config (GITHUB_STEP_SUMMARY)`, unless an earlier name failed.

**C29. The no-value rule for `summary`.** Only these reach `out`, `err` or the appended text:
- fixed words;
- env names, in failure lines only;
- the version and `rolled_back_from`, validated;
- the two digests, validated;
- the start time, validated;
- the schema tag, validated;
- check numbers and names, validated;
- `pass` and `fail`.

Never printed: a path; any other line or field of the deploy output, the smoke output, the journal or git's output; the refusal word; an invalid env value; a thrown message.

**C30. How the tests drive it.**
- Fixture journals:
  - `tests/fixtures/northflank-deploy/journal-deploy.json`: entries idx 0, 1 and 2. The tags are `0000_zzmark_first` and `0001_zzmark_second`, then `0002_settings_access` for idx 2. It has `"dialect":"zzmark-dialect"` and an extra `"note":"zzmark-note"` on idx 2. Result: `0002_settings_access`.
  - `tests/fixtures/northflank-deploy/journal-rollback.json`: the same shape, with idx 3 listed before idx 1 in the array. Its highest idx tag is `0003_upload_lifecycle`.
  - Malformed variants are inline: not JSON, `[]`, `{}`, `{"entries":[]}`, `entries` an object, an entry without `idx`, `idx` -1, 1.5 or `"2"`, a duplicate idx, the last tag `ZZMARK`, `zzmark`, `0002_Zzmark`, a 61-character suffix or a number, and a text one character over `MAX_INPUT_CHARS`. Each gives `unreadable`.
- Reference env:
  - `SUMMARY_MODE=deploy`, `SUMMARY_VERSION=v1.4.0`, `SUMMARY_STARTED_AT=2026-12-09T13:35:21Z`, `SUMMARY_CHECKS=full`, `SUMMARY_SMOKE_EXIT=0`.
  - `SUMMARY_DEPLOY_OUTPUT=/zzmark-dir-20/deploy.txt`, `SUMMARY_SMOKE_OUTPUT=/zzmark-dir-20/smoke.txt`, `GITHUB_STEP_SUMMARY=/zzmark-dir-20/summary.md`.
  - The rollback variant adds `SUMMARY_MODE=rollback` and `SUMMARY_ROLLED_BACK_FROM=v1.5.0`.
  - The env also holds C10's `NORTHFLANK_*` and `DEPLOY_*` marker values and `SMOKE_MCP_TOKEN=zzmark-smoke-21`.
  - The env is a `Proxy` whose `get`, `has` and `getOwnPropertyDescriptor` traps record keys. The recorded keys must be a subset of C22's names.
- Fake deps:
  - `readFile` answers by path from a map, and records each call in a shared ordered log.
  - `git` records its `args` and answers `{ status: 0, stdout: <fixture> }`. Variants: `status: 128`, a rejection, a non-string `stdout`, and `stdout` `'zzmark-git-22'`.
  - `appendFile` records `(path, text)`.
  - `fetch`, `now` and `sleep` are present and record calls; each must be called zero times.
- The reference deploy output is C18's out lines, which include previous `a`×64 and new `b`×64. It is interleaved with these marker lines, which must all be ignored:
  - `northflank-deploy: read service: zzmark-23`
  - ` northflank-deploy: previous digest: sha256:` + `c`×64, with a leading space
  - `northflank-deploy: new digest: sha256:` + `d`×64 + ` zzmark-24`
  - `northflank-deploy: previous digest: sha256:` + `C`×64
  - `northflank-deploy: failed: zzmark-25`
- The reference smoke output, `full`:
  - 11 pass lines named `health`, `mcp-key`, `admin-no-token`, `admin-smoke-token`, `tool-list`, `service-info`, `account`, `key-status`, `upload`, `persistence`, `playback`, then `smoke: passed`.
  - Interleaved, all ignored: `::add-mask::zzmark-link-26`, `smoke: check 1 health: pass zzmark-27`, `smoke: check 01 zzmark: pass`, `smoke: check 4 ZZMARK: pass`, `smoke: note zzmark-28`, `smoke: passed zzmark-29`.
  - The lines use `\r\n` in one variant.
- Reference deploy:
  - Result `{ ok: true, step: null, detail: null }`, and `main(['summary'], …)` resolves to 0.
  - Calls in order: `readFile` deploy path, `readFile('shared/migrations/meta/_journal.json')`, `readFile` smoke path, `appendFile` summary path. No `git` call.
  - The out lines are C27's, with `previous digest: sha256:a…`, `new digest: sha256:b…` and `schema state: 0002_settings_access`, the 11 check lines, `smoke result: passed`, then `summary passed`.
  - The appended text equals C28's form exactly, the full table included.
- Reference rollback:
  - `git` is called once with exactly `['show', 'refs/tags/v1.5.0:shared/migrations/meta/_journal.json']`, and the schema is `0003_upload_lifecycle`. No `readFile` of `JOURNAL_PATH`.
  - `SUMMARY_ROLLED_BACK_FROM` set to `v1.5.0;zzmark`, `1.5.0`, `--output=zzmark` or `''` makes no git call. The schema shows `unreadable` (or `missing` for `''`), and the run fails `summary-config (SUMMARY_ROLLED_BACK_FROM)`.
- Mode `smoke`:
  - No digest or schema lines, no read of `SUMMARY_DEPLOY_OUTPUT` (set to a path whose read would throw), no `git`.
- Criterion 3 cases, each changing one input:
  - Each env value missing, and invalid with a `zzmark` marker, gives the C22 detail and the word shown.
  - The deploy file rejects, or is over the limit: both digests are `unreadable`, and the run fails `summary (previous-digest)`.
  - The previous digest line is absent: `missing`.
  - Two `new digest` lines: `unreadable`, failing `summary (new-digest)`.
  - Every journal variant: `unreadable`, failing `summary (schema)`.
  - Smoke:
    - exit `''`: `not run`, and the smoke file is not read;
    - exit `1` with one `fail` line: `failed`, table row `fail`;
    - exit `0` but `smoke: failed`: `failed`;
    - exit `0`, `smoke: passed`, check 7 absent: `failed`, with row `| 7 | - | missing |` and line `summary smoke check 7: missing`;
    - exit `2` with `smoke: refused: zzmark-word`: `refused`, no table, and the word is never printed;
    - `basic` with checks 1 to 3: `passed`;
    - `basic` with a check 4 line: `unreadable`;
    - out-of-order or duplicate numbers, two final lines, or a check after the final line: `unreadable`;
    - exit `00` or `abc`: `failed` for `00`, `unreadable` plus `summary-config (SUMMARY_SMOKE_EXIT)` for `abc`.
  - In each failing case, every other fact is still printed and appended, and the code is 1.
- Write cases:
  - `appendFile` rejects: the out lines are all printed, then `failed: summary-write`, code 1.
  - `GITHUB_STEP_SUMMARY` missing: no append.
  - A `deps` member that is not a function: `failed: error`, with no read made.
- No-leak (criterion 4): in every case, no `out` line, `err` line, appended text, result or exit code holds `zzmark`.
- Command line, spawned with a built-from-scratch env:
  1. `summary` in a temp working directory holding `shared/migrations/meta/_journal.json` (copied from the deploy fixture), a deploy file, a smoke file and an empty summary file. It exits 0, and the summary file holds C28's text.
  2. The same as a rollback, in a temp git repository (`git -c user.name=t -c user.email=t@example.invalid`) where tag `v1.5.0` holds the rollback fixture. Its schema line is `0003_upload_lifecycle`.
  3. `SUMMARY_MODE=zzmark`: exit 1, the stderr line `northflank-deploy: failed: summary-config (SUMMARY_MODE)`, and no marker.

**Traceability.**
- Criterion 1 (deploy schema = last journal tag at the deployed commit): C23 step 2 (deploy), C25, C27 line 7, C28; C30's reference deploy, the fixture journals and their malformed variants, and command-line test 1.
- Criterion 2 (rollback schema via `git show`, injected): C22 (`SUMMARY_ROLLED_BACK_FROM`), C23 step 2 (rollback, fixed argument list), C25; C30's reference rollback, its refused values and git failure variants, and command-line test 2.
- Criterion 3 (version, both digests, start time, each smoke check; unreadable named, never guessed): C22, C24, C26, C27, C28, and the `missing` and `unreadable` words; C30's criterion 3 cases.
- Criterion 4 (nothing else reaches the summary): C24's and C26's exact-match rules, C29, and the never-read Northflank env (Proxy); C30's `zzmark` markers in env values, paths, deploy output (next to the digest lines), smoke output (next to the check lines), journal fields and git output, checked over `out`, `err` and the appended text in every case.

Team lead's notes on approval:
TASK-24.4 records the run's start time in an early step, captures only the stdout of the deploy and smoke steps under runner.temp, and makes the summary step run after a failed smoke without a status function (the smoke step records its exit status and does not fail the job).
TASK-24.5's rollback prints C7's two digest lines, and its checkout holds refs/tags/<rolled_back_from>.

**Clarifications by the Team lead, 2026-12-09, after Blind Test Writing:**
- A7 (C22, C27): when `SUMMARY_DEPLOY_OUTPUT` is `''`, both digest lines show `missing`; when it is invalid, both show `unreadable`. Its file is not read in either case.
- A8 (C23 step 3): the smoke file is read only when `SUMMARY_SMOKE_EXIT` is valid and not `''`, and `SUMMARY_CHECKS` and `SUMMARY_SMOKE_OUTPUT` are valid.
- A9 (C23, C25): the `MAX_INPUT_CHARS` limit on the journal is applied by C23 before `parseJournal`; `parseJournal` may apply it too. A `readFile` or `git` that throws synchronously counts as a rejection: `unreadable`, not `error`.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit d984f5e5f4c11fa3ef482398d268faf3682b2667, 2026-12-09T13:35:21Z.

Task Way: Contract First. Referee Rounds: 1 (green, 914/914; root npm test 1258/1258). Joined work: TASK-24.3-referee dce2f87 (tests b2beaf6, code 3aafbd2). The worktrees started at 8a36663, the commit that records the start, one commit after d984f5e; the code is the same.
<!-- SECTION:NOTES:END -->
