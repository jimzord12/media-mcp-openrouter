GitHub from here. Only gh api (REST); gh pr, porcelain and GraphQL refused.
- Open the PR: you, with `gh api repos/<owner>/<repo>/pulls -f title=... -f head=... -f base=batch/v1-shared-service -F body=@<file>`.
- Read checks and a CI job's log: you, with gh api.
- Re-run a failed CI job: rerun-failed-jobs not yet tried from a cloud session, so don't use it; send it to the Manager, who takes it to the owner or a session on the owner's machine.
- Delete the remote branch after merge: a cloud session can't (git push --delete or API); the Manager takes it to the owner; Cleanup Verification doesn't count it as left; nothing if the repository deletes head branches on merge.
(agent: 76108 tokens, 2 tool uses, 10 s, opus, effort medium)
