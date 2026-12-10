# Release

| Field | Value |
|---|---|
| Purpose | Make one Release Batch live as one version, proven to work for real, or go back to the last live version |
| Accepts | Every Milestone of the Release Batch, merged |
| Produces | A live version, deployed and proven by a smoke Proof Walk |
| Run by | The [Release Engineer](../roles/release-engineer.md). The [Manager](../roles/manager.md) runs the examination Step, the merge into the main branch and the reporting Step. The owner gives the deploy's yes, or the Manager does on a Deploy Grant, as [Deploy Decision](#deploy-decision) says |
| Contains | 1 Release Readiness, 2 Deploy Approval, 3 Deploy and Verify |
| Done when | The live version is proven by its smoke Proof Walk and the closing report is sent. Or the rollback is done, a Bug Report is in the Work Request Pool, and the closing report is sent. The owner, or the Manager on a Deploy Grant, approves the deploy |
| Skills | none: the Steps name their skills |

Who runs it:

- **The Manager starts and briefs the Release Engineer** once every Milestone of the Release Batch is through Delivery, its Pit Stop included. The reason for waiting for the last Pit Stop: what a Pit Stop changes is merged into the Batch Branch, and Release deletes that branch. The brief names the role and its file, [Release Engineer](../roles/release-engineer.md), the Release Batch, its Approved Spec and Milestone Map, and the Batch Branch.
- **The Manager examines the Release Candidate and brings it to the owner,** unless it gives the deploy's yes itself on a Deploy Grant, as [Deploy Decision](#deploy-decision) says. The Release Engineer therefore need not be a session the owner talks to.

The Release Batch:

- **One Release Batch is one Release.** An Urgent Bug Batch goes through the same three Stages.
- **Release Readiness works on the Batch Branch, never on the main branch.** The Batch Branch is merged into the main branch only after the deploy's yes, the owner's or the Manager's on a Deploy Grant, by the Manager, as the first Step of [Deploy and Verify](#deploy-and-verify). The reason: the main branch holds released work only, so one Release Batch can be released while another is still in Delivery.
- **"Released work only" is about the product's code and a batch's own files.** The records kept outside any Release Batch live on the main branch: the Work Request Pool, the signal lists, the Friction Reports written in Release and in Feedback, and the Handoff Note of a Manager that has no Batch Branch yet, as [the Manager's file](../roles/manager.md#when-its-context-runs-low) says. [Feedback](feedback.md#feedback) says where the Work Request Pool is kept. The reason: they belong to no batch, so no Batch Branch could carry them, and every role must find one pool.
  - **Who writes them.** Nothing reaches the main branch except through a pull request, records included. Such a record reaches it in a pull request that holds records only, opened by the role that writes the record, which reads it first by [Delivery's rule on publishing](delivery.md#delivery). Inside a Release Batch, the batch's Manager merges it: the marks below, a Work Request the batch sends to the Work Request Pool, and a Friction Report of Release. In Feedback, which has no Manager, the Product Analyst merges its own, after checking that the diff holds records only: no code and no Machinery. A diff that holds anything else is not merged as it is. The Product Analyst puts the records in a pull request that holds only them and merges that. It closes the first pull request without merging it, leaves the rest on its branch, and tells the owner, naming the branch. The rest waits there for the owner's decision. The reason: Feedback changes neither the software nor the Machinery, and its records must not wait for a change that is not its to make.
  - **Friction met in Release** becomes a Friction Report in the Machinery Friction Inbox on the main branch. The Release Engineer tells the Manager what it met, when it meets it, and writes it in no file of its own. The Manager writes the report after the [Batch Branch Merge](#batch-branch-merge), and [Release Reporting](#release-reporting) is not done before it is merged. The reason: the Batch Branch is gone by then, and the next Batch Branch, cut from the main branch, carries the report into its first Pit Stop.
  - **Picking marks the entry.** Before the Manager cuts the Batch Branch, it marks each picked Work Request's entry on the main branch as taken, with the batch's name, and it cuts the Batch Branch from the commit that holds the marks. From then on the Work Request belongs to the batch and lives on its Batch Branch. A Work Request that joins the batch later, while Planning runs, is marked in the same way, and the Manager merges the main branch into the Batch Branch at once, so that both hold the same entry. A Work Request that the batch sends back loses its mark. The Work Request Pool is the entries not marked as taken. The reason: without the mark, a request could be picked twice, and nobody could tell which requests a batch not yet released already holds.
  - **A pull request that holds records only is not a Release.** It does not make the main branch "ahead of the live version", and it does not void a Release Candidate. Where a rule of this Phase says the main branch moved, it means that another Release Batch was released.
- **After any Release, every other open Release Batch merges the main branch into its Batch Branch at once.** The released batch's Batch Branch is deleted at the merge, so every Batch Branch that still exists (`batch/<name>`, as [Planning](planning.md#planning) names it) belongs to an open Release Batch. The Manager of the released batch names them in its closing report and tells each one's Manager: itself where it can reach that Manager, and through the owner where it cannot. The Manager of each open batch merges the main branch into its Batch Branch before anything else is merged into that branch. It tells the Team lead of any Milestone under way, which takes the Batch Branch into the Milestone's branch. The reason: a Batch Branch that falls behind the main branch grows conflicts with every Release, and its own Release would be checked against a main branch that has moved.

How the work is kept:

- **The Release Engineer changes no product code.** What a check finds wrong in the software goes to the Manager, and a fix reaches the Batch Branch only through [Delivery](delivery.md). The Manager adds the fix to the Milestone Map as one more Milestone and is its approver, as it is for the Milestone Map of a batch of Bug Reports, and Delivery runs for it. A fault that shows the spec wrong, or missing a decision, is a Spec Correction instead, and takes [that path](planning.md#planning). Release Readiness then runs again from its first Step.
- **Every Handover inside Release is written down.** [Release Candidate Cut](#release-candidate-cut) ends on one commit, and every check of Release runs on that commit's code. Each later Step of Release Readiness and Deploy Approval writes its record as a file on the Batch Branch, kept beside the Approved Spec's file, in a commit that changes only Release's own files: the checklist's results, the release notes, the rollback plan, the Manager's examination and the deploy's yes, the owner's or the Manager's on a Deploy Grant. The Release Candidate is the Batch Branch with these files, and its last commit is the one that is tagged and deployed. None of these files holds a secret.

What Release leaves out:

- **Left out on purpose: feature flags, a staged rollout, error budgets.** A Release deploys the whole version to every user at once. The reason: the factory grows from what a real project needs, and these cost more than they protect while a project's audience is small. A project that needs one asks for a change to the factory.

A failed Release:

- **The rollback plan restores the last live version, and the main branch keeps the merge.** A Bug Report with Release as its Request Source enters the Work Request Pool. The fix is a later Release Batch, cut from the main branch, which therefore holds the code to fix. Until that fix is released, the main branch is ahead of the live version, and the closing report says so. Any Release that starts meanwhile meets this in its [Pre-launch Checklist](#pre-launch-checklist).

```mermaid
flowchart LR
    Readiness["○ 1 Release Readiness"] -->|"Release Candidate"| Approval["○ 2 Deploy Approval"]
    Approval -->|"Approved Release"| Deploy["○ 3 Deploy and Verify"]
```

Legend: ● the owner is always needed in this Stage. ○ the owner is needed only on some paths. No dot: the owner takes no part.

Release Readiness needs the owner when the new version needs a value only the owner can set, such as a secret, or when the Release would ship a version that was rolled back. Deploy Approval needs the owner unless the project has a Deploy Grant and the Manager judges the deploy not dangerous, as [Deploy Decision](#deploy-decision) says. Deploy and Verify needs the owner when a rollback itself fails.

## Tunable values

| Name | Value | Meaning |
|---|---|---|
| Release Log Watch Window | 15 minutes | How long the Release Engineer watches the live service's logs after the smoke Proof Walk |

## Release Readiness

| Field | Value |
|---|---|
| Purpose | Make the batch ready to deploy, and write what the deploy's yes is decided on |
| Accepts | Every Milestone of the Release Batch, merged into its Batch Branch |
| Produces | The Release Candidate, examined by the Manager |
| Run by | The Release Engineer. The Manager runs the last Step |
| Contains | 1 Release Candidate Cut, 2 Pre-launch Checklist, 3 Release Notes Writing, 4 Rollback Plan Writing, 5 Release Candidate Examination |
| Done when | Every checklist item is recorded as passed, the release notes and the rollback plan are committed on the Batch Branch, and the Manager has written down that it examined the Release Candidate and has nothing to send back |
| Skills | none: the Steps name their skills |

Each Step of this Stage hands on what it accepted with what it added, so the Manager examines all of it.

### Release Candidate Cut

| Field | Value |
|---|---|
| Purpose | Pin the one commit whose code the rest of Release checks, approves and deploys |
| Accepts | Every Milestone of the Release Batch, merged into its Batch Branch |
| Produces | The Batch Branch, cut: one commit that holds every Milestone and every Release the main branch holds, with the project's checks green on it |
| Run by | The Release Engineer |
| Contains | none: a Step has no children |
| Done when | Every Milestone of the Milestone Map is marked done in the project's backlog and merged into the Batch Branch, the Pit Stop after each has ended, the Batch Branch holds every Release that the main branch holds, and the project's checks are green on the Batch Branch's last commit |
| Skills | none: the Step is a check of the branch and a run of the checks |

- **The Release Engineer merges nothing.** The Batch Branch already holds every Release the main branch holds, because its Manager merges the main branch in after every Release. When it lacks one, the Release Engineer tells the Manager, which merges. Records that the main branch gained since then are no missing merge.
- **A check that fails is a fault in the software.** It goes to the Manager, as [the rule on product code](#release) says.

### Pre-launch Checklist

| Field | Value |
|---|---|
| Purpose | Catch what would break or leak once the version is live, before anyone approves it |
| Accepts | The Batch Branch, cut |
| Produces | The Batch Branch, cut, with the checklist's results |
| Run by | The Release Engineer, with the owner for a value only the owner can set, and for a Release that would ship a rolled-back version |
| Contains | none: a Step has no children |
| Done when | Each item of the list below is recorded as passed, with how it was checked. A value only the owner can set, such as a secret, is set by the owner before its item passes |
| Skills | `shipping-and-launch`. Without it: check each item of the list below, and record how it was checked |

The list:

1. **No secret** in the code, the configuration or the history that the batch adds, its binary files included, read as [Delivery's rule on publishing](delivery.md#delivery) says.
2. **Every data migration** can run on the live data and can be undone, or the rollback plan says what happens to it.
3. **Every configuration value and secret** the new version needs is set for the live service.
4. **The smoke Proof Walk's script is ready.** It is a short script that uses the live version once for each main path the batch changes, with synthetic data only. It is drawn from the Proof Walks of the batch's Milestones, and follows [the rules of a Proof Walk](delivery.md#proof-walk-run), except that it runs against the live version. Its proofs were shown able to fail in their Milestones.
5. **The last version tag on the main branch is the live version.**

- **Item 5 fails after a rollback whose fix is not yet released.** This Release would then ship the rolled-back version too. The item passes when this batch carries that fix, or when the owner decides that this Release ships without the fix, and the decision is recorded on the item. Either way its release notes, its rollback plan and its smoke Proof Walk then cover the rolled-back batch as well. Otherwise the Manager takes it to the owner. When the owner decides that this Release waits, it starts again from [Release Candidate Cut](#release-candidate-cut) once the fix is released and the main branch is merged in.
- **A failing item goes to the Manager.** The Release Engineer does not fix the software itself, as [the rule on product code](#release) says.
- **A value only the owner can set** goes to the Manager, which takes it to the owner. The Release Engineer never asks for a secret to be sent to it: the owner sets the value for the live service, and the item records that it is set.

### Release Notes Writing

| Field | Value |
|---|---|
| Purpose | Tell the owner what this version changes for a user, before the deploy's yes |
| Accepts | The Batch Branch, cut, with the checklist's results |
| Produces | The Batch Branch, cut, with the checklist's results and the release notes |
| Run by | The Release Engineer |
| Contains | none: a Step has no children |
| Done when | The notes say, for each Work Request of the batch, what changes for a user, written from the Approved Spec and from the summary recorded on each Milestone's entry in the project's backlog. They claim nothing the spec does not hold, and they name the version tag proposed for this Release |
| Skills | none: the notes are written from the spec and the Milestones' entries |

### Rollback Plan Writing

| Field | Value |
|---|---|
| Purpose | Decide how to go back before going forward, so that a failure is met with a plan and not with improvisation |
| Accepts | The Batch Branch, cut, with the checklist's results and the release notes |
| Produces | The Release Candidate |
| Run by | The Release Engineer |
| Contains | none: a Step has no children |
| Done when | The plan names each item of the list below, and is committed on the Batch Branch |
| Skills | `shipping-and-launch`. Without it: write each item of the list below |

The plan names:

- The version to go back to: the last live version.
- The steps, in order.
- What happens to the data the new version wrote or migrated.
- What triggers a rollback: a deploy that fails, a failing proof of the smoke Proof Walk, or an error the new version causes during the log watch.
- How to tell that the rollback worked.

### Release Candidate Examination

| Field | Value |
|---|---|
| Purpose | Keep a Release Candidate that is not ready from reaching the deploy's yes |
| Accepts | The Release Candidate |
| Produces | The Release Candidate, examined by the Manager |
| Run by | The Manager |
| Contains | none: a Step has no children |
| Done when | The Manager has written down, in the release notes, that it examined the Release Candidate and has nothing to send back |
| Skills | none: the Manager examines by its own role |

What does not hold goes back to the Release Engineer, which fixes it and hands the Release Candidate back. A fault in the software goes through Delivery, as [the rule on product code](#release) says.

## Deploy Approval

| Field | Value |
|---|---|
| Purpose | Let no version go live without its own yes: the owner's, or the Manager's on a Deploy Grant |
| Accepts | The Release Candidate, examined by the Manager |
| Produces | The Approved Release |
| Run by | The owner, or the Manager on a Deploy Grant, then the Release Engineer |
| Contains | 1 Deploy Decision, 2 Version Tagging |
| Done when | An explicit yes for this version, the owner's or the Manager's on a Deploy Grant, is written on the Release Candidate, and its last commit carries the version tag that yes approved |
| Skills | none: the Steps name their skills |

- **Each Release needs its own yes.** No role deploys on an earlier yes, or on a yes given for another version. A Deploy Grant is no yes for any version: on it, the Manager gives each version's yes itself, as [Deploy Decision](#deploy-decision) says.
- **The yes also covers the rollback plan.** The Release Engineer runs it without asking again.
- **Another Release voids the Release Candidate.** If another Release Batch is released after Release Candidate Cut, the Release Candidate is no longer what was checked. The Manager merges the main branch into the Batch Branch, and Release Readiness and Deploy Approval run again from their first Steps.

### Deploy Decision

| Field | Value |
|---|---|
| Purpose | Get the one yes that lets this version go live |
| Accepts | The Release Candidate, examined by the Manager |
| Produces | The Release Candidate, with the deploy's yes written on it |
| Run by | The owner. The Manager brings the Release Candidate to the owner and writes the answer on it. On a Deploy Grant, the Manager, unless the deploy is dangerous or the Manager is unsure |
| Contains | none: a Step has no children |
| Done when | The owner has read the release notes and the rollback plan and said an explicit yes, and the Manager has written the yes in the release notes. Or, on a Deploy Grant, the Manager has judged the deploy not dangerous and written its yes, the grant and its reasons in the release notes |
| Skills | none: the owner decides, or the Manager by the danger tests below |

- **The yes is the owner's, unless the project has a [Deploy Grant](../GLOSSARY.md#release).** Then the Manager gives the yes for this version itself, without asking the owner, once it has judged the deploy not dangerous. The reason: asking about a routine deploy costs the owner's attention and protects little, while a dangerous one still reaches the owner.
- **A deploy is dangerous when it meets any of these danger tests:**
  - It migrates or rewrites live users' data.
  - It changes authentication, access checks or the identity boundary.
  - It needs a new paid resource, a secret or an account setting.
  - Its rollback plan cannot restore the last live version and its data.
- **A dangerous deploy goes to the owner,** and so does one the Manager is unsure of. The owner then decides as if the project had no Deploy Grant.
- **A Deploy Grant may set limits of its own.** A deploy that meets one of them is dangerous too. The danger tests are the floor: a grant may add to them, never take one away.
- **The Manager writes down why.** In the release notes it writes that it gave the yes on the Deploy Grant, naming where the project records it, and, against each danger test and each limit of the grant, why it does not apply. [Version Tagging](#version-tagging) and [Deploy and Verify](#deploy-and-verify) then go on from that yes as from the owner's, and the yes covers the rollback plan, as [Deploy Approval](#deploy-approval) says.

A no goes back to Release Readiness with the owner's reason, which runs again from the first Step the reason changes. A reason that needs a change to the software goes through Delivery, as [the rule on product code](#release) says.

### Version Tagging

| Field | Value |
|---|---|
| Purpose | Mark the exact commit the deploy's yes approved, so that it and nothing else is deployed |
| Accepts | The Release Candidate, with the deploy's yes written on it |
| Produces | The Approved Release |
| Run by | The Release Engineer |
| Contains | none: a Step has no children |
| Done when | The Release Candidate's last commit carries the version tag the deploy's yes approved, no other commit carries it, and every commit since Release Candidate Cut changes only Release's own files |
| Skills | none: the Step is one tag |

## Deploy and Verify

| Field | Value |
|---|---|
| Purpose | Make the approved version live and prove it works for real, or go back |
| Accepts | The Approved Release |
| Produces | The live version, proven by its smoke Proof Walk. When the Release fails: the last live version restored, and a Bug Report in the Work Request Pool |
| Run by | The Release Engineer. The Manager runs the first Step and the last |
| Contains | 1 Batch Branch Merge, 2 Deploy, 3 Smoke Proof Walk Run, 4 Log Watch, 5 Rollback, 6 Release Reporting. Step 5 runs only when Step 2, 3 or 4 listed a failure |
| Done when | The smoke Proof Walk is green and the log watch listed no error the new version causes, or the rollback is done and its Bug Report is in the Work Request Pool. And the closing report is sent |
| Skills | none: the Steps name their skills |

### Batch Branch Merge

| Field | Value |
|---|---|
| Purpose | Put the approved version on the main branch, which holds released work only |
| Accepts | The Approved Release |
| Produces | The main branch, holding the tagged commit |
| Run by | The Manager |
| Contains | none: a Step has no children |
| Done when | The main branch holds the tagged commit and differs from it only in records kept outside any Release Batch, and the Batch Branch is deleted |
| Skills | none: the Step is a merge |

Before merging, the Manager checks that the main branch holds no Release that the tagged commit lacks. When it does, another Release Batch was released meanwhile, and the Release Candidate is void, as [Deploy Approval](#deploy-approval) says: nothing is merged.

The merge changes nothing of its own. The Batch Branch already holds every Release, so what the main branch gains is exactly the tagged commit. Where the main branch holds no newer record, the merge is a fast-forward.

The Manager merges, and not the Release Engineer. The reason: merging work stays with the Manager in every Phase that has one, and the merge into the main branch is the one that most needs the overseer. The Manager then tells the Release Engineer, which deploys.

### Deploy

| Field | Value |
|---|---|
| Purpose | Make the approved version the one the live service runs |
| Accepts | The main branch, holding the tagged commit |
| Produces | The live service, running the tagged version, or the failed deploy, listed |
| Run by | The Release Engineer |
| Contains | none: a Step has no children |
| Done when | The live service runs the tagged version, or the deploy failed and the failure is listed |
| Skills | `shipping-and-launch`. Without it: deploy the tagged commit by the project's deploy procedure, and confirm that the live service runs it |

A deploy that fails is a failure of the Release. The Release Engineer lists it, does not run Steps 3 and 4, and runs Step 5.

### Smoke Proof Walk Run

| Field | Value |
|---|---|
| Purpose | Prove that the main paths work on the live version, not only on the local stack |
| Accepts | The live service, running the tagged version |
| Produces | The live version, with its smoke Proof Walk's result, each failing proof listed |
| Run by | The Release Engineer |
| Contains | none: a Step has no children |
| Done when | The script from the [Pre-launch Checklist](#pre-launch-checklist) has run against the live version, with synthetic data, and each proof is green or listed as failing |
| Skills | none: the Step runs the script and records what happens |

A failing proof is a failure of the Release. The Release Engineer does not run Step 4, and runs Step 5.

### Log Watch

| Field | Value |
|---|---|
| Purpose | Catch the errors that real traffic shows and the smoke Proof Walk does not |
| Accepts | The live version, with its smoke Proof Walk's result, each failing proof listed |
| Produces | The live version, with its smoke Proof Walk's result and its log watch, each failure listed |
| Run by | The Release Engineer |
| Contains | none: a Step has no children |
| Done when | The live service's logs have been watched for the Release Log Watch Window, and each error the new version causes is listed, or none appeared |
| Skills | none: the Step reads the logs |

### Rollback

| Field | Value |
|---|---|
| Purpose | Restore the last live version when the new one fails, and turn the failure into a request |
| Accepts | What the last Step that ran produced, with its failure listed: the failed deploy, the failing proof, or the error in the logs |
| Produces | The last live version restored, and a Bug Report in the Work Request Pool |
| Run by | The Release Engineer, with the owner when the rollback itself fails |
| Contains | none: a Step has no children |
| Done when | The rollback plan has run, its own check shows that the last live version is live again, and a Bug Report is in the Work Request Pool, with the failed deploy, the failing proof or the error as its evidence and Release as its Request Source. A rollback that itself fails goes to the Manager at once, and the Manager takes it to the owner as an escalation. The owner decides what happens next |
| Skills | none: the Step follows the rollback plan |

This Step runs only when Step 2, 3 or 4 listed a failure. When none did, Step 6 follows Step 4.

- **The Release Engineer does not ask first.** The deploy's yes, the owner's or the Manager's on a Deploy Grant, covered the rollback plan, as [Deploy Approval](#deploy-approval) says.
- **The Bug Report reaches the Work Request Pool as any record does.** The Release Engineer opens a pull request that holds only the Bug Report's entry, and the Manager merges it, as [the rule on records](#release) says.
- **The Bug Report has no Size Score yet.** It gets one when [Planning](planning.md#request-classification) classifies it, like any Work Request that has none. The reason: it is written during a rollback, before the fault is understood, and a score given then would be a guess.
- **A rollback is told to the owner at once,** as an escalation, and not left for the closing report. The Release Engineer tells the Manager when it starts the rollback, and the Manager tells the owner.

### Release Reporting

| Field | Value |
|---|---|
| Purpose | Tell the owner how the Release ended, and start every other open Release Batch catching up with the main branch |
| Accepts | The live version, with its smoke Proof Walk's result and its log watch, and no failure listed. After a rollback: the last live version restored, and its Bug Report |
| Produces | The closing report |
| Run by | The Manager |
| Contains | none: a Step has no children |
| Done when | The owner has been sent the closing report, every other open Release Batch has been named in it and told to merge the main branch in, and any friction met in Release is a Friction Report merged into the main branch |
| Skills | none: the report is written from what Release recorded |

The closing report says:

- Whether the version is live or was rolled back, its version tag, and whose yes it went live on: the owner's, or the Manager's on a Deploy Grant.
- What the release notes hold, in brief.
- The smoke Proof Walk's result.
- After a rollback: the Bug Report, and that the main branch is ahead of the live version.
- The decisions the Manager took on the owner's behalf since the last milestone report.
- Every other open Release Batch: each one with a Batch Branch that still exists.

How the other open batches are told, and what they do, is in [the rule on the main branch](#release). The Release Batch ends here, and so does its Manager's work.
