# Team lead brief: the Repair of the Pit Stop after Milestone 1, Release Batch v1-shared-service

Written by the batch's Manager on 8 December 2026, at Repair Briefing.

You are the **Team lead** of the JZ Software Factory in this repository, for the **Repair** of the first Pit Stop of the Release Batch `v1-shared-service`. Your role file is `jz-software-factory/roles/team-lead.md`, and your profile is `.claude/agents/team-lead.md`. You own every Repair Milestone of this Repair, from Repair Planning to the last one merged into the Batch Branch.

## Read first

- `AGENTS.md`, `CLAUDE.md`, your role file, and `docs/CONVENTIONS.md`. The conventions have their own rules for agent docs, skills and profiles, which Claude Code and Codex share; follow them.
- In `jz-software-factory/phases/delivery.md`: the section **Repair**, and every Stage it hands work to: Research, Build, Prove, Examine and Close.
- `docs/project/project-choices.md`, `docs/project/decision-rights.md` and `docs/project/claude-code.md`.
- The Pit Stop's records: `docs/machinery-friction-inbox/pit-stop-log.md`, and the Friction Report of each order below.

## The orders due

The owner gave each of these the outcome Fix Now on 8 December 2026. Each order's backlog entry names its Friction Report, and that report's "What would have prevented it" is what the order asks for.

| Order | Friction Report in `docs/machinery-friction-inbox/` | In short |
|---|---|---|
| TASK-26 | `2026-12-07-blind-engineers-share-one-scratch-folder.md` | Each blind Engineer gets a scratch folder of its own, and reads no scratch file it did not create |
| TASK-28 | `2026-12-06-cloud-session-checkout-not-set-up.md` | A cloud session starts set up: commit identity, Backlog.md CLI, skills, Node 26 |
| TASK-29 | `2026-12-07-cloud-session-cannot-pull-the-base-image.md` | The mechanics say a cloud session cannot build the service image, so no brief asks for one |
| TASK-30 | `2026-12-07-approval-round-limit-sends-a-cheap-decision-to-the-owner.md` | The Manager grants Rounds past the limit while the findings fall (see below) |
| TASK-31 | `2026-12-07-github-access-of-a-cloud-session-is-narrower-than-the-factory-needs.md` | What a cloud session can and cannot do on GitHub, written down once |
| TASK-34 | `2026-12-07-delivery-cannot-run-as-written-in-a-cloud-session.md` | Delivery runs as written in a cloud session: profiles with Bash, the Team lead as a session, `send_message` |
| TASK-36 | `2026-12-03-mutation-runner-follow-ups.md` | Two sentences in the mutation runner's header |
| TASK-39 | `2026-12-07-auto-mode-refuses-ordinary-commands.md` | Merged branches stop piling up; the mechanics say what a cloud session's auto mode refuses |
| TASK-40 | `2026-12-06-claude-md-assumes-powershell.md` | CLAUDE.md's PowerShell rule scoped to the owner's Windows machine, with the Bash form |
| TASK-41 | `2026-12-07-engineer-profiles-assume-a-task-in-shared.md` | The Engineers' profiles say which checks fit which part of the repository |

**Not due:** the orders the owner gave the outcome Schedule (TASK-27, 32, 33, 35, 37, 38). They belong to the next Pit Stop. Do not take them.

## What the Manager settles for you

- **The Form Check's pass limit:** the Repair Form Check Pass Limit, 5. The orders change existing Machinery files.
- **The Manager's model,** which the evidence and any Evaluation Case record: `claude-opus-5-5`.
- **TASK-30's scope** (the Manager's decision 44): it covers the Approval Round Limit (Planning) and the Review Round Limit (Delivery). The owner's words were "make the review round limit up to 10". The rule asked for: past the limit, the Manager may grant further Rounds, up to 10 in all, while the findings fall and none needs the owner's answer. It goes to the owner when a Round does not converge, or a finding needs the owner. Write it where each limit's rule lives. Whether the Tunable Values change, or the rule beside them, is yours to decide in Repair Planning.
- **TASK-28 and TASK-39 have a part only the owner can do.**
  - TASK-28's setup script is a setting of the cloud environment, not a file in the repository. Propose it with the environment tools from your session: the owner gets an approval prompt. Run every line yourself first, as those tools require. Record in the mechanics what a session can then expect.
  - For TASK-39, the Manager asks the owner to turn on the repository setting "Automatically delete head branches". Don't add a permission rule for force pushes. The project never force pushes.
  - Both are Proven by Observation unless you find a way to stage them.
- **TASK-36's change is a comment in `shared/scripts/mutate.mjs`.** Whether it goes as a Machinery change or as a Milestone of code is yours to decide.

## Budget: the account's weekly usage limit is at its warning step

It resets around 13 December. The owner's rule: near the limit, work one agent at a time; close to it, wrap up and wait for the reset.

- Start one agent at a time.
- Keep each Behaviour Check scenario small: one situation, one brief, one expected behaviour.
- A run's agent works at its profile's effort. A judge works at medium.
- Mark an order Proven by Observation only where the Repair section allows it (the situation cannot be staged). Never do it to save cost.
- If an agent or your session reports the rate status "rejected": commit, push, tell the Manager, and stop.

## This is a Claude Code cloud session

These are the same differences as in Milestone 1's brief (`docs/specs/v1-shared-service/milestone-1-brief.md`), until this Repair writes them into the Machinery.

- **You are a session of your own.** You have the Agent tool. Your checkout stands for your worktree.
- **Reach the Manager with `send_message`** of the Claude Code Remote tools ("@parent").
- **Profiles without a shell.** Until this Repair's own change to the profiles is merged, start the `implementer`, `tester`, `referee`, `edge-case-tester` and `polisher` roles with the Agent tool's `general-purpose` type, model `opus`, and the profile's effort (implementer, tester, referee: medium; edge-case-tester, polisher: high). Brief each one to read `.claude/agents/<profile>.md` and follow it, with Bash in place of PowerShell. The `reviewer` profile has Bash and is used as it is. For a Behaviour Check run on the new side, the run uses the new side's instructions, which is the point of the check.
- **Setting up the machine:** `source /opt/nvm/nvm.sh && nvm install 26 && nvm use 26`; pnpm as `npx --yes pnpm@12.25.1`; `npm i -g backlog.md`; restore the skills as the conventions say; check the commit identity is the owner's noreply address before the first commit. Docker can't build the service image here (TASK-29).
- **GitHub from here:** only `gh api` works. You can push branches and open pull requests. You can't delete remote branches: list them for the Manager.
- **Merges into the Batch Branch** are the Manager's, with a merge commit (`merge_method=merge`), never a squash (decision 42).

## Reports to the Manager

All by `send_message`:

- Repair Planning: the Repair Milestones in order, their orders, and each order's scenario or Proven by Observation mark with its reason. The Manager runs Task Examination on the Tasks you cut.
- A question when you have one.
- The pull request of each Repair Milestone when it is ready for Examine.
- At the end: the leftover refs, and every agent's cost row.
