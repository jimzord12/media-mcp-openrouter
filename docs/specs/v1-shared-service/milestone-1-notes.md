# Milestone Notes: Milestone 1, Release workflow (TASK-23)

Kept by the Team lead. They hold only the options that were rejected and why, the traps, what was left out on purpose, and how to prove the work. The status is in TASK-23 and its Tasks in the project's backlog.

## Options rejected

| Option | Why it was rejected |
|---|---|
| One chain of jobs for both triggers, with `if: always() && …` on the jobs that follow `validate` | A job that `needs:` a skipped job is skipped, so one chain needs status functions in every `if:`. A mistake in one of them lets a job run without `validate`. Two chains (one for a push, one for a dispatch) need only `github.event_name` in each `if:` |
| Docker's build actions (`docker/build-push-action`, `setup-buildx-action`, `login-action`) | Three more third-party actions to pin and trust, and buildx attaches its own provenance, which turns the image into an index with a second untagged version. The plain `docker` commands of the runner give one manifest, one digest and no imported cache (T7) |
| `actions/delete-package-versions` for the pruning | It filters by version name, which for a container is the digest. It cannot keep "every version that carries a tag other than `build-<SHA>`". A small script on the packages API can, and is tested on a fixture listing |
| Pushing the attestation to the registry (`push-to-registry: true`) | It adds one more package version per build, which the pruning would have to understand. The attestation is read from GitHub's attestation store by `gh attestation verify --repo` |
| A different, smaller check in the jobs after `validate` (actor and commit only) | One script with one behaviour is easier to prove than two. Every job runs the whole validation |

## Traps

- **`github.workflow` in a called workflow is the caller's name.** That is what keeps `ci-${{ github.workflow }}-${{ github.ref }}` apart for a run called from `release.yml`. `github.event_name` is the caller's too, so `cancel-in-progress` is false for a called run.
- **A job called with `uses:` cannot have `steps:`.** The job that calls `ci.yml` cannot run `release-validate.mjs`. It holds no secret, no Environment and no write permission.
- **An Environment's variable is visible only to a job that declares the Environment.** `RELEASE_ACTORS` is read in `validate` and in every job that repeats the checks, so each of them declares `production`. No push job may declare it.
- **The check "the commit is on `main`" needs `main`'s history.** The checkout does not keep credentials, so the history comes with the checkout step itself (`fetch-depth: 0`), not from a later fetch.
- **An event made with `GITHUB_TOKEN` starts no workflow run, except `workflow_dispatch` and `repository_dispatch`.** P14's positive control uses a dispatch for that reason.
- **A workflow can be dispatched through the API only once GitHub has registered it.** The probe Batch Branch's push run registers `release.yml` before it is on `main`.
- **A GHCR image name is lower case.** The owner's name is lowered in the shell, not assumed.
- **An installed app whose Action exchanges the workflow's OIDC token gets that app's installation token.** The Claude app does. What keeps the bar is that app's permissions (no Administration or Environments write) and `validate` refusing any `[bot]` actor, not the exchange being impossible. A new app, or an accepted permission update, is read against T14 again.
- **The GHCR package is public from its first push.** A package a workflow creates with `GITHUB_TOKEN` takes the repository's visibility, and this repository is public. The job signs in to GHCR to push; privacy plays no part.
- **A plain YAML value cannot hold `: `.** `run: echo "environment: production"` does not parse; a workflow line with a colon and a space in its value is quoted as a whole or written as a block scalar. An example in a Task Contract is run through the parser before the contract is approved.
- **The check for the `environment:` key reads every key at every depth,** so a step's `with: { environment: … }` in a workflow other than `release.yml` fails CI too. That is on purpose: it fails closed.
- **A list of words an output must not hold is checked against the output's own fixed words.** `prune-build-images:` holds `build-`.
- **GitHub documents paging for an organization's package versions, not for a user's.** The pruning sends the paging parameters on both and ends on a short page; a listing cut short can only make it delete less, never one of the newest five.
- **The pinned skills restore changes one line of `skills-lock.json`.** Revert it: `git checkout skills-lock.json`.

## Left out on purpose

- **The steps of `deploy`, `rollback`, `pause`, `restart`, `smoke` and `logs`.** Milestone 2 writes them. In this Milestone those jobs hold their first steps and then fail, saying the mode is not built yet.
- **No secret is referenced in `release.yml` yet.** The Northflank secrets arrive with the deploy-script steps of Milestone 2.
- **No path filter on the push trigger.** A push that changes only documents builds an image too, so the last commit of a Batch Branch always has its `build-<SHA>`.
- **T8, T16 and T17 of the trust table are not tried** (spec, P14).

## How to prove the work

| Criterion | Proof |
|---|---|
| P1, P10 | `node --test tests/release-validate.test.mjs`; the tests of the workflow file's structure; P14's rows T3, T4, T5, T6, T10, T12 |
| P2 | The tests of the workflow file's structure (`needs:`, the label, the digest, the verification command); the probe Batch Branch's push run |
| P5 | The tests of both workflow files' `concurrency` |
| P6 | The tests of the workflow file's permissions and cache rule; the pruning's test on a fixture listing; P14's reads of the rulesets and the Environment |
| P7 | `tests/workflows-no-openrouter.test.mjs`: no key and no string value of any workflow in `.github/workflows` (`agents.yml`, `ci.yml`, `release.yml`) names OpenRouter, shown failing on `ci.yml` with the key in a job's `env` and with the name in a step's `run`; and `release.yml`'s own text-wide rule, C14d in `tests/release-workflow.test.mjs` (no `secrets.`, no `openrouter` in any case, comments included) |
| P14 | The experiment's record, with each expected refusal, each positive control and the state read after it |
