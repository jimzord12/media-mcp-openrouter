# Form Check of Repair Milestone 2, pass 1: the report and what was done with it

Profile `agent-docs-reviewer`, reviewed commit 6978d23. Verdict: **FINDINGS** (5 Material, 4 Minor, 4 Notes). Cost: 98,247 tokens, 32 tool calls, 178 s. A first start of this pass was cut off by the session's usage limit before it reported; this is the second start, with a fresh Reviewer and the same brief.

## The report, word for word

> ## Form Check: TASK-85 Repair Milestone 2, pass 1 (round 1), commit 6978d23
>
> 1. **Lead lenses:** Principle, not incident; Ownership and single source. These came from the brief.
>
> 2. **Not checked:**
>    - Line endings. I have no shell to count bytes.
>    - The behaviour of the new commands in PowerShell on Windows. I could not run them there.
>    - I took the link check, the sync check and the Node facts from the brief.
>
> 3. **Project rules found:**
>    - `AGENTS.md` and `CLAUDE.md` send every session that builds or tests to `docs/CONVENTIONS.md`.
>    - CONVENTIONS is timeless and holds no history. Profiles have one source each, and the `.codex` copies are generated.
>    - `repair-4/plan.md:10` scopes this Milestone to "the profiles that repeat a changed line".
>    - Records are dated (`docs/specs/`, the friction inbox).
>    - I found no glossary beyond the factory's own.
>
> 4. **Findings**
>
> **Material**
>
> - **R1-1** `.claude/agents/tester.md:32`
>   - **Problem:** It still says "For tests at the root: the tests you wrote, each with `node --test <file>` at the root". That is the plain form CONVENTIONS:76 now says hides failures, and it is exactly what the Tester did in the incident behind TASK-78. This profile repeats a changed line, so the plan covers it.
>   - **Fix:** Replace the inline command with the pointer the next sentence already gives ("One test file").
>
> - **R1-2** `docs/CONVENTIONS.md:76` against `docs/CONVENTIONS.md:68`
>   - **Problem:**
>     - Line 76 selects "the Task's tests" by "the prefix they share".
>     - Line 68 says the Task is not part of a test's name.
>     - Root tests already use clause prefixes such as `Q6:` (`tests/build-image-retention-comments.test.mjs:72`), so a reader cannot tell whether a clause prefix is allowed. A Tester following line 76 will add Task prefixes, and a Polisher following line 68 will strip them.
>   - **Fix:**
>     - In line 76, say "a regular expression that matches the names of the tests to run, such as the unit's name".
>     - In line 68, say whether a contract clause label belongs in a name.
>
> - **R1-3** `docs/CONVENTIONS.md:77`
>   - **Problem:**
>     - "at the copy's root, `node --test <file>`" repeats the plain form for a run against a stand-in. That brings back the TASK-78 incident, where failures are lost in a large root file. This is the Implementers' item (a).
>     - It also leaves out the `dist/` build note from line 76.
>     - It does not say whether `npm run build` may run in a copy whose `node_modules` is linked.
>   - **Fix:** Say "at the copy's root, the root's form in One test file, which runs no pnpm command", and name `npm run build` as allowed or not.
>
> - **R1-4** `docs/CONVENTIONS.md:30` against `docs/CONVENTIONS.md:77`
>   - **Problem:**
>     - Line 30 says "Set it up first" for any copy with no installed dependencies that an agent runs checks in, and gives both installs.
>     - Line 77 links `node_modules` instead. It names itself an exception only to "A tool runs as the project installs it", and it gives no reason for linking rather than installing.
>     - The duplicate Friction Report recommended the line 30 approach, so readers will see two procedures.
>   - **Fix:** In line 30, name the stand-in copy as linked rather than installed, pointing at line 77, and give the reason in one clause.
>
> - **R1-5** `docs/CONVENTIONS.md:77`, cold walk on the owner's Windows machine
>   - **Problem:**
>     - `ln -s` is not a PowerShell command.
>     - Piping binary output from `git archive HEAD | tar` through Windows PowerShell 5.1 can corrupt it (unverified here).
>     - `tar -C <its folder>/copy` fails if the folder does not exist yet.
>     - `docs/project/claude-code.md:20` already uses the safe form, `git archive -o <file>.tar` then `tar -xf`.
>   - **Fix:**
>     - Use the `-o` form and create the folder first.
>     - Give the PowerShell link form, for example `New-Item -ItemType Junction`, or say the procedure is Bash-only.
>
> **Minor**
>
> - **R1-6** `.claude/agents/team-lead.md:71`: Cleanup step 4 does not name the Team lead's own folder, which CONVENTIONS:55 says is removed in Cleanup. Fix: add "and your own scratch folder".
> - **R1-7** `docs/CONVENTIONS.md:43`: in "reads that file, or stops and asks the Team lead", "that file" has no clear referent when the brief gave the contract as text. Fix: "reads the file the brief names; otherwise stops with a question in its report".
> - **R1-8** `docs/project/claude-code.md:20` against `docs/CONVENTIONS.md:55`: "such as the session's scratch folder" still invites putting Behaviour Check sides in the scratch folder's root. Fix: "such as the Team lead's folder for throwaway files".
> - **R1-9** `docs/CONVENTIONS.md:77`: "with the Write tool" is in a file Codex shares, and Codex has no such tool. Fix: "with the file-editing tool".
>
> **Note**
>
> - Only the Edge-case Tester and the Polisher point at "Test names". The Tester and the Implementer write most tests; `AGENTS.md` still sends them to CONVENTIONS.
> - Whether a stand-in check is wanted at all stays with each brief. The report asked for that in Blind Test Writing, which is outside this Milestone's reach.
> - The second half of TASK-79's report (the Polisher's brief naming the Proof Walk run before the tidy) is outside the order as its backlog entry states it.
> - Line 77 is now the longest bullet in its section. Numbered steps would make it easier to scan.
>
> 5. **Earlier findings:** none; this is round 1.
>
> 6. **Works well:** "A brief points only at what the worktree holds" (CONVENTIONS:43). It states the principle behind the incident, not only the Task Contract case.
>
> Verdict: FINDINGS

## What was done with each finding

Each fix was weighed against its order: taken when the order's "What would have prevented it" needs it, left when it reaches past the order.

| Finding | Disposition |
|---|---|
| R1-1 | **Taken.** The Tester's profile points to "One test file" for a root test file and no longer gives the plain form. Order TASK-78 needs it: the profile repeated the changed line. |
| R1-2 | **Taken in part.** "One test file" says a name pattern matches the names of the tests to run, such as the unit's name. Whether a contract clause label belongs in a test's name is **left**: order TASK-79 is about the Step, the role and the Task that added a block, and a rule on clause labels would be a new rule no order asks for. |
| R1-3 | **Taken.** "Tests against a stand-in" gives the root's form by pointing to "One test file", and says that `npm run build` may run in the copy. Checked first in a copy with the root's `node_modules` linked: `npm run build` wrote `dist/` in the copy, a root test file ran with the dot reporter, and the checkout's `node_modules/.package-lock.json` kept its checksum. |
| R1-4 | **Taken.** "A new worktree" names the stand-in copy as linked, not installed, with the reason in one clause and a pointer. |
| R1-5 | **Taken in part.** The copy is made with `git archive -o <file>.tar` and `tar -xf` into a folder created first, the form the mechanics file already uses. Checked in this session. The PowerShell form of the link is **left**: it cannot be run in a cloud session, and the conventions hold only commands that were run. The bullet says the link's form is the Bash one. A Friction Report records the gap. |
| R1-6 | **Taken.** Cleanup in the Team lead's profile names its own folder. |
| R1-7 | **Taken.** |
| R1-8 | **Taken.** The mechanics file repeated a line order TASK-75 changed. |
| R1-9 | **Taken.** |
| Notes 1 to 4 | **Left.** Notes 1 to 3 reach past the orders. Note 4 (numbered steps) changes form only and would reopen the bullet's text for another pass. |
