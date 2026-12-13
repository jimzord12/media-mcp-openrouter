# Start here

**For the Claude Code session the owner starts on their own computer, with this folder (or the zip it came in).** Read this file to the end before doing anything. You act in place of the session that prepared it: a cloud session that could not create GitHub repositories itself.

## What this is

Three repositories, ready to be created on GitHub, all private, under the owner's account:

| Folder | Repository | What it is |
|---|---|---|
| `jz-hub/` | jz-hub | The control hub: the charter, the plan across both projects, and a frozen archive of everything that came before |
| `jz-factory/` | jz-factory | An engine that runs coding agents unattended, built on Mastra |
| `jz-way/` | jz-way | The owner's way of working: playbooks, workflows, golden paths, conventions |

Each folder is the repository's whole first commit: README, AGENTS and CLAUDE files, pinned planning skills, the tracker guide, a digest. Do not change their content, except where a step below says so.

**The one-way rule:** jz-factory never knows jz-way. Never copy anything from `jz-way/` or `jz-hub/` into `jz-factory/`. jz-factory has a CI check that fails if "jz-way" appears in it.

## How to talk to the owner

- Short messages, plain words, one question at a time.
- Lead with the answer or the action.
- End every reply with `**Next:** <the next step and who does it>`.
- The owner may be on Windows, in PowerShell: use commands that work there, or say which shell a command is for.

## Steps

### 1. Check the tools

- `git --version` works.
- `gh --version` works, and `gh auth status` shows the owner's account. If `gh` is missing or logged out, tell the owner how to fix it, and wait.

### 2. Ask the owner three things, one message

1. The folder where they keep their cloned projects, for example `C:\Users\<name>\GitHub`.
2. The GitHub account the repositories go under. Suggest the one `gh auth status` shows.
3. Whether they have **GitHub Pro**. Protecting `main` on private repositories needs it.

### 3. Create the three repositories

Do this in the order jz-factory, jz-way, jz-hub. For each one:

1. **Copy the folder** to `<projects folder>/<name>`. If that folder already exists and is not empty, stop and ask the owner.
2. **Make the first commit** in the new folder:

   ```
   git init -b main
   git add -A
   git commit -m "Start <name>"
   ```
3. **Before pushing jz-factory, check it.** In jz-factory, `git grep -n -i "jz-way" -- . ":!.github/workflows/no-coupling.yml"` must print nothing. If it prints something, stop and tell the owner.
4. **Create and push:** `gh repo create <account>/<name> --private --source . --remote origin --push`.

### 4. Create the Wayfinder labels

In each of the three repositories:

```
gh label create "wayfinder:map" --color 5319e7 --description "A Wayfinder map" --repo <account>/<name>
gh label create "wayfinder:research" --color 0e8a16 --description "Wayfinder ticket: research" --repo <account>/<name>
gh label create "wayfinder:grilling" --color 1d76db --description "Wayfinder ticket: grilling" --repo <account>/<name>
gh label create "wayfinder:prototype" --color fbca04 --description "Wayfinder ticket: prototype" --repo <account>/<name>
gh label create "wayfinder:task" --color c5def5 --description "Wayfinder ticket: task" --repo <account>/<name>
```

### 5. Protect `main`

Do this only if the owner has GitHub Pro; otherwise skip it and tell them it waits for Pro. For each repository:

- **Add a ruleset on the default branch** that:
  - forbids deleting it and force-pushing to it;
  - requires a pull request with **0** required approvals (the owner works alone, and GitHub does not let you approve your own pull request).
- **The ruleset as a file,** `ruleset.json`:

  ```json
  {
    "name": "protect-main",
    "target": "branch",
    "enforcement": "active",
    "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
    "rules": [
      { "type": "deletion" },
      { "type": "non_fast_forward" },
      { "type": "pull_request", "parameters": {
          "required_approving_review_count": 0,
          "dismiss_stale_reviews_on_push": false,
          "require_code_owner_review": false,
          "require_last_push_approval": false,
          "required_review_thread_resolution": false } }
    ]
  }
  ```

- **Send it:** `gh api -X POST repos/<account>/<name>/rulesets --input ruleset.json`.
- **If GitHub refuses** (403 or 422): tell the owner the message, and go on.
- **Afterwards:** delete `ruleset.json`. Do not commit it.

### 6. Check jz-factory's CI

`gh run list --repo <account>/jz-factory` shows the `no-coupling` check. It should finish green. If it fails, show the owner the failing lines.

### 7. Walk the owner through the browser steps

These are the owner's, in a web browser. Give them as a short checklist, and wait for "done" before step 8.

1. **Give Claude access to the new repositories.** Open https://github.com/apps/claude/installations/select_target, choose the account, and make sure jz-hub, jz-factory and jz-way are included. If the Claude GitHub App is installed for all repositories, nothing changes.
2. **Make one cloud environment per repository** at https://claude.ai/code, in the environment menu: create a new environment.
   - **Name:** the repository's name (jz-hub, jz-factory, jz-way).
   - **Network:** the default (trusted hosts, with package managers).
   - **Repository:** that one repository.
   - **No setup script, no secrets.** Nothing needs installing yet; the skills are in the repositories.

   The settings may be named differently from this. If so, the docs at https://code.claude.com/docs/en/claude-code-on-the-web explain environments.
3. **Check:** start a cloud session at https://claude.ai/code with jz-hub and its environment, and see that it opens the repository. Then close it.

### 8. Finish: tell the owner what to do next

Send one short message, from the phone's point of view:

1. **Next, from the Claude app:** open a new cloud session on **jz-hub**, with the jz-hub environment, and paste:

   > Read HANDOFF.md and follow it.

   That session charts the charter with Wayfinder: what we want, how, the acceptance criteria. It ends with the next prompts.
2. **After that:**
   - one session each in jz-factory and jz-way charts that project's map;
   - then **the spike**, a ticket on jz-factory's map, proves Mastra plus `claude -p` end to end.

   jz-hub's `HANDOFF.md` has the exact prompts. The spike's cloud-session part needs no Raspberry Pi. The containers, the Git keeper and the reboot test wait for the Pi.
3. **What the owner keeps:** this folder and its zip can be deleted once the three repositories are on GitHub. The original sources stay in the `media-mcp-openrouter` repository, as `jz-hub/archive/2026-12/MANIFEST.md` lists.

End with: `**Next:** you open a cloud session on jz-hub and paste "Read HANDOFF.md and follow it."`
