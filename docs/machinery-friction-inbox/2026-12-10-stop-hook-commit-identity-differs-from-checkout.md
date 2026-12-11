# The session's stop hook asks for a commit identity the checkout is not set up with

- **State:** Closed, fixed by Repair Milestone 1 of the third Pit Stop (TASK-61, PR #93), observed: two fresh sessions on 11 December 2026 committed as `Claude <noreply@anthropic.com>`, set by the setup script (Manager decision 89)
- **Ratings (Pit Stop after Milestone 3):** Impact Minor, Complexity Small, Risk Medium. Skips: 0
- **Triage Card (Pit Stop after Milestone 3):** card 5 of 5; the Manager recommends Fix Now, committing as Claude
- **Written by:** Team lead, Repair Milestone 6 of the second Pit Stop of batch v1-shared-service (TASK-55), 2026-12-10

## What happened

The cloud session's checkout commits as the owner's GitHub noreply address, as every earlier commit of the batch does. Partway through Repair Milestone 6, the session's stop hook reported an Implementer's commit as one "GitHub will show as Unverified" because its committer email was not `noreply@anthropic.com`, and asked for `git config user.email noreply@anthropic.com && git config user.name Claude` and an amend. The Team lead followed it for that one unpushed commit and the commits after it; the branch now holds commits under both identities. Nothing in `docs/project/claude-code.md` or the conventions says which identity a cloud session commits as.

## What it cost

One amend and a check of the history; a branch whose commits carry two authors.

## What would have prevented it

A line in `docs/project/claude-code.md`, "In a cloud session", naming the identity a session commits as, and the environment's setup setting it, so that the hook and the checkout agree from the first commit.
