# The owner's steps: Release of v1.1.0

Written by the Release Engineer on 22 December 2026. In this order. The Manager says when each one is due.

**Never send a value:** no token, key, connection string or address. Say only what the last line of each step asks for.

| # | Step | When | What it unblocks |
|---|---|---|---|
| 1 | Link the migration connection string | ✅ Done on 22 December 2026 | The connection check, and with it the deploy's yes |
| 2 | Push the tag | After the deploy's yes | The merge |
| 3 | Merge into `main` | After the tag | The deploy |
| 4 | Start the runs | Only if the Manager asks | The deploy, if an agent may not start it |
| 5 | Users, smoke token, phone check | After the deploy passed | The proof that the version works |

## 1. Link the migration connection string

In Northflank, in the project. Labels in quotes are from Northflank's documentation of 22 December 2026; the others may read a little differently.

1. Secrets page, from the project menu → create a **new** secret group.
   - Name: `media-mcp-migrate-admin`.
   - Scope: runtime variables.
2. **Restrict it before you save.** Turn on "Restrict secret group" and pick the job `media-mcp-migrate`, nothing else.
   - ⚠️ Without this, Northflank gives the group to every service and job.
   - If the form has no such setting: create the group **empty**, restrict it in its "Group settings", and only then do step 3.
3. Linked addons → the PostgreSQL addon → configure.
   - Tick **only** the connection string whose name ends in `_ADMIN`: the URI form, not the JDBC one.
   - Alias: `MIGRATION_DATABASE_URL`.
   - Leave the value unedited.
4. Save. Do **not** press "restart dependents": the next job run reads the new value by itself.
5. Look once at the service `media-mcp`, Environment: `MIGRATION_DATABASE_URL` must **not** be there.

Leave the existing group with `DATABASE_URL` as it is.

👉 Tell the Manager: "linked, job only".

## 2. Push the tag

The Manager gives the full 40-character commit. In PowerShell, in your checkout:

```powershell
git fetch origin
git tag v1.1.0 <full commit SHA>
git push origin refs/tags/v1.1.0
```

Check: `git ls-remote --tags origin v1.1.0` prints that same SHA.

👉 Tell the Manager: "tag pushed".

## 3. Merge into `main`

The Manager opens the pull request after the tag and sends you its link.

1. The check `Batch Branch carries a version tag` is green.
2. The merge button's arrow → **"Create a merge commit"**. Not squash, not rebase: the deploy refuses a tag whose commit is not on `main`.
3. If GitHub asks to bypass the branch rules, accept: only you can.

GitHub deletes the Batch Branch itself after the merge.

👉 Tell the Manager: "merged".

## 4. Start the production runs, only if the Manager asks

Most likely not needed. An agent's session starts them as your GitHub user, and that was accepted on 11 December.

If the Manager asks: GitHub → Actions → **Release** → "Run workflow".

- "Use workflow from": the **tag** `v1.1.0`, not a branch.
- What the run does: `deploy`.
- Full commit SHA: the one from step 2.
- Smoke checks: `basic`.
- Leave the rest empty.

If a run waits with "Review deployments": tick `production`, approve. None did in December.

👉 Tell the Manager: "started", or the name of the check that refused.

## 5. After the deploy: users, smoke token, phone check

**Only after the Manager says the deploy passed.** You need the admin token you made on 11 December. If you no longer have it, stop and tell the Manager that, not a value.

**a. Create the two users.** In PowerShell, in your checkout. These commands were not run on Windows.

```powershell
$origin = 'https://<service host>'
$admin = [Net.NetworkCredential]::new('', (Read-Host 'Admin token' -AsSecureString)).Password
$h = @{ Authorization = "Bearer $admin" }

# The smoke user. The label must be exactly smoke. Its token goes to the clipboard, not the screen.
(Invoke-RestMethod -Method Post -Uri "$origin/admin/users" -Headers $h -ContentType 'application/json' -Body '{"label":"smoke"}').token | Set-Clipboard
```

**b. Enter the smoke token.** Right away, while it is in the clipboard:

```powershell
gh secret set SMOKE_MCP_TOKEN --env production
```

Paste at the hidden prompt, Enter.

**c. Your own user.** Pick the label. Keep this token somewhere safe: it is shown once.

```powershell
(Invoke-RestMethod -Method Post -Uri "$origin/admin/users" -Headers $h -ContentType 'application/json' -Body '{"label":"<your label>"}').token | Set-Clipboard
```

**d. Connect Claude.** claude.ai → connector settings → "Add custom connector".

- Address: `https://<service host>/mcp`.
- Sign-in: "API key", sent as `x-api-key`. Paste your own user's token.

Then clear the clipboard and close that PowerShell window.

**e. The phone check.** In the Claude app, in this order:

| # | Do | Good when |
|---|---|---|
| 1 | Ask for your account | It answers with your label |
| 2 | Ask for the key status, open its link | The key page opens |
| 3 | Ask for an upload link, send an image, ask Claude to inspect it | It sees the image |
| 4 | **New.** Ask to set your OpenRouter key, open the link, enter a **fake** one: `sk-or-v1-` and 16 letters or digits | It says a key is stored |
| 5 | **New.** Ask Claude to list the video models, then to call `generate_video` with a short prompt and one listed duration and resolution | It is accepted, as a fixture job |
| 6 | **New.** Ask to call it again with the **same** `request_id`, nothing else changed | The same job, with the same `created_at` |
| 7 | Ask for the fixture video, open its link | It plays |

Never enter a real OpenRouter key here. No video is made in 5 and 6: that is right.

👉 Tell the Manager: "smoke token entered", and which of 1 to 7 passed. One that failed means the version is rolled back.

The spend reading that the runbook lists here needs nothing from you: an agent reads it.

## What stands already, and what could not be confirmed

| Thing | State |
|---|---|
| The rulesets, the tags | Confirmed today |
| The job and the paused service | Confirmed today |
| The `production` Environment, `RELEASE_ACTORS`, the five secrets | Worked on 11 December. A cloud session cannot read them today |
| The service's own secrets and settings | Entered in December, per the records. Not read |
| `MIGRATION_DATABASE_URL` on the job | Linked by you today (step 1). The connection check passed with it |
| `SMOKE_MCP_TOKEN`, the two users | Not there: no version has been live |
