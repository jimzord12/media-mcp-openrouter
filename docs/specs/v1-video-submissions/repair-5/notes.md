# Milestone Notes of the Repair of Pit Stop 5

## Rejected options

- A guard on the tool for the Editing rule (TASK-72): the Manager's decision 28 chose a change to the rule.
- A new PowerShell form of the skills copy (TASK-83): this session has no PowerShell, and the Manager settled that the conventions hold only commands that were run. The PowerShell line stays, and a Friction Report keeps it open.
- A change to the cloud environment's setup script, which also refreshes `.claude/skills/`: on a fresh machine the copy is empty, and the owner is away to approve it.
- For the mutation runner (TASK-71): telling an unrelated suite failure from a kill, and a recipe for lint on a copy. [plan.md](plan.md) gives each reason.

## Traps

- **A side holds the project's own code and tests.** TASK-87's probe found the right PostgreSQL code in this project's integration tests. A scenario about a fact of an outside system does not judge whether the run knows the fact.
- **A run's record names its side in its first lines.** A judge reads a copy without them, in a file with a neutral name.

## Left out on purpose

- TASK-70, by the Manager's decision 29, and TASK-90 and TASK-91, which are not due.

## How the work is proven

Each Repair Milestone's evidence file names its proof, as [plan.md](plan.md) planned it.

## Repair Milestone 1 (TASK-92)

- **Rejected:** a rule for choosing between Proven by Observation and a probe. TASK-88's order names both and no criterion.
- **Trap: a fact the Team lead cannot run.** The Manager added its rule in Examine: it is checked against the system's documentation, cited in the clause, and recorded in the Milestone Notes as not run. Only the Team lead carries it from there to the Proof Walk's brief or to whoever makes the real call.
- **How the work is proven:** TASK-88 by its Behaviour Check, in [rulings-milestone-1.md](rulings-milestone-1.md); TASK-87 by Observation, after its probe was ruled right.

## Repair Milestone 2 (TASK-93)

- **Rejected: a test project of its own for the runner's tests.** They go in the unit project, under `shared/tests/unit/`, like every other test of `shared/`. A third project would keep them out of each mutation's unit run, but the runner would then need a way to run that project when it is itself mutated.
- **Rejected: building the Worker in root mode.** The friction was root scripts, four times. A root test that reads `dist/` is left out, and the header says so.
- **Trap: the runner's tests must not run the runner on this repository.** The runner copies `shared/` and runs its unit project, which holds the runner's own tests: a test that started the real runner would start itself again. The runner works on the repository its own file stands in, so a test copies `scripts/mutate.mjs` into a small fixture repository in a temp folder, with a fixture `vitest.config.ts`, two or three tiny tests and a link to the real `node_modules`.
- **Trap: each test of the runner starts Vitest several times,** once for the baseline and once for each mutation and project. A test keeps to one or two mutations, and its timeout is set above Vitest's default.
- **Trap: `spawnSync` blocks the signal handlers.** While the runner waits in `spawnSync`, Node runs no handler, so a stopped run needs the test run started without blocking.
- **Trap: a stopped integration run leaves what its tests created:** a scratch database and roles on the test server (`shared/tests/support/database-roles.ts`, `shared/tests/integration/helpers.ts`). The runner cannot know their names; the header says so.
- **Left out on purpose:** telling an unrelated suite failure from a kill, and a recipe for lint on a copy, as [plan.md](plan.md) says.
- **Fact not run: root mode's `node_modules` link on Windows** (TASK-93.2's contract, C6). The link is made by the call shared mode already makes, `fs.symlinkSync(<target>, <path>, 'junction')`, which no Linux session can run as a junction. Source: Node's `fs.symlink` documentation, "The `type` argument is only available on Windows and ignored on other platforms. It can be set to `'dir'`, `'file'`, or `'junction'`." The first root run on the owner's Windows machine runs it.
- **Facts not run: a stop on Windows, and a stop signal after the last test process** (TASK-93.3's contract, C9 and C2). Source for both: Node's documentation for v26.15.0, `doc/api/process.md`, "Signal events": "`'SIGINT'` from the terminal is supported on all platforms, and can usually be generated with Ctrl+C"; "`'SIGTERM'` is not supported on Windows, it can be listened on."; "Sending `SIGINT`, `SIGTERM`, and `SIGKILL` will cause the unconditional termination of the target process"; "Signal events are emitted asynchronously, so Node.js may exit before the listener is called if the event loop is otherwise empty." So on Windows the runner promises Ctrl+C only, and the stop tests are skipped there. The first mutation run stopped with Ctrl+C on the owner's Windows machine runs it.
- **Trap: `node --test` killed with SIGKILL leaves its test-file processes running;** with SIGTERM it ends them. So a stop sends SIGTERM first and SIGKILL only after 10 seconds, and what happens to the descendants then is not promised.
- **Decision: a stopped run whose `node_modules` link could not be removed safely exits 2, not 130 or 143.** A link into the checkout left behind needs the caller more than the stop does, and it keeps one rule for every end.
- **Trap: a unit run stopped while the runner's own tests run leaves `mutate-fixture-*` folders in the temp directory,** each with an inner scratch copy and a `node_modules` link. Vitest's watchdog kills its workers outright, so the fixture's cleanup never runs. It is outside the checkout, so outside the runner's promise; the Proof Walk's whole-unit stops leave the runner's own tests out with `--skip-test '^mutate\.mjs '` for this reason. Remove such a folder with its link first.
- **Trap: two signals sent back to back to a Node process can arrive in either order.** A test of "a second signal" must hold the runner in its stop first; the Edge-case Tester's first version failed about one run in six.
- **Harden: 14 of the Edge-case Tester's first 26 mutations of the runner survived the Tasks' tests;** 13 tests were added and all 14 are killed. Left unpinned, with reasons, in the Milestone's evidence: the 10-second SIGKILL, the failure-name fallback when every failure is a parent's, a signal after the last test process, Windows.
- **Decision after Review Round 1: the runner leaves its own tests out of the unit project's runs** (the three files `tests/unit/mutate-{narrowing,root,stop}.spec.ts`, named one by one since Round 2 so that a later spec whose name starts with `mutate-` is not dropped silently), unless the list holds a mutation of `scripts/mutate.mjs` or `--tests` is given. The Reviewer measured them at about 80% of the unit project's time (20 s of 21 s), paid by every whole-unit mutation run, against the point of TASK-89. Rejected again: a project of their own, which would put them out of the runner's reach. Measured after: about 5 s per unit run, against about 21 s.
- **Decision after Review Round 1: root mode refuses a `--tests` file that declares no test,** once the baseline has passed. `node --test` runs such a file as one passing test of its own, so every mutation survived. A real test or suite carries `entryFile` in the reporter's events; the test Node makes of a file with none does not.
- **After Review Round 2's approval, three optional findings were taken** and fixed with no Reviewer reading the fixes, for the Manager to check in Examine: the check for a root `--tests` file with no test compares real paths, not spellings (`tests/./add.test.mjs` was refused with a false message); the exclusion names the runner's three spec files; two of the Proof Walk's records were brought up to date.
- **Trap: `fs.cpSync` copies a relative symlink as an absolute link to its target in the source.** So in a root-mode copy a linked test file points outside the copy, and the runner refuses it before the baseline: no symlinked root test file can be named with `--tests`. A test pins the refusal.
- **Rejected: fixtures of the runner's tests inside the checkout** (under a `.review-*` folder), as the Reviewer offered. A killed `pnpm test` would leave links inside the checkout; in the temp directory a leftover harms nothing, and the header names it.
- **For Repair Milestone 3: the Machinery lines the runner's new options make stale** (the Polisher's list). `.claude/agents/edge-case-tester.md` Method step 2, "The runner reaches only `shared/`"; `.claude/agents/reviewer.md` "Mutation checks": the command line names neither `--integration-only`, `--tests` nor `--root`; the removal step's `<copy>\shared\node_modules` is wrong for a root-mode copy, whose link is `<copy>\node_modules`; "After a run that was interrupted" now holds only for a kill the runner could not handle or a `Left ... in place` end. `docs/CONVENTIONS.md` "Throwaway files" and `docs/project/decision-rights.md` point at those steps.
- **Trap: a plain Vitest run in a folder whose `node_modules` is a link writes its caches through the link** (`.vitest-cache`, `.vite`). Two contract writers met it in their probes. The runner's own runs pass the cache flags; a probe by hand must pass them too: `--no-cache --no-fsModuleCache --fsModuleCachePath=<local> --configLoader=native`.
- **Trap: `fs.cpSync` of the repository into a folder inside itself throws,** even when the filter leaves the target out, so root mode copies entry by entry. And `node --test` ignores a missing file among named ones and exits 0, so root mode checks the `--tests` paths itself.
- **Trap: `NODE_TEST_CONTEXT`.** With it set, `node --test` runs no file and exits 0; root mode removes it from the child's environment.
- **How the work is proven:** each Task's tests in `shared/tests/unit/`, and the Proof Walk, which runs the real runner on this repository: one project only, named test files, a root script, and a run stopped by a signal.

## Repair Milestone 3 (TASK-94)

- **Three Tasks, by what changes together:** the Editing rule (TASK-72 with TASK-82), the skills copy step (TASK-83), the mutation steps (TASK-74 with the lines Milestone 2 made stale). Built one after another: the first two both change `CLAUDE.md`.
- **All four orders are Proven by Observation,** as [plan.md](plan.md) says, so the Milestone has no Behaviour Check run. Two of them have a proof the Team lead runs itself: the new Bash copy step, and each Bash mutation step, both in a scratch copy of the repository, never in a worktree.
- **Trap: the copy step removes files.** Its proof shows what it removes and that it stops when run from the wrong folder or with no source.
- **The PowerShell forms are not changed** where no session here can run them: the skills copy step keeps its PowerShell line, and a Friction Report says it still merges.
