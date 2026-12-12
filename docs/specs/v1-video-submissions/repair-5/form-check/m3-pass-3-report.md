# Form Check of Repair Milestone 3, pass 3: the report

Reviewed commit b84ff2b. Agent cost: 108,324 tokens, 33 tool uses. The Team lead's answer to each finding is at the end. In R3-1, the reviewer's sample link is put in code marks, so that the link check does not read it as a link.

> **Form Check, round 3, TASK-94 (commit b84ff2b)**
>
> I found no Blocking or Material findings. Three Minor findings and two Notes are open, so the verdict is APPROVED.
>
> **1. Lead lenses:** Consolidation and fit; Timelessness and legends (as briefed).
>
> **2. Not checked**
> - I had no shell and no git, so I ran no command in either form. I could not confirm that the checkout is at b84ff2b. The files on disk match the diff.
> - The `CLAUDE.md` text loaded into my session context differs from the file on disk. It has the old Bash copy line and no explanation paragraph, and its "Editing" bullet reads "A throwaway copy is never committed … a Tester's stand-in copy in its own folder". That is the wording R1-2 removed. I reviewed the file on disk. See R3-5.
> - Line endings: no touched file holds a CR byte.
>
> **3. Project rules found**
> - `AGENTS.md` and `CLAUDE.md` at the root. No nested ones.
> - `docs/CONVENTIONS.md` "Agent docs, skills and profiles": `.claude/agents/` is the source and `.codex/agents/` is generated from it.
> - `docs/CONVENTIONS.md` "Reviewing a change to agent docs", lines 182-195, and its "Throwaway files" section, lines 48-56.
> - `docs/machinery-friction-inbox/README.md` gives the form of a report and the "Seen again" rule.
> - `docs/project/codex.md:3` and `docs/project/claude-code.md:3` each state their file's scope.
> - Glossary file: none found.
>
> **4. Findings**
>
> *Minor*
>
> **R3-1** `.claude/agents/reviewer.md:48` against `docs/project/claude-code.md:61,70`
> - **What is wrong:** "In Bash, no prefix is needed where `node` is on PATH" tests the wrong condition. In a cloud session where the setup script failed, Node 22 is still on PATH, at `/opt/node22/bin`. The owner of that state is `claude-code.md:70`: check `node --version` for v26, and otherwise prefix `export PATH=…`. Line 48 half-repeats that rule and differs from it. This is not R2-5's "no path given": here the condition itself misleads.
> - **Why it matters:** A cloud Reviewer can run the `shared/` checks on the wrong Node and report environment failures as results.
> - **Smallest fix:** "In Bash, no prefix is needed; in a cloud session, first check `node --version` as `[In a cloud session](…)` says."
>
> **R3-2** `.claude/agents/reviewer.md:79` against `shared/scripts/mutate.mjs:44-50`
> - **What is wrong:** The R2-1 fix names only "such database". The header it points to also lists login roles (`media_migrator_<hex>`, `media_service_<hex>`) and `mutate-fixture-*` folders, and says "drop them by hand".
> - **Why it matters:** A Reviewer may drop another run's roles. The fixture folders are already covered by "Only its own files".
> - **Smallest fix:** "name anything such a stop leaves under MUTATIONS and leave it, because it may belong to another run."
>
> **R3-3** `docs/project/codex.md:3` against `docs/project/codex.md:9`
> - **What is wrong:** Line 3 says the file "only says which Codex collaboration tool runs each of its steps". The new paragraph at line 9 is a rule on what a Codex session must read. `claude-code.md:3` widened its own scope line for the same kind of content.
> - **Smallest fix:** Add to line 3: "…and what a Codex session must read that Codex does not load."
>
> *Note*
>
> - **R3-4** `docs/project/claude-code.md:21` restates `CLAUDE.md:29`: the PowerShell form merges and the Bash form replaces the copy. When the PowerShell form is fixed, the row's special step goes dead. The new Friction Report's "What would have prevented it" could name that row as the line to change with it.
> - **R3-5** (no anchor) Check that no other checkout or branch the owner or the Manager loads carries the divergent `CLAUDE.md` text described in "Not checked".
>
> **5. Earlier findings**
> - **Fixed:**
>   - R2-1, for databases. R3-2 covers what it left.
>   - R2-2: `reviewer.md:79` now says "After any run that printed neither its summary nor `Stopped by`", which agrees with Edge-case Tester step 6.
>   - R2-3: `codex.md:9`.
>   - R2-7: `CLAUDE.md:29`.
> - **Still open, to the Manager, as settled:** R2-4.
> - **Left, and I accept the reasons:** R2-5 and R2-6. R3-1 raises a different point from R2-5's third item.
> - Round 1 findings: as round 2 recorded.
>
> **Lead-lens checks that passed**
> - **Timelessness:** the standing files carry no dates, names or IDs. The dated facts, including the ruling of 12 December, sit only in the Friction Report, which follows the inbox's form.
> - **Legends:** each runner option at `reviewer.md:69-72` has one line, and each step gives its PowerShell and Bash forms in pairs.
> - **Single source:** the editing line is identical in all eight profiles and their Codex copies. Each points to `CLAUDE.md` "Editing" for what the rule covers.
>
> **6. Works well:** `CLAUDE.md:34` scopes the rule by its reason (committed files, a wrong rewrite reaching a commit unseen). A cold reader can therefore decide a case the text does not list, such as a Proof Walk's scratch copy or a Behaviour Check side.
>
> Verdict: APPROVED

## The Team lead's answers

The pass approved. The three Minor findings and one Note were taken after the approval, with the reviewer's own wording, and no pass read them: they are named in the evidence for the Manager's Examine.

- **R3-1, taken:** "In Bash, no prefix is needed. In a cloud session, first check `node --version` as "In a cloud session" in `docs/project/claude-code.md` says."
- **R3-2, taken:** "name anything such a stop leaves under MUTATIONS and leave it".
- **R3-3, taken:** the scope line of `docs/project/codex.md` names what a Codex session must read.
- **R3-4, taken:** the new Friction Report names the `docs/project/claude-code.md` row as the line to change with the PowerShell form.
- **R3-5, explained:** the text in the reviewer's context was the session's copy of `CLAUDE.md`, loaded when this session started, before the change. No other checkout exists in this session; the branch's file is the one reviewed.
