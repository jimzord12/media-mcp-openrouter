---
id: TASK-93.2
title: The mutation runner mutates root code against root test files
status: Done
assignee: []
created_date: '2026-12-12T07:27:11Z'
updated_date: '2026-12-12T07:59:57Z'
labels: []
dependencies: []
parent_task_id: TASK-93
ordinal: 178000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-71, the root gap. File: shared/scripts/mutate.mjs; tests in a new file under shared/tests/unit/. Way Signals: 1 yes, the command line is an interface that the Reviewer's and the Edge-case Tester's profiles and every agent's mutation run use; 2 no; 3 yes, what a caller sees on a wrong argument or a run that could not test is an error across that boundary; 4 yes; 5 no. Task Way: Contract First.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 With --root, a mutation's file is relative to the repository root and lies outside shared/; it is mutated in a scratch copy, never in the checkout, and a file that is missing, in shared/ or outside the copy is reported as invalid. Proof: the Task's tests
- [x] #2 With --root, the baseline and every mutation run the root test files that --tests names with node --test; --root without --tests, or with --unit-only or --integration-only, is refused with exit code 2 and the usage line. Proof: the Task's tests
- [x] #3 A root mutation is reported as killed with the names of the failed tests, SURVIVED, invalid or error, and the run exits 0, 1 or 2, by the same rules as a shared/ mutation. Proof: the Task's tests
- [x] #4 The runner removes its root copy at the end and leaves the checkout's node_modules untouched. Proof: the Task's tests
- [x] #5 The header says how root mode is called and what it does not do: it does not build the Worker, so a test that reads dist/ is not for it. Proof: the header's lines
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
# Task Contract: TASK-93.2, the mutation runner mutates root code against root test files

Approved by the Team lead in Task Contract Examination, 2026-12-12. Of the facts its writer marked as not run, the
Team lead ran two on Node 26.15.0 and Vitest 5.1.2, and both hold: with `--skip-test '^adds'` the runner's Vitest form
does not skip `adds wrong` inside `describe('outer')` (the mutation is killed by `outer adds wrong`), while `^outer`
skips it (C2); a `node --test` started from inside a Vitest test and killed by its test file with `SIGKILL` leaves a
report with no final summary (C7, C8). Not run: the Windows junction for the root link (C6), which no Linux session
can run; it is the call shared mode already makes, and the Milestone Notes record it as not run.

Written by the Implementer, from `shared/scripts/mutate.mjs` at 823fb54 (249
lines, TASK-93.1 built at 9d39a6e), the Task's five criteria, the "Repair Milestone 2 (TASK-93)" notes, and runs of
`node --test` on Node 26.15.0 (the CI workflows pin Node 26). The facts about `node --test` below were run; the report
lists the commands.

This contract builds on TASK-93.1's (C1 to C14, kept in that Task's entry). It cites those clauses as `TASK-93.1 C<n>`,
writes out in full each one it changes, and restates none it leaves. Without `--root`, the runner behaves exactly as
TASK-93.1 C1 to C14 say, except where C1, C2 and C3 below change the usage line, the options table and the refusals.
TASK-93.3 (signals) changes the same file later; nothing here is its.

## Terms

- **`<repo>`, `<shared>`, the runner:** as in TASK-93.1's Terms; both folders come from the runner's own location.
- **Root mode:** a run with `--root`. **Shared mode:** a run without it (TASK-93.1).
- **`<copy>`:** in root mode, `<repo>/.review-mutate-<12 lowercase hex characters>`, the scratch copy of the whole
  repository (C6). In shared mode the scratch root of TASK-93.1 C13 is unchanged.
- **`root`:** the name root mode prints wherever shared mode prints a project name (`unit` or `integration`): in the
  `killed`, `SURVIVED` and `error` details, the baseline failure line, and the `--tests` refusal line.
- **Normalised path:** a path from the command line or a mutation's `file`, with each `\` read as `/` and one leading
  `./` dropped, as TASK-93.1 C5 normalises.

## Command line

**C1. The usage line (changes TASK-93.1 C1).** Every refusal of the command line (C3) prints, as its last stderr line,
exactly:

```
Usage: node scripts/mutate.mjs <mutations.json> [--unit-only | --integration-only | --root] [--tests <path>]... [--skip-test <pattern>]
```

The header holds the same text after `Usage: ` on a line of its own, as `//   ` followed by that text, in place of
today's line 3:

```
//   node scripts/mutate.mjs <mutations.json> [--unit-only | --integration-only | --root] [--tests <path>]... [--skip-test <pattern>]
```

**C2. The options (changes TASK-93.1 C2).**

| Option | Value | Meaning |
|---|---|---|
| `<mutations.json>` | exactly one positional | Unchanged: the mutations file, resolved from the current directory. In root mode each mutation's `file` is relative to `<repo>` (C4) |
| `--unit-only` | none | Unchanged. Refused with `--root` (C3) |
| `--integration-only` | none | Unchanged. Refused with `--root` (C3) |
| `--root` | none (new) | Root mode: the mutations are of root files, and the baseline and every mutation run the `--tests` files with `node --test` in `<copy>` (C4 to C9) |
| `--tests <path>` | a path; may be given more than once | Shared mode: unchanged (TASK-93.1 C5 to C7). Root mode: required; a root test file, relative to `<repo>` (C5) |
| `--skip-test <pattern>` | a regular expression | Shared mode: unchanged. Refused with `--root` (C3) |

Options and the positional may come in any order, as today. In root mode the same `--tests` path given twice, also
when it is written differently but normalises to the same path, runs that file once.

`--skip-test` is refused in root mode, not mapped to `node --test --test-skip-pattern`, because the two do not mean the
same (run, see the report): Vitest's `-t` tests the pattern against a test's full name only, while Node tests it against
the test's own name and against its full name, so `^adds` skips a test `adds wrong` inside `describe('outer')` under
Node and not under the runner's Vitest form. A root test the run must leave out is left out by not naming its file.

**C3. Refusals of the command line (changes TASK-93.1 C3: three rows added).** Each prints its message line and then the
usage line (C1) on stderr, prints nothing on stdout, exits with code 2, and creates no `<repo>/.review-mutate-*` folder.
TASK-93.1 C3's five rows hold unchanged, in root mode too. The new rows:

| Input | Message line (stderr, before the usage line) |
|---|---|
| `--root` with `--unit-only`, `--integration-only`, or both | `--root cannot be used with --unit-only or --integration-only.` |
| `--root` with no `--tests` | `--root needs at least one --tests path.` |
| `--root` with `--skip-test`, whatever its value | `--skip-test cannot be used with --root.` |

When one command line has more than one problem, each gives its line, in this order: TASK-93.1 C3's lines in their
current order, then the three rows above in the order shown, then the usage line. The tests pin each new row alone, by
its exact message, the usage line as the last stderr line, an empty stdout, exit code 2 and no `.review-mutate-*`
folder; they do not pin the order of several problems.

## Root mode

**C4. A mutation's `file` in root mode, and when it is `invalid` (changes TASK-93.1 C8's `invalid` row, for root mode
only).** A mutation's `file` is a path relative to `<repo>`, outside `shared/`, such as `src/media.js` or
`scripts/build.mjs`; it is mutated in `<copy>`, never in the checkout. The runner checks, in this order, and the first
check that fails gives the `invalid` detail; nothing runs for an invalid mutation:

| Case | Example `file` | `invalid` detail |
|---|---|---|
| Not a string, absolute, or with a `..` segment | `../outside.js`, `/etc/hosts` | `file is missing or outside the copy` |
| Its normalised path is `shared` or starts with `shared/` | `shared/src/add.ts`, `./shared/src/add.ts` | `file is in shared/: mutate it without --root` |
| No such entry in `<copy>`, not a regular file, or its real path (links followed) is outside `<copy>` | `src/missing.js`; `src` (a folder); `dist/app.js`, `.git/HEAD` (not copied, C6); `node_modules/fixture-pkg/index.js` (through the link to the checkout's `node_modules`) | `file is missing or outside the copy` |
| `find` or `replace` not a string, or `find` empty | | `find and replace must be strings, and find must not be empty` (unchanged) |
| `find` occurs other than once | | `find occurs <n> times` (unchanged) |

The second row is checked on the name, before the file is looked for: `shared/src/missing.ts` is `in shared/`, not
`missing`. In shared mode a mutation's `file` stays relative to `<shared>` and none of this changes.

**C5. `--tests` in root mode.** Each `--tests` path names one root test file, relative to `<repo>`, e.g.
`--tests tests/add.test.mjs`. After `<copy>` is made (C6) and before the baseline, the runner checks every path. A path
is accepted when its normalised form is not absolute, holds no `..` segment, is not `shared` and does not start with
`shared/`, and names a regular file in `<copy>` whose real path is inside `<copy>`. Otherwise the run is refused, as
TASK-93.1 C7 refuses a path that matches no test file:

- stderr gets one line per refused path, in the order given on the command line, each path once, and nothing else from
  the runner: `No test file of the root project matches --tests <path>.`, where `<path>` is the path as given (before
  normalising).
- No usage line, nothing on stdout, exit code 2, and `<copy>` and its link are removed as at a normal end (C9).
- One refused path among accepted ones refuses the whole run.
- Examples refused: `--tests tests/missing.test.mjs`; `--tests tests` (a folder); `--tests dist/x.test.mjs` (not
  copied); `--tests shared/tests/unit/a.spec.ts`; `--tests ../repo/tests/add.test.mjs`.

The check is needed, not a nicety: `node --test a.test.mjs missing.test.mjs` runs `a.test.mjs`, ignores the missing
file and exits 0 (run), so a mistyped path would narrow the run silently.

**C6. The root copy and what root mode writes (root mode's counterpart of TASK-93.1 C13, which holds unchanged in
shared mode).**

- **What is copied:** everything under `<repo>`, less each file, folder or link, at any depth, named `.git`,
  `node_modules` or `dist`, or whose name starts with `.review-`, into `<copy>` = `<repo>/.review-mutate-<12 lowercase
  hex>`. So `<copy>/shared/`, `<copy>/docs/`, `<copy>/.github/` and the root files are there, and a root test that reads
  them finds them; a root test that needs `.git` or a built `dist/` fails the baseline (C8). `shared/node_modules` is
  not copied and not linked in root mode.
- **Note for the Implementer (run):** `fs.cpSync(<repo absolute>, <repo>/.review-mutate-x, { recursive: true, filter })`
  throws `ERR_FS_CP_EINVAL` ("Cannot copy ... to a subdirectory of self") even when the filter leaves the copy out, so
  the copy cannot be made by one `cpSync` of `<repo>` with absolute paths.
- **The link:** when `<repo>/node_modules` exists, `<copy>/node_modules` is a link to it (a symlink on Linux, a
  junction on Windows, as in shared mode). When it does not exist, no link is made.
- **What it writes:** only inside `<copy>`: the copy itself, the link, its report file for each `node --test` run, and
  the mutated file. It never writes in the checkout, in `<repo>/node_modules` or in `<shared>`. At the end the fixture
  repository holds exactly what it held before (C9).
- **What it reads outside `<copy>`:** the mutations file, from the current directory, and what it copies.

**C7. How root tests run.** The baseline and each mutation run one process, with `<copy>` as its working directory:

```
<process.execPath> --test --test-reporter=<reporter> --test-reporter-destination=<report file in <copy>> <files>
```

- `<files>` are the accepted `--tests` paths (C5), normalised, deduplicated, in the order first given. `node --test` with
  named files runs those files and no other (run).
- **The reporter** is one the runner supplies, which writes to the report file what the runner needs: each failed test
  with its name, its nesting and its file, and the final summary. How it is supplied is the Implementer's choice: as a
  `data:text/javascript,...` URL (run: Node 26 loads a reporter from a `data:` URL, so no file is written), or as a
  module the runner writes inside `<copy>`. Nothing goes to the process's stdout from the reporter.
- **The environment** is the runner's own, without `NODE_TEST_CONTEXT`. The reason (run): with `NODE_TEST_CONTEXT` set,
  as it is inside a process that `node --test` started, `node --test` runs no file, prints `node:test run() is being
  called recursively within a test file. skipping running files.` and exits 0, which would make every mutation survive.
- **Outcomes:**

| Outcome | When |
|---|---|
| passed | The process exited with code 0 and the report holds the final summary and no failed test |
| failed | The process exited with code 1 and the report holds at least one failed test |
| could not run | Anything else: the process could not start, ended by a signal, exited with another code, or left no report, no final summary or, with code 1, no failed test |

- **The names of a failure,** for the `killed` detail (C8) and the baseline (C8), joined by `, `, in the order the
  report holds them:
  - A failed test or suite is named by its **full name**: the names of the suites and tests that enclose it, outermost
    first, then its own, joined by one space, like Vitest's `fullName` (e.g. `outer inner adds wrong`; a top-level
    `test('add adds')` gives `add adds`).
  - Left out: a failure whose only cause is a failed subtest or a cancelled parent (Node's failure types
    `subtestsFailed` and `cancelledByParent`). So a failed `it` inside two `describe`s gives one name, not three; a
    `before` hook that throws in `describe('hooked')` gives `hooked`. When this leaves no name, every failed test's
    full name is given instead.
  - **A file that fails outside any test** (a syntax error, a failing import, an error thrown at load, a
    `process.exit` with a non-zero code) gives `<the file's path relative to <copy>, with /> (suite failure)`, e.g.
    `tests/add.test.mjs (suite failure)`, as TASK-93.1 C8 does for a Vitest suite failure.
- **What Node reports (run, Node 26.15.0, as an aid to the Implementer, not an interface):** each `test:fail` event's
  `data` holds `name`, `nesting`, `testId`, `parentId` and `file`; `testId` restarts at 1 in each file, so a parent is
  found by `file` and `parentId`. A file that fails outside any test is one `test:fail` at nesting 0 named by the path
  as given on the command line, whose `details.error` has `failureType: 'testCodeFailure'`, `cause: 'test failed'` and
  an `exitCode` key (no test's error has one). A failed test exits `node --test` with 1; so do a syntax error, a failing
  import and a missing file named alone.

## Results, summary, exit codes

**C8. Lines in root mode (changes TASK-93.1 C8 and C10 for root mode; TASK-93.1 C9 and C11 hold as written).** The
result line has TASK-93.1 C8's form, `<result padded to 8> <file>: <label> (<detail>)`, with `<file>` the mutation's
`file` as written, the same `<label>` and the same `\n` rule. In root mode:

| Result | Example line | `<detail>` |
|---|---|---|
| `killed` | `killed   src/add.js: add subtracts (root: add adds)` | `root: ` then the names of C7. A nested test: `(root: outer inner adds)`. A broken import: `(root: tests/add.test.mjs (suite failure))` |
| `SURVIVED` | `SURVIVED src/mul.js: mul no-op (root)` | `root` |
| `invalid` | `invalid  shared/src/add.ts: "a + b" (file is in shared/: mutate it without --root)` | One of C4's details |
| `error` | `error    src/add.js: kills the test runner (root did not run: )` | `root did not run: <tail>`, `<tail>` as in TASK-93.1 C8: the last 5 lines of the process's error, stdout and stderr, trimmed, joined by ` \| `. The example is a mutation that makes a test file kill its parent `node --test` with `SIGKILL`: the process ends by a signal with no output (run), so the tail is empty |

- **Summary:** TASK-93.1 C9, unchanged, e.g. `3 mutations: 1 killed, 1 survived, 1 invalid, 0 errors.` and
  `Survivor: src/mul.js: mul no-op`.
- **Baseline failure:** when the baseline does not pass, stderr gets
  `Baseline failed: the root project does not pass without mutations.` and then one line: the names of C7 (without
  `root: `), or, when it could not run, the process's output (error, stdout, stderr) trimmed. Nothing on stdout, no
  mutation runs, exit code 2, `<copy>` removed. Example: `Baseline failed: the root project does not pass without
  mutations.` / `reads the built worker`.
- **Exit codes:** TASK-93.1 C11, with C3's new refusals and C5's refusal among the causes of 2. Empty list: exit 0.

**C9. Removal at the end of a root run (changes TASK-93.1 C13's last bullet, for root mode).** On every end that made
`<copy>`, whether all killed, a survivor, a C5 refusal or a failed baseline:

1. When the link was made, it is removed as a link (unlinked), never what it points to.
2. When something is still at `<copy>/node_modules` after that, or the link was made and `<repo>/node_modules` no
   longer exists, stderr gets `Left <copy> in place: its node_modules link could not be removed safely.` (with `<copy>`
   the absolute path), `<copy>` stays, and the exit code is 2. This is TASK-93.1 C11's line with `<copy>` as the
   scratch root.
3. Otherwise `<copy>` is removed whole, and only when its parent is `<repo>` and its name starts with
   `.review-mutate-`.

Afterwards the checkout holds exactly what it held before the run, its `node_modules` included, and no
`.review-mutate-*` folder.

## Header (criterion 5)

**C10. The header of `mutate.mjs` (changes TASK-93.1 C12).** Its leading `//` block gives everything TASK-93.1 C12
lists, with the usage line of C1 in place of the old one, and also:

- where it says a mutation's `file` is relative to `shared/`, that with `--root` it is relative to the repository root
  and outside `shared/`;
- where it says the script copies only `shared/`, that this is without `--root`;
- `--root`: mutates root code, such as `src/` and `scripts/`, against root test files run with `node --test`; it needs
  `--tests`, each a root test file relative to the repository root, and refuses `--unit-only`, `--integration-only`
  and `--skip-test`; a `--tests` path that is no file in the copy, or is in `shared/`, refuses the run with exit code 2
  before any mutation;
- that root mode copies the repository less `.git`, every `node_modules`, `dist` and `.review-*` entry, links the root
  `node_modules`, and removes the copy at the end;
- **what it does not do:** it does not build the Worker, so a test that reads `dist/` (such as `tests/t01.test.mjs`) is
  not for it and fails the baseline; nor does a test that needs `.git`. Name only test files that need neither;
- the exit code line, with the `--root` refusals among the causes of 2.

Proof is the header's lines, read by the Team lead, and the C1 test of the usage line.

## What a test fixture must hold

**C11. The fixture for root mode (extends TASK-93.1 C14, which holds).** Root-mode tests reuse
`shared/tests/support/mutate-fixture.ts`. A root run needs no Vitest config and no `shared/node_modules` in the copy,
but the fixture's `shared/` part stays as it is: the runner must stand at `<repo>/shared/scripts/mutate.mjs`, and the
fixture's `shared/node_modules` link is left out of the copy by its name. The Tester adds to the support module, without
copying or redefining what it holds:

- a way to write files at paths relative to `<repo>`, outside `shared/`: `<repo>/package.json` with `"type": "module"`
  (so `src/*.js` are ES modules), tiny sources under `<repo>/src/`, test files under `<repo>/tests/` that use only
  `node:test` and `node:assert` (or a fixture package, below) and import `../src/...`, and files a root test reads
  (e.g. `<repo>/docs/x.md`, `<repo>/dist/app.js`);
- optionally a real `<repo>/node_modules` folder, not a link to the real root `node_modules`, holding one tiny package
  (`node_modules/fixture-pkg/package.json` with `"type": "module"` and `"exports"`, and `index.js`) that a root test
  imports; the fixture's `snapshot()` then covers it, and its `remove()` removes it with the rest;
- a way to start the runner with extra environment variables (for `NODE_TEST_CONTEXT`, C7).

The fixture repository is not a git repository and needs none. A root run of a baseline and one mutation of tiny files
takes well under a second of `node --test` time each; keep to one or two mutations per test, as TASK-93.1 C14 says.

## Tests

The tests go in a new file, `shared/tests/unit/mutate-root.spec.ts`, run with
`pnpm exec vitest run --project unit tests/unit/mutate-root.spec.ts` from `shared/`, and import the fixture from
`shared/tests/support/mutate-fixture.ts`. TASK-93.1's clauses cited here as context get no new test.

| Criterion | Clauses |
|---|---|
| 1 | C4, C6 |
| 2 | C1, C2, C3, C5, C7 |
| 3 | C7, C8 |
| 4 | C6, C9 |
| 5 | C10, C1 |

The tests pin, with no cross product:

- C1: the printed usage line equals the header's line (one test).
- C3: each of the three new rows alone, by exact message, usage line last, empty stdout, exit 2, no copy left.
- C4: one `invalid` mutation per distinct case: `shared/src/add.ts` (in shared/), `src/missing.js`, and
  `node_modules/fixture-pkg/index.js` (outside the copy, through the link); each with the fixture unchanged after.
- C5: a missing `--tests` file alone, a `shared/` path, and one refused path among accepted ones: each line, exit 2,
  empty stdout, no copy left.
- C6: a root test that reads `<repo>/docs/x.md` and `<repo>/shared/src/add.ts` passes the baseline; a root test that
  imports `fixture-pkg` passes the baseline (the link); a root test that reads `<repo>/dist/app.js` fails the baseline
  (dist is not copied).
- C7: an unnamed root test file does not run (a mutation only it kills survives); with `NODE_TEST_CONTEXT=child-v8` in
  the runner's environment, a mutation is still killed.
- C8: one line of each result: a top-level kill, a nested kill (`outer inner ...`), a suite failure from a syntax
  error, `SURVIVED ... (root)`, an `invalid`, and an `error` (pin only the prefix `root did not run:`); the summary
  once; the baseline failure lines and exit 2 once; exit 0 and exit 1 once each.
- C9: after a run with a `node_modules` link and after one without, the snapshot of the fixture repository equals the
  one taken before, and no `.review-mutate-*` folder is left.
- C10: read by the Team lead.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 9d39a6e on task-93-mutation-runner, 2026-12-12T07:45Z. Task Way: Contract First.

Contract: approved after the Team lead ran two of its three unrun facts; the Windows junction for the root link is recorded in the Milestone Notes as not run. Referee Round 1: green (joined at 359a8ab on task-93.2-referee). Task commit: c5fb6b7. Proof: pnpm exec vitest run --project unit tests/unit/mutate-root.spec.ts tests/unit/mutate-narrowing.spec.ts, 39 passed, run by the Team lead on the Milestone's branch; header read against C10. Beyond the contract: a failing todo test is not a failure (node --test exits 0 for it). Known and left: node --test reads its file arguments as glob patterns, so a --tests file whose name holds glob characters may select other files; the usage text stands twice in the tests (mutateUsage in the support module and a literal in mutate-narrowing.spec.ts), for the Polisher.
<!-- SECTION:NOTES:END -->
