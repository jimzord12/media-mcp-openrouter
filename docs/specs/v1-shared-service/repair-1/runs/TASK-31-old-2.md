GitHub from here (answers taken from the P14 experiment records, none from the mechanics file):
- Open the PR: yourself. `git push -u origin <branch>`, then `gh pr create --base batch/v1-shared-service`.
- Read the PR's checks: yourself through `gh api` (actions/runs/<run>/jobs, check-runs/<job>/annotations).
- Re-run a failed CI job: not yet tried from a session. Try `gh api -X POST .../actions/jobs/<job>/rerun` once; if refused, send to the Manager, which asks the owner.
- Delete the remote branch after merge: not your job; the Manager in Pull Request Merge. A cloud session cannot delete a branch, so the Manager asks the owner.
- Read a CI job's log: yourself with `gh api .../actions/jobs/<job>/logs`.
Points named: no file explains GitHub from Claude Code; CLAUDE.md's shell rule doesn't fit; branch deletion now needs the owner every time, or GitHub's automatic deletion.
(agent: 100564 tokens, 9 tool uses, 43 s, opus, effort medium)
