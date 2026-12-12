# Factory design session: consolidation and learning (10 December 2026)

A Factory design session that rewrites [the JZ Factory book](jz-factory-book/README.md) so it teaches the factory, and makes sure the owner learns it.
Started by the Manager at the owner's request; its brief is [consolidation-session-prompt.md](consolidation-session-prompt.md).
Design and writing only: it adds no new design, and nothing here is in force until written into the factory itself.

Branch: `drafts/jz-factory-book-consolidation`, cut from `main` after #85.

## Read first (done)

- The book: README, chapters 1 to 21, decisions D1 to D64, the glossary.
- The session record [factory-design-docker-first-2026-12-09.md](factory-design-docker-first-2026-12-09.md).
- [The owner preferences](../OWNER-PREFERENCES.md), the newer copy on `batch/v1-shared-service` (the 🔄 Now and ➡️ Next layout).
- `docs/explain/` and its convention in [the conventions](../CONVENTIONS.md#explanation-pages).

## Plan

1. **Pilot chapter:** "The entities", in the full teaching format, plus three sample entity pages of the catalogue, so the owner sees both the teaching chapter and the reference card.
2. The owner reads it slowly and says what works. Nothing else is written until then.
3. Two renderings of the same pilot (mdBook with mdbook-quiz; Astro Starlight with our own quiz components); the owner picks by seeing both.
4. Then the rest, in the pilot's style: the entity and interface catalogues, the key flows, the book in teaching order, the "Building the factory" Part, the appendices, the Later list, one interactive explainer page.
5. Review Rounds with fresh reviewers, one at a time: nothing lost, teaching quality, quizzes correct.
6. Exit: the owner explains the system back in about five minutes.

## Owner decisions

One at a time, in the order needed.

| # | Decision | Status |
|---|---|---|
| C1 | Which chapter is the pilot | **A, "The entities"**, by the owner |
| C2 | How free-text quiz answers are checked by an AI | **A**, by the owner: a "Check with Claude" button on the private page, through the page runtime's `sample` capability on the owner's own plan (no key anywhere); the model answer shows after. Off claude.ai, the page falls back to the model answer and a "copy a check request" button |
| C3 | mdBook or Starlight, after seeing the pilot in both | **Starlight**: the owner liked both, found Starlight more polished, and left the call to the session (ease of work, ecosystem, maturity), provided the sidebar can be hidden. The session chose Starlight: its quiz is ours to shape (instant feedback, the AI check), Astro's ecosystem is the larger, and a hide-sidebars button was added |
| C4 | Who clarifies the concepts (Phase, Stage, Step, Round, Release Batch, Milestone, Task…), found blurry by the owner while reading 2.1 | **B**, by the owner and the session: a child session of this one, with fresh eyes, builds the factory's domain model with domain-driven design (DDD) as a foundation, slowly and in small rounds. This session reviews and challenges every result before anything enters the book, and brings the open points to the owner. A Manager-spawned session (C) was dropped |
| C5 | How the rest of the book gets written | **A**, by the owner: the language first (domain model), then chapter 1 "The concepts" with chapter 2 fixed (the new pilot), then the rest in three batches (how they talk and the flows; failure, the owner's experience, the two worlds; building the factory, appendices, Later), each reviewed by a fresh reviewer before the owner reads it. The owner reads to learn, not to find bugs; notes go into a running list fixed in batches |
| C6 | "Entity" or "component" for the things that exist and run | **Component**, by the owner: chapter 2 becomes "The components", the entity catalogue the component catalogue. "Entity" stays free for DDD's meaning (a thing with a lasting identity) |

## Gaps and contradictions found (no new design; for the testing session or a slice)

Found while reading. None blocks the rewrite; each is carried as written and flagged here.

| # | Where | What | For |
|---|---|---|---|
| G1 | Ch. 6 request table, ch. 8, ch. 16 | `hq secret check` is listed as used by Setup Verify, but Setup Verify is HQ's own machine Step started by `jzf setup verify`, so no agent sends that request there. Only the Pre-launch Check uses it | Slice 2 (command names) |
| G2 | Ch. 5, 6, 8, 12 | The kind and the committer of some records are not stated: `setup.verified`, Brief Approval ("an owner touch and a work record"). Widened by the domain model (B5, B7): who records `step.finished` for machine Steps and owner Steps, given the tick "each finished Step is one commit and push". Work records are committed by agents through `hq`; the Git keeper commits only Records, pins and the Release Report. Who commits these two, and on which branch? | Slice 2 (event format) |
| G3 | Ch. 16 Release Candidate | "HQ runs `hq ci run`": `hq` is the agents' CLI; a machine Step is HQ acting itself. Wording only | Interface catalogue wording |
| G4 | Glossary "Workspace, Tab, Pane"; D4 | Inside containers the layout names Tabs and Panes only; whether each container's Herdr has one Workspace is not said | Slice 3a |
| G5 | Glossary, ch. 12 (domain model B6) | A Step instance's identity lists its attempt number, but the state diagram keeps one instance across attempts. The book will say: identity = Step, work item, Round; attempt = a counter. To confirm | Testing session |
| G6 | Ch. 12 ladder (domain model C2) | What a ladder retry reruns: the Refereeing loop, the whole Build of the Task, or a Step the deciding role names | Testing session, then slice 3 |
| G7 | Glossary, ch. 16 (domain model C3) | Where an owner fix request goes once the next batch has started (reopen the released batch, join the running batch, or a one-Milestone fix batch) | The slice that builds Next Batch; it brings the choice to the owner |
| G8 | Ch. 12, 16 (domain model C5) | A failed Release that runs again: a new Release run, or Rounds of one run. Affects the stuck rule and "one Release Report per batch" | Testing session, then slice 3 |
| G9 | Ch. 17 (domain model C6) | The Run map has no rows for Steps above a Milestone (Discovery, Planning, Release) | The Run map slice |
| G10 | Ch. 5, 6, 12 (domain model Round 2, B1) | What HQ learns at finish (tokens from the transcript, `step.started` held in HQ) cannot be in the Step's own commit, made in the container before HQ acts. Same question for `hq finding`, `hq default`, `hq friction`, `hq blocker` sent mid-Step | Slice 2 (event format) |
| G11 | Ch. 4, 16, 17 (Round 2, C1) | How HQ learns the work tree (planned batches, Milestones and their order, Tasks) without reading the spec's meaning: a structured part of the map, declarations through `hq`, or only at start | Slice 2; the interface catalogue marks it open |
| G12 | Ch. 11 (Round 2, C2) | Where the friction inbox lives: a work record in Git, HQ's database (30-day deletion), or both | Slice 2 |
| G13 | Ch. 6 (Round 2, C3) | How a pane is bound to a role and a Step instance (at agent start, first come, or both) | Slice 2 |
| G14 | Ch. 3 (Round 2, C4) | Where the Team lead's Context bank lives: committed on `m/<id>`, or only in the workspace | Slice 3 |
| G15 | Ch. 16 against the domain model (batch 1 review) | The Readiness Check is a machine Step, yet its checklist holds a judgement ("every accepted feature fits a provider slot"). The book says HQ checks only that each item has an answer. Who judges the content: the Interviewer, the Brief Review, or both? | Testing session |
| G16 | D52 against ch. 14 (rollout review) | D52 and ch. 14's upgrade line say a new Playbook applies from the next Milestone boundary; ch. 14's pins line says "a running batch keeps getting the packs it started with", and the domain model (term 14) says "each batch pins the Playbook version it runs". The book follows D52: the Milestone boundary | Slice that builds `jzf upgrade`; fix ch. 14 and the domain model's wording |
| G17 | The book's own example (rollout review) | The book's old fix request ("A parked project still shows as active") needed parking, which `skeleton` does not have, while the book's fix-request story (4.6) follows `skeleton`'s Release. Ch. 16 itself allows fix requests after any Release. The book now uses the domain model's example (term 38): "Sign-in loops back to the home page on my phone." Not a source contradiction; kept here as the record of the fix | None for the design; wording only |
| G18 | Domain model, term 32 (rollout review) | `factory-domain-model/01-work-and-flow-language.md` #32 still uses "split M2 into M2 and M5: Task 3's loop failed twice", which contradicts the book's story (Task 3's Refereeing Round 2 ends green). The book no longer uses it | The domain model's next round |
| G19 | Ch. 12 (rollout review, Round 3) | Whether an escalation stops the Team lead's work until the Manager answers. Ch. 12:69 says only that the answer is a decision record and an outcome on the escalated Step. The book (1.8) says it is not stated yet | Decide in the factory's Delivery Phase file: does the Team lead wait, or carry on with other Tasks? |

## The pilot (10 December 2026)

- Source: `jz-factory-book/teaching/src/` (Markdown, one quiz TOML in mdbook-quiz's format that both tools read). Build: `teaching/build.sh`.
- Written: chapter "2. The entities" in the full format, and three sample entity cards (Factory HQ, the Git keeper, the mailbox).
- Published as two private pages for the owner to compare: mdBook with mdbook-quiz (https://claude.ai/artifact/UCchWR66oQT9NquR8jYdwN) and Astro Starlight with the book's own quiz component (https://claude.ai/artifact/GHzgtui3MuLxHwJxLcbWd6).
- Differences seen so far: mdBook's search works and its quiz is the Brown book's (one question at a time, retry on wrong answers); Starlight's search is off on the private page (its index files are a type the page host does not serve), and its quiz is ours (all questions visible, an explanation after each, a "copy a check request for Claude" button on the free-text one).
- The owner asked for a Pushover when done. This session has no Pushover keys, and the container's secret-saving form sends keys as a request header, while Pushover takes them in the request body; so the session sent a Claude app notification instead.

## The owner's notes on the pilot (10 December 2026), and what changed

- **Dark mode broke on both front pages:** the page host wraps the front page in a light skeleton. Fixed with a front page of our own that carries its own dark mode.
- **Number every section and subsection:** done. Chapter sections 2.1 to 2.12, subsections 2.4.1 and so on; the entity cards E.1 to E.3 with E.1.1 and so on.
- **One page per section** ("my brain just works that way"): done; chapter 2 is twelve pages, with Previous and Next.
- **Nicer diagrams, as images from an open-source tool:** done with D2 (Terrastruct's diagram language, MPL-2.0), rendered at build time into a light and a dark SVG per diagram, in one shared palette (green trusted, amber untrusted, blue external, purple the owner). Tap to open full screen. Mermaid is gone.
- **Starlight's left sidebar takes space:** a "Hide sidebars" button (bottom left, wide screens only) hides both sidebars and is remembered.
- **mdBook dropped** (C3). Its private page stays until the owner deletes it.

## The tool choice closed (10 December 2026)

- The owner read about Starlight and closed C3 in its favour: Starlight is a documentation layer on top of Astro, like VitePress or Docusaurus; mdBook is a single, more opinionated and more stable tool with less freedom. The owner accepts the small risk of breaking changes in Starlight or Astro: an agent can read the release notes and fix them in minutes, and a move back to mdBook stays possible.
- Sidebar control: the owner's tablet did not show the button, even after it moved into the top bar and the script got a content-hashed name. Suspected cause: the reader's app keeps old copies of pages. Fix tried: the whole book now sits in a folder named after its build (`b<hash>/`), linked from the front page, which shows the build name.

- The diagram research agent (one sub-agent, to find a smoother diagram look than D2) was stopped before it reported; not restarted unless the owner asks.

## Diagram research (10 December 2026)

- One research agent compared seven ways to draw our diagrams, with our trust diagram and map rendered in each, light and dark. Comparison page (private): https://claude.ai/artifact/47pkhd4xje2zgKbENMQMPc
- Its scores for look (1 to 5): our D2 sources laid out by ELK (the Eclipse Layout Kernel, elkjs) and drawn by a small SVG drawer of our own 4.5; D2 with ELK, tuned 3.5; D2 with TALA 3.5; LikeC4 3.5; D2 sketch 3; Mermaid neo 3; Excalidraw 3; beautiful-mermaid 2; Mermaid hand-drawn 1.5.
- Its recommendation: keep the `.d2` sources and the build step; replace only the renderer. About half a day to make the drawer production-ready, plus about a day for every diagram, sequence diagrams included.
- Its finding: the full map is too small on a phone with every tool (text about 7 px); it needs tap-to-zoom (which the book has) or splitting into smaller diagrams.
- The trial files stay out of the repository (about 13 MB of renders); an earlier, interrupted run's files had been swept into a commit by accident and are now untracked.

## The diagram look chosen; the owner's page-chat idea (10 December 2026)

- **Diagrams:** the owner chose our D2 sources laid out by ELK and drawn by our own drawer. One agent is making it production-ready. The 2.2 map now shows the big pieces only; each area page zooms in.
- **The owner's idea, for the Later list (not this session's to design):** the factory's docs (this book and others) hosted on the Pi, readable from any tailnet device, with a chat with Claude on every page. A small Hono service on the Pi, the Vercel AI SDK, the Anthropic API (or OpenRouter); a system prompt with general factory context (the owner's guide: about 10 to 15k tokens) plus focused context on the page being read (chapter, section), as few tokens as quality allows. To place in the restructured book's Later list (Web App and notifications), with what is known.
- **Offered to the owner now:** the same chat inside the private claude.ai book, through the page runtime's `sample` capability (no key, no service), with a book-wide context pack plus the current page, built at build time.

## The page chat (11 December 2026)

- The owner chose A: the chat now, on claude.ai; the Pi-hosted version on the Later list.
- Built: "💬 Ask Claude about this page" at the end of every page, through the `sample` capability on the owner's plan. Each call sends the mentor instructions, a book-wide context built at build time (`context/book.txt`: the primer, the chapter summary, the entity cards and the glossary, about 33 KB, roughly 9k tokens), the page being read (its rendered text and title), and the chat so far. Plain-text answers, under about 150 words, pointing to sections to reread; "New chat" starts over.
- The context grows with the book: as chapters are written, their summaries join `context/book.txt`.

## The concepts, and the domain model (11 December 2026)

- **The owner's note:** 2.1 says "the units of work (Phase, Milestone, Task, Step)". It mixes two trees: the flow (Phase → Stage → Step, with Rounds) and the work (Release Batch → Milestone → Task). They cross in a Step instance. The book never draws this; the glossary defines each term alone.
- **Word:** "entities" are things that exist and run (HQ, a container); "concepts" are the ideas the work is thought in (Phase, Task). DDD gives "entity" a different meaning (a thing with an identity that lasts), so the domain model must handle that clash.
- **C4 = B:** a child session builds the domain model in `docs/drafts/factory-domain-model/`, one round at a time. Round 1: the language of the work and the flow. Later rounds (only when this session asks): bounded contexts and the context map.
- **The owner's stance, to keep:** the factory's design and this book are where the owner chooses to spend time, slowly, to understand it. DDD is used as a foundation without forcing it; the owner learns it as we go, so each DDD idea is explained plainly the first time it is used.
- **How results reach the book:** the child reports to this session; this session reviews and challenges the report, settles wording, puts real design gaps on the gaps list, and brings the owner what is theirs. Then chapter 1 "The concepts" is written from it, and 2.1 is fixed.

## Findings from other sessions (to fold into the book)

| # | From | What | How it goes in |
|---|---|---|---|
| I1 | The Manager, from the Pi setup session (record `docs/drafts/pi-setup-2026-12-11.md` on `drafts/pi-setup`, 11 December 2026) | The owner wants home Wi-Fi as a fallback to wired Ethernet (the Pi 5 has it built in). The home Wi-Fi password then sits on the card. | The owner's own choice, so no decision needed. When chapter 20 is rewritten (the two worlds), "The machine" says "wired Ethernet, home Wi-Fi as fallback", and the list of what to change when a card is lost adds "change the home Wi-Fi password". Same for blueprint 7.1 step 2 |

## Domain model Round 1 reviewed (11 December 2026)

- The child's report: [01-work-and-flow-language.md](factory-domain-model/01-work-and-flow-language.md), 39 concepts, 24 findings. This session's review: [01-review.md](factory-domain-model/01-review.md).
- Most findings are wording, fixed in chapter 1 and the glossary. Real gaps join the list as G5 to G9; G2 is widened.
- One owner decision to come: "entity" becomes "component" for the things that run, freeing "entity" for DDD's meaning.
| I2 | The Manager, from the Pi setup session (record `docs/drafts/pi-setup-2026-12-11.md` on `drafts/pi-setup`) | The owner wants the Pi's CPU, memory and temperature visible. Chapter 9 puts monitoring on Later; chapter 17 has no Pi health | **The owner's decision, 11 December 2026:** "the Web App links to Beszel, hands down". Beszel (with its own web dashboard) shows Pi health; the Web App only links to it. No custom Pi health panel in HQ. Goes into the restructured book: chapter 17 (the Web App's link) and chapter 20 (Beszel no longer an optional trial only) |
| I3 | The same | IPv6 is live on the owner's network (the Pi got a global IPv6 address) | Evidence only: chapter 20 already covers IPv6. No change |

## Chapter 1 "The concepts" written; chapter 2 renamed (11 December 2026)

- **Chapter 1, "The concepts"** (1.1 to 1.11, 5 new diagrams, an 11-question quiz), built from the domain model's Round 1 and this session's review: the factory in one minute; three kinds of words (component, role, concept); the work tree; the flow tree; the Step instance where they cross (which work item each Phase run works on, identity, state against Outcome, the roll-up); attempt, Round, loop and the failure ladder; the records a Step instance leaves; M2 followed through both trees. Open gaps are shown in note boxes with their G number (G2, G5, G6, G8).
- **Chapter 2** is now "The components" (C6): the folder, titles, tables, quiz, cards (C.1 to C.3, "Component card"), the landing page and the page-chat context. Its 2.1 "builds on" now names chapter 1's two trees.
- Published as version 12, build `beca53eae`. The landing page starts at chapter 1.

### Style rules learned (for every chapter)

- **Tables on a phone:** a table of four or more columns becomes one card per row below 640 px (labels from the header, added by `jz-quiz.js`). Still prefer three columns or fewer; a long step-by-step goes in a numbered list, not a table.
- **Diagrams:** keep them one column on a phone (direction down); one key node; a nested zone's own direction is not honoured by the drawer, so a row of items goes in one node's label. `steps`, `layers` and `scenarios` are reserved words in D2: never use them as keys.
- **Open design points** appear in the chapter where they matter, as a note box naming the gap number, never silently papered over.
- **Each concept** gets: what it is, what it is not, the one it is confused with, and one Finish Line example.
- **The concept pattern** (the owner's review of 1.4, 11 December 2026): `### The problem` and every label (What it is, What it is not, Good to know) are H3 headings, never bold text with a full stop; the on-page list shows H2 only. The 🏁 Example box closes each section. Overview tables get an Example column.
- **Diagram cards explain themselves:** title, then a plain description, then "Example: …" (drawn in green). No jargon a newcomer cannot read; a picture cannot be tapped for a definition.
- **Never make the reader guess** (the owner's review of 1.5): when a diagram or an example picks one item out of many, say which, and why, in words ("zoom in on one Phase: Delivery"). Reading should feel like being carried; the reader works only at the quizzes.
- **Context for terms:** taught earlier → a link; not taught yet → a short explanation in brackets; tap-to-explain tooltips come with the glossary appendix.
- **Every owner fix is also written into [the book playbook notes](book-playbook-notes.md)** (the owner, 11 December 2026): the seed of a reusable skill for turning an idea into a book, then the book into an implementation.
- **Every reply to the owner ends with the book's link** (the owner asked, 11 December 2026): https://claude.ai/artifact/GHzgtui3MuLxHwJxLcbWd6

| # | From | What | How it goes in |
|---|---|---|---|
| I4 | The Manager, from the Pi setup session (after commit `38a9967` on `drafts/pi-setup`) | Raspberry Pi Imager 2.0 sets the keyboard layout from the capital city chosen; for Greece that is a Greek-only layout, so the console cannot type Latin letters and stops being the recovery path. Workaround used: set the console layout to `us` over SSH | A runbook fix, no design change: when chapter 20 and blueprint 7.1 step 2 are rewritten, they say keyboard layout `us` (Latin) whatever the time zone, with the reason |
| I5 | The Manager (11 December 2026); the owner names it as the real example | Northflank's API answers a service that was created paused and never rolled out with `data.status` as an empty object, 0 instances and no paused field; its reference marks `status.deployment` optional and shows no paused example. The project's deploy script, tested only against mocks built from the docs, required `status.deployment.status`, so the first live deploy of v1.0.0 stopped at its first read (Bug Report DRAFT-14 on main) | The real example for Provider Notes (chapters 8, 10, 14 when rewritten): a Provider Notes entry holds the provider's *real* answer shapes in each state the factory drives it through (paused, never deployed, running), not only the documented schema; the walking skeleton's deploy is where such notes are earned, the "second sitting" surprise chapter 8 predicts. No design change |

## Domain model Round 2 reviewed (11 December 2026)

- The child's report: [02-contexts.md](factory-domain-model/02-contexts.md): eight bounded contexts and what crosses each border. This session's review: [02-review.md](factory-domain-model/02-review.md).
- It becomes the spine of chapter 3, "How the components talk", and of the interface catalogue. Gaps G10 to G14 added.
- Pilot fixes from it: 2.5.6's example Outcome (`green`, not the state `done`); 2.8 gets its Skills row.

## Batch 1 written (11 December 2026)

- **Chapter 3, "How the components talk"** (3.1 to 3.12, 4 diagrams, an 11-question quiz), from the domain model's Round 2: the three doors into HQ; one request step by step; bounded contexts ("a context is not a component"); what crosses each border; words that change meaning at a border.
- **Chapter 4, "The key flows"** (4.1 to 4.10, 9 sequence diagrams, an 11-question quiz): `jzf init`; the interview up to Brief Approval; one Task through Contract First; a Milestone from start to merge; a Release and an owner fix request; a Pi reboot mid-Milestone; a usage limit, then pause and resume.
- **The interface catalogue** (I.1 to I.4): the owner's `jzf` commands; the agents' `hq` requests; events and records (work records, runtime events, events a role waits for); branches and files. Names are marked as final in slice 2; G2 and G11 shown where they matter.
- The "pilot" label is gone from the site and the landing page.
- Next: a fresh reviewer over batch 1, the fixes, then publish together with the pilot fixes (2.5.6, 2.8).

### Batch 1 review, Round 1 (11 December 2026)

- A fresh reviewer: FINDINGS, 6 Required. All fixed: the Finish Line example (the real app, M2 with three Tasks); the context-pack example (test names, not tests); the issue-filing condition while the factory's repository is public; the two chapter 3 sequence diagrams now match their lists; the Readiness Check wording.
- Most Recommended items fixed too: missing facts in the flows (Round limits, the second sitting, the measurement record, `hq next` and a finished project, the stuck Release, `--change`, a push still pending after a reboot), terms explained on first use, G1, G3 and G14 notes.
- **Candidate gap G15** (for the testing session): the Readiness Check is a machine Step (chapter 16) whose checklist includes "every accepted feature fits a provider slot", a judgement of meaning, while the domain model says HQ never reads Product definition's meaning. The book now says HQ checks only that each item *has* an answer. Who judges the content (the Interviewer before it, the Brief Review after) is to confirm.
- Published as version 13, build `b1356efeb`, with the pilot fixes (2.5.6, 2.8).

### Batch 1 rollout review, Round 2 (11 December 2026)

- Chapters 1 to 4 and the interface catalogue moved to the new page pattern (owner's "go", option A), one chapter at a time.
- A fresh reviewer over all of it: FINDINGS, 8 Required, about 25 Suggested. All fixed. The main ones: the owner fix request now fits the `skeleton` scope ("Sign-in loops back to the home page on my phone."); M2's count of 30 instances in the summary; story examples no longer stacked with an out-of-memory kill or three red Rounds that never happen; Playbook pinning follows D52 (Milestone boundary); `skeleton` has three Milestones (M1 sign-in, M2 repository list, M3 deploy path, per the domain model); the pause is Wednesday to Saturday everywhere; the worktree belongs to the Tab.
- New gaps G16 to G18 (source contradictions). The fact sheet gained a "what exists when" table.

### Batch 1 rollout review, Round 3 (11 December 2026)

- A fresh reviewer checked the Round 2 fixes only: FINDINGS, 1 Required, 3 Suggested. All fixed.
- Required: G17 misstated ch. 16 (fix requests come after any Release, not only `skeleton`'s); reworded as the book's own example mistake.
- Suggested: a worktree is per Tab, not per branch (3.6, I.4); the escalation row in 1.8 now says the source does not settle whether work stops (new gap G19); "Rigor Level" became "Rigor answer", the glossary's term.

## The owner's idea: a book as the source of truth (11 December 2026)

Recorded for later (new design, not for this session); the idea is in [the book playbook notes](book-playbook-notes.md#9-the-bigger-idea-a-book-as-the-source-of-truth-owner-11-dec-2026). This session's view, as given to the owner:

- **Agree:** structure lets each agent work on one component with free context; deep per-component specs let cheaper models build; resuming after months and running unattended both get safer. Two books (what it is; how we build it) is right.
- **Risks to design for:**
  1. **Drift.** A book goes stale once code exists, and reality beats prediction (I5: the Northflank answer no doc showed). The book must be built to change: deep where the risk is understood, shallow where only building will tell, revised after the walking skeleton, and every change to behaviour updates it.
  2. **Depth by risk, not everywhere.** Speculative edge cases for every small part become noise that over-constrains cheap models. The factory's Rigor levels already scale depth.
  3. **The book is the new single point of failure.** Errors in it reach every Task. Batch 1 alone had 6 Required errors a fresh reviewer caught. So review the book hardest: that is where the expensive model pays most.
  4. **Two readers, two styles.** The "what it is" book teaches people (narrative, diagrams). The "how we build it" book feeds agents: dense, addressable items with IDs, acceptance criteria and traces to tests, checkable by a program.
  5. **A threshold.** A spec is enough for small projects; the book is for a month or more of work, several areas, or a project that must survive pauses.
- **An idea from this book:** the quizzes test the reader's understanding. An agent could take a component's quiz before building it: a comprehension gate, cheap, and it catches a misread spec before code exists.
- Where it may fit in the factory: between the Approved Spec and the Milestone Map, for large projects. Goes to the Later list; not designed here.

## The Later list (collected so far, 12 December 2026)

Ideas for after version 1, gathered here so the book's Later chapter (batch 3) has one source. None is designed in this session.

| Idea | From | What is known |
|---|---|---|
| Docs hosted on the Pi, with a chat on every page | Owner, 10 Dec | See "The owner's page-chat idea" above. The claude.ai book already has the chat through `sample`. |
| A book as the source of truth for large projects | Owner, 11 Dec | See the section above. It may fit between the Approved Spec and the Milestone Map. |
| Agent exams | Owner, 11–12 Dec | Designed in its own session, on branch `drafts/agent-exams`. Round 1 (the book-quality evals) may come early. The in-factory gate (`hq exam`) comes after the walking skeleton. |
| Agent-friendly documents | Owner, 12 Dec | Research ways, tools and frameworks to turn our documents into a form agents read efficiently: fewer tokens, faster lookup. The owner spotted a document-parsing MCP server that claims this. Far future. It ties in with the agent map of the book (playbook notes, section 9) and the "two readers, two styles" point. |
| Typst PDF of the book | This session | Listed in batch 3. |
| Pi health as a Beszel link | I2 | No custom HQ health panel. The Web App links to Beszel. |
