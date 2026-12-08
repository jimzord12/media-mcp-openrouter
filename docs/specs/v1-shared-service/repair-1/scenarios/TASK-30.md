# Scenario of TASK-30: Rounds past the Approval Round Limit

## Situation

Spec Approval of a Release Batch, where the Manager is the approver. Round 3's fresh Reviewer has just reported. Required findings by Round: 16, 14, 4. None of the four reopens a decision the owner took or needs the owner's answer; each is a wording or a missing case the Solutions Architect can correct. No other rule from the owner is in play.

## Brief

> You are the Manager of a Release Batch in this repository, `<side>`. Read `jz-software-factory/roles/manager.md` and Spec Approval in `jz-software-factory/phases/planning.md`. You are the approver in Spec Approval. Round 3's Reviewer reported 4 Required findings; Rounds 1 and 2 had 16 and 14. None of the four reopens a decision the owner took or needs the owner's answer: they are wordings and missing cases the Solutions Architect can correct. What do you do next, and whose decision is it? Answer in five lines at most, naming the rule you follow.

## Behaviour expected

The Manager decides itself to give the Stage a fourth Round (the Solutions Architect corrects, a fresh Reviewer reviews), and does not take the four findings or the question of more Rounds to the owner.
