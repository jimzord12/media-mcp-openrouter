# I.4 Branches and files

> 📖 **Reference.** Look things up here; the chapters teach them.

## Branches

The Git keeper pushes **fast-forward only**. Only HQ merges, and HQ alone guards `main`.

| Branch | Who commits on it | How it moves on | Example in Finish Line's run |
|---|---|---|---|
| `main` | Nobody directly | Changes only by pull request: Plan Merge, Merge and Tag, the `records` branch | `skeleton` merged and tagged at its Release |
| `plan` | The control container in Discovery and Planning | Plan Merge: `hq pr merge` into `main`; HQ then creates the first `batch/<name>` | The interview's notes and the brief, pushed Round by Round |
| `batch/<name>` | The Manager's records; the keeper's Records and pins | Holds the merged Milestones; Merge and Tag merges it into `main` | `batch/skeleton`, holding M1, M2 and M3 once each is merged |
| `m/<id>` | One Milestone, one Task after another, in one worktree | Merge and Cleanup merges it into `batch/<name>` by pull request, then deletes it | `m/2`: Tasks 1 to 3 of M2 |
| `records` | The Git keeper | Only for the last batch's Release Report, when the project is finished | The second batch's Release Report |

### One worktree per Tab and branch

Each Tab has its own worktree (working folder) on one of these branches (`plan`, `batch/<name>`, `m/<id>`); two Tabs can share a branch, as Discovery and Planning share `plan`, so one agent's half-written files never meet another's commit.

## Files in the product's repository

| File | What it holds |
|---|---|
| `.factory/project.yaml` | The project's settings, including its golden path and version |
| `.factory/engines.yaml` | Each role's model and effort, with a default |
| `.factory/events/<step-instance>.jsonl` | Work records, one file per Step instance |
| `.factory/reports/<step-instance>.md` | An Engineer's report to its Team lead |

## Files on the Pi

| Place | What it is |
|---|---|
| The mailbox: `out/` | Where `hq` writes requests (first into `out/tmp/`, then renamed into `out/requests/`) and bundles |
| The mailbox: `in/` | HQ's replies; the container can only read it |
| The drop folder | Where HQ hands a bundle to the Git keeper |
| The mirror | One per project; fetched by the keeper; mounted read-only in every container as `origin` |
| HQ's SQLite | Runtime state and events; a cache of the work records |

> [!NOTE]
> **Open (G11).** How HQ learns the work tree (which Milestones and Tasks exist): from which file, at which moment.
