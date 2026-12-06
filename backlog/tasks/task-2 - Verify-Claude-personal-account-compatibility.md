---
id: TASK-2
title: Verify Claude personal-account compatibility
status: In Progress
assignee: []
created_date: '2026-12-02T13:26:37Z'
updated_date: '2026-12-06T07:43:10Z'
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
- [ ] #2 Record observed attachment transfer for one and multiple images and first, last and reference roles.
- [ ] #3 Play a fixture through the mobile fallback. Note iOS coverage if a device is available.
- [ ] #4 Write what this spike learned about Claude web and the Claude Android app (criteria 1 to 3 and the earlier notes) into docs/CLAUDE-CLIENTS.md, so an agent reproducing the project on a fresh clone need not rerun the spike: client versions and account tier, how the connector and the x-api-key header are set up, the setup steps and commands that worked (fixture mode, quick tunnel, ADB driving), what each case showed, limits and surprises. Date each finding. No keys, private identifiers or local paths; point to .local/DEPLOYMENT.md for those.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-12-02 recheck: adb devices lists no device. The shared service now has x-api-key authentication and a user-scoped mobile_fixture tool to test against once a personal Claude account and Android device are available. It needs a public HTTPS endpoint or tunnel for Claude to reach it, which is the owner's call.

2026-12-03, manager: adb lists one device. Realme RMX3370, Android 13, Claude app com.anthropic.claude version 1.261130.19. Account tier and the header check are still open; they need a public HTTPS endpoint or tunnel for Claude to reach the service, which is the owner's call.

2026-12-03, manager: criterion 1 proven on the owner's personal Max account. Setup: the shared service in fixture mode (MEDIA_PROVIDER=fake) on this PC with its own throwaway database, behind a temporary Cloudflare quick tunnel that the owner approved; one test user. Web: the owner added a custom connector on claude.ai with the request header x-api-key. The service log shows Claude's first call without a key refused with 401, then three lookups of OAuth metadata (404, the service has none), then five POST /mcp calls at 200 once the header was set. The connector page listed all 7 tools. Android (Realme RMX3370, Android 13, Claude app 1.261130.19): the owner ran get_account and mobile_fixture in the app; the log shows five POST /mcp calls at 200 at that time, and the database held the fixture job under the test user's ID. The log does not record the client, so that the calls came from the phone rests on the owner's report. No change to the auth model is needed. Criteria 2 and 3 stay open: the shared mobile_fixture tool takes no image yet (representation is always none) and there is no upload or playback page, so both wait for TASK-8. Afterwards the tunnel and the service were stopped and the test database and its key files removed. cloudflared 2026.11.2 stays installed for the next test.

2026-12-06, manager: a Cloudflare quick tunnel for a test is now pre-approved (decision rights, 'Cloudflare tunnels for a test'), so the notes above saying a tunnel is the owner's call no longer apply. The owner allowed the manager to drive the phone through ADB for criteria 2 and 3; entering the test key into claude.ai's connector stays with the owner.
<!-- SECTION:NOTES:END -->
