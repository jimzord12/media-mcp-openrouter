# Form Check of Repair Milestone 3, pass 1: the report

Reviewed commit 3bd7a4b. Local paths shortened to repository paths. Agent cost: 92,311 tokens, 28 tool uses. The Team lead's answer to each finding is at the end.

> **Form Check, round 1, TASK-94 (commit 3bd7a4b)**
>
> The verdict is FINDINGS: one Blocking finding and two Material ones.
>
> **1. Lead lenses:** Principle, not incident; Ownership and single source (as briefed).
>
> **2. Not checked**
> - I had no shell, so I ran neither the PowerShell nor the Bash forms, and no git. I read the diff from the file and checked every touched file for CR bytes: none, so line endings are LF.
> - The cloud environment's setup script is not in the repository, so I could not see which copy form it runs.
>
> **3. Project rules found**
> - `AGENTS.md` and `CLAUDE.md` at the root. No nested ones.
> - `docs/CONVENTIONS.md` "Agent docs, skills and profiles": `.claude/agents/` is the source and `.codex/agents/` is generated from it. "Reviewing a change to agent docs" sets the Form Check rules.
> - `docs/CONVENTIONS.md` "Throwaway files" defines the term, and line 56 excludes the mutation runner's copies from it.
> - `docs/machinery-friction-inbox/README.md` gives the form of a report.
> - Dated records are the inbox, the specs and the backlog. Standing rules are `AGENTS.md`, `CLAUDE.md`, `CONVENTIONS.md`, `docs/project/` and the profiles.
> - Glossary file: none found.
>
> **4. Findings**
>
> *Blocking*
>
> **R1-1** `CLAUDE.md:29`
> - **What is wrong:** The text says the Bash form "stops, removing nothing, when `.agents/skills/` is not there (the wrong folder, or the skills not restored)". The second case is false. `.gitignore:8-9` commits `.agents/skills/agent-docs-review/`, so `test -d .agents/skills` passes in every checkout, restored or not.
> - **Why it matters:** If the restore was not done or failed (for example a blocked `npx` in a cloud session), the command deletes `.claude/skills/` and copies back only the one committed skill. It gives no error. An agent that trusts the stated guard runs it anyway. This is a false safety claim on a deleting step whose order is rated Risk High.
> - **Smallest fix:** Delete "or the skills not restored". Alternatively, guard on a restored skill (`test -d .agents/skills/using-agent-skills`, the example line 14 already uses) and prove it by running it.
>
> *Material*
>
> **R1-2** `CLAUDE.md:34` contradicts `docs/CONVENTIONS.md:56`
> - **What is wrong:** CLAUDE.md gives "the mutation runner's scratch copy" as an example of "a throwaway copy". CONVENTIONS says "Not throwaway files: the mutation runner's scratch copies". That exclusion exists because the place and two-step removal of those copies differ from throwaway files.
> - **Why it matters:** A reader who takes the runner's copy as one of its throwaway files may apply "Gone before it reports" to it and remove it in one step.
> - **Smallest fix:** "A copy that is never committed is not covered, and its text may be changed any way: a Tester's stand-in copy in its throwaway folder, or the mutation runner's scratch copy, which Git ignores."
>
> **R1-3** `.claude/agents/team-lead.md:29` (and the same line in the seven sibling profiles and their `.codex/agents/*.toml` copies) against `CLAUDE.md:33-34`
> - **What is wrong:** The new scope ("code, docs and records alike") lives only in `CLAUDE.md`, which Codex never loads. A Codex Team lead gets only the profile line. That line says "Never rewrite source" and points to `CLAUDE.md` "Editing" only for the exception.
> - **Why it matters:** The incidents behind TASK-72 were in records and docs: a rulings table, a decisions record, a statement of intent and a Friction Report. In Codex the rule still reads as being about source code. Order TASK-82 put the line in place, but order TASK-72's scope does not reach that reader.
> - **Smallest fix:** In `CLAUDE.md:33`, change "rewrite source" to "rewrite a file". In the shared profile line, write "What the rule covers, and its one exception … are in `CLAUDE.md` "Editing"", then sync.
> - **Scope:** This touches profiles beyond the order, so under `CONVENTIONS.md:194` it may go to the Manager.
>
> *Minor*
>
> **R1-4** `CLAUDE.md:29`
> - **What is wrong:** "still merges … until a session on the owner's Windows machine changes that form and proves it by running it" is an open work item inside a standing rule file.
> - **Why it matters:** A Windows session doing other work may read it as permission to change the step on the spot. The new Friction Report already carries that work.
> - **Smallest fix:** End the sentence at "stays in the copy."
>
> *Note*
>
> - **R1-5** `.claude/agents/reviewer.md:68-72` restates the runner's options in short. All of it is accurate against the `mutate.mjs` header (lines 3-58). It defers to the header, but a change to the runner now needs a change in two places.
> - **R1-6** `.claude/agents/reviewer.md:68`: "with `TEST_DATABASE_URL` set" also reads as applying to `--root` runs, which need no database. Harmless.
> - **R1-7** `.claude/agents/edge-case-tester.md:26`: "the runner still cannot run" leans on history. "cannot run" says the same.
> - **R1-8** `docs/project/claude-code.md:64`: the setup script refreshes the copy "as CLAUDE.md says". Whether it uses the new form is unverified. A fresh machine has no stale copy, so this is low risk.
> - **R1-9** `shared/scripts/mutate.mjs:5` still says to use a PowerShell here-string. That is code and out of scope; `reviewer.md:67` overrides it.
>
> I verified these against their sources:
> - The `--root` option rules, the `.review-mutate-<hex>` layout, the stop message, the Windows stop behaviour, and the link being a symlink on Linux (`mutate.mjs:158`), so plain `rm` removes only the link.
> - The anchors `CLAUDE.md#editing` and `codex.md` "Roles and profiles".
> - That the Manager has no profile (`CONVENTIONS.md:180`).
>
> **5. Earlier findings:** none, this is round 1.
>
> **6. Works well:** `CLAUDE.md:34` gives its reason: the files are committed, and a shell rewrite reaches a commit unseen. A cold reader can decide cases the rule does not list. Keep it.
>
> Verdict: FINDINGS

## The Team lead's answers

- **R1-1, fixed.** The guard is now `test -d .agents/skills/using-agent-skills`, the installed skill the section already names. Proved by running it in a fresh scratch copy of the repository: with only the committed skill in `.agents/skills/` (skills not restored) it exits 1 and an existing `.claude/skills/` entry stays; with the skills restored, one skill file and one skill folder removed from the source, it exits 0, the two trees are equal, and the 1153 files outside `.claude/skills/` are identical before and after; from a folder with no skills it exits 1 and removes nothing.
- **R1-2, fixed** with the reviewer's wording; the line in `docs/CONVENTIONS.md` "Tests against a stand-in" says "a copy that is never committed" too.
- **R1-3, fixed.** `CLAUDE.md` says "Never rewrite a file", and the line the eight profiles share says "a file of the repository, code, doc or record" and points at `CLAUDE.md` "Editing" for what the rule covers. The Team lead judged this inside order TASK-72, whose aim is that every role is told what the rule protects; it is named to the Manager for Examine.
- **R1-4, fixed:** the sentence ends at "stays in the copy."
- **R1-5, left:** the short list is what lets a Reviewer choose an option without reading the code first; it defers to the header.
- **R1-6 and R1-7, fixed.**
- **R1-8, left:** the Manager ruled no change to the environment's setup script; a fresh machine has no stale copy.
- **R1-9, left:** code, outside this Milestone; named to the Manager.
