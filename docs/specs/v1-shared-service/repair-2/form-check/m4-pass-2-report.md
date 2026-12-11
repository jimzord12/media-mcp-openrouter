# Form Check of Repair Milestone 4, pass 2: the report

Reviewed commit 9d7f865. Verdict: **FINDINGS**. One material, four minor, one note. Condensed by the Team lead; anchors as the Reviewer gave them.

## Material

- **R2-1** claude-code.md:20 (with delivery.md:1046-1047): a run inherits more from the session's checkout than `CLAUDE.md` and `AGENTS.md`: its working directory, a Git checkout of the Repair branch holding the inbox and the backlog (Bash resets to it each call, `git status` shows the branch, Grep and Glob search it with no path), and the session's `.claude/skills/`. So a side made outside any Git checkout still runs from inside one, which undercuts R1-3. Fix: the run's brief gives the side's folder as the root for every path and command; an order that changes a skill is timed like one that changes `CLAUDE.md`.

## Minor

- **R2-2** delivery.md:1046: a scenario whose situation needs a file staged (a backlog entry, a Handoff Note) has no stated way to put it back. Fix: then the scenario's situation is staged in the copy.
- **R2-3** delivery.md:1028-1029: splitting reads as mandatory for every large change, though the large limit is set for the whole Repair; and Repair Planning is named as a place where parts are fixed while its Produces says nothing of parts. Fix: a large change may be one part; add the parts to Repair Planning or drop it from :1029.
- **R2-4** team-lead.md:62: a successor Team lead gets the Review Rounds' briefs and counts, but in Repair nothing gives it the Form Check passes, the parts and each part's count. Fix: add them.
- **R2-5** CONVENTIONS.md:100: "except `guard-main.yml`" reads as a closed list, but `release.yml` runs on no pull request at all. Fix: name it too.

## Note

- **R2-6** The skill's `loop.md` still describes one loop with a limit of 10. Not taken: a skill is out of this Milestone's scope (as R1-11).

## Earlier findings

R1-1, R1-2, R1-4 to R1-8 fixed; R1-3 fixed as worded but undercut by R2-1; R1-6's remainder is R2-3, R1-8's related gap R2-5. R1-9 to R1-11 not re-raised.

## Not checked

Whether an Agent-tool sub-agent loads `CLAUDE.md` from disk when it starts, which "every new-side run after" depends on; the Friction Report implies it.

## Works well

The per-part limit appears once in each place and points back to the Form Check.
