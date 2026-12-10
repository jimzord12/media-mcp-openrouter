# Form Check of Repair Milestone 4, pass 4: the report

Reviewed commit 9a11787. Verdict: **FINDINGS**. Two material, two minor, one note. Condensed by the Team lead; anchors as the Reviewer gave them.

## Material

- **R4-1** claude-code.md:21 against CLAUDE.md:14 and delivery.md:935, :1052: by the Behaviour Check (Step 5) the change is committed in the Team lead's checkout (Step 3), and CLAUDE.md has the copy of the skills refreshed whenever `.agents/skills/` changes. So "every old-side run runs before the change reaches that checkout" can no longer be met at Step 5, and the row never says that means running the old side early. Fix: for such an order the old-side runs go early, before Repair Milestone Building commits the change in that checkout, and the refresh waits until they are done.
- **R4-2** CONVENTIONS.md:182 against reviewer.md:20: the pass's brief "carries the result" of the link check, while a Reviewer's brief "never holds … a claim that something is correct or already checked". Fix: say the result is a script's output, not a claim about the work.

## Minor

- **R4-3** claude-code.md:21: when a Repair Team lead runs as an Agent-tool sub-agent in a worktree, as it does on the owner's machine, every order that changes `CLAUDE.md`, `AGENTS.md` or a skill now goes to the Manager, and the Behaviour Check defines no Manager decision for that. Fix: one clause on what the Manager may decide.
- **R4-4** CLAUDE.md:20, :27: the copy step merges and removes nothing, so a skill change that deletes or renames a file leaves the old file in `.claude/skills/` for the new-side runs. Fix: remove the skill's folder from `.claude/skills/` first.

## Note

- **R4-5** Pass 4's brief said the Implementer had checked each fix against the other files: a claim that the Reviewer's role file bars from a brief. Taken: later briefs leave it out.

## Earlier findings

R3-1 fixed as worded, its timing in conflict with CLAUDE.md (R4-1); R3-2 fixed per the settled decision, its follow-on R4-3; R3-3 and R3-4 fixed; R3-5 not re-raised.

## Works well

The per-part limit is stated once in the Form Check, and each other place carries only "or one part" back to it.
