# Form Check of Repair Milestone 4, pass 5: the report

Reviewed commit 55bbbf8. Pass 5 of 5, the last allowed. Verdict: **FINDINGS**. One material, two minor, four notes. Condensed by the Team lead; anchors as the Reviewer gave them. The findings still open go to the Manager, as Open Findings Decision says.

## Material

- **R5-1** claude-code.md:21, last sentence: "The Manager decides that the order's Behaviour Check runs from a cloud session, or marks the order Proven by Observation" cannot be carried out as written. It says neither who runs the check there (a second Team lead would break "one Team lead at a time") nor in which order: a successor checks out the branch first, and the environment then refreshes `.claude/skills/` from the changed skills, so the old side would load the new skill. Nor does it say whether it also answers "When the old-side runs cannot go before the change is committed", reached in a cloud session too (an old side re-run after "Old side not red"). Fix: say it covers both escalations; for the cloud option, a successor Team lead in a cloud session started on the Batch Branch makes the old-side runs before it checks out the Repair Milestone's branch.

## Minor

- **R5-2** claude-code.md:21 against :16 and delivery.md:1004-1011: "the old-side runs go early … as soon as the branch is cut" must fire at Step 3, but lives only in the "Run a side" row; the row on cutting each Repair Milestone's branch does not point to it. Fix: one clause there.
- **R5-3** claude-code.md:21: "it first removes that skill's folder" can read as "the change". Fix: "the Team lead first removes".

## Notes

- **R5-4** CONVENTIONS.md:182 repeats the reason `reviewer.md:19` now owns; the link alone would do.
- **R5-5** delivery.md:1030 assigns the fix check to the Team lead's brief and the Implementer; the Manager's change to the lists has neither (as R3-5, not re-raised).
- **R5-6** The copy step leaving stale files belongs to `CLAUDE.md`, out of scope.
- **R5-7** An unverified alternative to early old-side runs: check out the old commit in the Team lead's checkout, refresh, run, return.

## Earlier findings

R4-1 to R4-4 fixed (R5-1 to R5-3 are their follow-ons); R4-5 holds.

## Works well

The side-making rule stated in the factory, with the tool-specific isolation handed to the mechanics file in one sentence.
