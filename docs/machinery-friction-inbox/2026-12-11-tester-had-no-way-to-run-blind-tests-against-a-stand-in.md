# A Tester that checks its blind tests against a stand-in has no set way to do it, and one put a probe file in its worktree

- **State:** Closed, duplicate (Pit Stop after Milestone 1 of v1-video-submissions, 2026-12-11) of `2026-12-11-blind-tests-against-a-stand-in-need-a-copy-of-the-package.md`: the same stand-in copy, and a `pnpm exec` in it that rewrote the worktree's dependency metadata. Its "Seen again" line there carries this report on
- **Written by:** Team lead, from the Tester's report, Milestone 1 of batch v1-video-submissions (TASK-65.2), 2026-12-11
- **Seen again:** 2026-12-11, Implementer of TASK-65.2, Code Writing: its first probe command tried to copy a probe file into its worktree, to import the project's packages. Auto mode's safety check refused the command, nothing was written, and it ran its later probes from the scratch folder. Its brief said never to put a probe in the worktree.

## What happened

In Blind Test Writing the Task's code does not exist, so new tests in `shared/` fail at import, which shows little. To show that its tests fail for the right reason and can pass, the Tester of TASK-65.2 built a stand-in in its scratch folder: a copy of `shared/` with the contract applied. The Team lead's brief allowed this ("if you can do so cheaply") and gave no method.

- The stand-in had no installed dependencies, so the Tester linked its `node_modules` to the worktree's. `pnpm exec` there ran an install pass that rewrote the worktree's `node_modules/.modules.yaml` and `.pnpm/lock.yaml` (nothing tracked by Git). After that it ran the stand-in's tools by path.
- For a check of a library's behaviour it copied a probe file into the worktree's `shared/` for a moment, and removed it. `docs/CONVENTIONS.md` ("Throwaway files") says such a file is never in a worktree. The file was never committed, and the worktree was clean when the Team lead read it.
- A scratch copy of `shared/` alone cannot run `tests/integration/smoke-live.spec.ts`, which looks for the repository root above `shared/`.

## What it cost

Some of the Tester's time, an untracked change in the worktree's installed dependencies, and a break of the rule on throwaway files, because a script outside `shared/` cannot import the project's packages by name.

## What would have prevented it

The conventions saying how a scratch copy that runs the project's tools is made (for example a copy of the whole repository set up as "A new worktree" says, never a link to another copy's `node_modules`), and how a probe that needs the project's packages is run from the scratch folder.
