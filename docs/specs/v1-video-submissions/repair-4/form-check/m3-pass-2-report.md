# Form Check of Repair Milestone 3, pass 2: the report and what was done with it

Profile `agent-docs-reviewer`, reviewed commit 71b735b. Verdict: **APPROVED** (no Blocking, Material or Minor finding; 3 Notes).

## The report, word for word

> Form Check of TASK-86 (Repair Milestone 3), pass 2, commit 71b735b against 07aa7af. The verdict is APPROVED: no Blocking or Material finding is left.
>
> **1. Lead lenses:** The cold walk, and Routing and discoverability, as the brief set.
>
> **2. Not checked**
> - Line endings: I have no shell to compare bytes.
> - The `.codex/agents/` copies: excluded by the brief. I relied on its `sync-agents --check` output, and on its `check-links` output for the two new anchors.
>
> **3. Project rules found**
> - `AGENTS.md` sends changes to agent docs to `docs/CONVENTIONS.md`. Its "Reviewing a change to agent docs" section makes the Form Check the agent docs review.
> - `jz-software-factory/` is Factory Core and names no project file. "Agent profile" is a Core glossary term.
> - `docs/CONVENTIONS.md:171` maps the Manager's Spec Review and Map Review Reviewers to the `reviewer` profile. That is how a Manager finds the verdict words the new bullet sends it to.
> - Dated records live in `docs/machinery-friction-inbox/`, `docs/specs/<batch>/` and the backlog. Role, phase and profile files are standing rules.
> - `.codex/agents/*.toml` are generated, never written by hand.
>
> **4. Findings**
>
> *Blocking:* none. *Material:* none. *Minor:* none.
>
> *Note*
>
> R2-1. The Milestone Notes have no file name a Reviewer can look up.
> - **Where:** `.claude/agents/reviewer.md:56`.
> - **What I found:** step 5 now sends the Reviewer to "the Milestone Notes (one file on the Milestone's branch)", but no rule fixes their file name. In practice they are `docs/specs/<batch>/milestone-<n>-notes.md`. Few Milestone entries link them; only TASK-23 and TASK-24 do.
> - **Why it is only a Note:** the Notes are committed on the Milestone's branch, so they are in the diff the Reviewer reads in step 3. The brief may also name them as "where it is" (`roles/reviewer.md:19`). A cold Reviewer finds them.
> - **Optional fix:** add "named in your brief, or in the Milestone's diff" to step 5.
>
> R2-2. Walking the TASK-76 rule cold:
> - Every role that briefs a Reviewer now reaches `roles/reviewer.md#how-a-reviewer-is-briefed`:
>   - the Manager, through the two "Run by" cells (`planning.md:340`, `decomposition.md:140`);
>   - the Team lead in Review (`delivery.md:505`), in a Form Check (`delivery.md:1045`) and from `team-lead.md:42`.
> - No profile, mechanics file or skill reference writes the verdict words into a brief:
>   - `APPROVE | CHANGES NEEDED` appears only in `.claude/agents/reviewer.md:78`;
>   - `APPROVED`/`FINDINGS` appears only in the agent-docs-reviewer profile and in the skill's `report-format.md`, which the profile copies.
> - This pass's brief followed the rule: it asked only for "your profile's format".
>
> R2-3. Checking the TASK-77 example against its files:
> - `able-to-fail.txt` holds the table the profile describes: break, walk exit, criteria marked FAIL. Its header records breaks made one at a time in a scratch copy, with the walk run from it.
> - `walk.mjs:25-26` points at that file. The profile's "its `walk.mjs` with `able-to-fail.txt`" is accurate for the pair.
> - The report itself named `docs/specs/v1-deploy-fix/proof-walk-milestone-1/` as the candidate. The settled decision chose the path the order names, so I do not reopen it.
>
> **5. Earlier findings**
> - R1-1, fixed. Both "Run by" cells now carry the pointer, worded as in Delivery's Form Check. The Manager reads both Phase files, so the rule now reaches the agent that wrote the briefs behind TASK-76. The fix opened nothing new: `roles/manager.md:29` and the two Stage tables (`planning.md:308`, `decomposition.md:119`) do not conflict with it.
> - R1-2, fixed. Step 5 now lists three records after a colon, and the Milestone Notes are one item.
> - R1-3, fixed. The qualifier "where the Task's notes record them" is there, and "(in the entries you read in step 1)" ties it to step 1's `backlog task view`.
> - Notes (a), (b), (c) and the bullet-length note were left with reasons that hold. I do not raise them again. The note on the brief was taken, and this brief follows it.
>
> **6. Works well:** step 5's last sentence says why the evidence is not there yet ("written only after Review"). It keeps the succession case open without adding a second rule.
>
> Verdict: APPROVED

## What was done with each finding

| Finding | Disposition |
|---|---|
| R2-1 | **Left.** Optional; where the Milestone Notes' file is named is a rule no order of this Repair asks for. |
| R2-2, R2-3 | Confirmations; nothing to do. |

Nothing was changed after this pass.
