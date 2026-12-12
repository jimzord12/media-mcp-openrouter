# The mutation runner runs both test projects for every mutation, and its header does not say it stops at the first that fails

- **State:** Closed, fixed by Repair Milestone 2 of Pit Stop 5 (TASK-93, PR #120): Machinery Improvement Order TASK-89 is done. The runner takes `--integration-only` and `--tests <path>`, refuses a path that matches no test, leaves its own tests out of a whole-unit run, and its header says a kill by the unit project says nothing about the integration tests. Before that: Ordered: the Manager decided Fix Now on the owner's behalf (Pit Stop after Milestone 2 of v1-video-submissions, experiment package the owner approved on 11 December 2026): done with the mutation runner's order, TASK-71; Machinery Improvement Order TASK-89
- **Written by:** Team lead, Milestone 2 of v1-video-submissions (TASK-66), 12 December 2026, from the reports of the Edge-case Tester (Edge-case Search) and the Reviewer (Round 1)
- **Ratings (Pit Stop after Milestone 2 of v1-video-submissions):** Impact Major, Complexity Medium, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 2 of v1-video-submissions):** card 3 of 5; the Manager recommends Fix Now
- **Related:** `2026-12-03-mutation-runner-follow-ups.md`, which gathers every gap of the mutation runner so that one order fixes them together. These are two more.

## What happened

- **Where:** Harden's Edge-case Search and Review Round 1 of Milestone 2 of `v1-video-submissions`, with `shared/scripts/mutate.mjs`.
- **The time.** For each mutation the runner runs the unit project and then the integration project, whole. With this Milestone's tests that is about 55 seconds a mutation. The Reviewer ran 48 mutations in about 45 minutes of its 2,730 seconds; the Edge-case Tester ran 27. Most of these mutations were in code only the integration project tests, so the unit run added nothing, and a mutation in one file ran all 36 integration files. The runner has `--unit-only` but no way to run only the integration project, or only named test files.
- **The first failure.** For a mutation the unit project catches, the runner does not run the integration project. The header of `mutate.mjs` does not say so. The Edge-case Tester read a kill as "caught by the unit tests and the integration tests", and had to read the script to learn that a mutation killed by a unit test says nothing about the integration tests.
- **Waiting.** A foreground `sleep` is blocked in this session, so an agent waiting on a long run in the background polls with bounded loops.

## What it cost

About 45 minutes of the Reviewer's run and a similar share of the Edge-case Tester's 1,918 seconds, and one wrong reading of a result, found before it reached a report.

## What would have prevented it

- An option to run one project only (`--integration-only`), or to name the test files a mutation list runs (`--tests <pattern>`), so a mutation in `videos/` runs the files that import it.
- One line in the header of `mutate.mjs`: the integration project runs only for a mutation the unit project did not kill.
