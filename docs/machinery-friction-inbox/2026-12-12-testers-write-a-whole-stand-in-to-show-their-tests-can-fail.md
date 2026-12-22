# Testers write the whole Task as a stand-in to show their tests fail for the right reason

- **State:** Ordered: the Manager decided Schedule on the owner's behalf (Pit Stop after Milestone 2 of v1-video-submissions, experiment package the owner approved on 11 December 2026): which of the two the factory wants sets the cost of every Task's Build, so it is the owner's to weigh; until then a Tester may keep building one, as it found a wrong fact in an approved contract; the report's question on the Editing rule goes with TASK-72's order; Machinery Improvement Order TASK-90
- **Written by:** Team lead, Milestone 2 of v1-video-submissions (TASK-66), 12 December 2026, from the Testers' reports of TASK-66.3, 66.4, 66.5 and 66.6
- **Ratings (Pit Stop after Milestone 2 of v1-video-submissions):** Impact Major, Complexity Medium, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 2 of v1-video-submissions):** card 4 of 5; the Manager recommends Schedule
- **Related:** `2026-12-11-blind-tests-against-a-stand-in-need-a-copy-of-the-package.md` (Watching). That report was about how to make the copy. The procedure it led to ("Tests against a stand-in" in the conventions) was used by every Tester of this Milestone and worked: no worktree was touched. This report is about what the stand-in costs and why the Testers still need it.
- **Seen again:** 2026-12-22, Team lead, Milestone 3 of v1-video-submissions (TASK-67), from the Tester's report of TASK-67.1. Three cases the contract listed already held before the code (a text job without an `uploads` key, an empty image list, two matching images accepted), so the Tester folded each into a test that also checks new behaviour, to keep "each test fails"; the tests say less clearly what broke. It again wrote a whole stand-in and broke it nine ways: 181,596 tokens and 386 seconds, against the Implementer's 119,697 and 205.

## What happened

Blind Test Writing asks that each test is shown failing for want of the Task's code, and not for a mistake in the test. In `shared/` that cannot be shown in the worktree alone:

- Vitest gives a missing named export as `undefined`, not a load error. So every test in a file that imports the missing code, directly or through a support module, fails with the same `TypeError`, whatever the test asserts. The Tester of TASK-66.4 reported 27 of 27 tests failing with one message.
- A test that asserts "nothing changes" passes before the code exists. In TASK-66.5 two did (a real job is never moved; nothing moves behind the provider gate), and in TASK-66.6 the test of a clause that needs no product change (V22) did. The Step's "each test fails" cannot hold for them.

Each Tester therefore wrote the whole Task from the contract in a throwaway copy, ran its tests green against it, and then broke the stand-in in several ways to see the right tests fail. The Testers of TASK-66.3, 66.5 and 66.6 each named this as a large share of their time. The Tester of TASK-66.6 also changed its stand-in's wiring with a short Python replace script: the editing rule does not say whether it covers files in a throwaway copy.

## What it cost

Per Task, the Tester ran about twice the Implementer's tokens and time (TASK-66.5: 139,705 tokens and 483 seconds against 76,711 and 329; TASK-66.6: 153,096 and 556 seconds for the Tester). In effect each Task was implemented twice.

It also paid: the stand-in found a wrong PostgreSQL error code in an approved contract (TASK-66.1), a test that depended on other tests' leftover jobs (TASK-66.6), and it is how the locks-removed runs of TASK-66.2 and 66.4 were known to fail before any code was written.

## What would have prevented it

The factory saying which of the two it wants, since today the Step asks for the proof and is silent on its price:

- that a Tester's stand-in is expected in Contract First, with what it must show (green against the stand-in, and each test red against one named break), so the brief budgets for it and the Referee Round's first failure is rarer; or
- that it is not expected: a test that fails at import is enough, a test of "nothing changes" is named as such in the report, and the Referee Round is where a wrong test is found.

And the editing rule saying whether a throwaway copy is "source" for its purposes.
