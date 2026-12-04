# Prompt for a fresh session: design the JZ Software Factory from higher up

Draft, written on 4 December 2026 for the owner to hand to a fresh session. Nothing here is a rule. Delete this file once that session's results are recorded.

---

## What this session is

A design conversation with the owner, not a building session. The owner is designing the system of AI agents that builds his software. He has named it the **JZ Software Factory**. This repository (Media MCP) is where it is being grown and tried; he intends to reuse it in other projects later.

On 4 December 2026 he designed one part in detail: the Delivery Cycle (how a Milestone is delivered, and the Pit Stop after it). This session steps back and designs the whole, then returns to the open parts.

You write no protocol and no code in this session unless he says so. The output is decisions, recorded as you go.

## Read first

1. `AGENTS.md`, `CLAUDE.md`, `docs/CONVENTIONS.md`, `docs/OWNER-PREFERENCES.md`: how to work here and how the owner wants to be spoken to. His preferences on reply length and on naming matter in every message.
2. `docs/drafts/machinery-design-2026-12-04.md`: everything agreed so far, what is still open, and the notes he made after reading the Explainer page. This is your main source.
3. `docs/company-protocol/README.md` and `docs/company-protocol/decision-rights.md`: what is in force today.
4. `docs/explain/delivery-cycle.html`: the Delivery Cycle Explainer HTML, if you need to see the agreed design drawn. If `docs/explain/delivery-cycle-overview.html` exists, read that first.

Then tell him in a few lines what you understood is settled and what is open, and ask where he wants to start. Do not re-open what the design record marks as settled.

## The subjects, in a suggested order

The order goes from the outside in, because the outer shape constrains the inner parts. He may reorder.

1. **The whole picture.** The phases of the JZ Software Factory from a vague idea to delivered software, and where the Delivery Cycle sits in it. Include moments that follow the calendar and not the cycle, such as a possible start of the day, which is also where he thinks Machinery Idea Drafts could reach him.
2. **The Planning phase.** His current thinking: an interview and refinement turn a vague request into a spec; the spec is one file in the repository holding both product and technical decisions (later perhaps a folder with a PRD and a spec); it is decomposed into Milestones and Tasks; each Milestone links back to the spec. The Delivery Cycle starts from that decomposition. Design the phase, its input and output, who runs it, and the link.
3. **The Manager role.** He finds its responsibilities too broad today. Narrow them, and define when a new Manager is created.
4. **What a Task is.** "Half a day to a day" is too vague for an agent. Find a definition an agent can check. Settled already: a Milestone has up to 8 Tasks and no minimum.
5. **How a Task is worked, made configurable.** The fixed part of the factory is the Manager and the Team lead (supervisor and context bank of a Milestone). Below that, a project should be able to choose its way: implementation then tests, red-to-green test-driven development (his leaning for the default), or stricter spec-driven development. He wants this done with instructions, not with a harness and config files.
6. **The Tester and a new role.** His proposal, which he asked to have designed and not argued away: the Tester writes tests from the same context as the Implementer without seeing the code; a new agent runs the node that holds both, joins code and tests, runs them, and judges which side a failure belongs to, so the Team lead's context stays clean. This makes four levels of agents at that node. Check what Claude Code and Codex each support before designing on it.
7. **Repair.** How machinery work is reviewed and proven. A change to instructions cannot be judged by a code reviewer or proven by a test.
8. **Agent skills.** Light coupling to Addy Osmani's agent skills, which this repository already installs (`skills-lock.json`): the factory must run without them and work best with them. He wants to use them fully first, then consider others or adapt them.
9. **Writing it into the protocol.** Plan it as its own work once the design holds.

## How he wants to work

- **His yardstick for every addition:** the factory should be as autonomous as possible without losing quality. Each added agent, step or rule is judged by whether its gain in robustness and quality outweighs its cost in tokens and time. Say what each proposal costs.
- **Push back, with a reason,** when you think he is wrong, and give a recommendation each time. Where he has said a proposal is to be designed and not challenged (subject 6), design it well and name its costs plainly; do not argue against it.
- **One subject at a time, short replies,** decisions made easy to spot. Before each subject, restate the problem in your words and let him confirm it. Keep a table of decisions with their status.
- **Names:** a term must explain itself to someone who was away for weeks. Prefer the longer name that carries its context.
- **Record as you go,** in `docs/drafts/`, committed and pushed on a branch, so he can read it from another device. Name the branch in your reply. Update the design record or add a new dated draft; do not keep decisions only in the conversation.
- **When a point is hard to show in words,** remember he asked for less on screen: a small picture or a few lines beat a long explanation.
