# The Implementer and the Tester of one Task share the session's scratch folder

- **State:** Closed, fixed by Repair Milestone 2 of the first Pit Stop (TASK-43, PR #80): its Behaviour Check proved the change
- **Written by:** Team lead, Milestone 1 of batch v1-shared-service (TASK-23), 2026-12-07
- **Seen again:** 2026-12-07, Implementer, Review Fixes of Milestone 1. Told in its brief to keep throwaway files in a folder of its own, it still wrote four into the shared folder's root, because that folder is the tool's default temp place, and then removed them with `rm` on `*.txt` and `*.tap` there without listing first. It reported this itself. Nothing of the Team lead's was lost (its notes there are `.md` files), but another agent's files could have been.
- **Ratings (Pit Stop after Milestone 1):** Impact Critical, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 1 of 18; the Manager recommends Fix Now

## What happened

In a Claude Code cloud session, every agent the Team lead starts with the Agent tool gets the same scratch folder as the Team lead. In Contract First the Tester writes a throwaway stand-in of the code there to check its tests, and the Implementer writes throwaway checks and samples there, at the same time. After TASK-23.4 and TASK-23.5 the folder held, among others, a sample `release.yml`, `check.mjs` and `try.mjs` left by those agents. Nothing in the factory or the profiles says where an agent's throwaway files go, or that an agent must not read files it did not create. Build's rule is that the Implementer never sees the tests and the Tester never sees the code: the worktrees keep them apart, the scratch folder does not.

No agent reported reading another's file. From TASK-23.4 on, each brief says "do not read any file in a scratchpad or temp directory that you did not create", and the contract writer of TASK-23.6 was told to delete its sample.

## What it cost

Nothing that was seen. The blind separation of TASK-23.1 to TASK-23.5 rests on the agents not having looked.

## What would have prevented it

The profiles of the Implementer, the Tester and the contract writer saying where throwaway files go (a folder of the agent's own, removed before it reports) and that an agent reads no scratch file it did not create; or the mechanics file telling the Team lead to give each agent a scratch folder of its own in its brief.
