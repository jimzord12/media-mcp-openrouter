# Storyboard: Delivery Cycle Three-Minute Overview HTML

Draft, 4 December 2026, for the owner's go before the page is built. Nothing here is a rule. Deleted in the pull request that delivers `docs/explain/delivery-cycle-overview.html`.

Decisions the owner took on 4 December 2026: the name "Three-Minute Overview HTML"; Greek and English, Greek first, one small switch; light and dark follow the device; no quiz; the page carries "JZ Software Factory" on the first slide; rework loops left out except one slide.

## The one picture

One drawing stays on screen the whole time: **the track**, a loop of 11 boxes. Eight are the Milestone Flow (Brief, Research, Build, Harden, Review, Prove, Examine, Close), three are the Pit Stop (Agent Quick Triage, Owner Decision, Repair). Each box has the colour of the role that runs it, the same colours as the roles on slide 4. Each slide lights the part it talks about; the rest stays dim. Below the track, a small scene shows the slide's one point.

On a phone the track becomes two short rows (Milestone Flow above, Pit Stop below).

## Slides

Words are the English text on screen before any click, title included. The Greek says the same, with the same English terms the Explainer HTML keeps (Milestone, Team lead, Pit Stop and so on). ⓘ marks a "more" note: click the element, one short note opens in place.

| # | One point | Drawn | Moves | Words on screen | ⓘ More note |
|---|---|---|---|---|---|
| 1 | What this is | The track, faint | The track draws itself once | JZ Software Factory · **The Delivery Cycle in three minutes** · How the agents deliver work. · Agreed 4 December 2026, not yet in the protocol | — |
| 2 | One loop | The track, two halves labelled | One dot travels round once, slowly | **The Delivery Cycle** · Milestone Flow: deliver the work · Pit Stop: fix the machinery · Then the next Milestone | — |
| 3 | What goes in | A dim box "Planning", then a spec page, then the Milestone card with 4 small Task blocks | The Milestone card slides from the spec into the track's first box | **What goes in** · Planning: not designed yet · A Milestone: one goal, up to 8 Tasks, cut from a spec · Manage the OpenRouter key · 4 Tasks | On "Planning": Planning will turn a request into a spec through an interview, then cut it into Milestones and Tasks. Each Milestone links back to its spec. |
| 4 | Who works on it | Four stacked roles, coloured: Owner, Manager, Team lead, Engineers | A question dot climbs from Engineers to Team lead and stops there | **Who works on it** · Owner (you) · Manager · Team lead · Engineers · A question climbs only as high as it must. | On "Manager": The main session you talk to. It plans, examines the proof, merges, and decides for you within decision rights. |
| 5 | The Team lead's two jobs | Team lead with a full context bar; three Engineers with small bars | Three small slices travel from the Team lead to the Engineers, one at a time | **The Team lead's two jobs** · Supervisor: owns the Milestone, start to merge · Context bank: researches once, gives each Engineer only its slice | On "Context bank": Each Engineer starts with a small brief, so its context window stays free for the work. The big picture stays with the Team lead. |
| 6 | The Milestone Flow | The track's eight Milestone Flow boxes, named | A highlight sweeps along the eight boxes once | **Milestone Flow: 8 Stages** · Brief · Research · Build · Harden · Review · Prove · Examine · Close | — |
| 7 | Brief, then Research | Two cards, each: who · in → out · one line inside | The brief travels from the first card to the second | **Brief, then Research** · Brief · Manager · Milestone → brief · goal, decisions, limits · Research · Team lead · brief → plan of Tasks · reads code and spec once | — |
| 8 | Build | The four Task tiles of the example | The tiles fill one after another, each ending with a tick | **Build: one Task at a time** · Each Task: a brief in, one checked commit out · Engineer builds, Team lead checks | On the tiles: How a Task is built (tests first or code first) will become a project setting. Not decided yet. |
| 9 | Harden | One card: who · in → out | A tidy-up sweep crosses the code once | **Harden** · Tester, then Polisher · built Tasks → edge cases tested, code tidied | — |
| 10 | Review (the one loop shown) | Round 1 "Findings" → a fix → Round 2 "Approve" | The three appear in turn | **Review** · A fresh Reviewer each Round · Findings → fix → new Round, until it approves | On "fresh": It never saw the work being made, and its brief holds no opinion of the code. That keeps the review neutral. |
| 11 | Prove, then Examine | Two cards, like slide 7: three ticked criteria, then a pull request | Ticks appear, then the pull request travels to the Manager | **Prove, then Examine** · Prove · Team lead · proof for each acceptance criterion → pull request · Examine · Manager · reruns the proof, as a skeptic | On "proof": A script anyone can run again: the real feature, on the real local stack, once per acceptance criterion. |
| 12 | What comes out | Four things leave the track at Close | They drop out one at a time | **What comes out** · Merged pull request · The proof · Milestone Notes, one page · Milestone report to you | On "Milestone Notes": Only what the code can't say: options rejected and why, traps, what was left out on purpose, how to prove it. |
| 13 | Friction is recorded | Small files drop into a tray labelled Machinery Friction Inbox | Two files drop in when the pull request merges | **Friction is written down, not fixed** · Friction Report: one finding, one file · Arrives in the Machinery Friction Inbox with the merge | On "not fixed": Exception: friction that stops product work gets the smallest unblocking fix at once. |
| 14 | The Pit Stop | The track's three Pit Stop boxes, lit | Reports pass through triage; five rise as cards | **Pit Stop: fix the machinery** · Agent Quick Triage: quick, rough ratings · Owner Decision: you, five Triage Cards · Repair: one Team lead fixes what's due | On "Repair": Each order becomes a Machinery Improvement Order, run through the same Milestone Flow. How machinery work is reviewed and proven is not designed yet. |
| 15 | Owner Decision | One Triage Card with four outcome buttons, drawn, not clickable | The Manager's recommendation lights one outcome | **Owner Decision** · Five Triage Cards, one at a time · Fix Now · Schedule · Skip · Decline · You decide when, not how big | On the card: Fix Now: before the next Milestone. Schedule: in the Pit Stop after it. Skip: it comes back, twice at most. Decline: closed with a reason. |
| 16 | Where you come in | The whole track; three markers on it | The markers appear one at a time | **Where you come in** · Close: read the Milestone report · Pit Stop: decide five Triage Cards · Otherwise: only what decision rights send up · Go deeper → | — |

## What is left out on purpose

Rework paths other than Review's, the three-rounds rule, Catch-up Pit Stops, skip counters beyond the one note, Cost lines, triage values, timings and Task sizes, the inside of Build, the Tester's details, when Machinery Idea Drafts reach the owner. All stay in the Explainer HTML or are still open.

## Budget, as planned

16 slides. About 20 words a slide, 9 "more" notes, one per slide at most. The build script checks every limit in both languages.
