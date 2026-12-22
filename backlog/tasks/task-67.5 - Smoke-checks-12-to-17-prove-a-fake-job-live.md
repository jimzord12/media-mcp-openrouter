---
id: TASK-67.5
title: Smoke checks 12 to 17 prove a fake job live
status: To Do
assignee: []
created_date: '2026-12-22T10:31:37Z'
labels:
  - batch:v1-video-submissions
dependencies:
  - TASK-67.2
  - TASK-67.4
parent_task_id: TASK-67
ordinal: 188000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 5 of Milestone 3 (TASK-67), spec section 4.3, 'Live smoke checks': shared/scripts/smoke-live.mjs gains checks 12 to 17 in full mode (provider-is-fake, fake-key, generate-needs-price, generate-with-frame, generate-retry-and-capacity, generate-after-completion), request IDs that carry the run ID and the run attempt, and the refusal to start without SMOKE_RUN_ATTEMPT; release.yml passes SMOKE_RUN_ATTEMPT wherever it passes SMOKE_RUN_ID. The script runs only against a local service in fake mode here.
Task Way: Contract First (the project's default).
Way Signals: 1 yes: the script's variables and output lines are an interface release.yml and the deploy script's summary use. 2 yes: check 12 is what keeps a smoke run from a paid call, and check 13 stores a key on the smoke user. 3 yes: a failing or dependent check's line and reason are what the Release Engineer sees. 4 yes, but 1 to 3 rule Test First out. 5 no.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 V19, pass (spec 5): against a local service in fake mode, checks 1 to 17 pass, in the output form of today's script, and nothing read is printed. Proof: tests/integration/smoke-live.spec.ts
- [ ] #2 V19, each can fail (spec 5): with today's stub that breaks one check at a time extended to checks 12 to 17, each fails when its behaviour breaks; on a provider other than fake, checks 13 to 17 fail and send nothing. Proof: smoke-live.spec.ts
- [ ] #3 V19, dependence and timing (spec 5): when check 15 fails, checks 16 and 17 fail and the stub records no request from them; with an injected clock more than 4 seconds past check 15's acceptance, check 16 sends nothing and fails with value; checks 16 and 17's new requests carry no images. Proof: smoke-live.spec.ts
- [ ] #4 V19, re-runs (spec 5): a re-run with the same SMOKE_RUN_ID and another SMOKE_RUN_ATTEMPT passes check 16 again; without SMOKE_RUN_ATTEMPT the script refuses to start; release.yml passes SMOKE_RUN_ATTEMPT at each of the three places it passes SMOKE_RUN_ID. Proof: smoke-live.spec.ts, and a root test that reads release.yml
<!-- AC:END -->
