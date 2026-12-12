# Form Check of Repair Milestone 1, pass 1: the report

Reviewed commit 0969d5d. Verdict: **FINDINGS**. 3 Material, 4 Minor, 4 Notes. The findings are the Reviewer's, shortened by the Team lead; anchors are lines of `jz-software-factory/phases/delivery.md` unless another file is named. Cost: in the evidence.

## Material

- **R1-1** `:1014` and the Done when at `:1009`. The order says "in one busy with something else"; the text narrows it to "busy with a long Assignment". The glossary makes an Assignment an Engineer's job, so a Team lead or a Manager failing in the middle of a Milestone fits neither kind, and TASK-87's own failure would be classed as "asked directly". Fix: "in one busy with other work, such as an Engineer deep in a long Assignment or a Team lead in the middle of a Milestone", in both places.
- **R1-2** `:1076`, and the same claim as a reason at `:1014` and `:1078`. "A scenario hands its agent only the question" is stated as a fact of every scenario, but a scenario's brief is "the brief an agent would get in it", which can be a whole Assignment's brief. The order's wording was conditional. The reason at `:1078` also rules out a rewrite that does stage a busy agent. Fix: make `:1076` conditional and reword the two reasons to match.
- **R1-3** `.claude/agents/implementer.md:42-53` against `:303`. The Implementer fills a fixed report form with no field for the facts it did not run, and the Team lead's check reads only that mark, so a mark left out looks like every fact run. Fix: a line in the profile's form, then `node scripts/sync-agents.mjs`.

## Minor

- **R1-4** `:1078` against `:1077`. The probe's reason says one run ruled right "shows that the scenario does not stage the failure", while the bullet above says one run cannot tell a real change from chance. Fix: say that for the second kind a right ruling is the expected result, and the full count would most often only confirm it.
- **R1-5** `:323` and `:325`. The check item and the bold rule are two lists with only a blank line between, so the rule renders as a sixth check. Fix: a sentence between the lists, or `:323` ends "as below".
- **R1-6** `:310`. Accepts still says "The Task Contract, as a draft", but the Step reads the writer's report too.
- **R1-7** `:1110` against `:1068`. The evidence lists "its scenario and the probe's ruling"; the Done when commits the scenario, the probe's run and its ruling. Use the same three in both.

## Notes

- `:76`: the description of the Behaviour Check Runs Per Side does not mention the probe's exception.
- The outcome of a probe ruled right is stated four times (`:1068`, `:1078`, `:1087`, `:1090`); `:1090` could point at the probe bullet.
- Nothing helps the Team lead choose between Proven by Observation and a probe.
- `:325`: the first half of the reason restates the rule.

## What the Team lead did with them

All three Material and all four Minor findings were fixed before pass 2. R1-3 adds a line to a report form: the order asks the Team lead to run the facts "that its writer marks as not run", so the mark needs its place, and the line is within the order. Of the Notes, the pointer at `:76` and the shorter `:1090` were taken; a rule for choosing between Observation and a probe was not, because the order names both and no criterion.
