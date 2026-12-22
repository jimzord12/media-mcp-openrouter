# The Codex mechanics file has no rule on how documentation is read

- **State:** Open
- **Written by:** Manager of batch v1-video-submissions, 2026-12-12, from Note R3-1 of the Form Check's third pass in Repair Milestone 1 of Pit Stop 5 (TASK-92, pull request #118)
- **Ratings (Pit Stop after Milestone 3 of v1-video-submissions):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Left to wait (Pit Stop after Milestone 3 of v1-video-submissions):** by the Manager, below the Pit Stop Triage Card Limit of 5. Not a Skip

## What happened

TASK-87's change to Task Contract Examination (pull request #118) says that a fact a Team lead has no means to run is checked against the outside system's documentation, "read as the tool's mechanics file says documentation is read". `docs/project/claude-code.md` has that rule: a page the network blocks is read through a `web-fetch` agent first, then by the Manager or a Team lead through the web-scraping connector, with the URL and the quote recorded. `docs/project/codex.md` has no such rule, so the pointer leads nowhere for a Codex Team lead.

## What it cost

Nothing yet: no Milestone of this batch ran in Codex. A Codex Team lead that meets an unrunnable fact would have to compose its own way of reading the page, with no rule on recording the URL and the quote.

## What would have prevented it

A short section in `docs/project/codex.md` on how a Codex session reads a documentation page, and how it records the URL and the quote, kept to what Codex's own tools can do.
