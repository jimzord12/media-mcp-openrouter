# A cloud session's network policy blocks northflank.com

- **State:** Closed, declined by the owner (Pit Stop after Milestone 1): a web-fetch agent reads the docs, and the release calls Northflank from GitHub's runners, not from a cloud session. It opens again when the friction is seen again
- **Written by:** Manager, from the Solutions Architect's message, Planning of batch v1-shared-service, 2026-12-07
- **Ratings (Pit Stop after Milestone 1):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 16 of 18; the Manager recommends Decline

## What happened

In Technical Options, the Solutions Architect worked on the Stack Choice of how a tested commit reaches Northflank. Its Claude Code cloud session's network policy blocks `northflank.com`, so it could not read Northflank's API documentation.

## What it cost

The Stack Choice goes to the owner without the exact API calls checked. The first Milestone has to verify them.

## What would have prevented it

The cloud environment's allowed hosts including the documentation hosts of the services the project deploys to.
