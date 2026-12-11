# The running example: Finish Line (fact sheet)

Read this before writing any example in the book. Every example must agree with it. Add a fact here *before* using a new one.

Source: the design book, [chapter 10](../10-golden-path.md) (Finish Line) and [chapter 15](../15-delivery-flow.md) (Milestone 2).

## The app

- A side-project tracker, built to get projects finished, for people who leave projects half done.
- The user **signs in with GitHub** and installs the Finish Line GitHub App on the repositories they choose (read-only).
- The app reads each repository's last push, last commit and open issues.
- Each project gets a **finish-line checklist**.
- **Only one project is active at a time**; the others are **Parked** or in the **Graveyard**, each with a reason.
- One button asks an LLM to suggest a smaller finish line.
- Not in it: time tracking, stats, writing to GitHub, webhooks, several active projects.

## In the factory

| Thing | Value |
|---|---|
| Project | `finish-line` |
| First Release Batch | `skeleton` (the walking skeleton: sign in with GitHub, list the user's repositories, deployed); branch `batch/skeleton` |
| Second batch | The rest of the app |
| M1 | Merged before the book's examples start |
| M2 | "List the user's repositories"; branch `m/2`; **three Tasks**, all Contract First; 28 Step instances, 4 of them machine Steps |
| Task 3 of M2 | "List the user's repositories, newest first" |

## Examples already used (keep them consistent)

- Reboot and usage limit happen during **Task 3's Code Writing** (chapter 4).
- The owner's fix request: "A parked project still shows as active." (4.6.1)
- Task 3's Refereeing: Round 1 ends `red-tester`; a Refereeing Fixes for the Tester; Round 2 ends `green` (1.6, 1.7, 1.9).
- A reboot kills Task 3's Code Writing; it reruns as attempt 2 of the same instance (1.6.2, 1.7).
- Product Question: "Does an archived repository still show?" Default: no (1.8.1).
- Blocker Decision: the GitHub App's callback URL points at a preview address; only the owner can change it (1.2, 1.8.1).
- A malicious package in `pnpm install` during M2 finds no token in the work container (2.3).
- The callback-address Blocker reaches the owner as a Pushover alert, "Finish Line needs you: 1 decision"; the owner answers in Needs you; the owner input waits in HQ's database until the Manager commits it (2.4.2, 2.7).
- The context pack for Task 3's Code Writing (2.8).
- One request through the mailbox: the Referee's `hq step finish --outcome green` for Refereeing Round 2 on Task 3 (3.3); the bad package of 2.3 drops a link into `out/requests/`, and HQ deletes it (3.3.1).
- A waiting Team lead: Refereeing Round 1 ends `red-tester`; HQ readies Refereeing Fixes for the Tester and prompts M2's Team lead (3.5).
- Task 3's Code Writing commit goes out as a bundle and the keeper pushes it to M2's branch; at M2's end HQ merges `m/2` into `batch/skeleton` (3.6).
- Pre-launch Check: `hq secret check` for each secret Finish Line needs, by name (3.9.1). A friction finding during M2 is filed after `skeleton`'s Release (3.9.2).
