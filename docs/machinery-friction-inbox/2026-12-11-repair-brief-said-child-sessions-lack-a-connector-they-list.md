# A Repair brief said child sessions lack a connector that the Team lead's session lists

- **State:** Closed, solved (Pit Stop after Milestone 2 of v1-video-submissions, 12 December 2026): TASK-84 (pull request #113) made the connector rule in docs/project/claude-code.md turn on whether a session lists the connector, so a brief no longer settles what a child session can reach. Before that: Open
- **Written by:** Team lead, Repair of Pit Stop 4 of batch v1-video-submissions (TASK-84), 2026-12-11

## What happened

The Repair brief settled, for TASK-73, that the web-scraping connector "is the Manager's own: child sessions do not have it", so the change was to say "ask the Manager". The Team lead's session, started with `create_session`, listed the connector's tools as deferred tools. Nothing in `docs/project/claude-code.md` says which connectors a session started with `create_session` gets, so the Manager wrote the brief from an assumption, and the Team lead cut TASK-84.2 from it.

## What it cost

The Tasks were sent for Task Examination with criteria the Manager then replaced. After Form Check pass 1, a second question went up, on which roles may use the connector, and a second fix was written. Two round trips to the Manager and one more Implementer run, about 27,000 tokens.

## What would have prevented it

The mechanics file saying that a session started with `create_session` has the connectors of the environment it runs on, so a brief does not guess; or the Manager checking the tool list of a child session before it settles what that session can reach.
