# Book playbook: notes toward a reusable skill

**What this is.** The rules, preferences and good practices learned while writing the JZ Factory Book's teaching edition.

**Where it is going.** When the book is done, these notes become a reusable skill: a playbook for turning an idea into a book, and the book into the source of truth an implementation is built from.

**Why a book, not just an interview.** For a complex project, even hours of interview do not give a source of truth that agents and people can build from. A book written to fixed rules does.

**How the notes grow.** Each time the owner asks for a fix, the *lesson* behind it is added here, with the date and why. Notes are raw; the skill will be distilled from them.

**A note is a lesson, not a detail** (owner, 11 Dec 2026):

- Good: "Never make the reader guess: say what you picked and why."
- Bad: "Write X on every diagram node." That is one fix, not a lesson.

## 1. The reader

- **Write for a stranger.** The reader may be the owner in 3–6 months, a new person, or an agent with zero context. Each page must make sense to them.
  - Why: the book is the source of truth. If it needs the author to explain it, it is not one.
- **The reader should never guess or reverse-engineer the author's thinking.** Say what you picked and why. (Owner, 11 Dec 2026, on 1.5.)
  - Example: a diagram that shows only one of four Phases says "zoom in on one Phase: Delivery, because…".
- **Reading should feel like being carried.** The reader relaxes; the writer does the work. The reader works only at the quizzes and exercises. (Owner, 11 Dec 2026.)
- **Reading is mostly on a phone or tablet, in dark mode.** Diagrams over prose; a slow pace; one statement per line.
- **Every term is explained where it is first used.** (Since the pilot.)

## 2. Book structure

- **Teaching order:** what and why → the components → how they talk → key flows → failure and recovery → the owner's experience → the two worlds → building it → appendices → the Later list.
- **One page per numbered section** (1.4, 1.4.1…). Each chapter: an intro (what you will be able to do, what it builds on), the sections, a summary ("the page to reread in month four"), a quiz.
- **A reference part** after the chapters: catalogues (components, interfaces) for looking things up; the chapters teach.
- **Open questions are shown, not hidden:** a note box naming the gap number where it matters.
- **Every decision keeps a home chapter**, so nothing from the design is lost.

## 3. The concept pattern (owner, 11 Dec 2026, on 1.4)

- **Real headings for every label,** never bold text ending in a full stop:
  - `### The problem` at the top of the page;
  - per concept: `### What it is`, `### What it is not`, `### Good to know` (and `Confused with` where it helps).
  - Why: same-looking bold labels made the example look like part of the definition; headings show the hierarchy.
- **The on-page contents list shows only numbered sections (H2),** not the repeated labels.
- **The example closes the section,** in its own visually distinct box (🏁 Example). Not at the start: there it is tiring.
- **Overview tables get an Example column.**
- **One running example through the whole book** (here: the app Finish Line). Keep its facts in one place and check every page against it.
  - Learned the hard way: a chapter drifted to an invented version of the app; a fresh reviewer caught it.

## 4. Diagrams

- **Each card explains itself:** title, then a one-line plain description, then "Example: …" (in a distinct colour).
  - Why: a reader cannot tap a picture for a definition. No jargon a newcomer cannot read (file names, branch names, internal codes).
  - Bigger cards are fine: cleaner beats smaller.
- **Say what the diagram picks.** If it shows one of many, the arrows say so ("zoom in on one Stage: Build"), and the text before it says why.
- **One column on a phone** (direction down), one highlighted key node.
- **Sequence diagrams:** at most about 5 participants; the numbered list under it matches the arrows one to one.
- **Read the text before the picture:** a short "How to read the diagram" section when it is not obvious.

- **When every card in a box gets the same arrow, draw one arrow to the box.** The cards then stack into one phone-width column; separate arrows spread them sideways until the text is too small to read.
  - Learned on chapter 2: the cloud and know-how diagrams grew to 770–1,490px wide once their cards explained themselves.
- **Cap a row at two self-explaining cards.** Cards that carry an example line are wide, so three in a row already overflow a phone. Where no box fits, add layout-only (invisible) edges to push the third card to the next row.
  - Learned on chapter 3: the contexts diagram went from 1,355px to about 900px this way; boxes that grouped cards by kind made it worse, so the kind moved into each card's description.

## 5. Giving context for a term

Choose by place:

| Where | How |
|---|---|
| In a diagram | Plain words only |
| In text, term taught earlier | A link to where it is taught |
| In text, term not taught yet | A short explanation in brackets, right there |
| Anywhere, once a glossary exists | Tap-to-explain (works on a phone; hover does not) |

## 6. Layout

- **Use the width on large screens:** tables, diagrams and quizzes wide; running text kept to a readable line length. (Owner, 11 Dec 2026.)
- **Tables:** prefer 3 columns or fewer. Wider tables turn into one card per row on a phone. Step-by-step goes in a numbered list, not a table.
- **Hint boxes:** NOTE (context), TIP (why it is built this way), WARNING (a trap). Each concept: what it is, what it is not, the one it is confused with, one example.

## 7. Process

- **A sample first, then roll out.** Change one page, let the owner see it, then apply it everywhere.
- **Fresh reviewers** (no memory of the writing) check each batch against the source: nothing invented, nothing lost, diagrams match their lists, quizzes correct, terms explained.
- **Quizzes:** mostly multiple choice with clearly wrong distractors, plus one free-text question checked by an AI, with a list of sections to reread.
- **Every reply to the owner ends with the book's link.** (Owner, 11 Dec 2026.)
- **Every owner fix becomes a note here,** with the rule behind it. (Owner, 11 Dec 2026.)

## 7a. Learning from mistakes: the review loop (owner, 11 Dec 2026)

Fixing what a reviewer finds is not enough. Ask **why the author made the mistake**, and write the lesson down.

1. **Every reviewer report has a Friction section**, beside the findings: what felt harder than the rest, too long, too dense, out of order ("this chapter could be two").
2. **The author reflects on each Required finding and each friction note:** why did I write it that way? A guessed reason is fine; say it is a guess.
3. **The lesson goes into these notes** if it is general (a lesson, not a detail).

Like the factory's own friction findings and Friction Triage, applied to writing.

**Applied to batch 1's review (chapters 3, 4, interfaces):**

| Mistake | Why I made it (my best guess) | Lesson |
|---|---|---|
| Chapter 4 used an invented version of the running example (a goal tracker, five Tasks) | I wrote the flows from the design book's general shape and filled the example from memory, without rereading chapter 1's facts | **Keep a one-page fact sheet of the running example, and read it before writing any example** |
| The context-pack example said "contract and tests"; the source says "the Tester's test names, not their code" | I paraphrased a detail instead of quoting it, and the paraphrase changed the meaning | **Examples that state a rule are copied from the source, not retold** |
| Two sequence diagrams had more arrows than their numbered lists | I drew the diagram, then wrote the list separately, and later edits touched only one | **Write a diagram and its list in the same pass, and count both** |
| A machine Step was said to "judge" something only an agent can judge | The source itself was loose; I smoothed it instead of flagging it | **When the source contradicts itself, flag it as a gap; never pick a reading silently** |
| Moving chapter 1 to the new pattern: one diagram showed a State of "running" beside an Outcome of "green", and two pages gave the same Refereeing Round a different result | Each new Example line was written on its own, card by card and page by page | **Examples that sit side by side tell one story: read each card's and each page's examples together, then add each new one to the fact sheet** |
| The rollout review: a fix request about parking came after a batch that has no parking; `skeleton`'s Milestone count differed between pages | The fact sheet listed examples, but not the scope facts that decide them, so each example was checked against nothing | **The fact sheet holds the scope facts too ("what exists when": each batch's content, what is live after each Release), not only examples. Check every example against them** |
| A count (M2's 28 instances) changed to 30 on some pages and not in the summary | I fixed the pages I was editing and did not search for the number | **When a number or a named fact changes, search the whole book for it and fix every place in one pass** |
| Story examples stacked hypothetical events on the story ("killed once", "red, red, red") | The pattern asks for an example in every cell, and I filled cells with whatever illustrated the rule | **An example that did not happen in the story says so ("had it…"); never add events to the story to fill a cell** |
| Headings like "What it is not" wrapped a box that said something else | The pattern was applied by template, not by content | **Use a pattern heading only when the content under it matches; otherwise name the heading after what it says** |
| The Round 3 reviewer had to rebuild what Round 2 asked for, and searched build output by mistake | The fix commit listed changes but not which finding each one closed; nothing said which folders hold the book's source | **A fix pass maps each finding to its fix (in the session record), and every reviewer brief names the folders to search** |

## 8. Working with the owner (a profile, not a preference)

- **The owner says they are not good at putting abstract ideas into words.** Read for the intent, not the letter: work out what they want from the whole message, restate it in a few numbered points, and ask them to confirm before building on it. (Owner, 11 Dec 2026.)
  - Example: "a dot and an example in the same style" meant "the example looks like part of the definition"; the fix was the structure, not the punctuation.
- **They want a co-founder, not an employee:** an honest view, disagreement when warranted, a recommendation rather than a menu.
  - Equal footing, close friends: either side may be blunt, and the bond holds. This goes for every agent the owner talks to, child sessions included, so put it in their briefs. (Owner, 12 Dec 2026.)
  - Split the strengths honestly. The agent brings most of the knowledge and engineering skill. The owner brings most of the vision, about 60–70% of it, and the agent brings the rest. So the agent proposes and challenges on the how, and helps finish the what. (Owner, 12 Dec 2026.)
- **Design together; don't interview.** In a design conversation, the mood is two founders at a table. The agent brings a proposal of its own and asks only what it can't decide itself. A string of questions makes the owner do the design alone. (Owner, 12 Dec 2026.)
- **Credit every source of an idea.** When the agent restates the plan, it includes the recommendations other sessions made, not only the owner's words, and says whose each one is. Leaving them out reads as dropping them. (Owner, 12 Dec 2026.)
- **Don't narrow a broad intent.** When the owner's idea spans several purposes, the agent doesn't make them pick one. It orders the purposes in time ("first this, then that") and keeps all of them. (Owner, 12 Dec 2026.)

## 9. The bigger idea: a book as the source of truth (owner, 11 Dec 2026)

The owner's idea, to weigh after this book (new design; not for this session):

- For a project of a month or more, after the interview and a well-reviewed spec, write **a book** instead of going straight to release batches.
- Two parts, or two books:
  1. **The "what it is" book**, like a short thesis: purpose, components, concepts, how they fit. No more text than needed.
  2. **The "how we build it" book**: a detailed roadmap, deep per component: what can go wrong, edge cases, what to test and why, functional and non-functional requirements.
- Gains: focused agents with free context per component; cheaper models implement and test from deep specs, stronger models review and decide, the strongest oversees; a project that can pause for months and resume; safer unattended runs.
- Cost: more time, steps, ceremony and tokens. A deliberate trade for a higher chance of finishing something that works.
- The consolidation session's view and the open risks are in the session record (11 Dec 2026).

### Agents as readers too (owner, 11 Dec 2026)

- **The teaching book is useful to agents as it is,** because it is easy to route: give the agent a map (every chapter and section title with a one-line description, about 1,000 tokens) and let it open only what it needs. A condensed agent edition is optional.
  - Size today: chapters 1–4 plus the reference pages are about 21,000 words (roughly 28,000 tokens). The finished teaching book may be about three times that. Too big to read whole every time, and no need to.
- **Quizzes for agents, and harder ones:** a comprehension gate before an agent builds a component, on both books (the "what it is" book and the "how we build it" book).
