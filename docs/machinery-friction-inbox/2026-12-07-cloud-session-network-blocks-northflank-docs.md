# A cloud session's network policy blocks northflank.com

- **State:** Closed, fixed (Proven by Observation): no Friction Report from Milestone 2 of v1-video-submissions (TASK-66) shows the friction came back; settled in Inbox Reading of the Pit Stop after that Milestone, 12 December 2026. Before that: Watching: Machinery Improvement Order TASK-73 is done, in Repair Milestone 1 of Pit Stop 4 (TASK-84, pull request #113), Proven by Observation; the next Pit Stop's Inbox Reading settles it. Before that: Ordered: the Manager decided Fix Now on the owner's behalf (Pit Stop after Milestone 1 of v1-video-submissions, experiment package the owner approved on 11 December 2026); Machinery Improvement Order TASK-73. Before that: Open again, on 11 December 2026 (seen again, below), and before that: Closed, declined by the owner (Pit Stop after Milestone 1): a web-fetch agent reads the docs, and the release calls Northflank from GitHub's runners, not from a cloud session. It opens again when the friction is seen again
- **Written by:** Manager, from the Solutions Architect's message, Planning of batch v1-shared-service, 2026-12-07
- **Ratings (Pit Stop after Milestone 1):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 16 of 18; the Manager recommends Decline
- **Seen again:** 2026-12-11, Solutions Architect (reported to the Manager), Spec Drafting of batch v1-video-submissions. The closing reason no longer holds, so the report opens again: see "Seen again on 11 December 2026" below
- **Triage Card (Pit Stop after Milestone 1 of v1-video-submissions):** card 6 of 16; the Manager recommends Fix Now

## Seen again on 11 December 2026

- The Solutions Architect's cloud session could not read `docs.github.com` (proxy 403, the host is not allowed) or OpenRouter's API reference on `openrouter.ai`. That host is reachable only through the proxy that adds the test key, which the brief kept out of Planning.
- A `web-fetch` agent, which the closing reason relied on, got a DNS failure for both hosts.
- What worked: the Manager read the pages through the Supadata scrape connector, which fetches from outside the session's network and sends no key.
- Cost: one round trip to the Manager, and facts in the Draft Spec marked "unconfirmed" until the notes arrived.
- What would have prevented it: the mechanics file naming a way to read documentation that works in a cloud session (here, the scrape connector), or the environment's allowed hosts including the documentation hosts of the services the project calls.

## What happened

In Technical Options, the Solutions Architect worked on the Stack Choice of how a tested commit reaches Northflank. Its Claude Code cloud session's network policy blocks `northflank.com`, so it could not read Northflank's API documentation.

## What it cost

The Stack Choice goes to the owner without the exact API calls checked. The first Milestone has to verify them.

## What would have prevented it

The cloud environment's allowed hosts including the documentation hosts of the services the project deploys to.
