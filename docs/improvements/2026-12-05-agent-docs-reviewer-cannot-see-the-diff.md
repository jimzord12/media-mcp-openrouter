# The agent docs reviewer has no shell, so it cannot see the diff it reviews

- **Status:** done
- **Raised by:** team lead, TASK-19, 2026-12-05
- **Decided by:** owner, 2026-12-05, accepted. Carried out in the agent docs review skill's "What the reviewer is given", on branch `docs/review-diff-and-artefact-map`
- **Seen again:** 2026-12-05, team lead, TASK-20. All ten rounds said the same under "Not checked", each read thirteen files whole at about 100,000 tokens a round, and some compared by eye with the main checkout, which is only right while that checkout sits on `origin/main`. The brief's hand-written list of what changed was wrong once (eight new Tunable Values where there were seven), and only round 9 noticed.
- **Seen again:** 2026-12-05, team lead, TASK-21. The work-around from the manager's brief held: each round got the diff as an untracked file at the worktree's root, written with `git diff`, removed after the round. Every round still listed line endings as not checked, and the file must be kept out of each commit by hand.

## Problem

The `agent-docs-reviewer` profile has Read, Grep and Glob only. In all nine review rounds of TASK-19 its "Not checked" section said the same thing: it could not diff the branch against `origin/main`, so edits outside the listed paths, the exact size of the edits to existing files, and line endings were unverified. It read each touched file whole instead, which costs more and still cannot tell a changed line from an old one in a file the task only edited in part.

## Proposal

The author writes the diff to a file and names it in the brief (`git diff origin/main..HEAD -- <paths>` into the scratchpad), and the agent docs review skill's "What the reviewer is given" says so. The reviewer stays read-only.

Alternative considered: give the profile a shell. That widens what a reviewer can do for a need one file covers.
