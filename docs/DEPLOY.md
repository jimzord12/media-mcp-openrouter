# Deploying the shared service

What the owner sets up for a Release of the shared service, and in which Step of the Release. The owner and the Release Engineer read it. The Manager takes each of the owner's steps to the owner; the Release Engineer records each Pre-launch item as passed when the owner says it is done, and checks what it can see itself through the GitHub API (the Environment's rule, its secret names, the two rulesets; never a value).

This repository holds no identifier, address, digest or secret. Every `<...>` below is a placeholder. The real values (the repository owner, the service's host, the Northflank project, service and job, the users' labels) live in the owner's `.local/DEPLOYMENT.md`, which this repository never holds. Secrets are entered only through private flows: a hidden prompt, or the host's own secret form. Never paste one into a chat, an issue, a command line that is saved in shell history, or a log.

The source of this runbook is [the spec's setup runbook](specs/v1-shared-service/spec.md#the-setup-runbook-docsdeploymd) and [the Release Step by Step](specs/v1-shared-service/spec.md#5-the-release-of-this-batch-step-by-step-f1-f5-f6). The names below are copied from [`release.yml`](../.github/workflows/release.yml) and [the deploy script](../scripts/northflank-deploy.mjs); a test, `tests/deploy-runbook.test.mjs`, compares them.

## The names

### The service's image

The service and the migration job always run an image named by its digest, exactly:

```text
ghcr.io/<lower-case owner>/media-mcp@sha256:<digest>
```

The owner part is the repository owner's name in lower case. The deploy script's first read of the service refuses any other image path, so a service created from a tag, or from another name, stops every deploy, rollback and restart before it changes anything.

"The Release Candidate's image" is the image of the latest `build-<SHA>` on the Batch Branch: the one the `release.yml` push run of the Batch Branch's last checked commit built, named by the digest that run's summary prints. Never by tag.

A `build-<SHA>` image is kept for at least 30 days after its build: the push build's last step deletes only the `build-<SHA>` versions beyond the newest five and older than 30 days. When a Release's deploy is more than 30 days after the Release Candidate's push run, the Release Engineer verifies the newest Release Candidate image again and uses that digest for the connection check.

### The `production` Environment

The GitHub Environment is named `production`. It admits only refs matching `v*.*.*` tags and has no required reviewer. It holds one variable and six secrets:

| Name | Kind | What it holds | Who enters it, and when | Read by |
|---|---|---|---|---|
| `RELEASE_ACTORS` | Variable | The owner's own GitHub user, alone. Unset or empty refuses every actor | The owner, in Delivery's first pipeline Milestone | Every job that runs in the `production` Environment, in its first steps |
| `NORTHFLANK_API_TOKEN` | Secret | The Northflank API token of the team role below | The owner, last row of the Pre-launch Checklist | The deploy script's steps: deploy, rollback, pause, restart, logs |
| `NORTHFLANK_PROJECT_ID` | Secret | The Northflank project's ID | The owner, last row of the Pre-launch Checklist | The same steps |
| `NORTHFLANK_SERVICE_ID` | Secret | The ID of the service `media-mcp` | The owner, last row of the Pre-launch Checklist | The same steps |
| `NORTHFLANK_JOB_ID` | Secret | The ID of the job `media-mcp-migrate` | The owner, last row of the Pre-launch Checklist | Deploy and rollback |
| `SERVICE_PUBLIC_ORIGIN` | Secret | The service's public origin, `https://<service host>`, with no path. **The same origin as the service's `PUBLIC_ORIGIN`** | The owner, last row of the Pre-launch Checklist | The smoke step, pause and restart |
| `SMOKE_MCP_TOKEN` | Secret | The smoke user's MCP token | The owner, in the Smoke Proof Walk Run | The smoke step |

`checks: full` with no `SMOKE_MCP_TOKEN` in the Environment fails at once; it never falls back to `basic`. So the first deploy runs `checks: basic`.

A secret is entered in the repository's Settings, Environments, `production`, or with `gh secret set <NAME> --env production`, which asks for the value at a hidden prompt. The variable is set with `gh variable set RELEASE_ACTORS --env production`.

### The dispatch inputs

The Release Engineer starts `release.yml` on the version tag, through the GitHub API with the full ref `refs/tags/<version>`, and the run gets the `production` Environment. The run's ref is the version: there is no version input.

| Input | Values | Used by |
|---|---|---|
| `mode` | `deploy`, `rollback`, `pause`, `restart`, `smoke` or `logs` | All |
| `expected_commit` | The full 40-character SHA of the commit the version tag points to | All |
| `checks` | `basic` or `full`; `full` when left out | `deploy`, `smoke` |
| `persist_from` | Empty, or the version tag whose persistence job smoke check 10 must find | `deploy`, `smoke` |
| `rolled_back_from` | The version tag being rolled back from | `rollback` |
| `since` | An ISO 8601 time: the start of the deploy run being watched | `logs` |

A `rollback` always runs the `full` checks, with `persist_from` set to the version it goes back to, whatever the inputs say.

A dispatch, for example the first deploy:

```sh
gh api --method POST repos/<owner>/<repo>/actions/workflows/release.yml/dispatches -f ref=refs/tags/<version> -f 'inputs[mode]=deploy' -f 'inputs[expected_commit]=<commit>' -f 'inputs[checks]=basic'
```

### The attestation verification

`rollback` verifies the image it goes back to with this command, and the build jobs run the same one on every image they push:

```sh
gh attestation verify oci://ghcr.io/<lower-case owner>/media-mcp@sha256:<digest> --repo <owner>/<repo> --signer-workflow <owner>/<repo>/.github/workflows/release.yml --source-ref refs/tags/<version> --source-digest <commit>
```

`<owner>/<repo>` is the repository's full name as GitHub writes it; `<commit>` is the full SHA of the commit the version tag points to.

## The steps, in Release order

| Step of Release | Who | What |
|---|---|---|
| Delivery, first pipeline Milestone (one visit; D-4) | The owner | [GitHub: the rulesets, the Environment and the apps](#github-the-rulesets-the-environment-and-the-apps) |
| Pre-launch Checklist (item 3) | The owner | [GitHub: the package is public](#github-the-package-is-public) |
| Pre-launch Checklist (item 3), before the Northflank row | Release Engineer | [Verify the Release Candidate's image](#verify-the-release-candidates-image) |
| Pre-launch Checklist (item 3) | The owner | [Northflank: the role, the token, the job and the service](#northflank-the-role-the-token-the-job-and-the-service) |
| Pre-launch Checklist (item 3) | The owner | [Database and secrets, on both the service and the job](#database-and-secrets-on-both-the-service-and-the-job) |
| Pre-launch Checklist (item 3) | Release Engineer | [Connection check](#connection-check) |
| Pre-launch Checklist (item 3), **last** | The owner | [The `production` Environment's secrets](#the-production-environments-secrets) |
| Smoke Proof Walk Run, until a Release has passed (D-1) | The owner | [The users, the smoke token, the phone check and the spend](#the-users-the-smoke-token-the-phone-check-and-the-spend) |

### GitHub: the rulesets, the Environment and the apps

**Who:** the owner, once, in Delivery's first pipeline Milestone, before the token-path experiment (P14). Later Releases do not repeat it: the Release Engineer reads the Environment's rule, `RELEASE_ACTORS`, the secret names and the two rulesets through the API in each Pre-launch Checklist.

1. Create two rulesets in the repository's settings:
   - **Tags `v*`:** blocks creating, updating and deleting a matching tag.
   - **Branches `main` and `batch/**`:** blocks creating, updating and deleting a matching branch.
   - **The bypass list of both:** the Repository admin role, in bypass mode "always", and no app. Never add an app, the GitHub Actions app least of all.
2. Create the `production` Environment: deployment refs limited to tags matching `v*.*.*`, no required reviewer, and **no secret**.
3. Set its variable `RELEASE_ACTORS` to the owner's own GitHub user, and nothing else.
4. Read the repository's installed GitHub Apps and say whether any of them exchanges this repository's Actions OIDC tokens for an app token (T14).

The Team lead then lists every ref under `refs/tags/v` and confirms that none exists:

```sh
gh api repos/<owner>/<repo>/git/matching-refs/tags/v
```

An empty list (`[]`) passes.

### GitHub: the package is public

**Who:** the owner, Pre-launch Checklist item 3.

Confirm that the GHCR package `media-mcp` is public. A package a workflow creates with `GITHUB_TOKEN` takes the repository's visibility, so in this public repository it is public from its first push. Northflank pulls the image without credentials.

### Verify the Release Candidate's image

**Who:** the Release Engineer, Pre-launch Checklist item 3, before the owner's Northflank row (T17).

Before the Release Candidate's image is verified, the Release Engineer checks the other open Batch Branches. Each Batch Branch's push build runs its own copy of `scripts/prune-build-images.mjs`, and a copy without the 30-day rule can delete this Release Candidate's image. The Release Engineer lists the open Batch Branches:

```sh
git ls-remote --heads origin 'batch/*'
```

and checks that each one's `scripts/prune-build-images.mjs` has the 30-day rule: its header comment says it deletes the versions "beyond the newest five and older than 30 days". A branch without the rule is a failing item, for the Manager. Until `main` has the fix, the fix is brought into that branch from the Batch Branch that holds it (the commit that added the 30-day rule), never by merging `main` alone: `main` does not have it yet, and the push of that merge would itself run the old prune. A push that brings the fix runs the fixed script. Once `main` has the fix, merging `main` is enough, and once no Batch Branch older than the fix remains, this check finds nothing.

The connection check runs the Release Candidate's image with the job's connection strings, and the owner's Northflank row creates the job and the service from it, so only a digest that passed `rollback`'s verification is used. The Release Engineer takes the digest from the summary of the Batch Branch's latest `release.yml` push run (the run of the Batch Branch's last checked commit), and runs the same command with `--source-ref` set to the Batch Branch's ref and `--source-digest` to the Release Candidate commit:

```sh
gh attestation verify oci://ghcr.io/<lower-case owner>/media-mcp@sha256:<digest> --repo <owner>/<repo> --signer-workflow <owner>/<repo>/.github/workflows/release.yml --source-ref refs/heads/batch/<name> --source-digest <Release Candidate commit>
```

A failure is a failing item, for the Manager: the owner gets no digest. On success the Release Engineer gives the owner, through the Manager, the image name `ghcr.io/<lower-case owner>/media-mcp@sha256:<digest>`.

### Northflank: the role, the token, the job and the service

**Who:** the owner, Pre-launch Checklist item 3, after the image is verified.

1. **The team role.** Northflank has no per-project token, so the token takes a team role. Limit the role to: view and update the service, pause, resume and restart it, view its logs and metrics, view and run the job.
2. **The API token** with that role. Keep it for the last row; it is entered only as `NORTHFLANK_API_TOKEN` in the `production` Environment. No one else holds that token. Operations agents hold a second one, the operator token, of the role `media-mcp-operator`: it may run the job but not update it, and has no Create, Delete, secrets, addons or team rights, as [Operations agents do on their own](OWNER-PREFERENCES.md#operations-agents-do-on-their-own) says. The Release Engineer runs the [connection check](#connection-check) with it.
3. **The job `media-mcp-migrate`:** manual runs only, from the verified image by digest, `ghcr.io/<lower-case owner>/media-mcp@sha256:<digest>`.
4. **The service `media-mcp`,** from the same image by digest:
   - the port 8080, public, over HTTPS;
   - the health check on `/healthz`, and the readiness check on `/readyz`;
   - **paused at once**, before anything is linked to it. Nothing is served before the deploy, which resumes it.
5. Note the project's, the service's and the job's IDs and the service's public host in `.local/DEPLOYMENT.md`, never in this repository.

### Database and secrets, on both the service and the job

**Who:** the owner, Pre-launch Checklist item 3. The job's secret group below comes before the [connection check](#connection-check) and the deploy.

On **both the service and the job:**

| Variable | Value |
|---|---|
| `DATABASE_URL` | The PostgreSQL addon's connection string, linked as Northflank gives it, **unedited**. The code removes its `ssl*` parameters and always connects with TLS and full verification (the certificate chain and the host name) |
| `DATABASE_CA_CERT` | **Only when the addon's certificate does not chain to a public authority:** the addon's CA certificate, in PEM. Real newlines and `\n` escapes are both accepted |

Find out whether the addon's certificate chains to a public authority and names the host in that connection string. If it does not chain to a public authority, set the addon's CA as `DATABASE_CA_CERT`. If it does, record that in `.local/DEPLOYMENT.md` and leave `DATABASE_CA_CERT` unset.

On **the service only:**

| Variable | Value |
|---|---|
| The storage secret group | Attached to the service. It holds `S3_BUCKET`, `S3_ENDPOINT`, `AWS_REGION`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`, named exactly so. Without them production refuses to start |
| `ADMIN_BEARER_TOKEN` | Generated locally, entered through a private flow ([how to generate it](ADMIN.md#credentials)) |
| `OPENROUTER_KEY_ENCRYPTION_SECRET` | 32 random bytes in standard base64, generated separately, entered through a private flow ([the service settings](ADMIN.md#service-settings)) |
| `PLAYBACK_SIGNING_SECRET` | 32 random bytes in base64url, generated separately, entered through a private flow |
| `MEDIA_PROVIDER` | `fake`. The live service makes no OpenRouter call |
| `PUBLIC_ORIGIN` | `https://<service host>`, with no path. **The same origin as the Environment secret `SERVICE_PUBLIC_ORIGIN`:** a link on another origin fails smoke checks 8, 9, 11 and 15, and with them checks 16 and 17, which depend on 15. It also fails check 13 when the smoke user has no stored key |

Leave `NODE_ENV`, `HOST` and `PORT` as the image sets them.

On **the job only:** the migration user's connection string, in a secret group of its own. The migrator connects with `MIGRATION_DATABASE_URL`, the addon's admin user, which the migrations need to create the schema and the tables (the connection check's third line shows it may), and then grants the service's user what it needs. The service never reads it and keeps the ordinary `DATABASE_URL`. In Northflank, in the project:

1. **Secret groups:** create a new secret group, `media-mcp-migrate-admin`. A new group, so the existing one that gives both workloads `DATABASE_URL` stays as it is.
2. **In it, Linked addons:** the PostgreSQL addon. Tick only the connection string whose name ends in `_ADMIN` (the URI form, as for `DATABASE_URL`), and give it the alias `MIGRATION_DATABASE_URL`. Unedited.
3. **Restrictions:** apply the group to the job `media-mcp-migrate` only. Never to the service `media-mcp`.
4. **Save.** Tell the Manager only that it is done: no value, no name of the string's user.

The exact label of each control follows Northflank's interface on the day; the four facts that must hold are: a separate group, only the `_ADMIN` connection string, the alias `MIGRATION_DATABASE_URL`, the job alone.

**Never set `DATABASE_ALLOW_PLAINTEXT` or `UPLOAD_STORAGE_ALLOW_MEMORY` on Northflank,** on the service or the job. They exist only for the local Compose stack. Without them, production refuses to start without storage settings, and connects to the database only with full verification.

### Connection check

**Who:** the Release Engineer, Pre-launch Checklist item 3, after the owner has linked `MIGRATION_DATABASE_URL` to the job ([Database and secrets](#database-and-secrets-on-both-the-service-and-the-job)). It runs once, before the yes (L10).

The Release Engineer starts one run of the job `media-mcp-migrate` with the operator token (the role `media-mcp-operator`, as [Operations agents do on their own](OWNER-PREFERENCES.md#operations-agents-do-on-their-own) says), as a per-run override that changes no setting of the job: the image by the Release Candidate's verified `build-<SHA>` digest, `ghcr.io/<lower-case owner>/media-mcp@sha256:<digest>`, and the command:

```sh
node dist/db/migrate.js --check
```

The job's own image and command stay as they are: the override is for that run only.

It connects as the migrator does, with `MIGRATION_DATABASE_URL` when it is set and `DATABASE_URL` otherwise, and still validates `DATABASE_URL` to find the service's user. It reads how many migrations are applied, whether the migration user may create (`CREATE` on the database and on the schema `public`), and whether the service's user exists, and changes nothing. It must end `SUCCESS` and print exactly these three lines:

```text
connected
0 applied
migration rights: ok
```

The Release Engineer records the digest, the run's status and those three lines, no other log text, and never the token. `connected` with any count but `0` means the database is not empty: it goes to the Manager.

A failure prints only one line, `connection check failed: <class>`. What each class most likely means:

| Class | Most likely |
|---|---|
| `config_invalid` | `DATABASE_URL` is missing on the job; `DATABASE_URL` or `MIGRATION_DATABASE_URL` is not a valid connection string; with `MIGRATION_DATABASE_URL` set, the user name in either one cannot be read with certainty (no user name, or a `user` query parameter) or is `public`, which PostgreSQL reads as every role; or `DATABASE_CA_CERT` is not PEM |
| `tls_certificate` | The server's certificate does not verify: it does not chain to a public authority or to `DATABASE_CA_CERT`, or it does not name the host in `MIGRATION_DATABASE_URL` (in `DATABASE_URL` when that is unset). Set or fix `DATABASE_CA_CERT` |
| `tls_not_supported` | The database does not accept TLS. Turn TLS on in the addon; never turn verification off |
| `tls_failed` | The TLS handshake failed for another reason, such as a protocol the server and the client do not share |
| `authentication_failed` | The user or the password in `MIGRATION_DATABASE_URL` (in `DATABASE_URL` when that is unset) was refused: link the addon's string again |
| `database_not_found` | The database the string names does not exist |
| `host_not_found` | The host name does not resolve: the job does not reach the addon's private network, or the string is not the addon's |
| `connection_refused` | Nothing answers on that host and port: the addon is stopped, or the port is wrong |
| `timeout` | The database did not answer in time: the addon is starting, or the network path is blocked |
| `migration_rights` | `MIGRATION_DATABASE_URL` is missing on the job, or is not the admin string, or `DATABASE_URL`'s user does not exist |
| `unexpected_error` | Anything else |

Any failure goes to the Manager, with its class only. If full verification cannot be met (the check fails on the certificate and no CA or host name fixes it), the Manager decides; only a connection without encryption would go to the owner.

### The `production` Environment's secrets

**Who:** the owner, Pre-launch Checklist item 3, **last**.

**Only after** the Release Engineer has listed every ref under `refs/tags/v` again and found none (from the second Release on, each must be a version tag recorded in an earlier closing report), enter the `production` Environment's secrets:

- `NORTHFLANK_API_TOKEN`
- `NORTHFLANK_PROJECT_ID`
- `NORTHFLANK_SERVICE_ID`
- `NORTHFLANK_JOB_ID`
- `SERVICE_PUBLIC_ORIGIN`

`SMOKE_MCP_TOKEN` comes later, in the Smoke Proof Walk Run: no smoke user exists yet.

### The users, the smoke token, the phone check and the spend

**Who:** the owner, through the Manager, in the Smoke Proof Walk Run, after the deploy run (`mode: deploy`, `checks: basic`) has passed. Until a Release has passed (D-1).

1. **The users,** from the owner's own machine, with `POST /admin/users` and the admin token, as [the admin operations](ADMIN.md#operations) show:
   - the owner's own user, with the label the owner picks;
   - the smoke user, with the label `smoke` exactly. Smoke check 7 asserts it:

     ```sh
     curl -sS -X POST "https://<service host>/admin/users" -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' -d '{"label":"smoke"}'
     ```

   Each `201` answer holds the user's token once. The smoke user needs no real OpenRouter key: smoke check 13 stores a fake-format one.
2. **The smoke token:** enter the smoke user's token as the Environment secret `SMOKE_MCP_TOKEN` (`gh secret set SMOKE_MCP_TOKEN --env production`, at its hidden prompt). It is kept nowhere else.
3. **The phone check (L7),** with Claude connected straight to `https://<service host>/mcp`, the owner's own user's token as the API key ([connecting the shared service](CLAUDE-CLIENTS.md#connecting-the-shared-service)). On the phone, in this order:
   - the account answers;
   - the key page opens from its link;
   - an image goes up through an upload link and `inspect_upload` sees it;
   - store a fake-format key (`sk-or-v1-` and 16 letters or digits, never a real key) on the owner's own user through the settings link;
   - ask Claude to call `generate_video` with a short prompt, a duration and a resolution from `list_video_models`, and see it accepted;
   - ask Claude to call it again with the same `request_id` and nothing else changed, and see the same job returned (the same `created_at`);
   - the fixture video link plays.

   The owner tells the Manager which of these passed.
4. **The spend (L8):** read the spend Northflank shows for the period, and tell the Manager the amount and the date. No identifier goes with it.

The Release Engineer then dispatches `mode: smoke`, `checks: full`; then `mode: restart`; then `mode: smoke`, `checks: full`, `persist_from: <this version>`. A failing run, or a failing phone check, is a failing proof.

## What the Release Engineer dispatches

Every dispatch carries `expected_commit`, the commit it tagged at Version Tagging. One run at a time: each waits for the one before it.

| Step | Dispatch |
|---|---|
| Deploy | `mode: deploy`, `checks: basic` (no smoke user exists yet) |
| Smoke Proof Walk Run | `mode: smoke`, `checks: full`; then `mode: restart`; then `mode: smoke`, `checks: full`, `persist_from: <this version>` |
| Log Watch | `mode: logs`, `since: <the deploy run's start>` |
| Rollback, while no live version exists | `mode: pause` on the failed version's tag; it passes once `/healthz` stops answering |

**Every Release after the first passing one:** the deploy run is `mode: deploy`, `checks: full`, `persist_from: <last live version>`, which is the whole smoke Proof Walk; the log watch is `mode: logs`; the rollback is `mode: rollback`, `rolled_back_from: <the failed version>`, dispatched on the last live version's tag with that version's `expected_commit`, read from `docs/RELEASES.md` on `main`. The rows above that create things on GitHub and Northflank, and the connection check, are not repeated.
