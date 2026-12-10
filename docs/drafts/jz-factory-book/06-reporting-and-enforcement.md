---
chapter: 6
title: Reporting and enforcement
status: agreed
decisions: [D5, D21, D31, D32, D38, D40, D42, D43, D47, D48, D52, D53, D58, D59, D63]
updated: 2026-12-10
---

# 6. Reporting and enforcement

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

A live view and a reliable record need every agent to tell HQ when a Step starts and ends. An instruction to "report" is easy to forget, and an agent's word is a claim, not proof.

## How it works

Two questions: how HQ knows what agents do (four layers, four sources, the mailbox), and how work reaches GitHub with no agent holding a credential (the Git keeper, branches, worktrees, records). Then what agents may ask HQ, and what they can never change.

### How HQ hears from agents

Four layers, from soft to hard:

| # | Layer | How | Works on |
|---|---|---|---|
| 1 | **Need** | `hq step start` returns the Step's brief; `hq step finish --outcome` returns what comes next, which HQ derives from the Playbook ([chapter 12](12-states.md), D58). An agent that skips them has no work | Any engine |
| 2 | **One commit path** (D5, D32) | `hq step finish` writes the work record and commits in the container, then asks HQ, which pushes through the Git keeper. **No agent container holds a push credential**, so no other path reaches GitHub; Git hooks refuse other commits on factory branches | Any engine |
| 3 | **Engine gate** | A Claude Code Stop hook will not let the agent end its turn while its Step is open, and names the command to run, with a retry cap | Claude Code; Codex to be checked |
| 4 | **Watchdog** | HQ sees in Herdr that a pane went idle with no `finish`, prompts that agent once, then marks it red in the Web App | Any engine |

Four sources feed HQ, near real time:

| Source | Tells HQ | Kind |
|---|---|---|
| Herdr's events, read by HQ through `docker exec` in each container | Each agent's state: idle, working, blocked, done | Observed |
| Docker's event stream | Each container started, stopped, out of memory | Observed |
| `hq` calls, through the mailbox (D31) | Step started or finished, verdicts, decisions | Claimed |
| The engine's usage record (Claude Code's session transcript), read by HQ through `docker exec` when the Step finishes, not by `hq` | Tokens per Step, priced at the API-equivalent rate; written into `step.finished` | Observed |

**The mailbox (D31, D47).** Each container has two folders shared with the Pi: it writes only to `/exchange/out`; `/exchange/in` is mounted read-only in the container, and only HQ writes there. A request goes like this:

1. `hq` writes the request into `out/tmp/`, then renames it into `out/requests/`. A rename is atomic, so HQ never reads a half-written file.
2. HQ finds it: by a scan of every folder when HQ starts (requests made while it was down), then by a poll of every folder each second. A few folders polled each second cost nothing, and unlike a file watcher a poll cannot miss an event.
3. HQ acts on it. Each request has an ID derived from the Step instance or the pane, the verb and a sequence number (how a request names its sender, below), so a retry after HQ was down carries the same ID. A request already handled gets its old reply again (idempotency: doing it twice has the effect of doing it once), so a crash between acting and replying does no harm.
4. HQ writes the reply into `in/`, a host folder the container cannot change.
5. `hq` polls `in/` for the reply every 200 ms, for at most two minutes.

**HQ treats the mailbox as hostile input.** HQ is root-equivalent through Docker, and the container controls everything in `out/`. So:

- HQ opens each request without following links and without blocking (`O_NOFOLLOW`, `O_NONBLOCK`), and accepts regular files only; a link, a pipe or a folder is deleted and recorded.
- A request has a size cap, and each poll reads a capped number of files per container.
- A request ID matches `[A-Za-z0-9-]{1,64}`; any other is refused. HQ never builds a path from request content.
- Every request is checked against its schema before anything else; HQ never echoes raw request content back.
- HQ never reads a workspace path for its own work: a context pack's project inputs ([chapter 14](14-know-how.md)) come from the trusted mirror, at the commit HQ names (`git cat-file`).
- Spike S14 ([chapter 21](21-spikes.md)) attacks the mailbox before slice 2 relies on it.

**How a request names its sender.** Every request carries the Step instance it belongs to, or, for requests that belong to no Step (`wait --for`, `start milestone`, `status --mine`, `blocker`), the pane that sent it: HQ writes each pane's ID into its environment when it starts it. A request ID is derived from the Step instance or the pane, the verb and a sequence number, so a retry still carries the same ID.

**The owner's commands on the host.** `jzf init`, `brief approve`, `pause`, `resume`, `abandon`, `secret set`, `setup verify`, `upgrade` and `away` run on the Pi's host, not in a container, so they reach HQ through a Unix socket rather than the mailbox. HQ checks the caller's user on the socket (only the owner's admin user is accepted); the containers have no access to it. These are the owner's CLI, `jzf`; agents have their own, `hq`, which contains none of them (D63).

**HQ knows the container, not the role.** Roles in one container share one mailbox: the Interviewer, who reads the open web, writes to the same `out/` as the Manager. So HQ's role checks inside a container guard against mistakes, not against an attacker. HQ accepts a verdict or a `finish` only for the Step instance it assigned to that pane, and the gates that matter (merge, deploy) rest on facts HQ observes: CI's result and the commit, not an agent's word.

**Cost.** A subscription has no bill per Step, so the factory prices each Step's tokens at the API rate. That number feeds the measurements of [chapter 9](09-version-1-scope.md), Pulse's cost of the day and `jzf report` ([chapter 17](17-web-app.md)), and the comparison with the budget cap of [chapter 8](08-lifecycle.md), which version 1 records and shows but does not enforce (D42).

### How code moves

**The Git keeper (D32, D38, D40).** One trusted component does all of the factory's Git traffic with GitHub: a long-running trusted container from its own image, holding each product's bare **mirror** and HQ's GitHub tokens (read from Doppler on the host and handed over as files, not environment variables). No agent container holds a GitHub credential, so it does both directions for them:

- **Code coming in.** Product repositories are private, so a container cannot fetch from GitHub by itself. The project's mirror is mounted read-only in every container of that project as the `origin` remote. When HQ creates a container, the container's start script clones from that read-only mirror into its workspace, before any agent runs; it needs no credential. The worker image's system Git config marks the mirror as a safe folder, since Git refuses a repository owned by another user. `hq sync` asks the Git keeper to fetch GitHub into the mirror; the agent then runs `git fetch origin` against it. A new Milestone's container starts from the batch branch with every merged Milestone in it.
- **Work going out: a bundle, not a mount (D47).** The workspace is agent-controlled: its `.git/config` could redirect a push or run a command even with hooks off, and its object store can point elsewhere. So nothing of it is mounted into the Git keeper. Instead:
  1. `hq step finish` writes a `git bundle` (one file holding the Step's commits since the branch's last pushed commit) into `out/`, size-capped.
  2. HQ copies it into the keeper's drop folder.
  3. The Git keeper makes a fresh repository with its own config (system and global config ignored, no credential helper), holding the branch from the mirror.
  4. It checks the bundle (`git bundle verify`) and fetches from it the exact commit HQ names.
  5. It checks that the commit fast-forwards the branch HQ assigned to that Tab (its worktree), and pushes `<commit>:refs/heads/<branch>`.

  A bundle is pure data: no mounts, config, hooks or alternates (Git's pointer to another repository's objects) come with it. It costs a second or two per Step.
- **`main`.** In version 1, HQ alone guards `main` (D53); GitHub's own branch protection waits until after the two apps.
  - The Git keeper refuses every push to `main`.
  - `main` moves only through HQ's `hq pr merge`: at Planning's end (`plan`, Plan Merge) and at the Release's Merge and Tag (`batch/<name>`).
  - After every push or merge, HQ checks that `main` points where its records say. If `main` moved any other way, HQ pauses the project (`waiting: owner (paused)`) and sends a Pushover naming the cause: "`main` moved unexpectedly".

**Branches (D38).**

| Container | Commits on | Reaches the next level by |
|---|---|---|
| Control, in Discovery and Planning | `plan` | Planning's last Step: `hq pr merge` into `main`; HQ then creates the first `batch/<name>` from `main` |
| Control, for a Release Batch | `batch/<name>` (the Manager's records) | Holds the merged Milestones |
| Milestone | `m/<id>`, one Task after another in one worktree (D40) | Merge and Cleanup merges `m/<id>` into `batch/<name>` by pull request |
| Control, in the Release | `batch/<name>` | Merge and Tag merges it into `main`; `hq next` then has HQ create the next batch's branch from `main` |

The Git keeper pushes fast-forward only.

**Many agents, many branches, one container (D59).** The control container holds the Interviewer, the Architect, Reviewers and the Manager at once, and Milestone merges move `batch/<name>` under the Manager. So:

- **A git worktree per Tab and branch.** Each Tab works in its own worktree (`plan`, `batch/<name>`, `m/<id>`), so one agent's half-written files never meet another's commit.
- **`finish` stages only what the Step owns:** the outputs its brief declares and its own events file, never `git add -A`.
- **`finish` catches up first.** Before it writes the bundle, `hq step finish` runs `hq sync` and rebases the Step's commits onto the branch's head. Event files never conflict, since each Step instance has its own. A push the keeper still rejects as not fast-forward comes back at once, inside the agent's turn, as "rebase needed"; the Step stays `running`.
- **`waiting: external (push)` is only for GitHub being unreachable** ([chapter 12](12-states.md)).

**Records the machine Steps write.** Some records have no agent to commit them: a Milestone's Records Step, the Release Report and its measurement record, a batch's pins. The Git keeper commits these itself, and only these:

- only files under `.factory/`, never code, and never on `main`;
- a Milestone's Records go onto `batch/<name>` right after Merge and Cleanup, so they reach `main` with the batch;
- a batch's pins (D52) go onto its branch when HQ creates it;
- the Release Report goes onto the next batch's branch when `hq next` creates it; when the project is finished (no batch is planned), onto a short `records` branch that HQ merges into `main` by pull request, like every other change to `main`.

### Requests agents send HQ

No container holds a GitHub, Vercel or Doppler credential, so every outside action a Step needs is an `hq` request through the mailbox, which HQ checks against the role and executes with a token from Doppler scoped to that action. The flow verbs (`step start`, `step wait`, `wait --for`, `start milestone`, `start engineer`, `start architect`, `status --mine`, `stop`) are in chapters [3](03-components.md), [4](04-running-agents.md) and [12](12-states.md).

| Request | Used by | HQ does |
|---|---|---|
| `hq step finish --outcome` | Every agent | Hands the Step's bundle to the Git keeper, which pushes it; derives the next Step (D58) |
| `hq sync` | Every agent | The Git keeper fetches GitHub into the project's mirror |
| `hq pr open`, `hq pr merge` | Team lead (Evidence and Pull Request; Merge and Cleanup); the Manager (`plan` at Plan Merge, the batch at Merge and Tag) | Opens or merges the pull request, deletes merged branches |
| `hq ci run`, `hq ci wait` | Full Verification, Release | Asks GitHub Actions for a run on an exact commit, reports its result |
| `hq deploy wait` | Release (Deploy, Log Watch) | Watches Vercel's deploy and logs, and reports the result |
| `hq secret check <name>` | Setup Verify, Pre-launch Check | Looks a product secret up in Vercel's API by name, never by value |
| `hq issue search` | The Manager, in Friction Triage | Searches the factory's open issues for duplicates and returns only the matching issue numbers, never their text: anyone can write an issue in a public repository, so no issue text reaches the agent that holds merge authority |
| `hq start reviewer` | The Interviewer, the Architect, a Team lead | Starts a fresh Reviewer pane for a review Round |
| `hq blocker` | Any role that meets a Blocker | Records a Blocker Decision with structured options and a ⭐ recommendation, shows it in Needs you and sends the Pushover; never free text that asks for a secret |
| `hq card` | The Manager (Friction Triage, hard-to-undo decisions) | Adds a Review-stack card, or a Card Group (D43) |
| `hq default` | Any role meeting a Product Question | Logs the default it took, shown in Needs you for the owner to change |
| `hq friction` | Every agent | Records one friction finding about the factory, for Friction Triage |
| `hq finding` | Every check | Records one finding, and each check's closing count, zero included (D21, [chapter 15](15-delivery-flow.md)) |
| `hq escalate`, `hq step fail`, `hq step skip` | Team lead; the role that owns the Step | See [chapter 12](12-states.md) (D58) |

**HQ's own actions, not requests.** Filing an issue is HQ's, on the owner's swipe right in the Review stack (D43): HQ files it in the factory's repository only while that repository is private; while it is public, HQ holds each issue for the owner's tap in the Web App, since a prompt injection could make the Manager leak product details.

The exact names and arguments are finalised in slice 2 ([chapter 7](07-open-questions.md)); the channels above are fixed now, since they feed Needs you.

### What agents cannot change

**Agents cannot change CI (D48).** A CI run executes the workflow file and the `package.json` scripts and test configs of the commit it runs, so an agent stuck on a red test could make CI green by weakening them. So:

- HQ's GitHub tokens have no Workflows permission, on purpose. GitHub refuses any push that changes `.github/workflows/`, and the Git keeper reports it as `failed (workflow change)`, not as GitHub being down.
- Workflows change only through template updates, made by the owner (the Shipyard).
- The template's workflows set `permissions: contents: read`, so no workflow can push with its own token.
- Full Verification lists, computed by HQ from the mirror (not by the container, whose word is a claim), every change in the Milestone to test configs, `package.json` scripts, test files that add `.skip` or `.only`, and dependencies ([chapter 15](15-delivery-flow.md)). The Reviewer and the Examination must address each one.

An agent with a shell could still fake an `hq` call; that is why every check that gates a merge runs on CI (chapter 15), from workflows agents cannot change (D48).

**Still to prove** on the real machine, in [chapter 21](21-spikes.md): S4 (pushing from a bundle), S14 (the mailbox under hostile input), S22 (CI).

## Why this and not something else

- **A file watcher plus a 30-second sweep for the mailbox, a pusher container started per push, a separate mirror on the host, engine hooks as a fifth source, and `jzf step checkpoint`** (9 December 2026, cut the same day in design review 3, D40): more parts than one owner and one Milestone at a time need. A poll cannot miss an event; one Git keeper has one credential path instead of two; a Step is small enough not to need a mid-Step push.
- **The Step's workspace mounted read-only into the Git keeper** (D32, until 10 December 2026): Docker cannot add a mount to a running container, so a long-running keeper would need every project's workspaces mounted at once; Git also refuses repositories owned by another user, and a workspace's object store can point elsewhere. A bundle through the mailbox has none of these problems (D47).
- **Instructions alone** were the first version's approach; they depend on the agent remembering.
- **A token inside each agent container** (weighed in D32) is simpler, but any package an agent installs could steal it and push, and Git hooks are skipped with `--no-verify`. **HQ pushing from the host on the shared workspace** would let an agent-controlled `.git` folder run code on the Pi as HQ.
- **Plain commits allowed, checked afterwards** (weighed in D5) gives agents more freedom but finds drift only after it happens. Making `hq step finish` the only commit path prevents it.

## Example

An Implementer finishes coding and stops without reporting. The Stop hook sends it back with "run `hq step finish …`". On an engine without such a hook (Codex, after version 1), the watchdog prompts it instead. Either way, its work cannot reach GitHub without the event: the agent has no credential to push with.

## For visuals

- Four concentric rings around an agent, labelled Need, One commit path, Engine gate, Watchdog.
