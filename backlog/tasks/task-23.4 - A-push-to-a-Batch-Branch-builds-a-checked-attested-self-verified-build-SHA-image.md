---
id: TASK-23.4
title: >-
  A push to a Batch Branch builds a checked, attested, self-verified build-SHA
  image
status: In Progress
assignee: []
created_date: '2026-12-07T21:04:16Z'
updated_date: '2026-12-07T21:33:55Z'
labels: []
dependencies: []
parent_task_id: TASK-23
ordinal: 29000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Task 4 of Milestone 1 (TASK-23). Spec 4.1, What starts a run (the push row), the build of mode deploy step 2 as far as it applies to a push; P2, P5 and P6 for the push run. It fixes the attestation verification command and its flags, which Milestone 2 uses verbatim. Files: .github/workflows/release.yml (new, push trigger only); tests: tests/release-workflow.test.mjs. The live run is Task 7's.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 release.yml runs on a push to batch/** only: a job calls ci.yml through workflow_call, and the build job needs it. Proof: node --test tests/release-workflow.test.mjs
- [ ] #2 The build pushes one image tagged build-<commit SHA> with the label org.opencontainers.image.revision set to that commit, takes the digest from its own push, and imports no cache another ref's run can write. Proof: the same test
- [ ] #3 It attests the digest, then verifies it with gh attestation verify oci://<image>@<digest> --repo <repository> --signer-workflow <repository>/.github/workflows/release.yml --source-ref <the pushed ref> --source-digest <the commit>; a failed verification fails the job; the digest is printed in the run's summary. Proof: the same test; the probe Batch Branch's push run (Task 7)
- [ ] #4 Permissions: contents: read by default; packages: write, id-token: write and attestations: write in the build job only; no Environment, no secret but the run's own token; every action pinned by a 40-character commit SHA. Proof: the same test
- [ ] #5 A push run's concurrency group is build-<ref>, with cancel-in-progress false. Proof: the same test
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
TASK CONTRACT (TASK-23.4), approved by the Team lead on 2026-12-07

Task: a push to a Batch Branch builds a checked, attested, self-verified build-SHA image. Task Way: Contract First. Rigor: balanced; permissions and what may be deployed at full depth. Spec: docs/specs/v1-shared-service/spec.md 4.1 (push row, T1, T2, T7, T11, deploy step 2, rollback's verification, CI coexistence); P2, P5, P6.

Files: `.github/workflows/release.yml` (Implementer, new) and `tests/release-workflow.test.mjs` (Tester, new; `parse` from `yaml` 2.9.1 gives `W`, the file's text is `text`, as in `tests/ci-workflow.test.mjs`). No other file changes. Out of scope: `workflow_dispatch` and its jobs, the pruning of old `build-<SHA>` versions (O7), any secret. "Run lines" of a step = `step.run.split('\n').map(s => s.trim())`; "has line L" = that array includes L exactly; "in order" = the indexes increase. `E(x)` below is the string `${{ x }}`.

## Clauses

C1. Parse. `parseAllDocuments(text)` gives one document with no errors; `W` is a mapping. `Object.keys(W)` deep-equals `['name','on','permissions','concurrency','jobs']`; `W.name === 'Release'`.

C2. Trigger. `W.on` deep-equals `{ push: { branches: ['batch/**'] } }` (no path filter, no other trigger). Test: deep-equal.

C3. Default permissions. `W.permissions` deep-equals `{ contents: 'read' }`.

C4. Concurrency. `W.concurrency` deep-equals `{ group: "${{ github.event_name == 'workflow_dispatch' && 'release' || format('build-{0}', github.ref) }}", 'cancel-in-progress': false }` (a boolean, not a string or expression). Test: deep-equal.

C5. Jobs. `Object.keys(W.jobs)` deep-equals `['push-checks','push-build']`. `W.jobs['push-checks']` deep-equals `{ if: "github.event_name == 'push'", uses: './.github/workflows/ci.yml' }` (so no `with`, `secrets`, `permissions`, `environment`).

C6. Build job shape. With `B = W.jobs['push-build']`: the keys of `B`, without an optional `name` (a string), sorted, deep-equal `['if','needs','permissions','runs-on','steps','timeout-minutes']`; `B.if === "github.event_name == 'push'"`; `B.needs === 'push-checks'` (a string); `B['runs-on'] === 'ubuntu-latest'`; `B['timeout-minutes'] === 30`; `B.permissions` deep-equals `{ contents: 'read', packages: 'write', 'id-token': 'write', attestations: 'write' }`.

C7. Steps. `B.steps.map(s => s.id)` deep-equals `[undefined,'login','build','attest','verify','summary']`. Each step's keys, without an optional `name` (a string), sorted, are: step 0 `['uses','with']`; `login`, `build`, `verify`, `summary` `['env','id','run']`; `attest` `['id','uses','with']`. (So no step has `if`, `continue-on-error`, `shell` or `working-directory`.)

C8. Checkout (step 0) deep-equals `{ uses: 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1', with: { 'persist-credentials': false } }` (after dropping `name`), the same as ci.yml's.

C9. `login`. `env` deep-equals `{ GH_TOKEN: E(github.token), ACTOR: E(github.actor) }`. Run lines include, in order:
  `set -euo pipefail`
  `printf '%s' "${GH_TOKEN}" | docker login ghcr.io --username "${ACTOR}" --password-stdin`
No line of the file matches `/docker login/` with `/--password(?!-stdin)|\s-p\s/`.

C10. `build`. `env` deep-equals `{ OWNER: E(github.repository_owner), COMMIT: E(github.sha), SOURCE_URL: '${{ github.server_url }}/${{ github.repository }}' }`. Run lines include, in this order:
  `set -euo pipefail`
  `owner="$(printf '%s' "${OWNER}" | tr '[:upper:]' '[:lower:]')"`
  `image="ghcr.io/${owner}/media-mcp"`
  `tag="${image}:build-${COMMIT}"`
  `docker build --provenance=false --sbom=false --file shared/Dockerfile --label "org.opencontainers.image.revision=${COMMIT}" --label "org.opencontainers.image.source=${SOURCE_URL}" --tag "${tag}" shared`
  `docker push "${tag}"`
  `digest="$(docker image inspect --format '{{range .RepoDigests}}{{println .}}{{end}}' "${tag}" | sed -n "s|^${image}@||p" | head -n 1)"`
  `if [[ ! "${digest}" =~ ^sha256:[0-9a-f]{64}$ ]]; then`
  `exit 1`
  `fi`
  `echo "image=${image}" >> "${GITHUB_OUTPUT}"`
  `echo "digest=${digest}" >> "${GITHUB_OUTPUT}"`
Between `then` and `exit 1` one line starts with `echo "::error::`. The run holds exactly one line starting `docker build ` and one starting `docker push `, and no `docker tag`, `buildx`, `--cache`, `docker pull`, `crane`, `skopeo` or `manifest inspect` (the digest comes from the run's own push, not from a lookup of the tag: T1).

C11. `attest` deep-equals (after dropping `name`) `{ id: 'attest', uses: 'actions/attest-build-provenance@4d101475d8b20a2381f78447822ac1eab6504dd8', with: { 'subject-name': E(steps.build.outputs.image), 'subject-digest': E(steps.build.outputs.digest), 'push-to-registry': false } }`. (Pinned to tag v4 = v4.2.2; inputs read from that commit's `action.yml`. `github-token` keeps its default, `github.token`.)

C12. `verify`. `env` deep-equals `{ GH_TOKEN: E(github.token), IMAGE: E(steps.build.outputs.image), DIGEST: E(steps.build.outputs.digest), SOURCE_REF: E(github.ref), SOURCE_DIGEST: E(github.sha) }`. Run lines include, in order:
  `set +e`
  `for attempt in 1 2 3; do`
  `gh attestation verify "oci://${IMAGE}@${DIGEST}" --repo "${GITHUB_REPOSITORY}" --signer-workflow "${GITHUB_REPOSITORY}/.github/workflows/release.yml" --source-ref "${SOURCE_REF}" --source-digest "${SOURCE_DIGEST}"`
  `status=$?`
  `if [ "${status}" -eq 0 ]; then exit 0; fi`
  `if [ "${attempt}" -lt 3 ]; then sleep 10; fi`
  `done`
  `exit 1`
The last non-empty run line is `exit 1`. The `gh attestation verify` line appears exactly once in the file (it is Milestone 2's rollback command, verbatim; `GITHUB_REPOSITORY` is the runner's own variable). So: at most 3 tries, 10 s apart, and a failure of the third ends the step, and the job, non-zero.

C13. `summary`. `env` deep-equals `{ IMAGE: E(steps.build.outputs.image), DIGEST: E(steps.build.outputs.digest), COMMIT: E(github.sha) }`. Run lines include, in order:
  `echo "Image: ${IMAGE}" >> "${GITHUB_STEP_SUMMARY}"`
  `echo "Tag: build-${COMMIT}" >> "${GITHUB_STEP_SUMMARY}"`
  `echo "Digest: ${DIGEST}" >> "${GITHUB_STEP_SUMMARY}"`
It runs only after `verify` passed (no `if`, C7), so the summary shows only a verified digest.

C14. File-wide rules (walk every mapping at every depth of `W`, and patterns over `text`):
  a. No key `environment` at any depth; `text` does not contain `always()`.
  b. The set of all `uses` values at any depth is exactly `{'./.github/workflows/ci.yml', the checkout of C8, the attest of C11}`; every `uses` other than the local one matches `/^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/`.
  c. No `run` value contains `${{`.
  d. `text` matches no `/secrets\./`, no `/openrouter/i`, and no `/cache-(from|to)|actions\/cache|type=(gha|registry)/` (comments included; T7).
  e. `text` contains `github.token` exactly twice (the `GH_TOKEN` of `login` and of `verify`) and no other token.

## Traceability

Criterion 1: C2, C5, C6 (`needs`). 2: C10 (tag, label, digest from own push, guard, outputs), C14d (cache). 3: C11, C12, C13. 4: C3, C6, C5 (ci job holds none), C8, C9, C14a, C14b, C14d, C14e. 5: C4.

Only the live run shows (a push to the probe Batch Branch, later): the ci.yml call passing; GHCR sign-in with the run's token; `docker build` on the runner accepting the flags and giving one manifest; the image really pushed under `build-<SHA>` with the two labels; `RepoDigests` holding the pushed digest and it matching the registry's; the attestation being made and `gh attestation verify` passing against the branch ref and commit; the digest appearing in the summary; the `build-<ref>` concurrency group in the run's view.

## Decisions

1. Token: `github.token` (C9, C12, C14e), the same as the attest action's default; no `secrets.` anywhere.
2. `verify` retries: 3 tries of the identical command, 10 s apart (C12); after the third failure `exit 1`. `set +e` keeps the command line bare and verbatim.
3. `timeout-minutes: 30` for `push-build`; no timeout on `push-checks` (a reusable-workflow call cannot have one; ci.yml's jobs carry their own).
4. Digest read: `docker image inspect` of `RepoDigests`, filtered on `<image>@` (C10), then the `sha256:` + 64 hex guard.
5. `SOURCE_URL` = `github.server_url` + `/` + `github.repository` (the label `org.opencontainers.image.source`).
6. Summary is written only after verification passes, as three plain lines (C13).
7. An optional `name` is allowed on the build job and on each step; no other extra key.
8. The checkout keeps no id (none was given) and is identical to ci.yml's.
9. The Dockerfile's `RUN --mount=type=cache` is a BuildKit cache local to the runner's own build; it is not imported from any ref, so it stays (T7 concerns imported caches only).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Way Signals: 1 yes (it fixes the attestation verification command that Milestone 2 uses verbatim, and the image name and tag the runbook reads). 2 yes (job permissions, package writes). 3 no. 4 yes, for the structure of the file; the live run is shown in Task 7. 5 no. Task Way: Contract First (signals 1, 2).

Task start: commit dd2b29487a44733c32b8d391168da1204bf60ed9 of task-23-release-workflow, 2026-12-07T21:26Z (the first Assignment, Task Contract Writing).

Referee Rounds: 1 (green). Checks by the Team lead: release.yml read in full; npm test at the root, 179 tests, 179 pass. Not shown until the live run of Task 7: the push, the digest, the attestation and its verification. A local docker build by the Implementer got past flag parsing and then stopped on Docker Hub's pull limit (HTTP 429) for the base image. Agents (role, Assignment, model, tokens, money, tool calls, duration): Implementer, Task Contract Writing, opus, 117603, not reported, 13, 164 s. Tester, Blind Test Writing, opus, 95009, not reported, 11, 122 s. Implementer, Code Writing, opus, 90709, not reported, 10, 94 s. Referee, Round 1, opus, 80942, not reported, 5, 16 s.
<!-- SECTION:NOTES:END -->
