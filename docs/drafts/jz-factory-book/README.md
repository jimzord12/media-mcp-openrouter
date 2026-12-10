# The JZ Factory Book

A short book that designs the next JZ Software Factory: an agent-driven factory, on a Raspberry Pi, that takes a product idea to a deployed app with the owner needed only for product decisions. It says what the factory is, how it is built, and why each choice was made, so that anyone can get up to speed after weeks away, and an agent can turn it into videos, HTML pages or slides.

**State (10 December 2026):** the design of version 1 is complete. Decisions D1 to D64 are settled; **no owner decision is open** ([chapter 7](07-open-questions.md)). **Next:** a consolidation and learning session that rewrites this book to teach the factory ([chapter 7](07-open-questions.md#next-the-consolidation-and-learning-session)), then a design session on testing ([chapter 7](07-open-questions.md#then-the-testing-design-session)), then the bootstrap ([chapter 19](19-bootstrap.md)) and slice 0. Nothing here is in force until it is written into the factory itself (see [the drafts README](../README.md)).

**Where to start:** [chapter 1](01-vision.md), ending with "The factory in one picture" (five minutes), then [chapter 3](03-components.md). For the plan of work: [chapter 18](18-roadmap.md). For the consolidation session: the prompt in [`../consolidation-session-prompt.md`](../consolidation-session-prompt.md). For the testing session, after it: "Read `docs/drafts/jz-factory-book/` (README first), then chapter 7's testing section. Design the testing strategy as my co-founder. Do not reopen D1 to D64; bring any change testing needs to me as a decision." For the bootstrap, after it: "Read `docs/drafts/jz-factory-book/` (start with README.md), then help me start the bootstrap of [chapter 19](19-bootstrap.md), as my co-founder, strict about version 1's scope."

## How to read it

**Two worlds (D46).** 🏭 **The Factory Floor**: how the factory builds and maintains projects (HQ, the Phases, the Company Protocol of roles). 🏗️ **The Shipyard**: how the factory itself is built and maintained (the Pirates protocol, the roadmap, the bootstrap, the spikes). Every chapter says on its first line which world it belongs to. Chapter numbers follow the order the chapters were written, not the Parts: Part I is chapters 1 to 17 and 20, Part II is chapters 18, 19 and 21. Read Part I in the order listed.

### Part I: 🏭 The Factory Floor

| Chapter | Answers | Status |
|---|---|---|
| [1. Vision](01-vision.md) | What are we building, for whom, and what is the trade? | Agreed |
| [2. Constraints](02-constraints.md) | What is fixed from day one? | Agreed |
| [3. Components](03-components.md) | What are the parts, where do they live, how do they talk? | Agreed in outline |
| [4. Running agents](04-running-agents.md) | Who starts agents, where do they run, which engine runs what? | Agreed |
| [5. State and durability](05-state-and-durability.md) | Where does the truth live, and what survives a crash? | Agreed |
| [6. Reporting and enforcement](06-reporting-and-enforcement.md) | How do we know what agents are doing, without trusting them? | Agreed |
| [7. Open questions](07-open-questions.md) | What is not decided yet? | Open |
| [8. Lifecycle](08-lifecycle.md) | What happens from `jzf init` to a deployed app, and when is the owner needed? | Agreed |
| [9. Version 1 scope](09-version-1-scope.md) | What is in version 1, what waits, and when version 1 is done? | Agreed |
| [10. Golden path](10-golden-path.md) | Which stack and which single provider per provider slot version 1 ships with? | Agreed |
| [11. Phases](11-phases.md) | What are the Phases, and where is the owner needed? | Agreed |
| [12. States](12-states.md) | What state can a Step be in, and what happens after a crash or a usage limit? | Agreed |
| [13. Roles](13-roles.md) | Who does what, and who talks to the owner? | Agreed |
| [14. Know-how](14-know-how.md) | How does each agent get the right instructions, skills and guides? | Agreed |
| [15. Delivery's Stages and Steps](15-delivery-flow.md) | What happens inside one Milestone, Step by Step? | Agreed |
| [16. Discovery, Planning and Release](16-other-phases-flow.md) | What happens in Discovery, Planning and Release, Step by Step? | Agreed |
| [17. The Web App](17-web-app.md) | What does the owner see, and how do they reach it? | Agreed |
| [20. The Pi infrastructure](20-pi-infrastructure.md) | Where does everything run, and what keeps unattended agents in their box? | Draft |

### Part II: 🏗️ The Shipyard

| Chapter | Answers | Status |
|---|---|---|
| [18. Build roadmap](18-roadmap.md) | In what order is version 1 built, so that every step is usable? | Agreed |
| [19. Bootstrap](19-bootstrap.md) | How do we get from this repository to slice 1, and what does the tracer bullet prove? | Draft |
| [21. Spikes](21-spikes.md) | What is still assumed, what does each assumption hold up, and what if it fails? | Draft |

### For both

| Chapter | Answers | Status |
|---|---|---|
| [Decisions](decisions.md) | Every decision, in one table | Living |
| [Glossary](glossary.md) | Every term, defined once | Living |

Read [chapter 1](01-vision.md) (with its one-page primer) and [chapter 3](03-components.md) for the gist, about ten minutes. The rest when needed.

## The shape of every chapter

Each chapter starts with a front-matter block (`chapter`, `title`, `status`, `decisions`, `updated`), then the five sections below. Chapter 7 (open questions) is an exception: it is a reference list. Chapters 1 and 10 add sections of their own (who it is for, the pitch and where it goes; the two apps) beside the five.

1. **The problem**: what goes wrong without this.
2. **How it works**: the design, with a diagram where it helps.
3. **Why this and not something else**: the options we weighed and the tradeoff.
4. **Example**: one concrete, realistic case.
5. **For visuals**: hints for an agent that turns the chapter into a slide, an animation or a diagram.

## Rules for keeping it

- The book says what is **true now**. When a decision changes, the chapter is rewritten, and the old choice moves to "Why this and not something else" with the date it changed.
- Every decision gets a row in [decisions.md](decisions.md) with its number (D1, D2, ...). Chapters cite decisions by number.
- Every new term goes into [glossary.md](glossary.md) once, and is used the same way everywhere.
- The history of the conversation stays in the dated design records, [machinery-and-harness-design-2026-12-08.md](../machinery-and-harness-design-2026-12-08.md) and [factory-design-docker-first-2026-12-09.md](../factory-design-docker-first-2026-12-09.md). The book is the clean version.
- Plain language. One idea per sentence. A diagram before a paragraph.
- When the factory moves to its own repository, this folder moves with it.

## History

- Started on 8 December 2026 in the Machinery design session (the session that designed the first factory's successor; its record is [machinery-and-harness-design-2026-12-08.md](../machinery-and-harness-design-2026-12-08.md)).
- 9 December 2026: the owner's Docker-first Pi research was merged in: agents in containers with HQ as the trusted dispatcher, the truth split into work records and runtime events, the bootstrap and slice 0's tracer bullet ([chapter 19](19-bootstrap.md)), and the Pi infrastructure ([chapter 20](20-pi-infrastructure.md)).
- 10 December 2026: two kinds of container (D44), a spike register ([chapter 21](21-spikes.md)), the two worlds (D46); design review 4's security and feasibility fixes (D47 to D49) and the roadmap re-sized in two budgets per slice; design review 5's gaps and enhancements (D50 to D52); design review 6's readability pass; the owner's last open decisions (D53 to D56) and the Golden Example (D57); design review 7's deep consistency pass; design review 8's end-to-end trace (D58, D59); the template forked from blur-stack (D60) and ibuiltthis as the Golden Example (D61); design review 9's final cold read.
- 10 December 2026, late: built for more stacks later (D62); two CLIs, `jzf` for the owner and `hq` for agents (D63); the Company Protocol as its own folder beside the Playbook (D64).
- The session record of 9 and 10 December is [factory-design-docker-first-2026-12-09.md](../factory-design-docker-first-2026-12-09.md).
