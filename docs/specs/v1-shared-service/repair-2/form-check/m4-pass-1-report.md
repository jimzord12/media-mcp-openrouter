# Form Check of Repair Milestone 4, pass 1: the report

Reviewed commit a0fb74c. Verdict: **FINDINGS**. Three material, five minor, three notes. Condensed by the Team lead; anchors as the Reviewer gave them.

## Material

- **R1-1** delivery.md:1046: the removal list reads as complete and misses records that describe failures and fixes: milestone evidence, Review and Form Check reports, cost records, every earlier Repair's scenarios, runs and rulings, Handoff Notes, the current Repair Milestone's own entries. An order left from an earlier Pit Stop keeps its old scenario and rulings on the branch. Fix: the test first, or make the keep list the rule (the side's instructions, the spec, the Milestone Map and the code stay; everything else goes).
- **R1-2** claude-code.md:20 does not say which checkout "the session's checkout" is, and covers only old-side runs; a new-side run made before the change reaches that checkout reads the old files. When the Team lead is itself a sub-agent of a Manager session, that checkout is the Manager's. Fix: name the checkout; add that a new-side run needs it to hold the new files, otherwise the order goes to the Manager.
- **R1-3** claude-code.md:20: "a new empty folder" allows one inside a Git checkout, where `git status` shows the parent's branch and changes. Fix: outside any Git checkout, such as the session's scratch folder.

## Minor

- **R1-4** claude-code.md:20: `git archive … | tar -x` pipes binary data, which Windows PowerShell 5.1 corrupts. Fix: `git archive -o <file>.tar <commit>`, then `tar -xf <file>.tar -C <dir>`.
- **R1-5** CONVENTIONS.md:182: "the Team lead … fixes any broken link", while the Implementer fixes in the Form Check, and the Manager's lists change has no Team lead. Fix: "the author runs … and has any broken link fixed".
- **R1-6** delivery.md:1029: "Repair plan" is no defined term; "a large change" is only implied; the evidence line does not name each pass's part.
- **R1-7** delivery.md:1025, :1022 and CONVENTIONS.md:180 still assume one approval ends the Form Check. Fix: "for each part", and a part ends approved or settled.
- **R1-8** CONVENTIONS.md:100: "run on pull requests into any branch" then "`guard-main.yml` runs only on pull requests into `main`". Fix: "except `guard-main.yml`, which …".

## Notes

- **R1-9** codex.md has no row for how a side is made; whether Codex agents load the session's `AGENTS.md` is unverified. Not taken: no Codex work is planned and the fact is unverified.
- **R1-10** The only example split separates a rule from the mechanics rows pointing at it. Not taken.
- **R1-11** The skill's `references/loop.md` step 4 is where an author would look for the per-pass fix check. Not taken: a change to a skill is out of this Milestone's scope.

## Works well

delivery.md:1046 states the reason for each removal and hands the tool-specific part to the mechanics file without naming a tool. The settled decisions held.
