# Prompt for a fresh session: build the Delivery Cycle Three-Minute Overview HTML

Draft, written on 4 December 2026 for the owner to hand to a fresh session. Nothing here is a rule. Delete this file in the pull request that delivers the new page.

---

## Your job in one paragraph

Build a new page, `docs/explain/delivery-cycle-overview.html`, so that the owner understands the whole Delivery Cycle in two to three minutes, moving through it with Next and Previous like a slide deck. It is the first page of a new kind, a **Three-Minute Overview HTML**. It does not replace the Delivery Cycle Explainer HTML (`docs/explain/delivery-cycle.html`), which stays as it is: do not edit that page.

The owner reads in three levels:

1. **Three-Minute Overview HTML**: the gist. What goes in, what comes out, who does what, where he is needed.
2. **Explainer HTML**: the focused, interactive view with more detail, for when the gist raised a question about one part.
3. **Asking an agent**: for anything deeper.

The Explainer HTML that exists today is accurate and was reviewed, but as a first read it shows too much at once and takes real effort to follow. The Overview is what he opens first.

## Who it is for and what he said

The reader is the owner of this project. He is a product owner and designer who no longer reads code, reads a great deal of text every day, and forgets details between sessions. He decides how the system is designed, so he needs the shape of it, not its manual.

His words about the Explainer HTML as a first read:

> "there's too much information on screen at once. It's overwhelming, and it takes a lot of effort to follow."

His words about what he wants:

> "A high-level presentation, not technical documentation. Think of a slide deck, or a Fireship 'X in 100 seconds' video. They explain complex things (for example, RSA in about a minute) by showing only what someone who makes decisions needs: what goes in, what comes out, and just enough of the inside to design with."

> "I can sit down and understand the whole flow in 2–3 minutes. Picture pitching it to a CEO who gives you 3 minutes. Today's version would get you thrown out in 10 seconds."

> "I care about how the system works at a high level: the key points, each part's input and output, and a little of what happens inside. If I need more, I'll ask."

> "apply the same rule as for good slides: little text, little data, and animations instead of walls of information."

On keeping both pages:

> "I don't think that this should replace what we have built here ... we start with that, so we get the gist of what's going on. Once we have the gist, and for some reason we want to go deeper, we can see the explainer HTML. And if I want to go even deeper, I can ask you directly."

On interaction:

> "Feels like a movie: I move through it with Next and Previous only. No pile of buttons or tabs."

> "Use HTML's advantage, but sparingly: only where it really helps, I can click an element to get a little extra context."

> "Nested views: allowed if the agent decides one is really needed, but avoid them where possible."

## What the result must be

**One linear sequence of slides.** Each slide makes one point. The whole sequence is the explanation; there are no chapters, tabs, scenario pickers, glossary cards or side panels to choose between.

**A budget you measure, not a feeling.** Treat these as limits and check them with a script before any review:

| Limit | Value |
|---|---|
| Reading time for the whole sequence, one pass | 2 to 3 minutes |
| Slides | about 12 to 16 |
| Words on a slide, title included, before any click | 25 at most; aim for under 15 |
| Ideas per slide | one |
| Things moving at the same time | one |
| Clickable "more" elements on a slide | none on most slides; two at most |
| Words in a "more" note | 35 at most |

If a slide needs more words than the limit, it is two slides, or it holds something the owner did not ask for. Cut before you shrink the type.

**Every part shown as input, inside, output.** For the cycle as a whole and for each Stage the owner must be able to say: what goes in, what comes out, who runs it, and one line about what happens inside. That is the level he asked for. Anything deeper is a "more" note or is left out.

**The picture carries the meaning; the text names it.** Prefer one diagram that stays on screen and changes from slide to slide (a part lights up, something moves from one box to the next, a number counts up) over a new layout on every slide. The reader should feel one continuous picture being built, the way a good animated explainer video does it.

**Animation that helps reading.** An animation plays once when its slide appears and ends in a clear finished state. Nothing loops beside text. Going back to a slide plays it again. The owner complained about exactly this on the Explainer HTML ("some animations you have made them loop forever, which is kinda bad for something that you need to read") and asked for slower motion where something travels. Respect reduced-motion settings: show the finished state at once.

**Controls.** Next and Previous buttons, the left and right arrow keys, and a swipe on a phone. A thin progress mark (for example "5 / 14") so he knows how much is left. The only other permanent controls allowed are the ones you agree with him in the decision step below (language, theme). No other buttons on screen. The last slide carries one quiet link, "Go deeper", to the Delivery Cycle Explainer HTML.

**Click for more, used rarely.** Where one extra fact really helps a design decision, an element can be clicked to show a short note in place, closed by clicking again or by moving on. Mark such elements with one quiet, consistent sign so he never has to hunt. If you find yourself adding a note to most slides, the slides are wrong.

**Nested views.** Avoid them. If one Stage truly cannot be understood in one slide, the acceptable form is two or three extra slides in the same line, not a separate view he has to enter and leave.

## What it must say

The facts come from these files. Read them before you plan anything:

- `docs/drafts/machinery-design-2026-12-04.md`: the design record. It is the source for everything "agreed, not yet in force", and its last sections hold the owner's corrections after he read the Explainer HTML.
- `docs/company-protocol/README.md` and `docs/company-protocol/decision-rights.md`: what is in force today.
- `docs/explain/delivery-cycle.html` as it is on `main`: use it as a checked source of wording, of the running example and of the Greek terms. Do not reuse its layout or its engine.

The story, at the level he wants. This is a starting point for your storyboard, not a script:

1. What this is: the way the agents deliver work, named the Delivery Cycle. One product Milestone Flow, then a Pit Stop, then the next one.
2. What goes in: a Milestone, which is one goal for one Team lead, with up to 8 Tasks. It comes from a spec. The Planning phase that produces the spec and the Milestones is not designed yet; show it as an unlit box before the cycle and say so in three words.
3. Who is involved: Owner, Manager, Team lead, Engineers. A question travels up only as far as it needs to.
4. The Team lead's two jobs: it supervises the Milestone, and it is the Milestone's context bank (it researches once and hands each Engineer only the small slice it needs, so the Engineer keeps its window for the work).
5. The Milestone Flow: eight Stages (Brief, Research, Build, Harden, Review, Prove, Examine, Close), each as input, inside, output. Several Stages can share a slide if the picture stays simple; Build, Review and Prove probably deserve their own.
6. What comes out: a merged pull request, the proof, one page of Milestone Notes, and a Milestone report to the Owner.
7. Friction on the way is written down, not fixed: one Friction Report is one finding in one file, and it reaches the Machinery Friction Inbox when the pull request merges.
8. The Pit Stop: Agent Quick Triage, Owner Decision (five Triage Cards; Fix Now, Schedule, Skip, Decline), Repair. Then the next Milestone.
9. Where the Owner is needed: a report to read at Close, a decision at the Pit Stop, and otherwise only when decision rights send a question up. This is the point he cares about most; give it its own slide near the end.

Use one running example throughout, the one the Explainer HTML uses: the Milestone "Manage the OpenRouter key" with four Tasks.

**Corrections the owner already made. All of them must hold in the new page:**

- A Milestone has "up to 8 Tasks". There is no minimum anywhere.
- The first Pit Stop Stage is "Agent Quick Triage": quick and approximate. Never "Agent Rating".
- The Team lead is shown with both jobs, never only as a context bank.
- Friction Reports: one finding, one file, written during the Milestone, arriving with the merge. Nothing is extracted from a larger report afterwards.
- Repair: a Machinery Improvement Order runs through the same Milestone Flow. How machinery work is reviewed and proven is not designed yet; say so and do not draw it.
- The Delivery Cycle starts from a spec decomposed into Milestones, not from nowhere.

**Things that are open. Do not draw them as decided:**

- How a Task is worked inside Build (test-first, implementation-first, spec-driven) is going to become configurable. Keep the inside of Build to one line.
- The owner has proposed changing the Tester's job and adding a role that runs the Implementer and the Tester together. It is not designed. Do not show it, and do not show today's Tester in detail either.
- A concrete definition of a Task does not exist yet. Do not print "half a day to a day" as a fact.
- When Machinery Idea Drafts reach the owner.
- The system's name is "JZ Software Factory". Ask the owner whether the page should carry it.

**Honesty rules that carry over:**

- The page says once, near the start, that it shows a design agreed on 4 December 2026 that is not yet written into the protocol. Parts in force today may be marked as such, quietly.
- No duration or size has been measured. Do not show timings at all unless one is needed for a point, and then label it a guess.
- A page like this explains rules kept elsewhere and is never the source of one (`docs/CONVENTIONS.md`).

**Naming.** The owner's standing preference: a term must explain itself to someone who was away for weeks, so use the full names from the design record (never just "Inbox" or "Order"). On a slide with a 25-word limit this is a real tension. Solve it by showing fewer terms per slide, not by shortening them.

## What to leave out

Cutting is most of this job. The Explainer HTML has four chapters, five scenarios, side paths, a clickable timeline, a legend, a state badge on every step, six glossary cards and a quiz. None of that belongs in the Overview; it stays where it is, one level down. Leave out rework paths, the three-rounds rule, Catch-up Pit Stops, skip counters, Cost lines and the triage values unless one of them is the single "more" note on a slide. If the owner wants a part, he opens the Explainer HTML or asks.

## How to work

Follow the repository's instructions first (`AGENTS.md`, `CLAUDE.md`, `docs/CONVENTIONS.md`, `docs/OWNER-PREFERENCES.md`). The steps below are in addition to them.

**1. Confirm the problem and the open decisions before building anything.** State the problem back to the owner in a few lines and put the decisions to him. At least these:

| Decision | A starting recommendation |
|---|---|
| The name of the new kind of page | "Three-Minute Overview HTML", proposed to the owner on 4 December 2026; confirm he kept it |
| Languages | Keep English and Greek with a small switch, Greek first, as today; it costs one small control |
| Light and dark | Follow the device setting; no button |
| The quiz | Drop it from the page |
| Does the page carry the name "JZ Software Factory" | Ask |
| Unhappy paths (rework, review findings) | Leave out; one slide at most saying loops exist |

**2. Storyboard before code, and get his go on it.** Write the storyboard as a table and show it to him in chat: for each slide its number, its one point, what is drawn, what moves, the exact words on screen, and any "more" note. This is the cheapest place to find out that the level is wrong. A storyboard he can read in two minutes predicts a page he can read in three. Commit the storyboard to `docs/drafts/` on your branch so he can read it from another device. Do not build until he agrees.

**3. Build it small.** One self-contained HTML file: inline CSS and JavaScript, no network, no libraries. Keep it far smaller than the Explainer HTML's 230 KB; the size of that file was the main reason every change to it took long. A slide deck needs a list of slides, one stage for the drawing and a few dozen lines of navigation. Make it work at phone width (390 px), on a desktop screen with no vertical scrolling inside a slide at 1440×900, in light and dark. The repository is public: no private identifiers, local paths, keys or real user data.

A reusable kit for Explainer HTML pages has been suggested as future machinery work. Do not build one now; just avoid choices that would make it harder.

**4. Check it yourself, with numbers.** Drive the page in a headless browser. Playwright (`playwright-core`) is available in another repository on this machine, as earlier sessions used; if it is not found, ask the owner where. Script these checks:

- words per slide and per "more" note, in each language, against the limits above;
- Next and Previous, arrow keys and swipe reach every slide in both directions, and the progress mark is right;
- no slide scrolls vertically at 1440×900 or sideways at 390 px;
- no console errors;
- every animation ends, and its end state is complete;
- with reduced motion, every slide shows its finished state;
- a search of the file finds none of the retired wordings ("Agent Rating", "5 to 8" and their Greek forms).

Then look at a screenshot of every slide, in both languages and both themes.

**5. Review in a loop until a round finds nothing important.** Each round is a fresh reviewer that has never seen the system or the page (Opus at high effort), driving the page itself in a headless browser. Give it the owner's words quoted above, the limits, the corrections list, the round number and every earlier report with what you did about it. Ask for two things:

- **The three-minute test.** The reviewer goes through once with Next only, opening no "more" notes, timing itself at a normal reading pace, and then, without looking back, writes down: what goes into the cycle, what comes out, who runs each Stage, where the Owner is needed, and what the Pit Stop is for. Wrong or missing answers are findings against the page, not against the reviewer.
- **The usual checks.** Accuracy against the design record and the protocol; anything decided on the page that is listed above as open; clutter (more than one idea on a slide, text that could be cut, an unnecessary control); layout faults on desktop and phone; the quality of the Greek.

Fix what is Blocking or Material and run a new round. Stop at a round with neither.

**6. Deliver.** The page is added as `docs/explain/delivery-cycle-overview.html` through a pull request, following the Company protocol's pull-request flow. In the same pull request, name the new kind of page where the repository names the Explainer HTML (the `explain/` row in `docs/CONVENTIONS.md`, the sentence in `docs/OWNER-PREFERENCES.md`, the pointer in `docs/HANDOFF.md`): what a Three-Minute Overview HTML is, that it is read first, that both pages are updated in the pull request that changes what they show, and that the two must never disagree. Those are agent docs, so they go through the agent docs review. Delete this prompt file and your storyboard draft in the same pull request. Put the review rounds and their verdicts in the pull request description, and say plainly what was not verified (a real phone, the animations watched live). Then ask the owner to go through it once and time himself; his three minutes are the real test.

## What good looks like

He opens the page, presses Next about fourteen times, and at the end can explain to someone else what goes into the Delivery Cycle, what comes out, who does what, and when he is needed. He did not have to choose anything, scroll anything or read a paragraph. Where he was curious, one click gave him one more sentence.
