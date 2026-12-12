---
id: TASK-93.3
title: A stopped mutation run leaves nothing behind in the checkout
status: Done
assignee: []
created_date: '2026-12-12T07:27:12Z'
updated_date: '2026-12-12T08:19:55Z'
labels: []
dependencies: []
parent_task_id: TASK-93
ordinal: 179000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Order TASK-71, the signal gap. File: shared/scripts/mutate.mjs; tests in a new file under shared/tests/unit/. Way Signals: 1 yes, the command line is an interface that the Reviewer's and the Edge-case Tester's profiles and every agent's mutation run use; 2 no; 3 yes, what a caller sees on a wrong argument or a run that could not test is an error across that boundary; 4 yes; 5 no. Task Way: Contract First.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 On SIGINT or SIGTERM, during the baseline or a mutation, in either mode, the runner stops the test run it started, removes its scratch copy by the same safe steps as at a normal end, and exits with code 130 after SIGINT and 143 after SIGTERM. Proof: the Task's tests
- [x] #2 A stopped run prints one line that says it was stopped and how many mutations it had finished, and prints no summary that could be read as a full result. Proof: the Task's tests
- [x] #3 The checkout is unchanged by a stopped run: no file of it differs, and its node_modules is still there. Proof: the Task's tests
- [x] #4 The header says that a stopped integration run can leave a scratch database and roles on the test server, which the runner does not remove. Proof: the header's lines
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
# Task Contract: TASK-93.3, a stopped mutation run leaves nothing behind in the checkout

Approved by the Team lead in Task Contract Examination, 2026-12-12. Of the facts its writer marked as not run, the
Team lead ran these on Node 26.15.0 and Vitest 5.1.2, and they hold: started with `spawn` from inside a Vitest worker
and sent SIGTERM, Vitest exited with code 143 in 8 ms and `node --test` with code 1 in 7 ms, and the process running
the test file was gone 3 s later in both (C4, C10); `vitest list --filesOnly` sent SIGTERM while starting ended at once
by the signal (`code=null signal=SIGTERM`), and by itself it ends in about 0.35 s (C3). Not run, and recorded in the
Milestone Notes with their sources: a stop signal after the last test process (C2, Node's documentation) and
everything about Windows (C9, Node's documentation; no Windows machine here).

Written by the Implementer, from `shared/scripts/mutate.mjs` at 803ab6a (385 lines, TASK-93.1 and TASK-93.2 built), the
Task's four criteria, the "Repair Milestone 2 (TASK-93)" notes, Node's documentation for v26.15.0 (`doc/api/process.md`
and `doc/api/child_process.md`), and runs on Node 26.15.0 and Vitest 5.1.2 in a throwaway folder (the report lists the
commands). The facts about Node, Vitest and `node --test` below were run unless the report marks them as not run.

This contract builds on TASK-93.1's (C1 to C14) and TASK-93.2's (C1 to C11). It cites their clauses as
`TASK-93.1 C<n>` and `TASK-93.2 C<n>`, in their latest form, writes out in full each one it changes (the exit codes, the
removal, the header, the fixture), and restates none it leaves.

**Why the Task exists (run at 803ab6a's shape):** today the runner waits for each test process in `spawnSync` and has
no signal listener. A SIGINT or SIGTERM sent to it then ends it at once by Node's default (the parent sees
`code=null signal=SIGTERM`), its `finally` never runs, `<repo>/.review-mutate-<hex>/` stays with its `node_modules`
link, and the test process it was waiting for keeps running, orphaned. A listener does not help while `spawnSync`
waits: with a SIGTERM listener installed, a SIGTERM sent during `spawnSync` ran no listener at all, and the process
ended with code 0 once the child ended (run). So the test processes must be started with `spawn`, without blocking.

## Terms

- **`<repo>`, `<shared>`, the runner, root mode, shared mode:** as in TASK-93.1's and TASK-93.2's Terms.
- **The scratch root:** `<repo>/.review-mutate-<12 lowercase hex>`, the folder the runner creates: in shared mode it
  holds the copy of `<shared>` (TASK-93.1 C13), in root mode it is the copy of the repository (`<copy>`, TASK-93.2 C6).
- **A test process:** a process the runner starts and waits for: in shared mode the Vitest process of the `--tests`
  listing (`vitest list`, TASK-93.1 C6) and of each project run (`vitest run`, TASK-93.1 C13); in root mode the
  `node --test` process of each run (TASK-93.2 C7). Not the processes a test process starts in turn (Vitest's workers
  and its `vitest-watchdog`, `node --test`'s one process per test file): those are its **descendants**.
- **A stop signal:** SIGINT or SIGTERM received by the runner's own process, whether sent to it alone (`kill <pid>`,
  `process.kill(pid, ...)`) or to its whole process group (Ctrl+C in a terminal).
- **A stopped run:** a run in which the runner received a stop signal that C2 says it acts on.
- **A finished mutation:** a mutation whose result line (TASK-93.1 C8, TASK-93.2 C8) has been printed. An `invalid`
  mutation counts, as it prints a result line.

## Without a signal

**C1. Nothing changes without a stop signal.** A run that receives no stop signal prints every line, writes and removes
every file, and exits with every code exactly as TASK-93.1 C1 to C14 and TASK-93.2 C1 to C11 say, in both modes. Only
the text of the exit codes clause (C7) and of the header (C8) grows, by the stopped run. The test processes' outcomes
(passed, failed, could not run) are decided as today from their exit status, their output and their report, and the
`error` tail is the same last five lines of their error, stdout and stderr: starting them with `spawn` instead of
`spawnSync` changes none of that. The existing tests of `mutate-narrowing.spec.ts` and `mutate-root.spec.ts` pass
unchanged.

## A stop

**C2. When the runner acts on a stop signal.**

- **Listening:** the runner listens for SIGINT and SIGTERM from just before it begins the scratch copy (after its command
  line is accepted and the mutations file is read) until it exits. The listeners stay installed to the end, so after
  that point neither signal ends the runner by Node's default, not even during the removal.
- **Before that point** the runner has made nothing on disk. A stop signal there ends it by Node's default handler
  (its parent sees `code=null` and the signal); this contract does not change or pin that.
- **The first stop signal decides.** The run is stopped by the first SIGINT or SIGTERM received while a test process is
  running or still to be started. A second stop signal of either kind, received while the runner is stopping, is
  ignored: it changes neither the stop line (C5) nor the exit code (C7), and it does not shorten the wait of C4.
- **After the last test process has ended** (the last mutation's run, or the run whose outcome ends the run early: a
  `--tests` refusal, a listing that could not run, a failed baseline), a stop signal changes nothing: the runner prints,
  removes and exits as without it. Node's documentation says such a signal may not even reach the listener: "Signal
  events are emitted asynchronously, so Node.js may exit before the listener is called if the event loop is otherwise
  empty." (`doc/api/process.md`, "Signal events").

**C3. What a stop does, by where it arrives.** In every case below the runner stops the running test process (C4),
prints the stop line (C5), removes the scratch root (C6) and exits with C7's code. Only these cases differ:

| A stop signal arrives | What differs |
|---|---|
| While the copy is being made (synchronous work, where no listener runs) | Nothing is lost: the signal is handled at the runner's next wait, after the copy and its link are complete (run: a SIGTERM sent during 1.2 s of synchronous work ran the listener 3 ms after it ended). A test process may have been started by then; it is stopped at once. The stop line reads `after 0 of <n>` |
| During the `--tests` listing (shared mode) | No `No test file of the ... project matches --tests ...` line and no `Could not list the test files: ...` line is printed. `after 0 of <n>` |
| During the baseline | No `Baseline failed: ...` line, whatever the stopped process ended with. No mutation runs. `after 0 of <n>` |
| During a mutation's test run, in either project, or between two mutations | No result line for the mutation in progress, whatever its test process ended with; no later mutation runs. `after <k> of <n>`, `<k>` the result lines already printed. The mutated file stays mutated in the copy or is restored, either way: the copy is removed whole |

In root mode the `--tests` check (TASK-93.2 C5) starts no process, so it is part of the first row's synchronous work.
With an empty mutations list, a stop during the baseline gives `after 0 of 0 mutations.`

**C4. Stopping the test process.**

- **The signal:** the runner sends SIGTERM to the running test process alone (`child.kill('SIGTERM')`), whichever stop
  signal it received. It sends nothing to the descendants itself.
- **The wait:** it waits for the test process's `exit` event. When the process has not exited 10 seconds after the
  SIGTERM, the runner sends it SIGKILL and waits for its `exit` again. So a stop never waits longer than about
  10 seconds for the test process, plus the removal.
- **Ignored:** the test process's exit code, signal, output and report files are not looked at; nothing of its output is
  printed. When it has already exited by itself (as under Ctrl+C, which signals it too), the runner sends nothing and goes
  on to the stop line.
- **What the tools do with SIGTERM (run, Node 26.15.0, Vitest 5.1.2; as an aid, not an interface):**

| Test process | Exit after SIGTERM to it alone | Its descendants |
|---|---|---|
| Vitest (`run` with the fixture's config, default pool: one forked worker process per file, plus a `vitest-watchdog` process) | Exits by itself within about 15 ms with code 143 (code 130 after a SIGINT), also while its worker is blocked in synchronous code. Once, under a group SIGTERM followed by the runner's SIGTERM, it ended with `code=null signal=SIGTERM` | Vitest's watchdog SIGKILLs every worker when the Vitest process goes, also when it is SIGKILLed: the worker was dead (a zombie) within 100 ms in every run |
| `node --test` (one process per test file) | Exits by itself within about 10 ms with code 1 (the same after a SIGINT) | It ends its file processes itself: dead within 100 ms, also when the test was blocked in synchronous code. **After a SIGKILL of `node --test`, its file process kept running** (still alive 10 s later, then killed by the probe) |

- **What is promised:** the test process has ended when the runner prints the stop line. Its descendants end with it
  when it ends on the SIGTERM, which both tools do in every run made; this is what the tests check (C10). **Not
  promised:** the descendants after the 10-second SIGKILL. Vitest's watchdog still ends Vitest's workers then (run), but
  a `node --test` file process is left running. Nor is it promised that a descendant has ended before the scratch root is
  removed: on Linux a dying worker does not hinder the removal; on Windows it is not run (C9).
- **Ctrl+C in a terminal** signals the whole foreground process group, so the test process and its descendants get the
  SIGINT too and end by themselves (Vitest with code 130, `node --test` with code 1; the watchdog ignores SIGINT on
  purpose and kills the workers). In six runs of a stand-in runner started as a group leader and sent a group SIGINT, the
  runner's listener ran before the test process's `exit` event every time (by 6 to 10 ms). Whichever comes first, C3
  holds: no result line and no baseline line for the run in progress.

**C5. The stop line.** A stopped run prints exactly one line about the stop, on **stderr**, after its test process has
ended and before the removal:

```
Stopped by <signal> after <k> of <n> mutations.
```

- `<signal>` is `SIGINT` or `SIGTERM`, the first stop signal (C2). `<k>` is the count of finished mutations (Terms),
  `<n>` the number of entries in the mutations file (the length of its array). `mutations` stays plural, as in TASK-93.1
  C9's summary. Examples: `Stopped by SIGINT after 1 of 3 mutations.`, `Stopped by SIGTERM after 0 of 1 mutations.`
- **stdout** holds exactly the result lines already printed, each printed as its mutation finished (TASK-93.1 C8), and
  nothing after them: no empty line, no summary line, no `Survivor:` line.
- **stderr** holds the stop line and, only when C6's step 2 applies, the `Left ... in place` line after it; nothing
  else from the runner, and nothing of the stopped test process.

**C6. Removal at every end (changes TASK-93.1 C13's last bullet and TASK-93.2 C9: a stopped run added, both modes).** On
every end that made the scratch root, in shared mode and in root mode, whether all killed, a survivor, a `--tests`
refusal, a failed baseline or a stopped run, after the test process has ended:

1. When the runner made the `node_modules` link (always in shared mode; in root mode when `<repo>/node_modules` exists),
   it is removed as a link (unlinked), never what it points to.
2. When something is still at the link's place after that, or the link was made and the folder it pointed to
   (`<shared>/node_modules`, or `<repo>/node_modules` in root mode) no longer exists, stderr gets
   `Left <scratch root> in place: its node_modules link could not be removed safely.` (with the absolute path), the
   scratch root stays, and the exit code is 2 (C7).
3. Otherwise the scratch root is removed whole, and only when its parent is `<repo>` and its name starts with
   `.review-mutate-`.

Afterwards, without step 2, the checkout holds exactly what it held before the run, its `node_modules` folders and links
included (the runner never writes in `<shared>`, in `<repo>/node_modules` or in the folder a link points to), and no
`.review-mutate-*` folder.

**C7. Exit codes (changes TASK-93.1 C11 as TASK-93.2 C8 left it).** Always a plain exit code, never an end by signal,
once the runner listens (C2):

| Code | When |
|---|---|
| 0 | Every mutation was killed; also an empty list |
| 1 | At least one mutation survived, was invalid or was an error |
| 2 | A refused command line (TASK-93.1 C3, TASK-93.2 C3), a refused `--tests` (TASK-93.1 C7, TASK-93.2 C5), a failed baseline (TASK-93.1 C10, TASK-93.2 C8), or a scratch root left in place (C6 step 2), **also in a stopped run**: a link into the checkout left behind needs the caller's attention more than the stop does |
| 130 | A run stopped by SIGINT, wherever the stop arrived (C3), the baseline included |
| 143 | A run stopped by SIGTERM, likewise |

A mutations file that is not a JSON array, or not readable JSON, ends the runner with an uncaught error (exit 1) before
it listens, as today; this Task does not change or pin that. A parent sees 130 and 143 as `code` with `signal` null
(run: a listener that sets the code ends the process with `code=143 signal=null`).

## Header (criterion 4)

**C8. The header of `mutate.mjs` (changes TASK-93.2 C10).** Its leading `//` block gives everything TASK-93.2 C10 lists,
the usage line unchanged, and also, in words close to these:

- **A stop:** on SIGINT (Ctrl+C) or SIGTERM the runner stops the test run it started, removes its scratch copy as at a
  normal end, prints `Stopped by <signal> after <k> of <n> mutations.` on stderr and no summary, and exits with 130
  after SIGINT or 143 after SIGTERM.
- **What a stop leaves:** a stopped integration run can leave on the `TEST_DATABASE_URL` server what its tests had
  created and not yet dropped: scratch databases (`media_test_<hex>`, made by `createTestDatabase` in
  `tests/integration/helpers.ts`, and `media_roles_<hex>`, made by `createRoleDatabase` in
  `tests/support/database-roles.ts`) and that helper's login roles (`media_migrator_<hex>`, and `media_service_<hex>`
  or the prefix a test gives). The runner does not remove them; drop them by hand.
- **Windows:** only Ctrl+C is handled there. A SIGTERM or a kill from another process ends the runner at once and
  leaves the scratch copy, to be removed by hand: remove its `node_modules` junction first, never what it points to.
- The exit code line with 130 and 143 added, and with "2 ... also when the copy is left in place".

Proof is the header's lines, read by the Team lead.

## Windows

**C9. What the contract promises on Windows (not run: no Windows machine here).** From Node's documentation for
v26.15.0:

- `doc/api/process.md`, "Signal events": "`'SIGINT'` from the terminal is supported on all platforms, and can usually be
  generated with Ctrl+C". So Ctrl+C in a console runs the runner's SIGINT listener, and C2 to C7 hold for it: the stop
  line, the removal by C6 (the junction unlinked first), exit code 130.
- The same page: "`'SIGTERM'` is not supported on Windows, it can be listened on." and "Windows does not support signals
  so has no equivalent to termination by signal, but Node.js offers some emulation with `process.kill()`, and
  `subprocess.kill()`: Sending `SIGINT`, `SIGTERM`, and `SIGKILL` will cause the unconditional termination of the target
  process". So on Windows a "SIGTERM", or a SIGINT sent by another process with `process.kill`, terminates the runner
  without running any listener: its scratch copy stays. **Promised on Windows: Ctrl+C only.**
- `doc/api/child_process.md`, `subprocess.kill()`: "On Windows, where POSIX signals do not exist, ... `'SIGKILL'`,
  `'SIGTERM'`, `'SIGINT'` and `'SIGQUIT'` terminate the process forcefully and abruptly (similar to `'SIGKILL'`)". So the
  runner's SIGTERM of C4 ends a Windows test process at once, without Vitest's own handling; Vitest's watchdog then
  ends its workers, and under Ctrl+C every process on the console gets the Ctrl+C anyway. Whether a just-killed worker
  whose working folder is in the copy makes the removal fail on Windows is not known; not promised.
- The stop tests do not run on Windows (C10), as `process.kill(pid, 'SIGINT')` there terminates the runner without its
  listener.

## What a test needs

**C10. The fixture for stop tests (extends TASK-93.1 C14 and TASK-93.2 C11, which hold).** The tests reuse
`shared/tests/support/mutate-fixture.ts`. Its `run` waits in `spawnSync` and cannot signal the runner mid-run, so the
Tester adds to the support module, without copying or redefining what it holds:

- **A non-blocking start:** start the runner as `run` does (same `node <runner> <args>`, current directory `tmp`, the
  added environment) but with `spawn`, returning at once a handle that gives the runner's pid, a way to send it a
  signal, and a promise of its end: `code`, `signal`, `stdout`, `stderr` and their lines, as `MutateRun` gives them plus
  `signal`. The signal goes to the runner's process alone (`process.kill(pid, signal)`), not to a group.
- **A known point without a guessed sleep: a marker file.** A fixture test file that, when the run reaches it, writes a
  marker file at an absolute path outside `<repo>` (e.g. `<tmp>/marker.json`, written to a temporary name and renamed,
  so it is never read half written) holding `{ "pid": process.pid, "ppid": process.ppid }`, and then waits forever
  (`await new Promise(() => {})`), with its own timeout far above the spec's (Vitest: a per-test timeout such as
  600 000 ms; `node --test` has none by default). The spec polls for the marker (e.g. every 50 ms, failing after a
  limit such as 60 s) and sends the signal once it exists. To stop during a mutation and not during the baseline, the
  file waits only when a source file says so, e.g. `src/hang.ts` holding `export const hang = false;`, which the
  mutation turns to `true`; to stop during the baseline, it waits unconditionally.
- **No process left behind,** checked by each stop test: in the marker, `pid` is the process running the test file
  (Vitest's worker, or `node --test`'s file process) and `ppid` is the test process (Vitest, or `node --test`; run: the
  fixture's Vitest config forks one worker whose parent is the Vitest process). When the runner has exited, the `ppid`
  process is gone (the runner waited for it, C4), and the `pid` process has ended within 10 seconds. A process counts as
  ended when `process.kill(pid, 0)` throws `ESRCH`, or when `/proc/<pid>/stat` shows state `Z`: an orphaned descendant
  stays a zombie until the system reaps it, which took up to 1.6 s here (run).
- **Cleanup on failure:** when a stop test fails or times out, its cleanup (e.g. `onTestFinished`) sends SIGKILL to the
  runner and to the marker's `pid` and `ppid` that are still alive, before the fixture is removed. A scratch root left by
  a failed test is inside `<tmp>`, so `remove()` takes it: `fs.rmSync(..., { recursive: true, force: true })` removes a
  link inside the tree as a link and leaves what it points to (run).
- **Skipped on Windows** (`it.skipIf(process.platform === 'win32')` or the like), by C9.

Each stop test starts Vitest or `node --test` two or three times and waits a second or two; keep to one or two
mutations, and set the spec's timeout well above Vitest's 5 s default.

## Tests

The tests go in a new file, `shared/tests/unit/mutate-stop.spec.ts`, run with
`pnpm exec vitest run --project unit tests/unit/mutate-stop.spec.ts` from `shared/`, and import the fixture from
`shared/tests/support/mutate-fixture.ts`. TASK-93.1's and TASK-93.2's clauses cited here as context get no new test.

| Criterion | Clauses |
|---|---|
| 1 | C2, C3, C4, C6, C7 |
| 2 | C5 |
| 3 | C6, C10 |
| 4 | C8 |

The tests pin, with no cross product (three stop tests, each a few seconds):

- **SIGINT during a shared-mode mutation:** three mutations, the first killed, the second the one that waits; the signal
  once its marker exists. stdout lines are exactly the one `killed` line; stderr lines are exactly
  `Stopped by SIGINT after 1 of 3 mutations.`; `code` 130 and `signal` null; the fixture's snapshot equals the one taken
  before (its `shared/node_modules` link included) and holds no `.review-mutate-*`; the marker's processes have ended
  (C10).
- **SIGTERM during a root-mode baseline,** with `writeRootPackage()` so the copy links a real `<repo>/node_modules`, and a
  root test file that waits unconditionally: stdout empty; stderr exactly `Stopped by SIGTERM after 0 of 1 mutations.`
  (no `Baseline failed` line); `code` 143, `signal` null; snapshot equal, `<repo>/node_modules` and its files included;
  the marker's processes ended.
- **A stop with the link not removable (C6 step 2, C7's 2):** shared mode, SIGTERM during a mutation whose waiting test
  file first replaces `<copy>/node_modules` in its own working folder (unlinks the link, after checking with `lstat` that
  it is one, and makes an empty folder there) before writing the marker. stderr lines are exactly the stop line, then
  `Left <scratch root> in place: its node_modules link could not be removed safely.`; exit code 2; the real
  `shared/node_modules` the fixture links to still holds `vitest/vitest.mjs`.
- **Not pinned by a test:** a stop during the copy or the `--tests` listing (C3's first two rows), a second signal (C2),
  a signal after the last test process (C2), the 10-second SIGKILL (C4: no fixture test process can ignore SIGTERM, as
  the test process is Vitest or `node --test` itself), Ctrl+C to the process group (C4; the Proof Walk runs it in a
  terminal), and Windows (C9). C1 is pinned by the existing runner tests passing unchanged. C8 is read by the Team lead.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit c5fb6b7 on task-93-mutation-runner, 2026-12-12T08:00Z. Task Way: Contract First.

Contract: approved after the Team lead ran the signal facts from inside a Vitest worker; the Windows facts and a signal after the last test process are recorded in the Milestone Notes as not run. Referee Round 1: green (joined at 0b8b543 on task-93.3-referee; the stop tests passed in 4 runs of 4). Task commit: 5dd9125. Proof: pnpm exec vitest run --project unit tests/unit/mutate-stop.spec.ts tests/unit/mutate-root.spec.ts tests/unit/mutate-narrowing.spec.ts, 42 passed, run by the Team lead on the Milestone's branch; header read against C8. Not pinned by a test, as the contract says: a stop during the copy or the listing, a second signal, the 10-second SIGKILL, Ctrl+C to the process group (the Proof Walk runs one).
<!-- SECTION:NOTES:END -->
