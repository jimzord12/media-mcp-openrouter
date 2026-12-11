# Form Check of Repair Milestone 4, pass 3: the report

Reviewed commit 7874d95. Verdict: **FINDINGS**. One material, three minor, one note. Condensed by the Team lead; anchors as the Reviewer gave them.

## Material

- **R3-1** claude-code.md:21 (with CLAUDE.md:13, CONVENTIONS.md:124, :140): a skill change is committed to `.agents/skills/`, and reaches the ignored copy in `.claude/skills/` only by CLAUDE.md's copy step, which skips worktrees made for a Milestone. Nothing tells the Team lead to refresh it between the old-side and new-side runs, so the new side would run with the old skill. Fix: for a skill, the change reaches the checkout when the copy is refreshed as CLAUDE.md says, after the old-side runs and before the new-side runs.

## Minor

- **R3-2** claude-code.md:21: "the checkout of the session the Team lead runs in" has two readings when the Team lead is itself an Agent-tool sub-agent in a worktree (its worktree, or the Manager's checkout). Fix: name the folder for both cases, once verified.
- **R3-3** delivery.md:1028: a fix that changes a part already ended sends it through a pass again, with no exit when that part ended at its limit. Fix: when no pass is left, the Manager reads the fix itself.
- **R3-4** delivery.md:1047 still says a run gets its side's instructions "and nothing else", while :1049 allows what the mechanics file adds. Fix: carry the exception into :1047 or point to :1049.

## Note

- **R3-5** CONVENTIONS.md:182 "the author runs" the link check reads correctly; naming the Team lead would leave no doubt. Not taken: the same bullet covers the Manager's change to the lists, where there is no Team lead.

## Earlier findings

R2-1 fixed for paths and commands, its skill half incomplete (R3-1); R2-2 to R2-5 fixed; R2-6 not re-raised.

## Works well

The split between "Make a side" and "Run a side" in two rows of the mechanics file, each pointing back to the Behaviour Check.
