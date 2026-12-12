---
id: TASK-93.1
title: A mutation run can be narrowed to the tests that reach its mutations
status: Done
assignee: []
created_date: '2026-12-12T07:27:10Z'
updated_date: '2026-12-12T07:43:37Z'
labels: []
dependencies: []
parent_task_id: TASK-93
ordinal: 177000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-89, with the time gap of TASK-71. File: shared/scripts/mutate.mjs; tests in new files under shared/tests/unit/. Way Signals: 1 yes, the command line is an interface that the Reviewer's and the Edge-case Tester's profiles and every agent's mutation run use; 2 no; 3 yes, what a caller sees on a wrong argument or a run that could not test is an error across that boundary; 4 yes; 5 no. Task Way: Contract First.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 With --integration-only, the baseline and every mutation run the integration project only; --unit-only still runs the unit project only; the two together are refused with exit code 2 and the usage line. Proof: the Task's tests, run with pnpm exec vitest run --project unit <the new test file>
- [x] #2 With --tests <path>, which may be given more than once, the baseline and every mutation run only the named test files, in each project that runs. Proof: the Task's tests
- [x] #3 Named test files that match no test are refused before any mutation, with exit code 2: such a run never reports a mutation as survived or killed. Proof: the Task's tests
- [x] #4 Without the new options, the runner reports and exits as before: killed, SURVIVED, invalid and error lines, and exit codes 0, 1 and 2. Proof: the Task's tests
- [x] #5 The header of mutate.mjs gives the new options, and says that the integration project runs only for a mutation the unit project did not kill, so that a kill by the unit project says nothing about the integration tests. Proof: the header's lines, and a test that reads the usage line the runner prints
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
# Task Contract: TASK-93.1, a mutation run can be narrowed to the tests that reach its mutations

Approved by the Team lead in Task Contract Examination, 2026-12-12. The facts its writer marked as not run were run
by the Team lead on Node 26.15.0 and Vitest 5.1.2 and hold as written: `parseArgs` answers `--tests` with no value with
`Option '--tests <value>' argument missing` (C3); a mutations file that is not an array, or not JSON, ends with an
uncaught error and exit code 1 (C11); the `invalid` detail for a `find` that is no string (C8); `fullName` inside
`describe` blocks (C8, corrected). The `Left <scratch root> in place` line (C11) is this file's own code, not run.

Written by the Implementer, from `shared/scripts/mutate.mjs` at 2dd855e (174 lines), the Task's five criteria, and the
"Repair Milestone 2 (TASK-93)" notes. No earlier Task Contract wrote clauses for this file, so this contract cites none.
TASK-93.2 (`--root`) and TASK-93.3 (signals) change the same file later; nothing here is theirs, and nothing here needs
to be undone for them.

The interface is the command line of `node scripts/mutate.mjs`, what it prints on stdout and stderr, its exit code, and
what it leaves on disk. Paths below written `shared/...` are relative to the repository the runner's own file stands
in, never to the current directory.

## Terms

- **The runner:** `<repo>/shared/scripts/mutate.mjs`, started as `node <path to it> <args>`.
- **`<shared>`:** the folder one level above the runner's own folder (`path.resolve(<runner's folder>, '..')`).
  **`<repo>`:** the folder above `<shared>`. Both come from the runner's own location, not from the current directory.
- **Allowed projects:** the Vitest projects the options allow, always in this order: `unit` then `integration`.
  No option: `unit`, `integration`. `--unit-only`: `unit`. `--integration-only`: `integration`.
- **Run projects:** the allowed projects, less each project that no `--tests` path matches (clause 6). Without
  `--tests`, the run projects are the allowed projects.
- **A project's test files:** the files that project of `<shared>/vitest.config.ts` collects (its `include` and
  `exclude`), each named by its path relative to `<shared>` with `/` as separator, e.g. `tests/unit/a.spec.ts`.

## Command line

**C1. The usage line.** The runner prints this exact line, on stderr, as the last line of every refusal of the command
line (C3):

```
Usage: node scripts/mutate.mjs <mutations.json> [--unit-only | --integration-only] [--tests <path>]... [--skip-test <pattern>]
```

The header of `mutate.mjs` holds the same text after `Usage: ` on a line of its own, as `//   ` followed by that text
(three spaces after `//`, like line 3 today):

```
//   node scripts/mutate.mjs <mutations.json> [--unit-only | --integration-only] [--tests <path>]... [--skip-test <pattern>]
```

So a test can take the printed usage line, drop `Usage: `, and find it in the file's text.

**C2. The options.**

| Option | Value | Meaning |
|---|---|---|
| `<mutations.json>` | exactly one positional | As today: the mutations file, resolved from the current directory |
| `--unit-only` | none | As today: the allowed projects are `unit` |
| `--integration-only` | none (new) | The allowed projects are `integration` |
| `--tests <path>` | a path; may be given more than once (new) | Narrows each run project to the named test files (C5, C6) |
| `--skip-test <pattern>` | a regular expression | As today; combines with every other option |

Options and the positional may come in any order (as `node:util` `parseArgs` allows today). The same `--tests` path given
twice is allowed and runs that file once.

**C3. Refusals of the command line.** Each prints one or more message lines and then the usage line (C1) on stderr,
prints nothing on stdout, exits with code 2, and creates no `<repo>/.review-mutate-*` folder:

| Input | Message line (stderr, before the usage line) |
|---|---|
| `--unit-only` and `--integration-only` together, in either order | `--unit-only and --integration-only cannot be used together.` |
| `--tests ''` (an empty value), with or without other `--tests` | `--tests needs a non-empty path.` |
| No positional, or more than one (unchanged) | `Provide exactly one mutations file.` |
| `--skip-test ''` (unchanged) | `--skip-test needs a non-empty regular expression.` |
| An unknown option, or an option that needs a value given none, such as `--tests` last (unchanged in kind) | The message of Node's `parseArgs`, e.g. `Unknown option '--bogus'. ...` or `Option '--tests <value>' argument missing` |

The tests pin the first two rows by their exact message; for the others they pin only exit code 2 and the usage line as
the last stderr line.

## Which projects run

**C4. Projects for the baseline and for each mutation.** The baseline runs each run project once without mutations,
in order (`unit`, then `integration`), and stops at the first that does not pass. Each mutation runs the run projects in
the same order and stops at the first project that fails or could not run; a project after it is not run for that
mutation. So:

| Options | Baseline runs | A mutation runs |
|---|---|---|
| none | `unit`, then `integration` | `unit`; `integration` only when `unit` passed |
| `--unit-only` | `unit` | `unit` |
| `--integration-only` | `integration` | `integration` |

With `--tests`, the table holds with the run projects of C6 in place of the allowed projects. A mutation that `unit`
kills never reaches `integration`, so its kill says nothing about the integration tests (C12).

**C5. `--tests` narrows each run project to the named files.** With `--tests`, each Vitest run of a project, the
baseline's and each mutation's, runs only those named test files that are that project's test files (C6), and every
test in them that `--skip-test` does not exclude. A test file not named does not run.

- **Paths:** relative to `<shared>`, like a mutation's `file`, e.g. `--tests tests/unit/a.spec.ts`. Before matching,
  each `\` is read as `/` and one leading `./` is dropped, so `tests\unit\a.spec.ts` and `./tests/unit/a.spec.ts` name
  the same file. A path that is absolute, or holds a `..` segment, matches no test file.
- **How they reach Vitest:** for each run project, the runner passes the named paths that are that project's test files
  as positional file filters of `vitest run --project <name>`, in the scratch copy (C13). Vitest's file filter selects
  every test file whose path contains the filter as a substring (run, see the report), so a test file whose path
  contains a named path (`tests/unit/x/tests/unit/a.spec.ts` for `tests/unit/a.spec.ts`) runs too. This contract
  accepts that, and the tests do not pin it either way.

**C6. Matching, and a project with no named file.** A `--tests` path matches a project when, after C5's normalising, it
equals one of that project's test files. Then:

- **A run project:** an allowed project that at least one `--tests` path matches. An allowed project no path matches is
  not run, for the baseline or for any mutation, and prints nothing.
- **Example:** no `--unit-only` or `--integration-only`, and `--tests tests/unit/a.spec.ts` only: the run projects are
  `unit` alone; the baseline and every mutation run `unit` with that one file, and `integration` never runs.
- **Both:** `--tests tests/unit/a.spec.ts --tests tests/integration/b.spec.ts`, no other option: `unit` runs
  `a.spec.ts` only, then `integration` runs `b.spec.ts` only, for the baseline and every mutation, with C4's stop rule.

**C7. Refusal when a named path matches no test file.** When one or more `--tests` paths match no allowed project, the
run is refused before the baseline and before any mutation:

- stderr gets one line per such path, in the order given on the command line, and nothing else from the runner:
  `No test file of the <projects> project matches --tests <path>.`, where `<path>` is the path as given (before C5's
  normalising) and `<projects>` is the allowed projects joined by ` or `: `unit or integration`, `unit` or
  `integration`.
- No usage line, nothing on stdout (no result line, no summary, no `Survivor:` line), exit code 2.
- The scratch copy, if the runner made one to find the test files, is removed as at a normal end (C13).
- This holds also when other `--tests` paths do match: one path that matches nothing refuses the whole run. The reason: a
  mistyped path among several would otherwise narrow the run silently, and a mutation the intended file kills would be
  reported as survived.
- Examples: `--unit-only --tests tests/integration/b.spec.ts` is refused (`... of the unit project ...`); `--tests
  src/add.ts`, `--tests tests/unit/missing.spec.ts` and `--tests tests/unit` are refused; `--tests ../shared/tests/unit/a.spec.ts`
  is refused.

## What the runner prints and exits with (criterion 4: unchanged by this Task)

None of the lines below changes in this Task, except that `<projects>` in a `SURVIVED` line names the run projects (C8),
which without the new options are what they were. Without `--integration-only` and `--tests`, the runner prints and
exits exactly as at 2dd855e.

**C8. Result lines,** one per mutation on stdout, in the order of the mutations file, as soon as that mutation is done:

```
<result padded with spaces to 8 characters> <file>: <label> (<detail>)
```

- `<file>` is the mutation's `file` as written in the mutations file. `<label>` is its `note`, or, without a `note`,
  `JSON.stringify` of the first 50 characters of its `find` (e.g. `"a + b"`, with the quotes).
- Any line break in the whole line is printed as the two characters `\n`.

| Result | Line, with an example from a run at 2dd855e | When |
|---|---|---|
| `killed` | `killed   src/add.ts: add subtracts (unit: add adds)` | A run project failed. `<detail>` is `<project>: ` then the `fullName` of each failed test in Vitest's JSON report (for a test outside any `describe`, its title; inside `describe` blocks, their titles and the test's title joined by one space, e.g. `outer inner adds`; run by the Team lead), joined by `, `; a failed file with no failed test gives `<path relative to the copy's shared/> (suite failure)` instead. An integration kill reads `(integration: integration add)` |
| `SURVIVED` | `SURVIVED src/mul.ts: mul no-op (unit and integration)` | Every run project passed. `<detail>` is the run projects joined by ` and `: `unit and integration`, `unit`, or `integration` |
| `invalid` | `invalid  src/add.ts: "nothere" (find occurs 0 times)` | `<detail>` is one of: `file is missing or outside the copy`; `find and replace must be strings, and find must not be empty`; `find occurs <n> times` (n other than 1). Nothing runs for it |
| `error` | `error    vitest.config.ts: breaks integration (integration did not run: <tail>)` | A run project could not run (no JSON report, or a non-zero exit with no failed test or suite). `<tail>` is the last 5 lines of the Vitest process's error, stdout and stderr, trimmed, joined by space, vertical bar, space |

**C9. Summary,** on stdout after the last result line: an empty line, then

```
<n> mutations: <k> killed, <s> survived, <i> invalid, <e> errors.
```

then, for each survivor in order, `Survivor: <file>: <label>`. Example at 2dd855e:

```

5 mutations: 1 killed, 1 survived, 2 invalid, 1 errors.
Survivor: src/mul.ts: mul no-op
```

**C10. Baseline failure.** When a run project does not pass without mutations, stderr gets
`Baseline failed: the <project> project does not pass without mutations.` and then one line: the failed test names as
in C8's `killed` detail (without the `<project>: ` prefix), or the Vitest output for a project that could not run. No
project after it runs, no mutation runs, nothing goes to stdout, and the exit code is 2. Example:
`Baseline failed: the integration project does not pass without mutations.` / `integration add`.

**C11. Exit codes.** 0 when every mutation was killed (also for an empty list); 1 when at least one survived, was
invalid or was an error; 2 for a refused command line (C3), a refused `--tests` (C7), a failed baseline (C10), or a
scratch copy whose `node_modules` link could not be removed safely (stderr `Left <scratch root> in place: its
node_modules link could not be removed safely.`, unchanged). A mutations file that is not a JSON array, or not
readable JSON, ends the process with an uncaught error as today (exit 1); this Task does not change or pin that.

## Header (criterion 5)

**C12. The header of `mutate.mjs`** (its leading `//` comment block) gives:

- the usage line of C1;
- `--integration-only`: the baseline and every mutation run the integration project only;
- `--tests <path>`, repeatable: paths relative to `shared/`; each project runs only the named files that are its test
  files; a project with no named file is not run; a path that is no test file of an allowed project refuses the run
  with exit code 2 before any mutation;
- in words close to these: **the integration project runs only for a mutation the unit project did not kill, so a kill
  by the unit project says nothing about the integration tests**; to learn whether the integration tests kill a
  mutation, run it with `--integration-only` (with `--tests` to keep it short);
- the exit code line, with the `--tests` refusal among the causes of 2.

Proof is the header's lines, read by the Team lead, and the C1 test.

## Surroundings: what a test fixture must hold

The tests do not run the runner on this repository (it would start its own tests again). They copy `scripts/mutate.mjs`
into a fixture repository in a temp folder and start it with `node`. The runner, now and after this Task, needs:

**C13. What the runner resolves, reads and writes.**

- From its own location: `<shared>` and `<repo>` (Terms). It reads the mutations file from the current directory, and
  nothing else outside `<shared>`.
- It copies `<shared>` to `<repo>/.review-mutate-<12 lowercase hex characters>/shared`, leaving out every file or folder
  at any depth named `node_modules` or `dist` or whose name starts with `.review-`. It links
  `<copy>/node_modules` to `<shared>/node_modules` (a symlink on Linux) and runs every Vitest process with the copy as
  its working directory.
- It starts Vitest as `node <copy>/node_modules/vitest/vitest.mjs run --project <name> --no-cache --no-fsModuleCache
  --fsModuleCachePath=.mutate-cache --configLoader=native --reporter=json --outputFile=.mutate-report.json`, plus
  `-t <pattern>` for `--skip-test` and the file filters of C5. These flags keep Vitest from writing into the linked
  `node_modules` (see the report: without `--no-fsModuleCache` Vitest 5.1.2 writes `node_modules/.vitest-cache`).
- At the end it removes the link, then the whole `<repo>/.review-mutate-*` folder; on success, a refusal of C7 or a
  failed baseline alike, the fixture repository holds afterwards exactly what it held before. It never writes in
  `<shared>` itself.

**C14. What the fixture must hold** (it ran in this shape on Node 26.15.0 and Vitest 5.1.2):

- `<tmp>/repo/shared/scripts/mutate.mjs`, a byte copy of the file under test.
- `<tmp>/repo/shared/node_modules`, a symlink to the real `shared/node_modules` (it holds `vitest/vitest.mjs` and
  `vitest/config`). The fixture never writes into it.
- `<tmp>/repo/shared/package.json` with `"type": "module"`.
- `<tmp>/repo/shared/vitest.config.ts`, loadable by Node's own TypeScript stripping (`--configLoader=native`), that
  imports `defineConfig` from `vitest/config` and defines two projects named exactly `unit` and `integration`, e.g.
  `include: ['tests/unit/**/*.spec.ts']` and `include: ['tests/integration/**/*.spec.ts']`. The fixture's integration
  project needs no database and no `TEST_DATABASE_URL`.
- Tiny source files under `src/` and spec files under `tests/unit/` and `tests/integration/` that import them
  (`../../src/add.ts`), and a mutations JSON file anywhere, passed by path.
- A writable `<tmp>/repo`, where the runner makes and removes its copy.

Started from inside a Vitest unit test (`spawnSync(process.execPath, [runner, mutations])`), this works: a run of the
baseline of two tiny projects and one mutation took about 1.7 s. Each test starts Vitest several times, so a test keeps
to one or two mutations and sets its timeout well above Vitest's 5 s default.

## Tests

The tests go in a new file, `shared/tests/unit/mutate-narrowing.spec.ts`, and the fixture builder in a support module,
`shared/tests/support/mutate-fixture.ts`, which TASK-93.2's and TASK-93.3's test files will import. They run with
`pnpm exec vitest run --project unit tests/unit/mutate-narrowing.spec.ts` from `shared/`. C13 and C14 are what the
fixture rests on; C13's "leaves the fixture as it was" is pinned through C7's and C8's tests, and nothing else in them
needs a test of its own.

| Criterion | Clauses |
|---|---|
| 1 | C2, C3 (first row), C4 |
| 2 | C5, C6 |
| 3 | C7 |
| 4 | C8, C9, C10, C11 |
| 5 | C1, C12 |

The tests pin, with no cross product: C3's two new refusals; C4's three rows (that `--integration-only` runs only
`integration` for baseline and mutation, shown by an integration kill and a `(integration)` survivor; that `--unit-only`
does not reach integration); C5 and C6 (an unnamed test file does not run, shown by a mutation only it kills surviving;
a project with no named file is not run, shown by `SURVIVED ... (unit)`); C7 once with a single unmatched path, once
with one unmatched among matched paths, and once with a path in the wrong project for `--unit-only`, each showing exit
2, the message, an empty stdout and no `.review-mutate-*` left; C8 to C11 once each without the new options; C1 by the
printed usage line and the header.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 918bf02 on task-93-mutation-runner, 2026-12-12T07:30Z. Task Way: Contract First.

Contract: approved after the Team lead ran its four unrun facts (C8 corrected for names inside describe). Referee Round 1: green (joined at 4b19ec3 on task-93.1-referee). Task commit: 9d39a6e. Proof: pnpm exec vitest run --project unit tests/unit/mutate-narrowing.spec.ts, 21 passed, run by the Team lead on the Milestone's branch; header read against C12. Beyond the contract: a failed listing of test files refuses the run with 'Could not list the test files: ...' and exit code 2; a repeated unmatched --tests path is reported once. Tests share shared/tests/support/mutate-fixture.ts, which the next two Tasks' tests import.
<!-- SECTION:NOTES:END -->
