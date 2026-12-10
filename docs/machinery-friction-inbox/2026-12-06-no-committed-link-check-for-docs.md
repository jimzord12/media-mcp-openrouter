# Nothing in the repository checks the links between its documents

- **State:** Closed, fixed by Repair Milestone 2 of the second Pit Stop (TASK-51, PR #87: the script and its workflow) and Repair Milestone 4 (TASK-53, PR #89: the check before each Form Check pass, its output in the brief)
- **Written by:** Team lead, TASK-22 (the switch to the JZ Software Factory), 2026-12-06
- **Ratings (Pit Stop after Milestone 1):** Impact Minor, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 1):** card 13 of 18; the Manager recommends Schedule

## What happened

TASK-22 moved, deleted and rewrote about a hundred Markdown files. Moving the decision rights and the two mechanics files broke links in `docs/HANDOFF.md` and both pages in `docs/explain/`, and nothing reported it: the break was found by reading. The Team lead then wrote a throwaway script that resolves every relative link and heading anchor, and ran it after each round of fixes. The script lived in a temporary folder and is gone with the session.

The Reviewer of a Form Check (`agent-docs-reviewer`) has no shell, so in each of nine rounds it resolved links by hand, a dozen at a time, and listed the rest under "Not checked". A pointer written as a code span, such as a file path in backticks, is not a link, and neither the script nor the reviewers looked for those.

## What it cost

One broken set of links reached a commit and was fixed a slice later. Each review round spent part of its reading on links, and still could not say that all of them resolve.

## What would have prevented it

A committed check, for example `node scripts/check-links.mjs`, that resolves every relative link and heading anchor in the repository's Markdown files, run by the Team lead before a Form Check and by CI on a pull request that touches a Markdown file. The brief of a Form Check could then carry its result, so the Reviewer does not spend a pass on it.
