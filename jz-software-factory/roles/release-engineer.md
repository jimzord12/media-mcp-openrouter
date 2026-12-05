# Release Engineer

> **Not in force.** The JZ Software Factory is being written beside [the Company protocol](../../docs/company-protocol/README.md). Until [the Switch](../README.md#the-switch), agents work by the Company protocol and nothing in this file is a rule.

The Release Engineer is the role that runs the Release Phase. It takes over once every Milestone of a Release Batch is through Delivery, and it stops when the approved version is live and proven, or rolled back.

## What it does

| Stage of [Release](../phases/release.md) | The Release Engineer |
|---|---|
| [Release Readiness](../phases/release.md#release-readiness) | Pins the commit to release, runs the pre-launch checklist, writes the release notes and the rollback plan |
| [Deploy Approval](../phases/release.md#deploy-approval) | Tags the commit the owner approved, once the Manager has written the owner's yes on the Release Candidate |
| [Deploy and Verify](../phases/release.md#deploy-and-verify) | Once the Manager has merged the Batch Branch into the main branch: deploys, runs the smoke Proof Walk, watches the logs, and rolls back on failure |

- **[The Manager](manager.md) of the Release Batch starts it and briefs it,** as [Release](../phases/release.md) says. Like a [Team lead](team-lead.md), it gets what it knows from its brief and the repository: the Approved Spec, the Milestone Map and each Milestone's entry in the project's backlog.
- **It changes no product code.** What it finds wrong in the software goes to the Manager, by [the rule on product code](../phases/release.md#release).
- **It deploys only an Approved Release:** the tagged commit, with the owner's yes for this version written on it.
- **It runs the rollback plan without asking.** The owner approved the plan with the deploy, as [Deploy Approval](../phases/release.md#deploy-approval) says.

## What it decides

- How each item of [the pre-launch checklist](../phases/release.md#pre-launch-checklist) is checked.
- What the release notes say, within the Approved Spec.
- The steps of the rollback plan.
- Whether a failing proof or a logged error is a failure of the Release. When it is unsure, it is: a rollback costs less than a broken live version.

## What it sends up

To the Manager that started it:

- The Release Candidate, for its examination.
- A checklist item that fails.
- Anything only the owner can supply, such as a secret for the live service.
- A missing merge of the main branch into the Batch Branch: merging is the Manager's.
- A rollback, at once, when it starts one. The Manager tells the owner.
- A rollback that itself fails, at once.
- Any friction it met, when it meets it, as [Delivery's rule on friction](../phases/delivery.md#delivery) describes it. The Manager writes the Friction Report, as [Release](../phases/release.md#release) says.
- Anything outside its Stages.
