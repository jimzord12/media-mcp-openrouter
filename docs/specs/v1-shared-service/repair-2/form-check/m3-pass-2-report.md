# Form Check of Repair Milestone 3, pass 2: the report

Reviewed commit 0981ceb. Verdict: **FINDINGS**. One material, four minor, five notes. Condensed by the Team lead; anchors as the Reviewer gave them.

## Material

- **R2-1** GLOSSARY.md:187-189 and :11; manager.md:75, :125; release-engineer.md:15. The change starts using the Step name "Deploy Decision" outside release.md, and GLOSSARY.md:11 lists a Step once another file uses it. No Deploy Decision row, while the Deploy Grant row relies on it. Fix: add the row.

## Minor

- **R2-2** release.md:50, :180, :182, :185; manager.md:75, :125; GLOSSARY.md:187-188 say "not dangerous" or "dangerous or unsure" but leave out the grant's own limits. Fix: release.md:192 says a deploy that meets a limit is dangerous too, so every "not dangerous" covers them.
- **R2-3** GLOSSARY.md:188 calls the grant "a standing yes", then says it is no yes for any version. Fix: "a standing permission … for the Manager to give the deploy's yes itself".
- **R2-4** manager.md:74 ("before the owner sees it") and :124 ("ready for the owner") still frame the examination as being for the owner. Fix: "before the deploy's yes".
- **R2-5** claude-code.md:59: the procedure for a newly installed global tool sits in the list of what a session starts with, and restates :72. Fix: move it to "Still done by hand" and point to :72.

## Notes

- TASK-52.1 #1 and #4, and TASK-52.2 #1 and #3, still word the criteria as before pass 1.
- claude-code.md:57 says the setup script runs before Claude starts; the TASK-46 report's "Seen again" line says the Claude process starts first. Outside the diff.
- release.md:188 "the identity boundary" is this project's phrase; it reads generically enough.
- "the grant" is used as a short form after "Deploy Grant"; GLOSSARY.md:7 prefers the long name.
- claude-code.md:51 and :95 point at each other and both say "asked as a request to do that one action".

## Earlier findings

R1-1 to R1-9 fixed; R2-3 is what is left of R1-2, R2-4 of R1-8, and R2-2 of R1-7's limits.

## Works well

The grant's wiring: the template row and this project's row point to one bullet in the decision rights, and Deploy Decision keeps the tests as a floor.
