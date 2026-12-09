GitHub from here. Use gh api REST calls only; gh pr, the other porcelain commands and GraphQL are refused.
- Open the PR: from your session with `gh api repos/<owner>/<repo>/pulls -f title=... -f head=<branch> -f base=batch/v1-shared-service -F body=@<file>`, not gh pr create.
- Read the checks and a CI job's log: from your session with gh api.
- Re-run a failed CI job: not tried from a cloud session; don't do it yourself; send it to the Manager with send_message, who takes it to the owner or a session on the owner's machine.
- Delete the remote branch after merge: not yours; a cloud session can't delete a remote branch, so the Manager takes the deletion to the owner; nothing to take if the repository deletes head branches on merge.
(agent: 79331 tokens, 4 tool uses, 18 s, opus, effort medium)
