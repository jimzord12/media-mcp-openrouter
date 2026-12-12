# Form Check of Repair Milestone 2, pass 2: the report and what was done with it

Profile `agent-docs-reviewer`, reviewed commit de4143f. Verdict: **APPROVED** (6 Minor, 3 Notes; none must be fixed). Cost: 116,069 tokens, 35 tool calls, 216 s.

## The report, word for word

> ## Form Check: TASK-85 Repair Milestone 2, pass 2 (round 2), commit de4143f
>
> **Verdict: APPROVED.** There are no Blocking or Material findings. I found six Minor findings and three Notes; none of them stands in the way.
>
> 1. **Lead lenses:** The cold walk; Routing and discoverability. Both came from the brief. I walked the text as five agents: a Team lead, in a Milestone and in a Repair; a Tester at the root and in `shared/`; an Implementer probing; an Edge-case Tester; and a Polisher.
>
> 2. **Not checked:**
>    - Line endings: I have no shell to count bytes.
>    - Node's dot reporter output (R2-1). This comes from my knowledge of Node's source, not from a run.
>    - Where Vitest writes its cache (Note 2).
>    - I took the link check, the sync check and the Node facts from the brief.
>
> 3. **Project rules found:**
>    - `AGENTS.md` sends sessions that build, test or change agent docs to `docs/CONVENTIONS.md`.
>    - CONVENTIONS holds no dates or history.
>    - Each profile has one source, and the `.codex` copies are generated from it.
>    - Records are dated, in `docs/specs/` and the friction inbox.
>    - The phase files and the `CLAUDE.md` Editing rule are out of reach, as the brief settles.
>
> 4. **Findings**
>
> **Minor**
>
> - **R2-1** `docs/CONVENTIONS.md:76`
>   - **Problem:** "The summary counts and the exit code say whether anything failed" sits right after the root's dot form. As far as I know, Node's dot reporter prints dots, then "Failed tests:", and no counts. The profiles' reports ask for counts ("CHECKS RUN … with counts"). So a Tester may rerun with the spec reporter to get them, which brings back the cost TASK-78 removed.
>   - **Fix:** One run settles it. If I am right, say: Vitest prints counts; at the root the exit code says whether anything failed.
> - **R2-2** `docs/project/claude-code.md:20`
>   - **Problem:** "a new empty folder …, such as the Team lead's folder for throwaway files" names a folder that is never empty: it holds the draft briefs and the notes. A Team lead that extracts a side straight into it would show a run its notes and the expected behaviour. "new empty" guards against this, but the example points the other way.
>   - **Fix:** Write "a new empty folder inside the Team lead's folder for throwaway files".
> - **R2-3** `.claude/agents/implementer.md:32`, `edge-case-tester.md:25`, `referee.md:22` (the point the Implementer raised)
>   - **Problem:** These lines say "the command that section gives for its part". "Checks by part of the repository" now gives a link, not a command (`CONVENTIONS.md:64`). The reader still arrives at the dot form, but in two hops, and the wording no longer fits. `tester.md:32` names "One test file" directly, so the profiles now point at it in two different ways.
>   - **Fix:** Use the Tester's wording. `referee.md` is outside the touched set, so it can be left.
> - **R2-4** `docs/CONVENTIONS.md:55`
>   - **Problem:** In a Repair, the Repair Milestones get their backlog IDs only at the start of each Round (`delivery.md:966`). The scenario drafts written in Repair Planning, which hold expected behaviour, therefore have no `<the Milestone's ID>`. This is the very case behind the TASK-75 report.
>   - **Fix:** Say which ID to use before the first Repair Milestone exists, or that the Repair brief names the folder.
> - **R2-5** `docs/CONVENTIONS.md:55` against `AGENTS.md` (the bullet on work in progress)
>   - **Problem:** CONVENTIONS:55 calls the Team lead's "notes" throwaway files, removed in Cleanup. `AGENTS.md` says notes the owner will want later are never kept only in a temporary place.
>   - **Fix:** Write "notes it does not hand over".
> - **R2-6** `docs/CONVENTIONS.md:77`
>   - **Problem:** The stand-in procedure gives only `--project unit`. The triggering case, `smoke-live.spec.ts`, is an integration spec. A Tester has to compose the integration form itself, against `CONVENTIONS.md:71`.
>   - **Fix:** Add "(or `--project integration`, with the brief's `TEST_DATABASE_URL`)".
>
> **Note**
>
> - `CONVENTIONS.md:76`: the opening sentence ("A command whose plain form hides…") states a rule for the whole section but sits inside one bullet.
> - `CONVENTIONS.md:77`: "Nothing is written into the worktree" may not hold for Vitest's cache. By default it lives under `node_modules/.vite`, which the link puts in the worktree. It would be harmless and untracked. Unverified.
> - `CONVENTIONS.md:77`: the placeholder `<copy>` appears after `<its folder>/copy` without being tied to it.
>
> 5. **Earlier findings**
>    - **Fixed:** R1-1 (`tester.md:32`), R1-3, R1-4 (`CONVENTIONS.md:30`), R1-6 (`team-lead.md:71`), R1-7 (`CONVENTIONS.md:43`), R1-9.
>    - **R1-2:** the part taken is fixed. Lines 68 and 76 now agree on naming by the unit, and leaving out the rule on clause labels is a sound reason.
>    - **R1-5:** the `-o` form is fixed; the PowerShell form is settled.
>    - **R1-8:** fixed, but the new wording opens R2-2.
>    - **Notes 1 to 4:** left, and the reasons hold.
>
> 6. **Works well:** Each consumer now reaches the stand-in procedure, either from its profile or through "Throwaway files" (`CONVENTIONS.md:50`). The ban on pnpm commands in the copy gives its reason.
>
> Verdict: APPROVED

## What was done with each finding

The pass approved, so nothing had to be fixed. Two findings were taken all the same, because each showed the text saying something untrue or unsafe; both are one-sentence corrections, and no new pass read them. The Manager reads them in Examine.

| Finding | Disposition |
|---|---|
| R2-1 | **Taken.** The Reviewer was right, and the Team lead's brief to the Implementer of TASK-85.3 was wrong: a run of `node --test --test-reporter=dot` on Node v26.15.0 prints the dots and, on a failure, the failed tests with their reasons, and no counts. "One test file" now says so, and that a report's counts come from the part's whole run. |
| R2-2 | **Taken.** The mechanics file says a new folder inside the Team lead's folder. This Repair met the risk itself: a side inside a folder named for the Team lead would have shown a run that name. |
| R2-3 | **Left.** The pointers still lead to the form, in two steps; the Referee's profile is outside the change. |
| R2-4 | **Left.** Which folder holds a Repair's files before its first Repair Milestone has an ID is a new rule; order TASK-75 asks for the folder, which the text gives. For the next Pit Stop if it costs anything. |
| R2-5 | **Left.** `AGENTS.md` already rules what the owner will want later; the bullet's opening says throwaway files are what is not handed over. |
| R2-6 | **Left.** The integration form in a linked copy was not run in this Repair, and the conventions hold only commands that were run. |
| Notes 1 to 3 | **Left.** Form only; the Vitest cache under the linked `node_modules` is untracked and unverified. |
