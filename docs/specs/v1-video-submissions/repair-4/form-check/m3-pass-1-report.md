# Form Check of Repair Milestone 3, pass 1: the report and what was done with it

Profile `agent-docs-reviewer`, reviewed commit a92ee16. Verdict: **FINDINGS** (1 Material, 2 Minor, 3 Notes). Cost: 75,665 tokens, 43 tool calls, 161 s.

## The report, word for word

One change to the Reviewer's text: the link it proposes in R1-1 is set in a code span, because it is relative to the phase files and does not resolve from this record.

> Form Check pass 1 of TASK-86 (a92ee16 against 07aa7af). The verdict is FINDINGS, because of one Material finding (R1-1).
>
> **1. Lead lenses:** Principle, not incident; and Ownership and single source, as the brief set.
>
> **2. Not checked**
> - Line endings: I have no shell, so I could not compare bytes.
> - The `.codex/agents/` copies: the brief excluded them. I relied on the brief's `sync-agents --check` and `check-links` output.
>
> **3. Project rules found**
> - `AGENTS.md` sends any change to agent docs to `docs/CONVENTIONS.md`. Its "Reviewing a change to agent docs" section says the Form Check is the agent docs review.
> - `jz-software-factory/` is Factory Core and names no project file. The term "agent profile" is in the Core glossary (`GLOSSARY.md:28`).
> - `delivery.md:1050`: a fix that adds a new rule is weighed against its order first.
> - Dated records go in `docs/machinery-friction-inbox/`, the backlog and `docs/specs/<batch>/`. Role, phase and profile files are standing rules.
> - `.codex/agents/*.toml` are generated, never written by hand.
>
> **4. Findings**
>
> *Material*
>
> R1-1. The new rule does not reach the agent that caused the incident.
> - **Anchors:** `jz-software-factory/phases/planning.md:340` and `jz-software-factory/phases/decomposition.md:140`. Compare `jz-software-factory/phases/delivery.md:505` and `:1045`.
> - **What is wrong:** the rule lives in "How a Reviewer is briefed". The briefs behind TASK-76 were the Manager's, for Spec Review and Milestone Map Review. Those two Steps only say "A fresh Reviewer, started by the Manager". Neither they nor `roles/manager.md:29` point at the briefing rules. Delivery's Reviewer Briefing and Form Check do point there.
> - **Why it matters:** a Manager reads its own role file and the Phase file, not `roles/reviewer.md`. It will brief the next Spec Review the same way.
> - **Smallest fix:** a pointer, not a new rule. In both "Run by" cells, write "A fresh Reviewer, started by the Manager and briefed by `[the rules for briefing a Reviewer](../roles/reviewer.md#how-a-reviewer-is-briefed)`", as the Form Check's wording does.
>
> *Minor*
>
> R1-2. `.claude/agents/reviewer.md:56`: one phrase reads as a separate source.
> - **What is wrong:** in "how to prove the work in the Milestone Notes, the one file on the Milestone's branch, and the Proof Walk's committed text output", the middle phrase looks like a fourth source to compare with. It is meant to describe the Milestone Notes (it comes from `roles/team-lead.md:51`).
> - **Smallest fix:** "the Milestone Notes' "How to prove the work" (one file on the Milestone's branch)".
>
> R1-3. `.claude/agents/reviewer.md:56` names records that no rule requires.
> - **What is wrong:** it lists "each Task's Referee Rounds and test counts in the Tasks' entries" as records that exist at Review time. No rule writes them there:
>   - Build (`delivery.md:282-285`) asks the Task's entry for the start commit, the time and the approved contract only.
>   - Referee Round counts reach the Milestone's entry only at a succession (`team-lead.md:62`) and in the evidence (`delivery.md:594`).
>   - They exist only by habit, in the Team lead's "Task Check:" notes.
> - **Why it matters:** a Reviewer that finds no counts may treat the gap as a finding. The Friction Report named these records, so this is a qualifier, not a scope change.
> - **Smallest fix:** "where the Task's notes record them".
>
> *Note*
>
> - On the three points the Implementers noticed:
>   - (a) `roles/reviewer.md:11` gives the verdict's meaning in Core prose. It is not a template, and the new bullet now makes the profile the source of the words. This holds for the Form Check's `agent-docs-reviewer`, whose APPROVED/FINDINGS maps cleanly onto it, which also covers (b). Optional rewording: "approves the work, or asks for changes".
>   - (c) Step 4's "evidence" means proof in general, and the step lists what counts as proof. Step 5 now says "milestone evidence" when it means that, so no reader confusion follows.
> - Friction: this pass's brief broke the rule under review. It wrote out "an APPROVED/FINDINGS verdict" instead of only "your profile's format". The words happen to match the profile here, but later passes' briefs should drop them.
> - `.claude/agents/edge-case-tester.md:38` now carries three rules in one bullet. It is still readable; splitting off the worked example is optional.
>
> **5. Earlier findings:** none; this is round 1.
>
> **6. Works well:** `roles/reviewer.md:21` lets a brief "say what the review must establish ... and that the report follows the profile's format". That keeps the one-source rule from catching legitimate brief content, and the bullet gives its reason. Also verified true:
> - The TASK-80 succession case.
> - The worked example at `docs/specs/v1-video-submissions/proof-walk-milestone-1/`: its `able-to-fail.txt` holds the table the profile describes.
>
> Verdict: FINDINGS

## What was done with each finding

| Finding | Disposition |
|---|---|
| R1-1 | **Taken.** A pointer in the "Run by" cell of Spec Review (`planning.md`) and of Milestone Map Review (`decomposition.md`), no new rule. Order TASK-76 needs it: the briefs behind it were the Manager's, in those two Steps. It adds two Factory Core files to the one the plan named; the Manager is told with the pull request. |
| R1-2 | **Taken.** The Milestone Notes are one item in step 5. |
| R1-3 | **Taken.** "where the Task's notes record them". |
| Note on (a), (b), (c) | **Left**, as the Reviewer weighs them. |
| Note on the brief | **Taken for the next brief.** The Team lead's own Form Check briefs in this Repair wrote out the verdict words; pass 2's brief asks only for the profile's format. |
| Note on the bullet's length | **Left.** Optional. |
