---
id: TASK-2
title: Verify Claude personal-account compatibility
status: Done
assignee: []
created_date: '2026-12-02T13:26:37Z'
updated_date: '2026-12-06T12:52:56Z'
labels: []
dependencies:
  - TASK-1
documentation:
  - docs/V1-SPEC.md
type: spike
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Claude is the primary shared client. Prove the request-header path with synthetic fixtures before freezing the shared MCP tool contract.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A personal account sends x-api-key on web and real Android calls. Record account tier and app version. Escalate missing headers before changing auth.
- [x] #2 Record observed attachment transfer for one and multiple images and first, last and reference roles.
- [x] #3 Play a fixture through the mobile fallback. Note iOS coverage if a device is available.
- [x] #4 Write what this spike learned about Claude web and the Claude Android app (criteria 1 to 3 and the earlier notes) into docs/CLAUDE-CLIENTS.md, so an agent reproducing the project on a fresh clone need not rerun the spike: client versions and account tier, how the connector and the x-api-key header are set up, the setup steps and commands that worked (fixture mode, quick tunnel, ADB driving), what each case showed, limits and surprises. Date each finding. No keys, private identifiers or local paths; point to .local/DEPLOYMENT.md for those.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Fixture playback path (branch task-2-fixture-playback), so criterion 3 can be run on the phone later. Not the real playback feature: TASK-12 replaces or extends it.
1. Slice 1: PLAYBACK_SIGNING_SECRET in shared/src/config.ts (validated, distinct from the other two secrets), the link signer and verifier (HMAC-SHA256 over request_id, user id, exp; base64url; constant-time compare; 10 minute lifetime), .env.example, compose.yaml, the smoke script and the env docs.
2. Slice 2: a copy of the sample MP4 under shared/fixtures, included in the Docker image; GET and HEAD /playback/fixture/<request_id>?exp=&sig= with 200, 206, 416 and one uniform 404 refusal; request log pinned to carry no query string.
3. Slice 3: mobile_fixture returns playback_url and playback_expires_at on submit and lookup; integration test from the tool to the bytes on a real database, including cross-user denial.
4. Tester over the edge cases, polisher, neutral review loop until APPROVE, full verification, pull request. TASK-2 stays In Progress and no criterion is checked by this pull request.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-12-02 recheck: adb devices lists no device. The shared service now has x-api-key authentication and a user-scoped mobile_fixture tool to test against once a personal Claude account and Android device are available. It needs a public HTTPS endpoint or tunnel for Claude to reach it, which is the owner's call.

2026-12-03, manager: adb lists one device. Realme RMX3370, Android 13, Claude app com.anthropic.claude version 1.261130.19. Account tier and the header check are still open; they need a public HTTPS endpoint or tunnel for Claude to reach the service, which is the owner's call.

2026-12-03, manager: criterion 1 proven on the owner's personal Max account. Setup: the shared service in fixture mode (MEDIA_PROVIDER=fake) on this PC with its own throwaway database, behind a temporary Cloudflare quick tunnel that the owner approved; one test user. Web: the owner added a custom connector on claude.ai with the request header x-api-key. The service log shows Claude's first call without a key refused with 401, then three lookups of OAuth metadata (404, the service has none), then five POST /mcp calls at 200 once the header was set. The connector page listed all 7 tools. Android (Realme RMX3370, Android 13, Claude app 1.261130.19): the owner ran get_account and mobile_fixture in the app; the log shows five POST /mcp calls at 200 at that time, and the database held the fixture job under the test user's ID. The log does not record the client, so that the calls came from the phone rests on the owner's report. No change to the auth model is needed. Criteria 2 and 3 stay open: the shared mobile_fixture tool takes no image yet (representation is always none) and there is no upload or playback page, so both wait for TASK-8. Afterwards the tunnel and the service were stopped and the test database and its key files removed. cloudflared 2026.11.2 stays installed for the next test.

2026-12-06, manager: a Cloudflare quick tunnel for a test is now pre-approved (decision rights, 'Cloudflare tunnels for a test'), so the notes above saying a tunnel is the owner's call no longer apply. The owner allowed the manager to drive the phone through ADB for criteria 2 and 3; entering the test key into claude.ai's connector stays with the owner.

2026-12-06, manager: owner decision, option B for criterion 3: build a fixture MP4 playback path in the shared service now: a bundled sample MP4, a GET route serving it with Content-Type video/mp4, byte ranges (206/416), and a short-lived signed link returned by a tool. TASK-12 builds the real one later. Reason: the shared service had no MP4 and no playback route, so criterion 3 could not be proven. This replaces the 2026-12-03 note that criterion 3 waits for TASK-8.

2026-12-06, team lead (fixture playback, branch task-2-fixture-playback): assumptions and decisions.
- The link carries no user id. The route reads the fixture jobs that have the request ID (at most one per user) and accepts the link when its signature matches one of them, so the job must exist and belong to the user the link was signed for, and no internal identifier appears in a URL.
- Every refusal (expired, bad or missing signature or exp, unknown request ID, another user's job) is the service's ordinary 404 not_found answer, the same as an unknown route.
- A malformed or multi-range Range header is ignored: 200 with the whole file, as RFC 9110 allows.
- PLAYBACK_SIGNING_SECRET is required at startup in every mode, like the other two secrets, and must differ from both. Lifetime is a 10 minute constant.
- A link stays valid until it expires even if the user is revoked meanwhile: revocation is TASK-12's scope. The fixture MP4 holds no user data.
- The shared service reads its own copy, shared/fixtures/sample.mp4; fixtures/sample.mp4 of the Sites Worker is untouched.

2026-12-06, manager: owner decision on the fixture clip (option C). The playback fixture is not a copy of fixtures/sample.mp4. The owner first generated a red, green, blue clip with a growing white circle on OpenRouter (the prompt worked: the frames matched), but the provider writes an AI-content label into the file that embeds a generation ID tied to the owner's account, so the owner chose a locally generated equivalent for the public repository. Bundled as shared/fixtures/fixture-rgb-3s.mp4: 8,814 bytes, SHA-256 93bec4779fba6a3de87511980633d8bc5b7b1941ce08b5cf70de70471cd1c97e, H.264 854x480, 30 fps, 3.000 s, no audio, no metadata label, moov after mdat on purpose so a player must use a range request. Made with ffmpeg 9.0.2; the command is in shared/fixtures/README.md, and the committed file with its pinned hash is the source of truth. Frame-check method: frames at 0.5, 1.5 and 2.5 s show red, green and blue, with a white circle of radius 30, 60 and 100 centred at (427,240). The team lead found the label by printing the provider file's readable strings before copying it; that file was never committed.

2026-12-06, team lead: on the manager's instruction, startup wiring moved from main.ts into createService (shared/src/service.ts), so an integration test pins that playback links are signed with PLAYBACK_SIGNING_SECRET and not with the admin token or the encryption secret.

2026-12-06, team lead: two earlier lines in this task are replaced by the option C note above. Plan step 2 ("a copy of the sample MP4") and the assumption "The shared service reads its own copy, shared/fixtures/sample.mp4" no longer hold: the bundled file is shared/fixtures/fixture-rgb-3s.mp4 and is not a copy of fixtures/sample.mp4.

2026-12-06, team lead: evidence for the fixture playback piece (branch task-2-fixture-playback). No acceptance criterion is checked by it; criterion 3 still needs the phone run.
- Verification at the branch head, run by the team lead in shared/: lint pass (81 files), typecheck pass, unit 705 passed (17 files), integration 118 passed (11 files) on a disposable PostgreSQL 18, build pass. Root npm test (Sites Worker): 28 passed, run by both reviewers.
- Compose smoke, two runs by the team lead (approved by the manager), both passed and torn down. Run 2, with the final clip: "playback link serves the fixture MP4 without a key (200, 8814 of 8814 bytes)", "serves a byte range (206, 100 bytes)", "serves the last 1,000 bytes by range (206, 1000 bytes)", "altered signature is refused (404)", "app logs hold no playback signature". This is the proof that the Docker image contains the clip.
- Edge cases: the tester ran 50 mutations and added 30 tests; no bug found. The two reviewers ran 49 more; the only real survivor (the secret's alphabet) is now pinned. Left out on purpose: metering, egress caps, deletion and revocation (a revoked user's unexpired link plays for up to 10 minutes), multi-range responses, If-Range, load.
- Review: round 1 APPROVE (0 Critical, 0 Required, 1 Optional, 3 Nit, 3 FYI); the Optional and two Nits were taken. Round 2 APPROVE (0 Critical, 0 Required, 0 Optional, 1 Nit, 1 FYI). Open Nit: the PLAYBACK_SIGNING_SECRET row in docs/HANDOFF.md sits in a table that mostly lists Sites Worker settings; the row says it belongs to the shared service.
- For the phone run: the playback response carries Cross-Origin-Resource-Policy: same-origin and X-Frame-Options: SAMEORIGIN from the app-wide secure headers, so opening the link directly works but embedding it from another origin would be blocked.

2026-12-06, manager: criteria 2 and 3 run on the owner's Android phone, driven over ADB, with the shared service in fixture mode behind a quick tunnel and one test user. Claude Android app 1.261202.19, Realme RMX3370, Android 13, Max account, model Fable 5.2 Medium. Synthetic images: a 175-byte 64x36 PNG (red), a 282-byte 48x48 JPEG (green), an 80-byte 32x32 WebP (blue).
Criterion 2, native attachments: one PNG attached with a request to call mobile_fixture (request t2-native-one) stored representation none, no image hash, and Claude's text description as the prompt; Claude said it could not pass the file to any tool. Three images attached with first, last and reference roles (t2-native-roles): again no bytes; the prompt listed each file name with its colour and correct role. Native attachment bytes do not reach the connector: no tool takes an image, and Claude passes only text.
Criterion 2, upload page: create_upload_link opened from the chat in a Chrome Custom Tab; each upload logged GET /uploads/open 200 and POST /uploads/open 201. One image as first frame, then two links in one turn for last frame and reference. inspect_upload returned first frame PNG 175 bytes 64x36, last frame JPEG 282 bytes 48x48, reference WebP 80 bytes 32x32, matching the files and the database rows, all owned by the test user.
Criterion 3, after PR #52 merged: mobile_fixture (t2-playback) returned a 10-minute signed playback_url. Tapping it opened Chrome's native video player in a Custom Tab (not inline in the chat), 0:00 / 0:03. It played to the end; screenshots during playback showed red with a small circle, green with a medium one, blue with a large one. Log: five GET /playback/fixture/t2-playback, four 200 and one 206 (the clip's index is at the end, so the player needed a range); no signature in the log. iOS: no device available, not tested.
Criterion 4: docs/CLAUDE-CLIENTS.md written with dated findings, the setup and ADB steps, and the test-video prompt; no keys, identifiers or local paths.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Claude web and the Claude Android app work with the shared service on a personal Max account: x-api-key is sent on every call (2026-12-03, rechecked 2026-12-06). Native image attachments never reach a connector, so images go through the upload page, which delivered one and several images with first, last and reference roles intact. The signed fixture playback link (PR #52) plays on Android in Chrome's native player, opened from the chat, with a byte-range request. iOS not tested (no device). Findings for reproduction: docs/CLAUDE-CLIENTS.md.
<!-- SECTION:FINAL_SUMMARY:END -->
