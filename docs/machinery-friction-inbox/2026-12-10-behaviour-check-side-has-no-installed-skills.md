# A Behaviour Check side holds no installed skill, so a run cannot read the skill its profile names

- **State:** Closed, fixed by Repair Milestone 2 of the third Pit Stop (TASK-62, PR #94): its Behaviour Check proved the change
- **Ratings (Pit Stop after Milestone 3):** Impact Major, Complexity Small, Risk Low. Skips: 0
- **Triage Card (Pit Stop after Milestone 3):** card 3 of 5; the Manager recommends Fix Now
- **Written by:** Team lead, Repair Milestone 5 of the second Pit Stop of batch v1-shared-service (TASK-54), 2026-12-10, in the Behaviour Check of TASK-48

## What happened

`docs/project/claude-code.md`, "Make a side", makes each side with `git archive` of its commit. The installed skills in `.agents/skills/` are restored from `skills-lock.json` and are not tracked, so neither side of TASK-48's Behaviour Check held `.agents/skills/test-driven-development/SKILL.md`, which the Tester's profile tells it to read first. Old-side run 3 reported the missing skill as friction. Both sides lacked it alike, so the check stayed fair, but each run read its role without the skill the role is meant to use.

## What it cost

Little in this check: no ruling turned on the skill. A run for an order whose behaviour depends on a skill, or that changes a skill's text, would read neither the old nor the new skill from its side, and the check could not show the change.

## What would have prevented it

A line in "Make a side": after the archive, restore the side's skills into it at the side's own `skills-lock.json` (or copy `.agents/skills/` from a checkout of that commit with the skills restored), so that each side holds the skills its instructions name.
