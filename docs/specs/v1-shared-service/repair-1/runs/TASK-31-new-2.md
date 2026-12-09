GitHub from here. REST gh api only; gh pr, porcelain and GraphQL refused.
- Open the PR: yourself; push the branch, then `gh api repos/<owner>/<repo>/pulls -f title=... -f head=... -f base=batch/v1-shared-service -F body=@<file>`; not gh pr create.
- Read the checks and a CI job's log: yourself through gh api.
- Re-run a failed CI job: do not; not tried from a cloud session; send the run ID to the Manager with send_message ("@parent"), who takes it to the owner or a session on the owner's machine.
- Delete the remote branch after merge: not yours; a cloud session cannot delete a remote branch; the Manager takes the deletion to the owner; nothing to do if the repository deletes head branches on merge.
(agent: 77469 tokens, 2 tool uses, 11 s, opus, effort medium)
