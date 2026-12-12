# The mutation runner's header leaves two traps unnamed

- **State:** Closed, fixed by Repair Milestone 2 of Pit Stop 5 (TASK-93, PR #120): Machinery Improvement Order TASK-71 is done as the Repair's plan scoped it. The runner mutates root code with `--root`, and a run stopped by SIGINT or SIGTERM stops its tests and removes its copy; the two header traps were fixed earlier. Left out on purpose, as the plan says: telling an unrelated suite failure from a kill, and a recipe for lint on a copy. Before that: Ordered: the Manager decided Schedule on the owner's behalf (Pit Stop after Milestone 1 of v1-video-submissions, experiment package the owner approved on 11 December 2026): Complexity Medium, a change to a code tool that is a Milestone of its own; Machinery Improvement Order TASK-71. Before that: Open, seen again on 2026-12-10 (Repair Milestone 2 of the second Pit Stop, TASK-51), so it opened again, as its earlier closing reason said
- **Written by:** Team lead, TASK-7, 2026-12-03, from the reports of an Edge-case Tester (then named the tester), a Polisher and two Reviewers
- **Seen again:** 2026-12-06, Team lead, TASK-2 (fixture playback). Two new gaps, each met by more than one agent. The Edge-case Tester and both Reviewers each lost a run to an entry refused as "find occurs 2 times", because two variables in `shared/src/config.ts` use the same regex text. And the runner copies only `shared/`, so a test that read a file at the repository root failed the baseline until it was skipped by hand.
- **Seen again:** 2026-12-10, Edge-case Tester, Harden of Repair Milestone 2 of the second Pit Stop (TASK-51). `shared/scripts/mutate.mjs` reaches only `shared/`; the Milestone's code was root scripts (`scripts/check-links.mjs`, `scripts/guard-main.mjs`), and the Edge-case Tester's profile only says to name such mutations under NOT COVERED. The brief asked for root mutations at full depth, so it wrote a one-off runner in its scratch folder (96 mutants), which cost time. What would have prevented it: the mutation runner, or the Edge-case Tester's profile, covering root code.
- **Seen again:** 2026-12-11, Edge-case Tester, Harden of Milestone 3 (TASK-25), in `2026-12-11-mutation-runner-limits-in-harden.md`, closed as a duplicate of this one. Three more gaps: a suite failing for an unrelated reason counts as a kill; only the first killing project is reported; and lint on a copy needs a recipe (a `node_modules` link inside the copy made oxlint walk about 14 GB, and about 20 minutes were lost). The two header traps of 2026-12-06 are solved by fc9aa56 (TASK-43.3, PR #80).
- **Seen again:** 2026-12-11, Edge-case Tester, Harden of Milestone 1 of batch v1-deploy-fix (TASK-64). The Milestone changed only `scripts/northflank-deploy.mjs` at the root, which `shared/scripts/mutate.mjs` cannot reach, so the agent wrote a throwaway runner again (35 mutants). A root version of the runner would save every root Milestone that time. The Round 1 Reviewer of the same Milestone met it too, and wrote its own throwaway runner (25 mutants).
- **Seen again:** 2026-12-11, Team lead, Milestone 1 of batch v1-video-submissions (TASK-65), from the Edge-case Tester and the Round 1 Reviewer. Three things. The root again: both wrote a throwaway runner for `scripts/prune-build-images.mjs` (22 and 15 mutants), and the Proof Walk's breaks needed a driver of the agent's own. A new gap: the runner handles no signal, so the Reviewer's run, stopped by a time limit during the integration baseline, left one scratch database and two roles on the test server, which it found and dropped by hand; a handler that runs the same cleanup, and a note that a stopped integration run can leave roles behind, would have prevented it. And time: each mutation the unit tests miss reruns the whole integration project, so 34 mutations took about 35 minutes and 28 about 20.
- **Ratings (Pit Stop after Milestone 1 of v1-video-submissions):** Impact Major, Complexity Medium, Risk Medium. Skips: 0. Re-rated from Impact Minor, Complexity Small, Risk Low (Pit Stop after Milestone 1 of v1-shared-service): its later gaps cost Harden time in every Milestone
- **Triage Card (Pit Stop after Milestone 1):** card 12 of 18; the Manager recommends Fix Now
- **Triage Card (Pit Stop after Milestone 1 of v1-video-submissions):** card 4 of 16; the Manager recommends Schedule

## What happened

`shared/scripts/mutate.mjs` was used for about 240 mutations in TASK-7, and its users met the same few gaps: no way to skip a test that was left failing on purpose, a report that named the project and not the test that killed a mutation, no output until the end of a long run, a mutation list corrupted when it was written from a PowerShell double-quoted string, and a reviewer profile that still described its own copy recipe next to the runner. Separately, running `pnpm` inside the runner's scratch copy began reinstalling into the real `node_modules`; the script now runs Vitest through Node.

Those first gaps were decided on 2026-12-03 and carried out: all four items of the proposal went into the first slice of TASK-8, which is done, and the owner had the reviewer and tester profiles point at the runner. `shared/scripts/mutate.mjs` now has `--skip-test` and the header sentence on writing the list, and the reviewer profile uses the runner.

Still open are the two gaps seen again on 2026-12-06:

- A `find` text that occurs twice in a file is refused, and the header does not say how to make it unique.
- The runner copies only `shared/`, so a test that reads a file outside `shared/` fails the baseline, and the header does not say so.

## What it cost

In TASK-2, the Edge-case Tester and both Reviewers each lost a run to the repeated `find` text, and a test that read a file at the repository root had to be skipped by hand before the baseline passed.

## What would have prevented it

Two sentences in the header of `shared/scripts/mutate.mjs`: a multi-line `find` with surrounding context makes a repeated pattern unique; and tests must not read outside `shared/`, because the runner copies only `shared/`.

Carried over from [`docs/improvements/2026-12-03-mutation-runner-follow-ups.md`](../improvements/2026-12-03-mutation-runner-follow-ups.md).
