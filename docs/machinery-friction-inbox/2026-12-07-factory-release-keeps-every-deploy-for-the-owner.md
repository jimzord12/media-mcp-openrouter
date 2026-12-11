# The factory's Release cannot hold the owner's standing yes for deploys

- **State:** Closed, fixed by Repair Milestone 3 of the second Pit Stop (TASK-52, PR #88): its Behaviour Check proved the change
- **Written by:** Manager, Planning of batch v1-shared-service, 2026-12-07
- **Ratings (Pit Stop after Milestone 1):** Impact Major, Complexity Medium, Risk High. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 11 of 18; the Manager recommends Schedule

## What happened

The owner said on 7 December 2026, first to the Solutions Architect and then to the Manager: "the Manager is authorized to deploy without my permission. Only if it judges that something is dangerous should it bother me." The owner accepted the Manager's limit: anything that spends money or touches real users' data still goes to the owner.

The Manager tried to record it as a change to the lists in [the decision rights](../project/decision-rights.md#how-the-lists-change), on the branch `lists/manager-deploys`. The agent docs review stopped it in its first pass, rightly:

- [Release](../../jz-software-factory/phases/release.md#deploy-approval) says "Each Release needs its own yes. No role deploys on an earlier yes, or on a yes given for another version", and Deploy Approval's purpose is "Keep every deploy the owner's decision".
- The Manager's and the Release Engineer's role files, and the Release Engineer's profile, name the owner's yes for the version.
- The decision rights say they loosen no stricter rule of the factory.

So the owner's answer cannot take effect through the lists alone. The branch `lists/manager-deploys` is kept, not merged.

## What it cost

One pass of the agent docs review, and the owner's decision is not in force. The batch's Draft Spec already assumes it (the production environment has no required reviewer, and the deploy follows the Manager's yes), so the change must land before this batch's Release.

## What would have prevented it

Release's Deploy Approval letting a project's decision rights give the deploy's yes in advance, with the Manager judging danger. The change would touch `release.md` (Deploy Approval), the Manager's role file ("Its part in Release", "What it sends up"), the Release Engineer's role file and profile, and the decision rights. The review's other findings on the wording belong in that change:

- The owner's list still gives "a release or a deployment" as always the owner's.
- "Dangerous" should test what the deploy changes: it migrates or rewrites live users' data; it changes authentication, access checks or the identity boundary; it needs a new paid resource, a secret or an account setting; or its rollback plan cannot restore the last live version and its data. When unsure, the Manager asks.
- The Manager writes on the Release Candidate why it judged the deploy not dangerous.
