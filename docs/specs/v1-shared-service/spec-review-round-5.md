# Spec Review, Round 5: Release Batch v1-shared-service

The report of Round 5's fresh Reviewer on [the Draft Spec](spec.md), as read at commit 216c4c8 on 7 December 2026, with the Manager's notes. The findings end the Round.

## The Manager's notes

Required findings by Round: 16, 14, 4, 3, 5. Round 4's are fixed. All five of Round 5 are new paths of the same kind, a workflow token reaching production, and each has a small, concrete fix: take all five, and O1 to O3.

**The Rounds are not converging on this one subject, and the Manager changes how it is handled** (decision 17 in [the decision log](manager-decisions.md)). Every Reviewer since Round 2 has written that GitHub's behaviour "can only be checked from documentation here". A spec review cannot finish a list that only experiments on the real repository can finish. So:

- The spec keeps the security bar and its trust table, corrected by this Round.
- The spec gains **one success criterion, proven in Delivery by experiment**: on the real repository, before the `production` Environment holds any secret, a scratch branch's workflow tries each row of the trust table with the widest `permissions:` it can ask for, and each attempt is shown to fail or to produce nothing that `validate`, the rulesets or the attestation check accepts. The rulesets are therefore created in Delivery, not in Pre-launch, and the Environment gets its secrets only in Pre-launch, after that proof.
- The trust table becomes that Task's list. A path a later Reviewer or the Team lead thinks of is added to the list and tried; it does not reopen the spec, unless it shows that the design itself cannot meet the bar.
- **Round 6 reviews** the five fixes and Spec Review's two questions. A new workflow-token path is a Required finding only if no change inside Delivery could close it; otherwise the Reviewer lists it for the trust table.

Facts the Manager read from the repository on 7 December 2026, for R5-1 and R5-3:

- The activity API shows every push, branch creation, force push and pull request merge of the cloud sessions under the actor `jimzord12`, the owner's own user. No app pushes or merges. So the bypass list is the Repository admin role and nothing else, and no app is added (R5-3).
- The repository has no ruleset and no tag (`git ls-remote --tags origin` is empty).
- The workflows are `ci.yml` and `agents.yml`.

On the findings (decision 18):

- **R5-1:** the order is: rulesets, then the Release Engineer's list of every `v*` tag, then the Environment's secrets. With the rulesets moved into Delivery, the tag list is read twice: when the rulesets are created, and again in Pre-launch before the secrets.
- **R5-2:** `expected_commit` needs no commit after the tag: it is the commit of the Release Candidate that Version Tagging tagged, which the Release Engineer has in hand when it tags, and it goes into the Release's closing report and the Manager's records pull request after Release Reporting, as L8's record does. A later rollback reads it there. No D-5.
- **R5-3:** the Repository admin role, always, in bypass mode "always"; no app. If a later session is found pushing as an app, that goes to the Manager.
- **R5-4:** take the fix: for this first Release the activity read covers `main` as far back as the API returns, and the Release Engineer records how far.
- **R5-5:** take the fix: the build imports no cache another ref's run can write.
- **O2:** take it as an allow-list of one: the actor and the triggering actor must be the owner's user.

## The Reviewer's report

VERDICT: CHANGES NEEDED
REVIEWED: docs/specs/v1-shared-service/spec.md (batch/v1-shared-service @ 216c4c8)   ROUND: 5
CHECKS RUN: none (Spec Review). Files only, no network calls.

**Verified locally against the checkout:** `shared/src/config.ts` reads `OPENROUTER_KEY_ENCRYPTION_SECRET`, defaults `NODE_ENV` to `production`, and builds storage settings only when `MEDIA_PROVIDER=openrouter`; `shared/src/uploads/objects.ts:277` gives fixture mode the fake store; `shared/src/db/client.ts` makes readiness `applied >= expected`, so an older image accepts a newer schema, as rollback assumes; nine registered tools; `requestIdSchema` is `^[A-Za-z0-9_-]{1,80}$`; six migrations; `shared/Dockerfile` has the `# syntax=` line and stage-name `FROM`s; `ci.yml` has group `ci-${{ github.ref }}` and `paths-ignore`.

**Rests on GitHub's documentation:** rulesets do not remove refs that already exist; `GITHUB_TOKEN` with `contents: write` can create tags; an Environment tag policy is an fnmatch pattern; BuildKit trusts a registry cache's manifests; `anthropics/claude-code-action` swaps a run's OIDC token for a Claude GitHub App installation token (recalled, not verified).

### Round 4's Required findings

| Finding | Status |
|---|---|
| R4-1 | Fixed. The job that calls `ci.yml` cannot have steps (O1) |
| R4-2 | Fixed going forward. Incomplete: `main` before the Batch Branch was cut (R5-4), and refs made before the rulesets existed (R5-1) |
| R4-3 | (a), (b), (c) fixed, but the place the SHA is recorded cannot work with the factory's Release (R5-2) |

Round 4's Optional findings, Nits and FYI are fixed. No success criterion is untestable. P1, P2 and P10 have the problems of R5-1, R5-5 and O1.

### Required findings

**R5-1. Gap, security bar. spec.md:86-91, :121, :269, :286. A version-like tag a workflow token creates before the tag ruleset exists stays, and the `production` Environment will admit it.**
- Until the owner creates the rulesets, a workflow on any branch with `contents: write` can create a tag such as `v0.0.1` or `v1.0.0-x` on a commit of its own branch, whose `release.yml` has no `validate`. Rulesets block creating, moving and deleting refs from then on; they do not remove a ref that exists. The Environment admits any tag matching `v*.*.*`, including `v1.0.0-x`. Once the owner enters the Environment's secrets, a branch workflow with `actions: write` dispatches `release.yml` on that tag, and the attacker's own workflow file runs in `production` with the Northflank token.
- Item 5 ("no version tag exists yet") is phrased as a fact about the last version on `main`, not as a check of every `v*` ref, and the runbook row sets no order between the rulesets, a check of the tags, and entering the secrets.
- Fix: set the order: (1) the owner creates the rulesets; (2) the Release Engineer lists every ref under `refs/tags/v` through the API and confirms none exists (in later Releases, that each is a version tag the factory made); (3) only then does the owner create the Environment and enter its secrets. Record the listing in item 3 and in P1's evidence.

**R5-2. Gap, and an unrecorded departure. spec.md:76, :279, :290, :299 against release.md:32, :196, :220. `expected_commit` "recorded in the release notes at Version Tagging" cannot be written without breaking Version Tagging and the Batch Branch Merge.**
- A commit cannot hold its own SHA, so recording the tagged commit's SHA in the release notes needs a commit after the tag. Release says the Release Candidate's last commit is the tagged one, and the Batch Branch Merge is done when `main` "differs from it only in records kept outside any Release Batch"; the release notes are a batch file. If the Manager merges only the tagged commit, the record never reaches `main`, and a later rollback has no "expected_commit from its own release notes".
- Fix: name a source that needs no commit after the tag: the commit on `main` that last changed this batch's release-notes file; or a record outside the batch's files (the closing report plus a records pull request); or a recorded D-5.

**R5-3. Gap. spec.md:90, :269, :286. As written, the bypass list can either block the factory or let a workflow get a token that bypasses the rulesets.**
- (a) The text replaces the Repository admin role with an app ("that app is the bypass actor") and finds the identity only "from the actor on its own recent pushes". The project works from cloud sessions and from local sessions under the owner's own credentials, and merges and tagging may go through `gh` with another identity than `git push`. With the admin role dropped, or an identity missed, cutting and deleting a Batch Branch, merging into `batch/**` and `main`, and tagging fail.
- (b) If an app goes on the list and a workflow can obtain that app's installation token (a repository secret holding its key, or an exchange of Actions OIDC tokens), a workflow on any branch gets past every ruleset.
- Fix: the list keeps the Repository admin role always, in bypass mode "always". It adds each other identity seen pushing, creating or deleting branches, merging pull requests or creating tags, read from the activity API for all actors. An app is added only if no workflow can obtain its token; otherwise the question goes to the Manager.

**R5-4. Gap, security bar. spec.md:92, :122, :284. The activity read does not cover `main` before the Batch Branch was cut, and that history ships in v1.0.0.**
- No ruleset has ever stood on `main`, and workflows have run in this repository since `ci.yml` landed. Any branch's workflow could have declared `contents: write` and pushed to `main` before this batch's branch was cut; that code is in the Batch Branch's base and in the tagged commit. The read covers only "since the Batch Branch was cut", Milestone Reviews see only their own diffs, and Git author fields can be forged. The row at :122 is false for that history.
- Fix: for this first Release, the read at Release Candidate Cut covers `main` from the first commit that added a workflow file, or as far back as the API returns, and the Release Engineer records how far. Later Releases need only the current window.

**R5-5. Gap, security bar. spec.md:119, :152, P2 (:310). Nothing forbids a build cache that a workflow on any branch can write.**
- A common speed-up is `docker/build-push-action` with `cache-from`/`cache-to: type=registry`. With it, a branch workflow with `packages: write` overwrites the cache manifest, BuildKit trusts the cache keys, and the tag's build reuses the poisoned layers. The deploy run then attests and verifies the poisoned image itself. The `RUN --mount=type=cache` lines in `shared/Dockerfile` are local to the runner and are not the problem.
- Fix: one sentence in step 2 and in P6 or P2: "The build jobs import no cache any other ref's run can write: no registry cache, and no cache outside GitHub's ref-scoped Actions cache." A Delivery review checks the workflow file for it.

### Optional findings

- **O1. spec.md:83, P10 (:318).** A job that `uses: ./.github/workflows/ci.yml` cannot have `steps:`, so it cannot run `release-validate.mjs` first. It holds no secret and no Environment, and the jobs after it re-run with their own checks, so it is safe, but P10's check cannot pass as written. Fix: exempt the job that calls CI, say why, and note that the first steps need a checkout before the script.
- **O2. spec.md:81.** `validate` refuses one actor, `github-actions[bot]`: a deny-list. Any other bot or app token a workflow might obtain passes it. Fix: an allow-list of the push identities, given as a non-secret Environment variable that the Release Engineer reads in Pre-launch.
- **O3. spec.md:125, :166.** `rollback` resolves the image through the GHCR tag `v<version>`, which any branch's workflow can point elsewhere. The attestation check then refuses, so it is safe, but the rollback fails. Fix: add "re-point a GHCR tag" to that row, or take the digest from the version's own deploy-run summary.

### The Reviewer's notes

- Size: the Re-check holds: DRAFT-11 = 4, DRAFT-12 = 3, sum 7.
- Coverage: DRAFT-11 and DRAFT-12 are covered, nothing of DRAFT-7 to 10 is in scope, every change to a confirmed line is recorded in section 1, and D-1 to D-4 are recorded. Apart from R5-2 and R5-3, every row of section 5 can be done.
- Friction: which identities sessions push, merge and tag with is recorded nowhere in the repository. A line in `docs/project/claude-code.md` and `docs/project/codex.md` naming each would settle it.
