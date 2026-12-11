---
id: TASK-25
title: 'Milestone 3 of v1-shared-service: Live service'
status: Done
assignee: []
created_date: '2026-12-07T20:56:26Z'
updated_date: '2026-12-11T09:24:52Z'
labels: []
dependencies:
  - TASK-23
  - TASK-24
documentation:
  - docs/specs/v1-shared-service/spec.md
  - docs/specs/v1-shared-service/milestone-map.md
type: feature
ordinal: 25000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Milestone 3 of 3 of Release Batch v1-shared-service (DRAFT-12, TASK-15), from the approved Milestone Map. Spec section delivered: 4.2. Proof idea: the smoke script, run against the app started locally, passes all eleven checks, and each broken case fails exactly its check; smoke-live.spec.ts invokes the script with exactly the variables and arguments release.yml's smoke step passes, and asserts the exit status and the output lines the smoke step and the deploy summary read; this Milestone's Review compares them with release.yml and the deploy script; the Compose stack still starts; production config refuses plaintext and missing storage; --check reports 0 on an empty database and changes nothing. docs/DEPLOY.md uses verbatim the names Milestones 1 and 2 own in release.yml (secret names, RELEASE_ACTORS, dispatch inputs, rollback's verification command), compared in this Review. Risks: node-postgres lets a parsed URL override explicit ssl (the spec strips the parameters); NODE_ENV defaults to production, so existing config tests meet the new rules; Dockerfile stage-name FROMs must not fail the pin check; the runbook must hold no identifier. Depends on: Milestones 1 and 2. Expected Tasks: 8, at the limit. Over 8 it is delivered as the named split, 3a (storage, TLS, the connection check, the images, /readyz: L1, L2, L3, L4, L9; depends on Milestones 1 and 2) and 3b (the smoke script and the runbook: L5, L6, L7, L8, L10; depends on 3a), as the Milestone Map says. Merged by the Manager passing the head SHA it last read.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 L1 (spec §6): in production the service and the migration entry point always connect with full verification; pg.Pool gets a URL with no ssl* parameter and ssl rejectUnauthorized true, plus ca when DATABASE_CA_CERT is set; only DATABASE_ALLOW_PLAINTEXT=true turns it off
- [x] #2 L2 (spec §6): every FROM that names an image is pinned by digest and no syntax line pulls a frontend by tag, enforced by the lint check
- [x] #3 L3 (spec §6): public /readyz gives no reason
- [x] #4 L4 (spec §6): fixture mode with storage settings uses S3; production without them fails to start unless UPLOAD_STORAGE_ALLOW_MEMORY=true; get_service_info reports the store in use
- [x] #5 L5 (spec §6): the smoke script prints only check names and results, masks every link, refuses a non-HTTPS origin outside its loopback allowance, and each of its eleven checks can fail
- [ ] #6 L6 (spec §6, R): the smoke Proof Walk passes on the live service. Delivery: L5, and Milestone 2's smoke and restart modes; listed as not proven in Delivery. Release (open): the four runs of the smoke Proof Walk
- [ ] #7 L7 (spec §6, R): the owner's phone check passes. Delivery: the runbook's Smoke Proof Walk row; listed as not proven in Delivery. Release (open): the owner's phone check
- [ ] #8 L8 (spec §6, R): peak memory, free-plan fit and observed spend recorded. Delivery: none in this Milestone (the memory reading is P11's); listed as not proven in Delivery. Release (open): the closing report and its docs/RELEASES.md row
- [x] #9 L9 (spec §6): migrate.js --check connects with the production TLS options, reports the applied count (0 on an empty database), changes nothing, and prints no URL or server message on failure
- [ ] #10 L10 (spec §6, R): the live connection is verified before the yes. Delivery: L9 and the runbook's connection-check row; listed as not proven in Delivery. Release (open): Pre-launch item 3
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidence so far.
Cost lines (model opus, money not reported):
- Implementer, TASK-25.1 contract: 48302 tokens, 9 tool calls, 85 s.
- Tester, TASK-25.1 (two runs, the first stopped on a missing contract): 67800 tokens, 23 tool calls, 161 s.
- Implementer, TASK-25.1 code: 33303 tokens, 11 tool calls, 81 s.
- Referee, TASK-25.1 Round 1: 24026 tokens, 5 tool calls, 38 s.
TASK-25.1: Contract First, 1 Referee Round.

- Implementer, TASK-25.2 contract: 58604 tokens, 10 tool calls, 107 s.
- Tester, TASK-25.2: 68275 tokens, 30 tool calls, 139 s.
- Implementer, TASK-25.2 code: 34247 tokens, 7 tool calls, 54 s.
- Referee, TASK-25.2 Round 1: 21261 tokens, 5 tool calls, 54 s.
TASK-25.2: Contract First, 1 Referee Round.

- Implementer, TASK-25.3 contract: 73501 tokens, 11 tool calls, 181 s.
- Tester, TASK-25.3: 67033 tokens, 19 tool calls, 203 s.
- Implementer, TASK-25.3 code: 48649 tokens, 16 tool calls, 119 s.
- Referee, TASK-25.3 Round 1: 24478 tokens, 6 tool calls, 41 s.
TASK-25.3: Contract First, 1 Referee Round.

- Implementer, TASK-25.4 contract: 72095 tokens, 17 tool calls, 218 s.
- Tester, TASK-25.4: 72979 tokens, 23 tool calls, 362 s.
- Implementer, TASK-25.4 code: 45277 tokens, 17 tool calls, 121 s.
- Referee, TASK-25.4 Round 1: 26413 tokens, 8 tool calls, 62 s.
TASK-25.4: Contract First, 1 Referee Round.

- Implementer, TASK-25.5 contract: 42501 tokens, 9 tool calls, 143 s.
- Tester, TASK-25.5: 66430 tokens, 34 tool calls, 233 s.
- Implementer, TASK-25.5 code: 36463 tokens, 22 tool calls, 90 s.
- Referee, TASK-25.5 Round 1: 29543 tokens, 7 tool calls, 31 s.
TASK-25.5: Contract First, 1 Referee Round.

- Implementer, TASK-25.6 contract: 33718 tokens, 9 tool calls, 41 s.
- Tester, TASK-25.6: 31025 tokens, 12 tool calls, 53 s.
- Implementer, TASK-25.6 code: 20656 tokens, 5 tool calls, 33 s.
- Referee, TASK-25.6 Round 1: 23008 tokens, 5 tool calls, 39 s.
TASK-25.6: Contract First, 1 Referee Round.

- Implementer, TASK-25.7 contract: 142487 tokens, 40 tool calls, 494 s.
- Tester, TASK-25.7: 126807 tokens, 44 tool calls, 472 s.
- Implementer, TASK-25.7 code: 98209 tokens, 41 tool calls, 307 s.
- Referee, TASK-25.7 Round 1: 45168 tokens, 11 tool calls, 74 s.
TASK-25.7: Contract First, 1 Referee Round.

- Implementer, TASK-25.8 runbook and test: 117637 tokens, 29 tool calls, 346 s.
TASK-25.8: Build then Test, no Referee Round.

Harden: Edge-case Tester 326666 tokens / 154 tool calls / 3738 s. No bugs found; 7 survivors closed with tests, 3 left open as ordinary edges (smoke timeout, 1 MiB reply cap, lint.mjs pin wiring covered by Proof Walk L2). Proof Walk L1-L5, L9 green, each shown able to fail. Commit 7456848. Checks: lint pass, typecheck 0, unit 937/937, integration 189/189.

Milestone Tidying: Polisher 185986 tokens / 76 tool calls / 446 s. Test helper dedup, docs (README, ADMIN, NORTHFLANK-AND-B2, .env.example) aligned. Checks unchanged: unit 937, integration 189, root 2155, links 1038.

Review Round 1 (b59efc0): FINDINGS. Reviewer 258583 tokens / 83 tool calls / 1160 s. Four comparisons hold (smoke spec vs release.yml smoke step and summary; DEPLOY.md names verbatim, no identifiers; decision 82; Map traps). 17/17 source mutants killed; 7 smoke-live.mjs mutants survived. Should-fix: (1) check 2 broken-case stub accepts missing and wrong key at once; (2) no case for check 6 provider_mode. Nits: check 11 body length, check 9 byte_length, link credentials, 1 MiB cap (left); Notes 'none' path (fixed by Team lead); DEPLOY.md RELEASE_ACTORS 'Read by'. Review Fixes started.

Review Fixes Round 1: Implementer 64475 tokens / 24 tool calls / 252 s. Tests only: check 2 split into missing-key and wrong-key cases; check 6 provider_mode case; check 9 byte_length; check 11 body length; link username/password. Each shown red on its mutant. DEPLOY.md RELEASE_ACTORS 'Read by' corrected. Integration 195/195, unit 937, root 2155.

Review Round 2 (3a1ffb4): APPROVED. Reviewer 234508 tokens / 76 tool calls / 1036 s. Four comparisons hold; all Round 1 items fixed. 26/26 product mutants killed; smoke 25/28. Nits taken for Examine: three smoke cases (check 9 reference, check 11 content-range, check 9 page content type) and DEPLOY.md rollback inputs note. Not taken: lint.mjs wiring test (TASK-25.5 C11 decided, Proof Walk L2 covers it); ::add-mask:: escaping FYI (no service link holds %).

Post-approval nits (for Examine): Implementer, three smoke cases (check 9 reference, check 9 page text/plain, check 11 wrong content-range), each red on its mutant; DEPLOY.md rollback inputs note. Integration 198/198. Friction: it ran pnpm through npx (12.29.0, not the pinned 12.25.1), against the conventions' tools-as-installed rule; checks re-run by the Team lead with the installed pnpm.

Nits after Round 2: Implementer 54318 tokens / 26 tool calls / 188 s. Full Verification on 1c1b293: format no fixes; lint pass; typecheck 0; unit 937/937; integration 198/198; root 2155/2155; links 520 files 1038 links; Proof Walk exit 0 all green.

Result (2026-12-11): Milestone 3 delivered in #92, approved by the Manager in Examine (decisions 83 and 84, head b3a2ee3). The Manager's summary: Examine reran root npm test (2155/2155), shared/ lint, typecheck and unit tests (937/937), and the Proof Walk on PostgreSQL 18 (L1 to L5 and L9 green); CI is green on the head, its integration job included; Diff Reading found production stripping every ssl* URL parameter and verifying the certificate with DATABASE_CA_CERT as ca, /readyz keeping the reason in the log, both base images pinned by digest, and docs/DEPLOY.md holding placeholders only. L1's last proof: the owner's Compose smoke test at f4c4657 (31 checks ok, 'Compose smoke passed', PostgreSQL 18.7), which counts for the head; the image built without the syntax line. L1, L2, L3, L4, L5 and L9 ticked. L6, L7, L8 and L10 stay open: Release's.
<!-- SECTION:NOTES:END -->
