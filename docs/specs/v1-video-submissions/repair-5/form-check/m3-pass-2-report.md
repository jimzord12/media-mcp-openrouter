# Form Check of Repair Milestone 3, pass 2: the report

Reviewed commit 87a0c6e. Agent cost: 96,842 tokens, 28 tool uses. The Team lead's answer to each finding is at the end.

> **Form Check, round 2, TASK-94 (commit 87a0c6e)**
>
> The change is close. No Blocking findings remain. One Material finding and three Minor ones are open, so the verdict is FINDINGS.
>
> **1. Lead lenses:** The cold walk; Routing and discoverability (as briefed).
>
> **2. Not checked**
> - I had no shell, so I ran neither the Bash nor the PowerShell forms, and no git. I relied on the Team lead's run of the Bash guard (R1-1 answer).
> - Line endings: none of the touched files has a CR byte, so all are LF.
> - Whether a Claude Code Bash-tool timeout ends the runner with SIGTERM or with SIGKILL is unverified.
>
> **3. Project rules found**
> - `AGENTS.md` and `CLAUDE.md` at the root. No nested ones.
> - `docs/CONVENTIONS.md` "Agent docs, skills and profiles": `.claude/agents/` is the source and `.codex/agents/` is generated from it; line 180 says the Manager has no profile.
> - `docs/CONVENTIONS.md:48-56` "Throwaway files".
> - `docs/machinery-friction-inbox/README.md` gives the form of a report. The new report follows it.
> - `.gitignore:12` ignores `/.claude/skills/`, so `rm -rf .claude/skills` touches no tracked file.
> - Glossary file: none found.
>
> **4. Findings**
>
> *Material*
>
> **R2-1** `.claude/agents/reviewer.md:79`
> - **What is wrong:** The new parenthetical "(the header says what else a stopped run can leave, such as test databases)" sends the Reviewer, and the Edge-case Tester through its step 2, to `mutate.mjs:44-48`. Those lines end "drop them by hand". The `media_test_<hex>` and `media_roles_<hex>` names cannot be told apart by run.
> - **Why it matters:** Line 65 expects other reviewers to be running at the same time. A Reviewer that follows the pointer can drop another run's live test database, and that run then reports a false failure. The profile gives no action for this state of its own. For the copy it says "name … and leave"; for the databases it says nothing.
> - **Smallest fix:** Add after the parenthetical: "name any such database under MUTATIONS and leave it: it may belong to another run."
>
> *Minor*
>
> **R2-2** `.claude/agents/reviewer.md:79` against `.claude/agents/edge-case-tester.md:30`
> - **What is wrong:** "Only after such an end, look for your copy" limits the look to a run known to have been killed outright. An agent whose tool call timed out cannot tell how the runner ended. Edge-case Tester step 6 also checks for a leftover copy after every run, which "Only" now contradicts.
> - **Smallest fix:** Write "After any end that printed neither the summary nor `Stopped by`, look for your copy".
>
> **R2-3** `docs/project/codex.md:9`
> - **What is wrong:** This line routes a Codex Manager to `CLAUDE.md` "Editing", which says "Change files with the Edit and Write tools". Codex has no tools by those names. The generated profiles carry a translation line (`.codex/agents/team-lead.toml:7`), but the Manager has no profile, so it gets none. `CLAUDE.md:5` also tells it that the rest of that file is for Claude Code.
> - **Smallest fix:** Add "; where it names the Edit and Write tools, use Codex's own file-editing tool."
>
> **R2-4** `CLAUDE.md:33`
> - **What is wrong:** The "Never" clause names only find-and-replace and a script. The incident behind order TASK-72 began with a heredoc append, and a later "Seen again" line in its report was a `printf >>` append. An agent that is appending can read the clause as not covering it. The reason given in line 34 does cover any write by shell.
> - **Smallest fix:** "Never write to or rewrite a file with the shell: a redirect or heredoc, find-and-replace, or a script you write to change text." Change the line shared by the eight profiles to match.
>
> *Note*
>
> - **R2-5** `.claude/agents/reviewer.md:40` says each shell step below is given in both forms. Three gaps remain:
>   - Setting `TEST_DATABASE_URL` is given in neither form.
>   - PowerShell's "then the folder" (line 88) has no command.
>   - Line 48 gives no path when `node` is not on PATH in Bash.
> - **R2-6** `CLAUDE.md:29` gives a Windows session no action after a skill change removed a file. Only the Team lead's case in `claude-code.md:21` has one. This is accepted under the settled decision; the new Friction Report carries it.
> - **R2-7** `CLAUDE.md:29`, "Claude Code loads every file in it": it loads each skill's `SKILL.md`, and the other files are read on demand. The reason still holds.
>
> **5. Earlier findings**
> - **Fixed:**
>   - R1-1: the guard is on `using-agent-skills`, and the text at line 29 matches it.
>   - R1-2: `CLAUDE.md:34` and `CONVENTIONS.md:68` now agree.
>   - R1-3: all eight profiles and their Codex copies carry the new line.
>   - R1-4, R1-6, R1-7.
> - **Declined, and I accept the reasons:** R1-5, R1-8, R1-9.
>
> **6. Works well:** Every Bash step in `reviewer.md` is the PowerShell step's own twin, with the hazard named where it bites ("no trailing slash and no `-r`"). A cloud Reviewer no longer has to translate a deleting step by hand.
>
> Verdict: FINDINGS

## The Team lead's answers

- **R2-1, fixed:** the profile says to name any such database under MUTATIONS and leave it, because it may belong to another run.
- **R2-2, fixed:** "After any run that printed neither its summary nor `Stopped by`, look for your copy".
- **R2-3, fixed** in `docs/project/codex.md`.
- **R2-4, left open, to the Manager.** It widens what the rule forbids, from rewriting text to any write by shell, which is more than orders TASK-72 (what the rule protects) and TASK-82 (who sees it) ask, and the rule is the owner's. "A finding whose fix goes beyond the order" in `docs/CONVENTIONS.md` allows leaving it open. Named in the evidence.
- **R2-5, left:** the brief gives `TEST_DATABASE_URL` and the pnpm form to each Reviewer; the PowerShell folder removal was not given before this change and cannot be run here.
- **R2-6, left:** as the reviewer says, the new Friction Report carries it.
- **R2-7, fixed:** "can load any file in it".
