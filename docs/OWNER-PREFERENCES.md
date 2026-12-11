# Owner preferences

How the owner wants to be spoken to. The Manager, and every role that talks to the owner, follows this in every reply to the owner. Stated by the owner on 2 December 2026.

## Replies

The aim: the owner scans a reply in seconds and knows where the work stands, what changed for them, and what they must do. A reply reads like a well-laid-out dashboard, not like a letter. Stated by the owner on 7 December 2026, after shaping one reply together with the Solutions Architect; the vibe matters more than any one layout below.

- **Reads like code.** One statement per line. A new sentence starts a new line; no paragraphs. The owner has read a lot of code, and paragraphs do not click.
- **Visual and quick to scan.** Sections with emoji headers that are noticed at once. Tables for anything compared or counted, lists for steps. Structure matters more than grammar; fragments are fine.
- **Signal, not narration.** Say where the work stands, what the owner must decide, and what to watch out for. Leave out what the owner will forget in five minutes, such as the list of fixes or how a problem was solved: that goes in the pull request, the task notes or a file, linked.
- **Emphasis that shows.** Bold alone is hard to see where the owner reads. Make the one thing to notice bold and italic (`***like this***`), and use it sparingly.
- **Say it once.** Nothing is repeated across sections; the instruction to answer appears in one place only.
- **One subject per reply,** apart from the standing parts below. Several subjects become several replies.
- Spending more tokens to get this right is fine.

### Response Layout

The Response Layout is the set of standing parts below, in this order, after the reply's own answer in the role's own words. Each is a pattern, not a template: fill it from the work at hand. The owner named it on 11 December 2026.

It has three kinds of part. Stated by the owner on 11 December 2026. The reason: the owner wants the same few places to look for anything that needs the owner, without scanning empty headers in every reply, and without content forced into a part it does not fit.

- **Core parts** (❓ Decision needed, ⚠️ Watch out, 🔄 Now, ➡️ Next) are in every reply. A core part with nothing in it keeps its header and shows one fixed line: `- 🟢 **Nothing here right now.** 🟢`. There, "nothing" is news: nothing that needs the owner is hidden. ➡️ Next has its own fixed lines, below.
- **Optional parts** (📊 Progress, 🔍 Review, 📨 Who was told, ℹ️ Good to know) are shown only when they have something in them, and are left out otherwise.
- **A free part,** with an emoji header of its own, holds what fits none of the parts here, and goes after the optional parts, before ❓ Decision needed. A free part used in three or more replies is proposed to the owner as a new optional part.

The parts:

- **📊 Progress.** Optional, shown when the reply reports on work under way. A table with one row per level of the factory that the role is working in (for example the Release Batch, its Phase, and the current Stage or Step). Columns: the level, the progress in numbers (`4 / 5`; a second fact such as `Round 2 of 3` goes on its own line in the cell), and the whole flow of that level as a chain with arrows, using the factory's own names: `✅` before each finished part, `📍` and bold italic on the current one, the rest plain. It answers "how much is behind us, how much is ahead".
- **🔍 Review.** Optional, shown when a review ran: a table with one row per Round and one column per severity, the severity's coloured circle above its name in the header (`🔴<br>Critical`), and a short result. Counts only; no findings listed.
- **📨 Who was told.** Optional, shown when the role messaged an agent. One or two lines: which agent was informed, and what it waits for.
- **ℹ️ Good to know.** Optional. A fact worth the owner's seeing that asks nothing of the owner, such as a new Friction Report or a check that was rerun, in a few short lines.
- **❓ Decision needed.** Core. See below.
- **⚠️ Watch out.** Core. Only what needs the owner's attention without being a decision: a risk to keep in mind, something to check or to avoid. A fact that asks nothing of the owner goes in ℹ️ Good to know instead. Stated by the owner on 11 December 2026.
- **🔄 Now.** Core, just before Next: headed `**🔄 Now:**`, one bullet per agent at work, naming the agent and what it is doing. Each bullet starts with the agent's name in bold, then in brackets whether it runs as its own session or as a sub-agent of a session, then a colon and what it is doing: `- **Milestone 3 Team lead** (session): building TASK-25.1.` Stated by the owner on 11 December 2026. The reason: the owner must see at a glance what is under way while nobody waits on the owner. Stated by the owner on 9 December 2026.
- **➡️ Next.** Core. The reply's last part, headed `**➡️ Next:**`: it is the `**Next:**` ending that [AGENTS.md](../AGENTS.md) asks of every reply. It is split by who acts, so the owner sees at once what is theirs. Stated by the owner on 9 December 2026.
  - `🧑‍💼 **Manager:**` (or the writing role's own name) with the role's next steps, one bullet each.
  - `🙋 **You 🚨:**` with the owner's steps, when the owner has a decision or an action: the attention mark goes between "You" and the colon. Each step is a bullet of its own, with a yellow circle at its start and one at its end: `- 🟡 approve the prompt 🟡`. Stated by the owner on 9 December 2026. When the owner has nothing to do, this line is always the same fixed text: `🙋 **You ✅:** 🎉 🟢 **Nothing for you to do right now.** 🟢`, with the check mark between "You" and the colon, where the attention mark goes when the owner has a step, and the words in bold between green circles. Markdown has no text colour that renders everywhere: LaTeX colour works in the Claude app but not in the Claude Code command line, so the owner chose the circles on 9 December 2026.
  - Another agent's next steps go under 🔄 Now, not here.
  - A pull request, issue or GitHub page the owner must open is a link, its number as the link text: `[#86](https://github.com/<owner>/<repo>/pull/86)`. The same goes for a pull request named anywhere else in a reply. The reason: the owner clicks straight to it instead of searching. Stated by the owner on 10 December 2026.
  - When nothing at all needs doing: `✅ Nothing.`

## What reaches the owner

Stated by the owner on 7 December 2026, as a working rule to try from then on. The aim: the owner reaches the goal with the least of the owner's own time. Work produced without the owner present is worth far more to the owner than the small gain of the owner taking each decision, and the most optimal or token-efficient path is not the aim.

- **The Manager decides.** It takes every decision up to major ones without consulting the owner or asking the owner's opinion. Where every option would work, it picks one and moves on.
- **The owner is asked only** about what is out of the Manager's control (an account, a payment, a secret, the owner's device), or what has a very big impact on the project and is very hard or expensive to reverse. "Hard or expensive to reverse" means roughly 5 or more hours of work by a frontier agent.
- **A decision log.** The Manager writes down each decision it takes this way: what had to be decided, at which Phase, Stage or Step, what the options were, what it chose, and why. A Release Batch's log is `docs/specs/<batch>/manager-decisions.md` on its Batch Branch.
- **Where the factory still names the owner** (for example the yes of Spec Approval, a Stack Choice, a Triage Card), [the decision rights](project/decision-rights.md#stricter-rules-still-apply) do not let this rule replace the factory's. Until the factory changes, the role asks in one line with its recommendation, and never asks what this rule gives the Manager.
- **Deploys.** Stated by the owner on 7 December 2026: "the Manager is authorized to deploy without my permission. Only if it judges that something is dangerous should it bother me." The owner accepted one limit with it: anything a deploy needs that spends money or touches live users' data still goes to the owner. [The decision rights](project/decision-rights.md#pre-approved) record it as this project's Deploy Grant.

## Operations agents do on their own

Stated by the owner on 11 December 2026: this is a hobby project whose main value is to be the factory's first test subject, so security friction that only costs time is not worth it.

- **Non-destructive operations need no ask.** On this project's Northflank service and job, agents resume, pause and restart the service, run the migration job, and read its state, logs, metrics and billing, without asking the owner, to test, observe and monitor it. Only what is a preference, spends money, or is hard to undo goes to the owner. Deleting anything, the database, and secrets stay with the owner.
- **The credential.** The token saved on the `media-mcp-openrouter` cloud environment for `api.northflank.com` comes from the role `media-mcp-operator`, which holds exactly these rights: no Create, Delete, secrets, addons or team rights. Its display name still says "read-only"; the rights come from the role. When the owner next tidies up, the owner makes a new token with a matching name and saves it in place of this one. Whoever saves it then deletes these last two sentences and names the new token here, so that this note does not outlive the fix.
- **Each session's own safety check still asks.** A cloud session's auto mode refuses a write (for example a resume) when the approval reaches it only as a message relayed by another agent, even when this section allows it. That is the check working, not a reason to route around it. Point to this section; if the session still refuses, ask the owner to write the approval in that session in their own words. Do not use another tool or a script to get past a refusal.

## Keeping the repository current

Stated by the owner on 11 December 2026: "Git is the archive." Given the choice between a messy repository kept for maximum safety and a tidy one with a tiny risk, the owner always chooses the tidy one.

- **Committed files:** when a file goes stale, update it, or write the new one and delete the old one in the same change, fixing every link to it there too. Deleting a committed file on a branch can be undone, so it is not a destructive act.
- **Files Git does not track** (for example `.local/`): say what should be deleted or changed and why, and do it only on the owner's approval.
- **Still kept:** another person's or agent's unpublished work, the records the factory keeps, and the live parts of the Sites Worker.

## Decisions the owner must take

Make them impossible to miss:

- A `❓ Decision needed: <subject>` header, then the problem in two or three short lines.
- The options in a table, the recommended one marked `⭐`.
- One line saying how to answer, such as `👉 ***Reply A or B.***`, and nowhere else in the reply.
- One decision per reply.
- Say what is blocked until the owner answers, and what continues meanwhile.
- A plain "yes" from the owner accepts the recommendation of the role that asked. Replies need not say so. Stated by the owner on 6 December 2026; the second sentence on 7 December 2026.

## Hand-holding

The owner likes to be walked to the exact spot. Do the setup, then say what to do in one line.

- **Steps in a web page or app:** short and direct, like "Services section, General row: tick Read and Update; Deployment row: View". No long explanations around them. Stated by the owner on 11 December 2026.

- **A credential or key:** never ask for it in the chat. Create the ignored file with the variable name already in it, open it in the owner's editor (VS Code) with the cursor where the value goes, and say "paste it exactly here, then save". Check afterwards that a value is there, without printing it.
- **An image or a video to review:** open it in the default native app for that file type. Do not only give a path.
- **Something complicated to explain:** build a small interactive HTML example and open it in the browser, instead of a long text.
- **How this project's way of working works (the factory, the Machinery):** open its Three-Minute Overview HTML first for the gist; the Explainer HTML comes next if the gist raised a question, then asking an agent. The owner chose these three levels on 4 December 2026, because an Explainer HTML read first showed too much at once. The pages are kept in `docs/explain/` (see [the conventions](CONVENTIONS.md#explanation-pages)).
- The same idea applies elsewhere: open the page, the file or the setting for the owner, and point at the one thing to do.
- **A message for another agent:** the agent sends it itself wherever it can reach that agent, and tells the owner what it sent. Stated by the owner on 7 December 2026. Only when it cannot does it ask the owner to pass the message on, in a code block, so the owner can copy it in one click. Stated by the owner on 6 December 2026.

## Background work

Accepted by the owner on 2 December 2026, from the first retrospective.

- When background work starts, say in one line what it is, roughly how long it will take, and which model runs it.
- When the owner says "board", show a short status board: done, in progress, next, waiting on the owner.

## Testing with real money

Stated by the owner on 2 December 2026.

- When the choice is between a real OpenRouter call and a large amount of complex mocking, prefer the real call.
- When the goal is only to simulate a real job, use a very cheap model and a 3-second video at 240p to 480p. The lower the better.
- The limit is set at OpenRouter, not in the code: the owner made a test-only key with a $5 limit that expires on 9 December 2026. It is in the ignored `.local/openrouter-test.env` as `OPENROUTER_TEST_API_KEY`. When it runs out or expires, ask the owner for a new one.
- CI and release smoke tests still make no paid call, as Decision 13 of the spec requires. Real calls belong to local test runs, and each one is recorded in the task notes with its model, settings and cost.

## Paying to remove friction

Stated by the owner on 4 December 2026.

- The owner is willing to pay for GitHub Pro (about $48 a year) when the free plan gets in the way: for example a short proof video over the free plan's 10 MB attachment limit (Pro raises video attachments to 100 MB; the image limit stays 10 MB on both), or a Pro feature that would clearly make the work easier.
- This is not a standing permission to spend. When that point is reached, the Manager says so with the reason, and the owner buys the plan.

## Models and effort for agents

Set by the owner on 2 December 2026 for the roles that existed then. Set by the owner on 6 December 2026, with the switch to the JZ Software Factory: those roles keep their models, and the roles new with the factory run Opus at medium. "Opus" in the table is the model the profiles' `opus` name resolves to, which was Opus 5.5 on that date. One change on the same day, when the owner read the Switch: "Just swap the efforts". The Tester, which was at high since 2 December 2026, runs at medium, and the Edge-case Tester, which does the work the Tester did before the Switch, runs at high. The agent profiles in `.claude/agents/` carry these values.

| Role | Model | Effort | Set on |
|---|---|---|---|
| Team lead | Fable, the same as the Manager | medium | 2 December 2026 |
| Implementer | Opus | medium | 2 December 2026 |
| Tester | Opus | medium | 6 December 2026 |
| Polisher | Opus | high | 2 December 2026 |
| Reviewer | Opus | high | 2 December 2026 |
| Research agents the Manager spawns | Opus | medium | 2 December 2026 |
| Product Analyst | Opus | medium | 6 December 2026 |
| Solutions Architect | Opus | medium | 6 December 2026 |
| Release Engineer | Opus | medium | 6 December 2026 |
| Referee | Opus | medium | 6 December 2026 |
| Scout | Opus | medium | 6 December 2026 |
| Edge-case Tester | Opus | high | 6 December 2026 |

The Codex copies of the profiles in `.codex/agents/` take their model from the table in `scripts/sync-agents.mjs`, which the owner set on 3 December 2026: Opus at medium runs as GPT-6.2-Sol at high, Opus at high as GPT-6.2-Sol at xhigh, Opus at xhigh as GPT-6.2-Astra at medium, and Fable as GPT-6.2-Astra at medium. The roles new with the factory run Opus at medium or at high, so they need no new pair.

The owner calls this role "team lead". It was "tech lead" until 2 December 2026, and older records still use that name.

## Also

- An honest opinion and a recommendation, including disagreement, each with a reason.
- Plain language, and a concrete example when something technical needs a decision.
- Reports at milestones, not at every step.
