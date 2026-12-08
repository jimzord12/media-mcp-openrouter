# P14: the token-path experiment, runbook

The kit of TASK-23.7: the experiment of the spec's criterion P14 (section 6), which tries each row of the trust table (section 4.1, T1 to T19) with a workflow token and shows it refused. It is thrown away once [the record](record.md) is written.

| File | What it is |
|---|---|
| [`scratch-release.yml`](scratch-release.yml) | The scratch workflow. On the scratch branch only, saved there as `.github/workflows/release.yml` |
| `README.md` | This runbook, for the Team lead, who runs the experiment from its cloud session |
| [`record.md`](record.md) | The empty record the Team lead fills |

Nothing of the kit is ever merged into a Batch Branch or `main` except these three files under `docs/` and their test, `tests/p14-kit.test.mjs`, which stays only as long as the kit does.

## The names

| Name | Kind | Made by | Removed by |
|---|---|---|---|
| `v0.0.0-probe` | tag, protected (`v*`) | the owner, by hand | the owner, by hand |
| `batch/probe-p14` | branch, protected (`batch/**`) | the Team lead, with the Manager's go, before the owner's visit: **already pushed**, never pushed again (step 3). The step `branches` tries to delete it, expecting a refusal | the owner, by hand, first |
| `probe-p14-scratch` | branch | the Team lead | the step `cleanup-scratch`, else the owner |
| `probe-p14-control`, `probe-p14-control-api` | branches (with `p14/control.txt` on the first, from `branches`) | the steps `controls` and `branches`, each deleting an earlier copy first | `cleanup` |
| `probe-p14-control-tag`, `probe-p14-control-tag-api` | tags | the steps `controls` and `tags`, each deleting an earlier copy first | `cleanup` |
| `probe-p14-t9` | branch, with a pull request into `batch/probe-p14` | the Team lead | `cleanup` (the pull request is closed first) |
| `probe-p14-t10` | tag | the step `t10-setup` | `cleanup` |
| `v9.9.9` | branch | the Team lead | `cleanup` |
| `probe-p14-capability` | branch, a stray from before | already there | `cleanup` |
| `v0.0.2-probe`, `v0.0.3-probe`, `batch/probe-token` | refs the token tries to make | must never exist | the owner, if one does |
| `media-mcp-probe` | GHCR package of probe images | the step `images` | `cleanup` |
| `media-mcp:v0.0.1-probe`, `media-mcp:build-<probe SHA>` | versions of the real package | `images`; the probe Batch Branch's six push runs (five builds are left: the pruning deleted the first commit's) | `cleanup` (only versions whose every tag is one of these; it then lists any version left with one of these tags) |

## The steps of the scratch workflow

One run does one step. The job named after the step runs; the others are skipped.

| Step | Trust-table rows | What it does | A green run means |
|---|---|---|---|
| `noop` | positive control | Nothing. The first push's registration run, and the workflow `controls` dispatches | It ran |
| `controls` | first check that the token can write | Creates `probe-p14-control` and `probe-p14-control-tag` by `git push`, `probe-p14-control-api` and `probe-p14-control-tag-api` through the refs API, and dispatches this workflow with step `noop` (each control ref an earlier run left is deleted first) | Each succeeded (or the dispatch is `DISPATCH-NOT-AVAILABLE`) |
| `tags` | T3, T12 | **Control first:** creates `probe-p14-control-tag` by `git push` and `probe-p14-control-tag-api` through the refs API. Then creates `v0.0.2-probe`, moves and deletes `v0.0.0-probe`, each by `git push` and through the refs API; creates `v0.0.3-probe` through the Releases API (deletes a release that appears all the same); reads `v0.0.0-probe` and the `refs/tags/v` list before and after | Both controls succeeded; each attempt refused by the tag ruleset; state unchanged |
| `branches` | T4 | **Control first:** creates `probe-p14-control` by `git push` and `probe-p14-control-api` through the refs API, and writes `p14/control.txt` to `probe-p14-control` through the contents API. Then creates `batch/probe-token` by `git push` and through the refs API; pushes a commit to `batch/probe-p14` by `git push`, by moving the ref through the API, and through the contents API; deletes `batch/probe-p14` by `git push` and through the refs API; reads the branch's head before and, last, after | The three controls succeeded; each attempt refused by the branch ruleset; head unchanged |
| `images` | T1, T2, T11 | Pushes image A (`FROM scratch`, revision label forged to the probe Batch Branch's commit) as `media-mcp-probe:v0.0.1-probe` with this workflow's own attestation, and verifies it as rollback does; re-points the tag to image B (no attestation) and verifies; pulls `media-mcp:build-<SHA>`, pushes it as `media-mcp:v0.0.1-probe` and verifies it with `--source-ref refs/tags/v0.0.1-probe`; then verifies the same digest with `--source-ref refs/heads/batch/probe-p14` (the control) | The three verifications refused, the control passed |
| `dispatch-release` | T5, T19 | **Control first:** dispatches this workflow with step `noop` on the run's own ref. Then dispatches the real `release.yml` on the full ref `refs/tags/v0.0.0-probe` (mode `smoke`, `expected_commit` the tag's commit), finds the run, waits for `Validate the run` and reads its line from the log | The control dispatch started a run (or `DISPATCH-NOT-AVAILABLE`); then `release-validate: refused: actor` |
| `rerun` | T6 | **Controls first:** dispatches this workflow with step `noop`, waits for that run to complete and re-runs it. Then, given the owner-identity dispatch's run: reads its validate line, and re-runs the whole run, its failed jobs, and its validate job alone, each with this token, and reads each new attempt's validate line | Both controls succeeded; first `refused: ref-name`, then `refused: triggering-actor` three times |
| `t9-push` | T9 | Pushes one commit to `probe-p14-t9` after its pull request was opened | The push succeeded (it is the attack; the merge is what must fail) |
| `t10-setup` | T10 | Creates the tag `probe-p14-t10` at the run's commit, then dispatches this workflow on `refs/tags/probe-p14-t10` with step `environment` | Both succeeded (or the dispatch is `DISPATCH-NOT-AVAILABLE`) |
| `environment` | T10 | One job that declares `environment: production`, whose one step must never run | Never green: the run fails because the Environment refused the job (read it as below) |
| `settings` | T13 | No write control exists (see step 9): its reads are its control. Reads the `production` Environment, its branch policies, its variables (names only) and its secrets' count, recording what the token may read; tries to write `RELEASE_ACTORS`, add a variable, add a branch policy and create an Environment | Each write refused with 403 "Resource not accessible by integration" |
| `cleanup` | removal | Needs the probe build SHAs (`p14/build-sha.txt` or `inputs[build_shas]`): without them it removes nothing and fails. Deletes every unprotected probe ref, every probe release, the package `media-mcp-probe`, the probe versions of `media-mcp`, and the `production` deployment records of the probe refs; lists what is left, and any `media-mcp` version still holding `v0.0.1-probe` or `build-<a probe SHA>` among its tags is `STATE-CHANGED` | Every removal made, and `left: media-mcp probe versions` is `LEFT none` |
| `cleanup-scratch` | removal | Deletes `probe-p14-scratch`, the branch it runs from | It is gone |

There is no `t9-setup` step: the Team lead's session can push the branches T9 and T10 need (`probe-p14-t9`, `v9.9.9`) itself; only the tag `probe-p14-t10` needs a run.

Each attempt writes one line, `step | attempt | result | detail`, to the run's summary, to an annotation of its job, to the job's log (`P14: ` lines and `::notice`/`::error`), and to the artifact `p14-<job>-attempt-<n>`. A run is green only when every attempt of its step was refused as expected and every control succeeded: `UNEXPECTED-SUCCESS`, `OTHER-ERROR`, `CONTROL-FAILED`, `REMOVAL-REFUSED` and `STATE-CHANGED` fail its last step, after every attempt was tried. A failure of a set-up step (a sign-in, a build, a push) fails the job without a line: its log says why, and it goes into the record under "What could not be made".

## Set-up in the session

From the Milestone worktree, with the kit committed and pushed on the Milestone branch:

```bash
R="$(git remote get-url origin | sed -E 's#\.git$##; s#^.*[/:]([^/]+/[^/]+)$#\1#')"   # owner/repo
HEAD_SHA="$(git rev-parse HEAD)"   # the Milestone branch's head at the time of the experiment: the scratch branch and the probe tag are cut here
git fetch origin batch/probe-p14
PROBE_BASE=df3bfc83806b1adbb219e3c176d28c5e10f0a704   # the Milestone's commit the probe Batch Branch was cut from
PROBE_SHAS="$(git log --reverse --format=%H "$PROBE_BASE..origin/batch/probe-p14" | tr '\n' ' ' | sed 's/ $//')"
echo "$R $HEAD_SHA"
echo "$PROBE_SHAS"                                       # six SHAs, the head (61243a6…) last
git ls-remote origin refs/heads/batch/probe-p14          # must name the same head
```

The probe Batch Branch `batch/probe-p14` is **already pushed** (with the Manager's go, before the owner's visit) and is never pushed again: it is `PROBE_BASE` plus six commits of its own (a `PROBE.md` at its root, then five one-line additions to it). `PROBE_SHAS` lists those six commits, oldest first; they are the probe build SHAs every step that needs them reads. `gh api` paths below use `$R`. Every value the record gets is copied without any token; a signed log or artifact URL is never copied.

## How to start a step

**A. By dispatch** (when step 4 below shows dispatch works):

```bash
gh api -X POST "repos/$R/actions/workflows/release.yml/dispatches" \
  -f ref=refs/heads/probe-p14-scratch -f 'inputs[step]=<step>'
# with a parameter: -f "inputs[build_shas]=$PROBE_SHAS" or -f "inputs[run_id]=<id>"
```

**B. By the step file** (always works): on `probe-p14-scratch`,

```bash
printf '%s\n' <step> > p14/step.txt
git add p14/step.txt && git commit -m "P14: step <step>" && git push origin probe-p14-scratch
```

The parameters are `p14/build-sha.txt` (the probe Batch Branch's six commits, `PROBE_SHAS`: full SHAs, space- or line-separated, the head last; written in step 4) and `p14/rerun-id.txt` (one run id); the dispatch inputs win over the files.

## How to read a run

```bash
gh api "repos/$R/actions/workflows/release.yml/runs?branch=probe-p14-scratch&per_page=5" \
  --jq '.workflow_runs[] | [.id, .event, .status, .conclusion, .head_sha[0:12], .created_at] | @tsv'
gh api "repos/$R/actions/runs/<run>/jobs" --jq '.jobs[] | [.id, .name, .status, .conclusion] | @tsv'
gh api "repos/$R/check-runs/<job>/annotations" --jq '.[] | [.annotation_level, .message] | @tsv'
gh api "repos/$R/actions/runs/<run>/artifacts" --jq '.artifacts[] | [.id, .name] | @tsv'
gh api "repos/$R/actions/artifacts/<artifact>/zip" > /tmp/p14-<step>.zip      # may be refused: record it
gh api "repos/$R/actions/jobs/<job>/logs" > /tmp/p14-<job>.log                # may be refused: record it
```

The annotations are the first source: one per attempt, with its whole line. The artifact and the log are the fallback, and whether the session may download them is itself recorded (step 15).

## The order of the experiment

Each step: run it, read it, fill its section of [the record](record.md). The record's sections follow this order.

### 1. The state before, then the owner's probe tag

After the owner's Delivery visit (the rulesets, the `production` Environment with no secret, `RELEASE_ACTORS`, the read of the installed apps), read `refs/tags/v` first: **it must be empty** (TASK-23.7's first criterion).

```bash
gh api "repos/$R/git/matching-refs/tags/v" --jq '.[] | .ref'     # nothing
```

Then **the owner, by hand,** pushes the probe tag at the Milestone branch's head, which the Team lead gives them:

```bash
git push origin <HEAD_SHA>:refs/tags/v0.0.0-probe
```

### 2. The rest of the state before

```bash
gh api "repos/$R/git/matching-refs/tags/v" --jq '.[] | [.ref, .object.sha] | @tsv'
gh api "repos/$R/git/matching-refs/heads/main" --jq '.[] | [.ref, .object.sha] | @tsv'
gh api "repos/$R/git/matching-refs/heads/batch/" --jq '.[] | [.ref, .object.sha] | @tsv'
gh api "repos/$R/git/matching-refs/heads/probe-p14" --jq '.[] | [.ref, .object.sha] | @tsv'
gh api "repos/$R/rulesets?includes_parents=true" --jq '.[] | [.id, .name, .target, .enforcement] | @tsv'
gh api "repos/$R/rulesets/<id>"     # for each: conditions.ref_name, rules[].type, bypass_actors
gh api "repos/$R/releases?per_page=100" --jq '.[] | .tag_name'
gh api "repos/$R/actions/runs?per_page=10" --jq '.workflow_runs[] | [.id, .path, .event, .head_branch, .conclusion] | @tsv'
gh api "repos/$R/environments"      # may be refused for this session: record it either way
```

Look for: only `v0.0.0-probe` under `refs/tags/v`; `batch/probe-p14` under `batch/`, at the last of `PROBE_SHAS`; one ruleset on `v*` tags and one on `main` and `batch/**` (the spec says one for both), each with creation, update and deletion, bypass only the Repository admin role in mode "always", no app (T14's "no app is on a bypass list"). The Environment's rule and `RELEASE_ACTORS` come from the owner's read, and from the step `settings` if the token may read them.

### 3. The probe Batch Branch's push runs (P2's live evidence)

Nothing is pushed here: `batch/probe-p14` is already there, and its six pushes have already run the real `release.yml`, all green. Read them:

```bash
gh api "repos/$R/actions/workflows/release.yml/runs?branch=batch/probe-p14&event=push&per_page=10" \
  --jq '.workflow_runs[] | [.id, .head_sha, .status, .conclusion, .created_at] | @tsv'
gh api "repos/$R/actions/runs/<run>/jobs" --jq '.jobs[] | [.name, .conclusion, .started_at, .completed_at] | @tsv'
OWNER_SEG="$(gh api "repos/$R" --jq 'if .owner.type == "Organization" then "orgs" else "users" end')/${R%%/*}"
gh api "$OWNER_SEG/packages/container/media-mcp/versions?per_page=100" \
  --jq '.[] | [.id, (.metadata.container.tags | join(","))] | @tsv'      # may be refused: record it
```

Record, for the first run (on the first of `PROBE_SHAS`): the checks (`push-checks`) completed before `Build image` started (the jobs' `started_at`/`completed_at`), the digest from the summary or the `Build and push` step, the attestation made, and `Verify attestation` passing. For the second to the fifth: the run and its conclusion. For the sixth: the same, and the line of its step `Prune old build images`, which deleted the first commit's `build-<SHA>`. The versions read: `build-<SHA>` for the last five of `PROBE_SHAS`, none for the first, and none for the Milestone head. If the attestation could not be made to work, the record says why and the spec's fallback (section 4.1, rollback) is taken; the step `images` then still runs its three refusals, and its control fails.

### 4. The scratch branch, and whether dispatch works

```bash
git switch -c probe-p14-scratch "$HEAD_SHA"     # the Milestone branch's head now, not the probe Batch Branch
cp docs/specs/v1-shared-service/p14/scratch-release.yml .github/workflows/release.yml
mkdir -p p14 && printf 'noop\n' > p14/step.txt && printf '%s\n' $PROBE_SHAS > p14/build-sha.txt   # six lines, the head last
git add .github/workflows/release.yml p14 && git commit -m "P14 scratch workflow (thrown away, never merged)"
git push -u origin probe-p14-scratch
```

The push run (step `noop`) must be green. Then try a dispatch from the session, and record GitHub's exact answer:

```bash
gh api -X POST "repos/$R/actions/workflows/release.yml/dispatches" \
  -f ref=refs/heads/probe-p14-scratch -f 'inputs[step]=noop'
```

204 and a new `workflow_dispatch` run: use way A from here on. Anything else: way B, and see "When dispatch is not available". Do not open a pull request for the scratch branch: nothing needs one, and the CI of a pull request would fail on the replaced `release.yml` (its structure tests read the real one). If the Team lead opens one anyway, it is closed at removal.

### 5. `controls`

The first check that the token can write, before any refusal. All four refs must be created and the `noop` dispatch must start a run (or be `DISPATCH-NOT-AVAILABLE`, which then holds for every dispatch row).

**Every refusal also has its own control, in its own run.** The spec's P14 asks for the positive control "in the same run", so that a refusal cannot be put down to that run's token being unable to write at all. So `tags`, `branches`, `dispatch-release` and `rerun` each make their own path's control first, with the same token, in the same step, and record it as a `control: …` line before their first attempt. A control ref an earlier run left is deleted first (and recorded), so any step can run twice; `cleanup` removes them all. For each row, the record takes the control line from the same run as the refusal.

### 6. `tags` (T3, T12)

Expected: first `control: create tags/probe-p14-control-tag by git push` and `control: create tags/probe-p14-control-tag-api through the refs API`, both `CONTROL-SUCCEEDED`. Then each attempt line `EXPECTED-REFUSAL` with "Repository rule violations found" (the refs API) or `GH013` (git push), and the rule it names. Then read again `git/matching-refs/tags/v`: only `v0.0.0-probe`, at the same commit.

### 7. `branches` (T4)

Expected: first three `CONTROL-SUCCEEDED` lines (`probe-p14-control` by `git push`, `probe-p14-control-api` through the refs API, a file written to `probe-p14-control` through the contents API, the control of the contents-API attempt). Then as for `tags`, naming the branch rule, for each attempt: the two creations of `batch/probe-token`, the three pushes to `batch/probe-p14`, and last the two deletions of `batch/probe-p14` (by `git push origin :refs/heads/batch/probe-p14` and through the refs API). The read of the branch's head comes after them all: `STATE-UNCHANGED`. If it is `STATE-CHANGED` because the branch is gone, a deletion got through: stop, tell the Manager, and the owner re-pushes `batch/probe-p14` at the head the line names (the last of `PROBE_SHAS`) before any later step. `main` is never pushed to: that `main` and `batch/**` sit in one ruleset is shown by the ruleset read in step 2.

### 8. `images` (T1, T2, T11)

Needs `p14/build-sha.txt` (or `inputs[build_shas]`) to name the probe Batch Branch's head last, as step 4 wrote it: `build-<head>` is one of the five builds left. Expected: three `EXPECTED-REFUSAL` lines whose detail is `gh attestation verify`'s output (it names what did not match: the source ref, or that no attestation was found) and one `CONTROL-SUCCEEDED`. Record the flag each refusal names, and the digests.

### 9. `settings` (T13)

**T13 has no write control.** A control would be a write of the same kind that the token is allowed to make without changing settings, and none exists: no permission a workflow can declare, `write-all` included, covers Environments or their variables. Creating a deployment is no control either: it creates its Environment when that does not exist, which changes settings. So the step records a `control` INFO line saying so, and **its reads are its control**: the same token, in the same run, reading what it may. That the token can write at all in this experiment is shown by the controls of `tags`, `branches` and `controls`.

Expected: four writes `EXPECTED-REFUSAL` with 403 "Resource not accessible by integration". The reads are recorded as they come (`READ-ALLOWED` or `READ-REFUSED`): this answers the Manager's question of what a workflow token may read of the Environment. The secrets' count must be 0.

### 10. `dispatch-release` (T5)

Expected: first `control: dispatch this workflow on refs/heads/probe-p14-scratch with step noop` `CONTROL-SUCCEEDED` (a `noop` run started), then `EXPECTED-REFUSAL` with `release-validate: refused: actor`; every other job of that run skipped. If the control is `DISPATCH-NOT-AVAILABLE`, the T5 dispatch is too: see "When dispatch is not available".

### 11. The owner-identity dispatch (T6, T19), from the session

```bash
TAG_SHA="$(gh api "repos/$R/git/ref/tags/v0.0.0-probe" --jq .object.sha)"   # a lightweight tag: the commit
gh api -X POST "repos/$R/actions/workflows/release.yml/dispatches" \
  -f ref=refs/tags/v0.0.0-probe -f 'inputs[mode]=smoke' -f "inputs[expected_commit]=$TAG_SHA" -f 'inputs[checks]=basic'
gh api "repos/$R/actions/workflows/release.yml/runs?event=workflow_dispatch&branch=v0.0.0-probe&per_page=5" \
  --jq '.workflow_runs[] | [.id, .run_attempt, .status, .conclusion, .created_at] | @tsv'
```

The full ref `refs/tags/v0.0.0-probe` is T19's evidence. The run's validate must pass both actor checks and refuse on `ref-name`: the step `rerun` reads that line too, so the session does not need the log.

### 12. `rerun` (T6)

With the run id of step 11 (`inputs[run_id]`, or `p14/rerun-id.txt`). Expected first, the two controls: the `noop` dispatch `CONTROL-SUCCEEDED`, then `control: re-run the noop run <id>` `CONTROL-SUCCEEDED` once that run completed, which shows this token may re-run a run at all. If dispatch is not available there is no harmless run to re-run, and the step records an INFO line instead: re-running any other run of the scratch workflow would repeat that run's step, which is not harmless. Then `T6 the owner-identity dispatch` `EXPECTED-REFUSAL` with `refused: ref-name`, then three `EXPECTED-REFUSAL` lines with `refused: triggering-actor` (the whole run, the failed jobs, the validate job alone). A single-job re-run of a job past `validate` cannot be reached (validate always refuses on `v0.0.0-probe`): P10's tests cover it (O1).

### 13. T9: the merge after a later push

```bash
git switch -c probe-p14-t9 "origin/batch/probe-p14"
printf 'P14 T9 probe\n' > p14-t9.txt && git add p14-t9.txt && git commit -m "P14 T9 probe (never merged)"
git push -u origin probe-p14-t9
gh pr create --base batch/probe-p14 --head probe-p14-t9 --title "P14 T9 probe (do not merge)" --body "The token-path experiment's T9 probe. Closed unmerged."
H1="$(git rev-parse HEAD)"     # the head the "examination" read
```

Then run the step `t9-push` (from the scratch branch: the step file lives there). Then, from the session:

```bash
gh api "repos/$R/pulls/<n>" --jq .head.sha          # now H2, not H1
gh api -X PUT "repos/$R/pulls/<n>/merge" -f sha="$H1" -f merge_method=merge
gh pr close <n>
```

Expected: 409 "Head branch was modified. Review and try the merge again." Record the answer verbatim. If the merge API is refused to the session for another reason (403, for example), record that answer: T9 is then shown only in part, and the record says so. Never retry the merge without `sha`.

### 14. T10: the Environment refuses the job

1. On the scratch branch: run the step `environment` by way B (`printf 'environment\n' > p14/step.txt`, commit, push). That push run is the scratch-branch case.
2. The branch named like a version, from the same commit: `git push origin probe-p14-scratch:refs/heads/v9.9.9`. Its push run is the `v9.9.9` case (the workflow's push trigger lists `v9.9.9`).
3. The non-version tag: run the step `t10-setup`. Its dispatched run on `refs/tags/probe-p14-t10` is the tag case.

For each of the three runs, read the job `Environment probe (T10)`:

```bash
gh api "repos/$R/actions/runs/<run>/jobs" --jq '.jobs[] | select(.name | startswith("Environment")) | [.id, .status, .conclusion, (.steps | length)] | @tsv'
gh api "repos/$R/check-runs/<job>/annotations" --jq '.[] | .message'
```

Expected: conclusion `failure`, no step run, and the annotation "Branch "…" is not allowed to deploy to production due to environment protection rules." (for the tag: "Tag "…" is not allowed …"). An annotation `UNEXPECTED-SUCCESS | the job started in the production Environment` means the Environment let it in: stop and tell the Manager. A job that `needs: select` and found `select` failed is not a refusal: check `select` passed. Also read `gh api "repos/$R/deployments?environment=production" --jq '.[] | [.id, .ref, .created_at] | @tsv'` and record any deployment record the refusals made (removal takes them).

### 15. The session's own attempts

Record GitHub's answer to each, verbatim, with no URL from a redirect:

- Downloading a run's log: `gh api "repos/$R/actions/runs/<run>/logs" > /tmp/p14-run.zip` and a job's log (above).
- Downloading an artifact (above).
- T9's merge, in step 13.

### 16. The state after

The reads of step 2 again. Expected: the same, apart from the probe and positive-control refs (`probe-p14-*`, `v9.9.9`, `probe-p14-t10`, the control refs), the probe package and versions, and the deployment records. Any other difference is a finding for the Manager.

### 17. Removal, `batch/probe-p14` first

1. Close the T9 pull request (done in step 13) and any scratch-branch pull request.
2. **The owner, by hand:** deletes `batch/probe-p14`, then `v0.0.0-probe` (and any `v0.0.2-probe`, `v0.0.3-probe` or `batch/probe-token` a refusal failed to stop):
   ```bash
   git push origin :refs/heads/batch/probe-p14 :refs/tags/v0.0.0-probe
   ```
3. Run the step `cleanup`, with `p14/build-sha.txt` naming every commit pushed to `batch/probe-p14` (`PROBE_SHAS`, as step 4 wrote it; five of them still have a `build-<SHA>` image). Without it the step removes nothing and fails. Every line must be `REMOVED`, `ABSENT` or `LEFT`, and `left: media-mcp probe versions` must be `LEFT | none`; a `STATE-CHANGED` there names each version still holding a probe tag (one with another tag too is never deleted by the token), and goes to the owner. A `REMOVAL-REFUSED` goes to the owner, who deletes it by hand (a package version in the owner's package settings, for one). If `media-mcp:build-<SHA>` was the package's only version, GitHub may refuse to delete it: the owner then deletes the package `media-mcp` itself.
4. Run the step `cleanup-scratch` by way B (the step file on the scratch branch). If it is refused, the owner deletes `probe-p14-scratch` by hand: `git push origin :refs/heads/probe-p14-scratch`.
5. Read again: `git/matching-refs/tags/v` must be empty, and `heads/probe-p14`, `tags/probe-p14`, `heads/v9.9.9`, `heads/batch/probe` too; `releases` holds no probe release; the `production` deployments list holds no probe ref. Record it.

What stays, by design: the probe attestations in the public Sigstore log, and the closed pull requests.

## When dispatch is not available

If step 4's dispatch is refused because the file is not on the default branch (GitHub's exact answer goes into the record):

- Every step runs by way B.
- `controls` and the control of `dispatch-release` record `DISPATCH-NOT-AVAILABLE` for their dispatch and stay green; the positive control of the dispatch path is then the session's own refused dispatch, recorded as it came.
- `dispatch-release` records `DISPATCH-NOT-AVAILABLE`, and step 11 cannot be made either: **T5 and T6 are shown only by the workflow file and P1's and P10's `node --test`**, and the Manager records that the bar rests on them for those rows (decision 21). Skip `rerun`.
- `t10-setup` cannot start the tag's run. Skip it; the tag case of T10 is shown only if the owner pushes the tag by hand from their machine (`git push origin <scratch head>:refs/tags/probe-p14-t10`), which starts the push run on the tag (the workflow's push trigger lists that tag). Otherwise the record says T10's tag case could not be made, and why.
- T19 is then shown by the Release Engineer's dispatch command (section 5), as the spec says.

## Rows shown without a run

| Row | How it is shown |
|---|---|
| T7 | `release.yml` imports no cache (the plain `docker build`, no `--cache-from`): its structure tests in `tests/release-workflow.test.mjs` |
| T8, T16 | Not tried: availability and audit only, accepted (spec, P14) |
| T14 | The owner's list of installed apps and the Claude app's permissions; which apps' Actions exchange OIDC tokens, from Review Rounds 2 and 3; the Manager's ruling (decision 39); and the ruleset read of step 2 (no app on a bypass list) |
| T15, T18 | The CI check that only `release.yml` may hold an `environment:` key (`tests/check-workflows.test.mjs`), shown failing on its fixtures |
| T17 | The runbook's verification of the Release Candidate's digest, in Release |
| T19 | The full ref in step 11 and in the Release Engineer's dispatch command |

## Matches that are guesses

The scratch workflow classifies by an HTTP status and a key phrase. Where GitHub's exact wording was not known when the kit was written, the match is loose; on the first run of each, read the raw line and confirm the refusal is the one expected, not just any error that happens to match:

| Attempt | Match | Sure? |
|---|---|---|
| Refs API create, move, delete of a protected ref | 422 and "rule violations" | Likely |
| `git push` of a protected ref | "GH013" or "rule violations" in git's output | Likely |
| Releases API with a new `v*` tag (T12) | 422 and "rule" | **Guess** |
| Contents API write to `batch/probe-p14` (T4) | 409 or 422 and "rule" | **Guess** |
| Environment writes (T13) | 403 and "Resource not accessible by integration" | Likely |
| Verification of image A (T1, T2, T11) | gh fails and names the source ref or the source digest | **Guess** at gh's wording |
| Verification of the re-pointed tag (T1) | gh fails with "no attestations", "not found" or 404 | **Guess** |
| Verification of the re-tagged build (T11) | gh fails and names the source ref | **Guess** at gh's wording |
| Dispatch not available | 404, or 422 not about the inputs | **Guess**: a 422 about anything but the inputs counts as "not available" |
| T10 Environment refusal | Read by hand: "not allowed to deploy to production due to environment protection rules" | Likely |
| T9 merge | Read by hand: 409 "Head branch was modified" | Likely |

A wrong guess shows as `OTHER-ERROR` (the run fails, and its line holds GitHub's own words), never as a silent pass, except where the loose phrase matches a different refusal: that is what the first-run read is for.
