# Astro Starlight in ten minutes

A mini course for the owner, written on 10 December 2026.

- **Why now:** the consolidation session chose Starlight for the teaching edition of the factory book (decision C3).
- **What it gives you:** a mental model. No code, no setup.
- **Every example** comes from our pilot: chapter "2. The entities" (12 pages) and three entity cards.
- **Checked against** Starlight's and Astro's official docs. Sources are at the end.
- 🤔 marks a line I could not fully verify.

---

## 🧱 1. What Starlight is

```mermaid
flowchart TD
  B["📖 Our book<br/>Markdown pages · D2 diagrams · quiz questions"]
  G["🔧 Our glue<br/>conversion script · quiz script · styling · front page"]
  S["🌟 Starlight<br/>a ready-made documentation site"]
  A["🚀 Astro<br/>the website engine"]
  B --> G --> S --> A
```

- **Astro** is a website framework (a toolkit for building websites).
- Astro calls itself "the web framework for building content-driven websites".
- Its two habits: build every page ahead of time as a plain HTML file, and send no JavaScript (code that runs in your browser) unless a part asks for it.
- **Starlight** calls itself "a full-featured documentation theme built on top of Astro".
- Technically it is an Astro *integration* (a plug-in package that adds features to Astro with a few lines of settings).
- So, a framework inside a framework? ***Not quite: one framework, plus a finished site that plugs into it.***
- Picture a car: Astro is the engine and chassis; Starlight is the body, seats and dashboard.
- The bonnet still opens: everything Astro can do stays available.

| Layer | Responsible for | In our book |
|---|---|---|
| 🚀 Astro | Reads the content files, checks each page's header fields, turns Markdown into HTML, writes the finished files | Turns `03-trust.md` into the page `03-trust.html` |
| 🌟 Starlight | Page layout, sidebar, "On this page" list, Previous/Next, light/dark switch, hint boxes, search, phone menu | Fills the sidebar group "2. The entities" from the chapter's folder |
| 🔧 Ours | Everything specific to the book | The quiz, the diagrams, the hide-sidebars button, the front page |

---

## 🛤️ 2. From a Markdown file to the page on your phone

```mermaid
flowchart TD
  W["1 ✍️ Write: Markdown, D2, quiz.toml"] --> D["2 🎨 Draw: each diagram → light and dark picture"]
  D --> C["3 🔁 Convert: our script prepares the pages for Starlight"]
  C --> B["4 🏗️ Build: Astro + Starlight make the HTML pages"]
  B --> R["5 🔗 Fix links: addresses made relative"]
  R --> F["6 🏠 Front page: our own, with dark mode"]
  F --> P["7 📱 Publish: private claude.ai page, opened on the phone"]
```

Follow one page: **2.3 "Trust: the line that shapes everything"**.

1. **Write.** An agent writes `03-trust.md` in plain Markdown.
   - It links the trust diagram, and has two hint boxes in GitHub's style: "Watch out" and "Why not just give each container a GitHub token?".
   - Nothing in it is Starlight-specific.
2. **Draw.** Our diagram script takes `trust.d2` (the three trust levels, in D2), adds the book's shared palette (green trusted, amber untrusted, blue external), and draws it twice: one light picture, one dark.
3. **Convert.** Our conversion script copies each page into the folder Starlight reads, translating our neutral markers:
   - the top heading becomes the page title;
   - GitHub-style hint boxes become Starlight's hint boxes (it calls them *asides*);
   - the quiz line on page 2.11 becomes an empty quiz box, and `quiz.toml` becomes a small data file;
   - a diagram link becomes the light and the dark picture, in a frame you tap to enlarge;
   - links to other pages are pointed at the finished pages.
4. **Build.** This is the only step where Astro and Starlight work.
   - Astro loads the pages as a *content collection* (a set of files with the same shape) and checks each page's header fields against Starlight's rules.
   - Starlight wraps each page in its layout: header, sidebar, "On this page", Previous/Next.
   - Our settings add our quiz script and stylesheet to every page.
   - The result: plain HTML files, one per section.
5. **Fix links.** A small script makes every address relative, so the site works from any folder. A private claude.ai page does not live at the root of a website.
6. **Front page.** Our own front page replaces Starlight's: the page host wraps the front page in a light frame, which broke dark mode.
7. **Publish and read.** The folder is published as a private claude.ai page.
   - Your phone receives finished HTML; nothing is built on the phone.
   - Then our quiz script fills the quiz box from the data file.
   - The theme switch decides which diagram picture shows.

***Starlight only works in step 4. Everything before and after is ours, and small.***

---

## 🧭 3. The philosophy: decisions made for you

```mermaid
flowchart TD
  R["Reader opens any page"] --> L["Same layout everywhere"]
  L --> N["Sidebar · On this page · Previous/Next"]
  L --> T["Light / Dark / Auto"]
  L --> A["Keyboard and screen-reader basics"]
  L --> S["Search"]
```

| Starlight decides | What it means for our book |
|---|---|
| Page layout | Header on top, sidebar left, "On this page" right. On a phone, the sidebar folds into a menu button |
| Sidebar | Built from folders. We only say "make a group '2. The entities' from that folder"; the 12 pages appear in file order |
| Navigation | Previous/Next at the foot of each page: the "one page per section" reading you asked for |
| Dark mode | A Dark / Light / Auto switch. Our diagrams and quiz follow it |
| Accessibility | A "skip to content" link for keyboard and screen-reader users is built in. 🤔 Starlight calls itself "accessible" but publishes no full list, so I cannot vouch for more |
| Search | Full-text search (Pagefind, a search tool whose index is made at build time). ***Off on our private page:*** the host does not serve its index files |
| Hint boxes | Four kinds: note, tip, caution, danger |

Why documentation sites want these decisions made:

- Readers arrive mid-book, from a link or a search. They need the same way-finding on every page.
- Way-finding, dark mode and accessibility are hard to get right; getting them free keeps agents on the book, not the frame.
- In reference material, sameness beats taste: the reader learns the layout once.
- The trade: you accept Starlight's layout. You move inside it, not around it.
- Starlight's own advice: most of the look can be changed "with CSS and configuration options"; replacing its parts is for when that is not enough.

---

## 🪜 4. Freedom and its limits

```mermaid
flowchart TD
  R1["1 ⚙️ Settings"] --> R2["2 🎨 Our own styling"]
  R2 --> R3["3 📝 Markdown features"]
  R3 --> R4["4 🧩 Our own interactive pieces"]
  R4 --> R5["5 🔩 Replacing parts of the layout"]
  R5 --> R6["6 🔌 Plugins"]
  R6 --> R7["7 🚪 Leaving Starlight for plain Astro"]
```

From cheap (top) to costly (bottom). Agent-work figures are my estimates.

| Rung | Our real example | Agent work | Risk |
|---|---|---|---|
| 1 ⚙️ Settings | The book's title, the two sidebar groups, search switched off, our quiz added to every page | Minutes | Low. But setting shapes still change before 1.0 (see section 6) |
| 2 🎨 Our own styling | The quiz borrows Starlight's colour names, so it turns dark with the page; the hide-sidebars button | An hour | Low with Starlight's public colour and size settings. ***Medium where we touch its internal names:*** the hide-sidebars button does |
| 3 📝 Markdown features | The "Watch out" box on page 2.3 is a *caution* aside | None | Very low. Our source keeps GitHub's syntax; the conversion script translates |
| 4 🧩 Our own interactive pieces | The quiz (11 questions; 10 multiple choice, 1 free text with "copy a check request for Claude"), tap-to-enlarge diagrams, the hide-sidebars button | Hours per piece | Low to medium: we maintain it. But it is plain browser code, not tied to Starlight, so it moves with us |
| 5 🔩 Replacing parts of the layout | None yet. If you wanted the hide-sidebars switch in the header, an agent would replace Starlight's header with our own (a *component override*) | Half a day | Medium to high: we then own that part. Starlight's fixes to it stop reaching us, and its updates can break our copy |
| 6 🔌 Plugins | None yet. Candidates: a broken-link checker for the book's cross-references; an image-zoom plugin that does what our tap-to-enlarge does | Minutes to install | Medium: someone else's code. It must keep pace with Starlight's changes, and a slow plugin can hold back our upgrade |
| 7 🚪 Leaving for plain Astro | Not planned | Days, then ongoing | High: we would rebuild and own layout, sidebar, navigation, dark mode, accessibility and search. Our Markdown, diagrams and quiz carry over |

- **Rule of thumb:** climb only as high as the need.
- We live on rungs 1 to 4 today.
- Before rung 5 or 6, ask: *is this worth owning?*

---

## ⚖️ 5. mdBook or Starlight: what we traded

| Topic | mdBook (dropped) | Starlight (chosen) |
|---|---|---|
| Moving parts | ✅ One small tool, plus the quiz add-on | ❌ About 395 packages installed for the build |
| Search on the private page | ✅ Works | ❌ Off (the host does not serve its index files) |
| Quiz | ✅ Ready-made (Brown University's): one question at a time, retry when wrong | ✅ Ours to shape: all questions visible, an explanation after each, an AI-check button. ❌ Ours to maintain |
| Look | Plain, book-like | ✅ More polished (your verdict on the pilot) |
| Room to grow | Add-ons in its own small world | ✅ Astro's ecosystem, the larger one; any web technology for interactive pieces; plugins (blog, link checker, …) |
| Hide the sidebar | ✅ Built in | Added by us (the hide-sidebars button) |

🤔 "The larger ecosystem" is the consolidation session's judgment; I did not count.

---

## ⚠️ 6. Risks to watch

```mermaid
flowchart TD
  U["Starlight update"] --> Q{"What broke?"}
  Q -- "a setting" --> L["Build stops with a clear error ✅ easy"]
  Q -- "a look" --> S["Build passes, page looks wrong ⚠️ must look"]
```

**Version churn**

- Starlight is before 1.0. Its own docs: "beta software, there will be frequent updates".
- Before 1.0, every middle-number step (0.42 → 0.43) may break things.
- From 0.30 (December 2024) to 0.43 (November 2026): 14 such steps, and 21 changes its change log marks as breaking.
- 🧨 ***It already hit us.*** On 10 December 2026 the pilot build stopped: since 0.39 (May 2026), a sidebar group filled from a folder must be written in a new shape. The agent had written the old one. Starlight's error message showed the fix; it took one line.
- The newest step, 0.43, changed how styles are applied; Starlight advises checking for visual changes after updating.
- Astro itself is past 1.0 (version 7). It aims to break things only in major versions (7 → 8), each with an upgrade guide.

**Our own soft spots**

- The light/dark diagram switch uses Starlight's helper names for "hide in light" and "hide in dark". Its change log calls such names internal.
- The hide-sidebars button reaches into Starlight's internal layout names.
- Both can break ***quietly***: the site still builds, but looks wrong.

**Guards**

- Versions are locked in the project's lock file: nothing updates until an agent chooses to.
- Update one step at a time; read Starlight's change log; rebuild; look at the pages in light and dark, at phone width.

**Lock-in**

| Piece | Tied to Starlight? |
|---|---|
| Book text (Markdown) | ✅ No: plain Markdown with GitHub-style hint boxes |
| Diagrams (D2) | ✅ No |
| Quiz questions (`quiz.toml`) | ✅ No: still in mdBook's quiz format |
| Quiz script | 🟡 Barely: plain browser code that borrows Starlight's colour names |
| Conversion script, settings, styling | ❌ Yes: this is the glue |

- ***Lock-in is low.*** Leaving Starlight means rewriting the glue (about a day of agent work, my estimate), never the book.

---

## 📌 7. One-screen summary

- **What:** Astro is the engine; Starlight is a finished documentation site that plugs into it.
- **Pipeline:** Markdown, D2 and quiz files → our scripts → Astro + Starlight → plain HTML → private page.
- **Starlight's part:** one step of seven. The rest is ours, and small.
- **It decides for us:** layout, sidebar, Previous/Next, dark mode, accessibility basics, search, hint boxes.
- **Our freedom:** settings, styling, Markdown features and our own pieces are cheap. Replacing its parts and plugins cost ownership. Leaving costs days.
- **Versus mdBook:** we gave up simplicity and working search; we gained polish, a quiz we shape, and room to grow.
- **Watch:** Starlight is beta (0.43). Settings change between versions, and our style tweaks lean on internal names. Update one step at a time and look at the pages.
- **Lock-in:** low. The book's text, diagrams and questions are tool-neutral.

---

## ✅ Self-check

**1. Is Starlight a second framework on top of Astro?**

<details><summary>Answer</summary>

No. Astro is the one framework. Starlight is an integration: a finished documentation site that plugs into Astro.

</details>

**2. In the seven steps from Markdown to phone, which step is Starlight's?**

<details><summary>Answer</summary>

Only step 4, the build, which it shares with Astro. Drawing diagrams, converting pages, fixing links, the front page and the quiz in the browser are ours.

</details>

**3. Why is search off on our private page?**

<details><summary>Answer</summary>

Starlight's search (Pagefind) needs index files made at build time, and the claude.ai page host does not serve that kind of file.

</details>

**4. You want the hide-sidebars switch moved into the header. Which rung is that, and what does it cost?**

<details><summary>Answer</summary>

Rung 5, replacing part of Starlight's layout. About half a day of agent work, and from then on we own that header: Starlight's fixes to it stop reaching us, and its updates can break our copy.

</details>

**5. If Starlight changed direction tomorrow, what would we have to rewrite?**

<details><summary>Answer</summary>

Only the glue: the conversion script, the settings and our styling. The Markdown text, the D2 diagrams and the quiz questions are tool-neutral and carry over.

</details>

---

## 📚 Sources

Read on 10 December 2026.

- Starlight, home page: <https://starlight.astro.build/>
- Starlight, Getting Started: <https://starlight.astro.build/getting-started/>
- Starlight, Manual Setup (Starlight as an Astro integration): <https://starlight.astro.build/manual-setup/>
- Starlight, Authoring Content in Markdown (asides): <https://starlight.astro.build/guides/authoring-content/>
- Starlight, Sidebar Navigation: <https://starlight.astro.build/guides/sidebar/>
- Starlight, Site Search: <https://starlight.astro.build/guides/site-search/>
- Starlight, CSS & Styling: <https://starlight.astro.build/guides/css-and-tailwind/>
- Starlight, Customizing Starlight: <https://starlight.astro.build/guides/customization/>
- Starlight, Overriding Components: <https://starlight.astro.build/guides/overriding-components/>
- Starlight, Overrides Reference (skip link, theme switch): <https://starlight.astro.build/reference/overrides/>
- Starlight, Configuration Reference: <https://starlight.astro.build/reference/configuration/>
- Starlight, Plugins and Integrations: <https://starlight.astro.build/resources/plugins/>
- Starlight change log (releases 0.8, 0.39, 0.43; breaking-change count): <https://github.com/withastro/starlight/blob/main/packages/starlight/CHANGELOG.md>
- Astro, Why Astro: <https://docs.astro.build/en/concepts/why-astro/>
- Astro, Islands architecture: <https://docs.astro.build/en/concepts/islands/>
- Astro, Integrations: <https://docs.astro.build/en/guides/integrations/>
- Astro, Content collections: <https://docs.astro.build/en/guides/content-collections/>
- Astro, Markdown: <https://docs.astro.build/en/guides/markdown-content/>
- Astro, On-demand rendering (static by default): <https://docs.astro.build/en/guides/on-demand-rendering/>
- Astro, Upgrade Astro (versioning policy): <https://docs.astro.build/en/upgrade-astro/>
- mdBook: <https://rust-lang.github.io/mdBook/>
- Our pilot: `docs/drafts/jz-factory-book/teaching/` and the session record `docs/drafts/factory-design-consolidation-2026-12-10.md`, both on `drafts/jz-factory-book-consolidation`.
