# Project Choices

What this project chooses within the JZ Software Factory.

## Tunable values

| Name | Value | Meaning |
|---|---|---|
| Skill Pack | Addy Osmani's agent skills, installed from `skills-lock.json` at the repository root, restored as [the conventions](../CONVENTIONS.md#skills) say | Which Skill Pack this project installs, and from where |
| Default Task Way | Contract First | The Task Way a Team lead starts from for each Task. The Delivery Phase says when another may be picked. One of the Task Ways in the factory glossary |
| Rigor Level | balanced | How much robustness the work must buy. "What the Rigor Level means here" says what it covers |
| Project Backlog | Backlog.md, with its entries in `backlog/`, read and changed through the `backlog` CLI. Its kinds of entry are told apart by labels, as [the conventions](../CONVENTIONS.md#kinds-of-entry-in-the-backlog) say | Where the project's backlog lives: the entries of the Milestones and the Tasks, the Work Request Pool, the Idea Drafts and the Machinery Improvement Orders |
| Machinery Friction Inbox | [`docs/machinery-friction-inbox/`](../machinery-friction-inbox/README.md) | Where the Friction Reports and the Pit Stop log are kept |
| Evaluation Cases Folder | [`docs/evaluation-cases/`](../evaluation-cases/README.md) | Where the project's Evaluation Case files are kept |
| Deploy Grant | [The decision rights](decision-rights.md#pre-approved), "Pre-approved", the bullet on the deploy's yes | Whether the owner lets the Manager give the deploy's yes itself, and where that grant and its limits are recorded |
| Specs Approved Outside Planning | [`docs/V1-SPEC.md`](../V1-SPEC.md), the V1 specification the owner approved | The specs that Planning treats as owner-approved beside the Approved Specs the owner approved: a Work Request that carries one out reopens nothing it decides, as [Request Classification](../../jz-software-factory/phases/planning.md#request-classification) says |

## What the Rigor Level means here

- **Balanced.** Neither speed at any cost nor maximum safety.
- **This project:** a hobby service for the owner and two or three people the owner knows. A user who hits a bug will say so.
- **Always in scope, at full depth:** anything that can spend a user's money, expose one user's data or credentials to another, leak a secret, or lose saved work. The service is reachable from the internet and holds OpenRouter keys, so these do not shrink with the audience.
- **In scope, kept shallow:** the ordinary edges of each feature. Empty, oversized and malformed input, an unknown or foreign ID, a repeated request, and a dependency that fails.
- **Out of scope unless a Task says otherwise:** load and scale, rare timing races outside the paid-submission path, exotic clients, and hardening against a determined attacker beyond the points above.

When an edge is left uncovered on purpose, say so in the report instead of spending time on it.

## Why these choices

- **Skill Pack:** the owner uses this pack fully first, before considering other packs or adapting its skills.
- **Default Task Way:** the owner chose Contract First as the default, a safe fall-back when the Team lead is not sure. A looser Task Way is picked only when the Way Signals allow it.
- **Rigor Level:** a hobby service for the owner and two or three people the owner knows, but reachable from the internet and holding its users' OpenRouter keys.
- **Project Backlog:** the tool the agents already use.
- **Machinery Friction Inbox:** under `docs/`, named after what it holds.
- **Evaluation Cases Folder:** under `docs/`, named after what it holds.
- **Deploy Grant:** the owner wants to be asked about a deploy only when it is dangerous, or when it spends money or touches live users' data. The decision rights record the grant beside the other things the owner has pre-approved.
- **Specs Approved Outside Planning:** the owner approved the V1 specification outside Planning, so it is not an Approved Spec, but its decisions are the owner's all the same. The decision rights already treat a change to it like a change to an Approved Spec.
