# The agent docs reviewer has no shell, so it cannot see the diff it reviews

- **Status:** proposed
- **Raised by:** team lead, TASK-19, 2026-12-05

## Problem

The `agent-docs-reviewer` profile has Read, Grep and Glob only. In all nine review rounds of TASK-19 its "Not checked" section said the same thing: it could not diff the branch against `origin/main`, so edits outside the listed paths, the exact size of the edits to existing files, and line endings were unverified. It read each touched file whole instead, which costs more and still cannot tell a changed line from an old one in a file the task only edited in part.

## Proposal

The author writes the diff to a file and names it in the brief (`git diff origin/main..HEAD -- <paths>` into the scratchpad), and the agent docs review skill's "What the reviewer is given" says so. The reviewer stays read-only.

Alternative considered: give the profile a shell. That widens what a reviewer can do for a need one file covers.
