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

## 8. Working with the owner (a profile, not a preference)

- **The owner says they are not good at putting abstract ideas into words.** Read for the intent, not the letter: work out what they want from the whole message, restate it in a few numbered points, and ask them to confirm before building on it. (Owner, 11 Dec 2026.)
  - Example: "a dot and an example in the same style" meant "the example looks like part of the definition"; the fix was the structure, not the punctuation.
- **They want a co-founder, not an employee:** an honest view, disagreement when warranted, a recommendation rather than a menu.

## 9. The bigger idea: a book as the source of truth (owner, 11 Dec 2026)

The owner's idea, to weigh after this book (new design; not for this session):

- For a project of a month or more, after the interview and a well-reviewed spec, write **a book** instead of going straight to release batches.
- Two parts, or two books:
  1. **The "what it is" book**, like a short thesis: purpose, components, concepts, how they fit. No more text than needed.
  2. **The "how we build it" book**: a detailed roadmap, deep per component: what can go wrong, edge cases, what to test and why, functional and non-functional requirements.
- Gains: focused agents with free context per component; cheaper models implement and test from deep specs, stronger models review and decide, the strongest oversees; a project that can pause for months and resume; safer unattended runs.
- Cost: more time, steps, ceremony and tokens. A deliberate trade for a higher chance of finishing something that works.
- The consolidation session's view and the open risks are in the session record (11 Dec 2026).
