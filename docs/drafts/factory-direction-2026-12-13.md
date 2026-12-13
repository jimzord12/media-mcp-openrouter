# Factory direction: the core and The JZ Way now, then the roadmap

A design record of the owner's decisions on 13 December 2026, in the session that wrote [the factory as a core plus packages](factory-modularity-vision-2026-12-13.md) (the vision note). Nothing here is a rule. It says what was decided, in what order the work goes, and what the later sessions need to know.

## Decided by the owner

1. **Factory V0 (the Spike factory).** The factory in `jz-software-factory/` was a quick idea given form inside Media MCP, a spike to see how a factory feels. It is now called Factory V0 (the Spike factory). "First factory", the book's current word for it, stays an accepted alias. Version 1 is the book's design; nothing of it is built yet. Where the paragraph that explains V0 goes is proposed below.
2. **The boundary now, the package system later.** The architecture of the vision note moves into version 1's design, before anything of version 1 is built: a small core, and everything else expressed on it. What waits is the machinery around packages.

   | Now, in version 1 | Later |
   |---|---|
   | Sort every rule into core or package | Install, remove, update |
   | Design the core's contract: the Step contract, groups, role slots, events | Settings layering, distribution, trust |
   | The owner's package as one package, loaded from a folder, with a manifest the loader checks | A lockfile beyond D52's pins |
   | HQ reads the flow and the roles as data (the vision note's rename test) | Third-party extensions, the matrix runner |
   | Agent Exams designed on paper as an outside package, to test the core | Building Agent Exams |

3. **The owner's package is called The JZ Way.** It holds everything that is the owner's way of working: the Phases, Stages and Steps, the Playbook, the Company Protocol, the skills, the briefs, the golden path.
4. **Agent Exams is not part of The JZ Way.** It is designed in its own session (branch `drafts/agent-exams`, as "a department of the factory, loosely coupled", with ports and adapters). In this architecture it is an outside package. The vision note's "Comprehension Exam" is the same idea and takes the name Agent Exams when the vision note is next changed.

## The owner's lean, to settle in the core design

**The ability is the extension; the specific thing is content.** The core does not know what a protocol or a Playbook is. An extension adds the ability (for example "roles, and protocols that bind them to role slots", or "named levels such as Phase and Stage"). The Company Protocol and the default Playbook are then content that those extensions read. So there are three layers:

1. **The core's primitives**: Steps, groups, actors, role slots, events, state.
2. **Extensions** that add abilities on top of the primitives.
3. **Content** that the extensions read: a specific protocol, a specific Playbook, skills, briefs, a golden path.

This differs from the vision note, which made Playbook and protocol resource types the core knows. The core design decides which is right. The rule that decides: whatever cannot be built from the primitives is a candidate for a new primitive.

## The order of the work

1. **Design the core's version 1 and sketch The JZ Way on it,** in a design document of its own, not in the book. Test the core against three consumers: The JZ Way, a deliberately different small package (for example a solo Playbook with two Phases), and Agent Exams. All three on paper. Close it with a review loop and the owner's approval. A cap on the effort is set at its start; if the core is not approved within it, version 1 is built as the book has it now.
2. **Bring the result into the book,** with the book's writer, as the owner decides (see the open question below). This includes the V0 paragraph and new decision numbers.
3. **The factory in 10 minutes.** A fresh session, whose agent designed none of this, reads the documents only and writes one page the owner can read in about 10 minutes: what version 1 builds (the core and The JZ Way), what it deliberately does not build yet, the few bets everything rests on, the main risks, what is still open, and one diagram. It is also a check on the documents: if the page surprises the owner, the documents are unclear or the direction is wrong, and that is fixed before the roadmap. Once the owner approves it, it replaces "The factory in one picture" in [the book's chapter 1](jz-factory-book/01-vision.md#the-factory-in-one-picture), so there is one summary, not two. Its one gate is the owner's "yes, this feels right".
4. **The global roadmap,** in a fresh session started from this one, after step 3.

## For the roadmap session

**The roadmap is one straight line** across everything: Media MCP to its end, Factory V0's measurement on it (time, usage and quality), version 1 with the core and The JZ Way, the two apps, then the vision note's later milestones. Milestones and checkpoints, each with a "done when".

**Changing the roadmap is a known event, with its own way of being handled.** New ideas come at every milestone; most go to the Later list, a few change the roadmap. The roadmap needs a named concept for such a change (for example a Roadmap Change Proposal) and short advice for the agents that handle one. Advice, not a rigid process:

- **The agent is adversarial.** The proposer, the owner included, proves the change is worth it. The default answer is "the Later list".
- **The test: does doing it now save time overall?** Compare the cost of doing it now (the delay to the current milestone, the work) with the cost of doing it later (the rework, the parts built that would have to change). Only a change on the path to the vision that is clearly cheaper now than later moves the roadmap.
- **A good example:** this session's change. The core and package architecture is surely the vision, and nothing of version 1 is built, so doing it later means rebuilding HQ.
- **A bad example:** stopping everything to build Agent Exams now. It will be built, but nothing gets more expensive by waiting, so it takes its place further along the roadmap.
- **An accepted change is recorded** like any decision, and the roadmap is updated in the same change, so the roadmap never disagrees with what was decided.

**Proposed, not yet agreed: two views, and "you are here".** The owner's idea, 13 December 2026, after Matt Pocock's Wayfinder skill (a map of decisions, worked one ticket at a time, where a ticket is research, a prototype, a grilling or a task, and the route is planned only as far as it can be seen). The problem: the owner loses the thread between sessions and has to rebuild the whole picture in their head. The proposal for the roadmap session:

- **Two levels, two audiences.** The owner's level is the roadmap, its milestones (each with its input, its output and its "done when"), and the sessions each milestone needs. The agents' level is the tasks inside a session (in this repository, Backlog.md). A session is where the two meet. Not two backlogs that can drift apart: the owner's items are sessions, and each session owns its tasks.
- **Plan only as far as you can see.** Only the next milestone is broken into sessions. Later milestones have only their input, their output and their "done when".
- **One "you are here".** One place the owner opens first, which says the current milestone, the checkpoint reached and the next session to start. Every session updates it when it ends, as the Handoff Note does for agents.
- **Reuse before inventing.** Check whether Wayfinder itself fits before designing our own. It keeps its map on the repository's issue tracker, and this repository uses Backlog.md.

## Open questions

- **How changes reach the book**, which another agent is working on. Proposed: the book has one writer at a time. This session produces its design as its own document, and at the end a short brief that lists each chapter and decision to change. The owner gives the brief to the book's writer, or this session opens a pull request against the book's branch while that branch is idle. The owner decides.
- **Where the V0 paragraph goes.** Proposed: it replaces "The first factory" paragraph in [the book's chapter 1](jz-factory-book/01-vision.md), and the book's glossary entry "First factory" is renamed to Factory V0 (the Spike factory). Not in Factory V0's own README, which is a factory file and changes only through the factory's Repair.
- **This session's two pointer lines in the book** (the chapter 9 Later-list row and chapter 18's slice 2, on branch `claude/laughing-brown-xczick`) are superseded by decision 2. They go into the brief, changed or dropped.
