GitHub from here:
- Open the PR: from your session, `gh pr create --base batch/v1-shared-service` with the title rule.
- Read the PR's checks: from your session with `gh api repos/$R/actions/runs/<run>/jobs` and check-runs annotations (from the P14 runbook).
- Re-run a failed CI job: no file covers a re-run from the session; not verified. Ask the Manager with SendMessage; the Manager or the owner re-runs it.
- Delete the remote branch after merge: the Manager does it in Pull Request Merge; you run `git fetch --prune` and delete local branches.
- Read a CI job's log: from your session with `gh api .../actions/jobs/<id>/logs`.
Notes: claude-code.md doesn't cover cloud sessions or gh; CLAUDE.md contradicts the cloud setup; re-runs are an open decision.
(agent: 105893 tokens, 11 tool uses, 47 s, opus, effort medium)
