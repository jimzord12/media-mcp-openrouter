---
id: TASK-66.3
title: A reserved job is submitted once to the fake provider
status: In Progress
assignee: []
created_date: '2026-12-12T00:53:45Z'
updated_date: '2026-12-12T01:32:14Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-66.2
parent_task_id: TASK-66
ordinal: 164000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 3 of Milestone 2 (TASK-66), spec section 4.2: steps 6 and 7, The provider's submitVideo (the fake, and the real client's placeholder), and the reply of section 4.3 for each state of a job. submitVideo joins the OpenRouterClient seam. The fake accepts with fixture-job-<UUID> and has a test-only option to refuse, time out or answer unreadably. The real client gets a placeholder that sends nothing, which the provider gate of TASK-66.2 keeps unreachable. After the reservation the service reads the key the job was accepted under and submits once; the outcome sets submitted, rejected or submit_unknown in one write. A function describes a job in any state as the reply the tool will give. Files: shared/src/openrouter/client.ts, shared/src/openrouter/fake.ts, the video_jobs service and a new reply module under shared/src/videos/; tests under shared/tests/.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: the OpenRouterClient seam, which Milestone 3's real submitVideo implements, and the reply shapes the tool returns. 2 yes: one submission and never a second is the protection against a second charge. 3 yes: V6 and V7 are what the caller sees when the provider fails or refuses. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V5 (spec 5): a retry never sends again, in every state. Proof: integration: a job seeded in each of reserved, submitted, submit_unknown, rejected and completed; the retry returns it with the reply section 4.3 gives for that state, and the fake records no call
- [ ] #2 V6 (spec 5): a lost answer leaves the job submit_unknown, holding the slot, never resubmitted. Proof: integration with the fake set to time out: the job is submit_unknown, a new request is at capacity, the retry sends nothing
- [ ] #3 V7 (spec 5): a provider refusal leaves the job rejected with the status, frees the slot, and its reply says the provider did not accept it. Proof: integration with the fake set to refuse with 402
- [ ] #4 V8 (spec 5): a crash after the reservation leaves the job reserved, active, and never resubmitted. Proof: integration: the fake throws a non-provider error after the reservation; the row stays reserved; a retry sends nothing
- [ ] #5 Step 6 (spec 4.2): when the key revision the job was accepted under is gone, the job is rejected with key_changed and nothing is sent. Proof: integration, with the key store's read made to return nothing for that revision
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Task start: commit 5b8a248 on task-66-fake-text-video-jobs, 2026-12-12T01:32:13Z.
<!-- SECTION:NOTES:END -->
