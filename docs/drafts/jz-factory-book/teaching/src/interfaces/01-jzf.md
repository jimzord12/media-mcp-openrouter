# I.1 The owner's commands (jzf)

> 📖 **Reference.** Look things up here; the chapters teach them.

### What `jzf` is

The owner's command-line tool. It runs on the Pi's host only, and reaches HQ through the **host socket**; HQ accepts only the owner's admin user (3.2).

### Buttons

Most of these also have a button in the Web App's Needs you or Pulse.

> [!NOTE]
> **Names may still change.** Exact names and arguments are finalised in slice 2.

## Starting and setting up

| Command | What it does | Example in Finish Line's run | Taught in |
|---|---|---|---|
| `jzf init <name>` | Refuses while another project is active. Environment Check, six questions, the repository, its token, the mirror, the control container; then the interview starts | `jzf init finish-line` | 4.2 |
| `jzf brief approve` | Approves the Product Brief; HQ starts the Architect and the first Manager. Button: **Approve brief** | The owner approves Finish Line's brief at the end of the first sitting | 4.3 |
| `jzf secret set` | Puts a product secret into the product's Vercel project, through HQ's own Vercel token, never through a container or chat | Each secret Finish Line needs, set once by the owner | 2.4 |
| `jzf setup verify` | Runs Setup Verify: each setup item is checked through HQ. A pass records `setup.verified`. Button: **Done, verify** | The owner taps **Done, verify**; only then may the Manager start a Milestone | 4.3 |
| `jzf adopt <repo>` | After a fresh install: re-registers a project and rebuilds its records from Git | After reinstalling the Pi, the owner adopts Finish Line's repository | Batch 2 |

## Controlling the run

| Command | What it does | Example in Finish Line's run | Taught in |
|---|---|---|---|
| `jzf pause [project]` | HQ refuses new Step starts; running Steps finish their turn. `--now` stops them too | Wednesday evening: `jzf pause finish-line` | 4.8.1 |
| `jzf resume [project]` | The same wake as after a usage limit: the panes that were refused are prompted to ask again | Saturday: `jzf resume`; M2's Team lead asks again | 4.8.1 |
| `jzf abandon <batch or project>` | Records the decision, stops the containers, frees their login slots; every branch and record stays on GitHub | — | 4.8.1 |
| `jzf away --until <date>` | Before a trip: lists what expires or resets by then, and quiets the daily Blocker reminders | — | Batch 2 |
| `jzf upgrade` | A new factory version: pause, let running Steps finish, restart HQ, reconcile, resume | — | Batch 2 |

## Looking

| Command | What it does | Taught in |
|---|---|---|
| `jzf status` | The current state of the run | Batch 2 |
| `jzf report` | Plain text: the decision log, findings and costs, demo comments and changed defaults | Batch 2 |
| `jzf doctor` | Checks Claude Code is installed and each model name is valid | Batch 2 |
