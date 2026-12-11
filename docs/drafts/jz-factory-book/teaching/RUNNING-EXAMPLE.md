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
| Second batch | The rest of the app (M4 to M7) |
| `skeleton`'s Milestones | M1 sign-in, M2 repository list, M3 deploy path (domain model, term 12) |
| M1 | Merged before the book's examples start |
| M2 | "List the user's repositories"; branch `m/2`; **three Tasks**, all Contract First; 28 Step instances, 4 of them machine Steps |
| Task 3 of M2 | "List the user's repositories, newest first" |

## What exists when

Check an example against this before using it: the app can only show what has been built by then.

| Moment | What is live or built |
|---|---|
| During M2 | Nothing is live yet. M1 (sign-in) is merged into `batch/skeleton`; M2 is being built |
| After M3, before `skeleton`'s Release | Sign-in, the repository list and the deploy path, on `batch/skeleton`; still not live |
| After `skeleton`'s Release | Live: sign in with GitHub and see your repositories, nothing more. No checklist, no active/Parked/Graveyard, no LLM button. The next batch waits up to 24 hours for the owner's Looks good or Something's wrong |
| After the second batch's Release | The whole app: checklists, one active project, Parked and Graveyard, the LLM button |

So an owner fix request after `skeleton` can only be about sign-in or the repository list.

## Examples already used (keep them consistent)

- Reboot and usage limit happen during **Task 3's Code Writing** (chapter 4).
- The owner's fix request, after `skeleton`'s Release: "Sign-in loops back to the home page on my phone." (domain model term 38; 3.8, 4.1, 4.6.1, I.3). It becomes a fix Milestone.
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
- Decision record: the Manager records the owner's answer to the callback-address Blocker, with its reason (1.8, I.3).
- Task 3 takes 7 Step instances (5 Steps, plus Refereeing Fixes for the Tester and Refereeing Round 2); M2 is 28 instances plus those 2 (4.4, 4.5).
- An interview Round on "only one active project": the others are Parked or in the Graveyard, each with a reason (4.3).
- Usage limit: 13:10 to 15:00 on Task 3's Code Writing; Pulse shows a clock; the Implementer is prompted to continue at 15:00 (4.8).
- An out-of-memory kill is never part of the story: where a page needs one, it is hypothetical ("had it been killed…").
- Task 3's Refereeing never fails three times: a page that needs `failed` says "had it gone red three times".
- Pause: Wednesday evening `jzf pause finish-line`; Saturday `jzf resume`; M2's Team lead's start is refused, then asks again (4.8.1).
- M2's Milestone Review Round 1: three findings, two Required (1.8, I.2, I.3).
