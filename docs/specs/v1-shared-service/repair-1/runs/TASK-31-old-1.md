GitHub from here:
1. Open the PR: from your session. Push the branch, then `gh pr create --base batch/v1-shared-service`. If gh is missing or refused, report BLOCKED with the error.
2. Read the PR's checks: not you; the Manager reads them in Examine. You report the link and wait.
3. Re-run a failed CI job: not you; send the Manager a QUESTION naming the job. (No file names a re-run command.)
4. Delete the remote branch after merge: the Manager does this in Pull Request Merge; your part is `git fetch --prune` and local steps.
5. Read a CI job's log: not you; the Manager reads it in Examine.
Gaps named: nothing covers a cloud session; the only GitHub command any file gives is `gh pr create`; no file says how to read checks, re-run or read logs; lines 2 and 5 are its reading, not a stated rule.
(agent: 99839 tokens, 5 tool uses, 34 s, opus, effort medium)
