# Prompt: a Starlight mini course for the owner

Written by the consolidation session on 10 December 2026, at the owner's request. The owner gives it to the Manager, who starts an agent to write the course.

```text
Manager, please start an agent to write me a short mini course on Astro Starlight, and send me the result when it is done. Below is everything that agent needs; pass it on as its brief.

--- Brief for the agent ---

Goal: a mini course on Astro Starlight that the owner reads in 5 to 10 minutes, no more.

Who the owner is: the person who runs this project and takes its product decisions. The owner reads almost no code. About 90% of what the owner reads is documentation written by agents and technical discussions with AI agents. Agents write all the code. So the course gives the owner a mental model, not code: the theory, the philosophy, the high-level architecture, and how much freedom we have. No tutorial, no setup steps, no code listings. Where a technical term is unavoidable, explain it in plain words in parentheses the first time.

Why now: the consolidation session chose Starlight for the teaching edition of the JZ Factory book. The owner wants to understand that choice without reading its code. Our setup is in docs/drafts/jz-factory-book/teaching/ on the branch drafts/jz-factory-book-consolidation: the book's text in plain Markdown files, a script that converts them for Starlight, our own quiz component, diagrams drawn with D2 (a diagram language) and turned into pictures when the site is built, and a finished static site published as private claude.ai pages. Read those files yourself, so every example in the course is about our book, not a generic site. Describe what they do in words; do not quote code.

Answer these, in this order:
1. What Starlight is, in one picture: Astro (the website framework) and Starlight (a ready-made documentation site built on top of it). Is it "a framework inside a framework"? What each layer is responsible for.
2. How a page of our book gets from a Markdown file to a web page the owner opens on the phone, step by step, and where our own pieces (the conversion script, the quiz, the diagrams) fit in.
3. The philosophy: what Starlight decides for you (page layout, sidebar, navigation, dark mode, accessibility, search), and why documentation sites want those decisions made.
4. Freedom and its limits, as a ladder from cheap to costly: settings; our own styling; Markdown features such as hint boxes; our own interactive pieces (like the quiz); replacing parts of Starlight's own layout; plugins; leaving Starlight for plain Astro. For each rung: one real example from our book, and what it costs in agent work and in risk.
5. What we gave up by not choosing mdBook (the other tool tried on the pilot), and what we gained, in a small table.
6. Risks to watch: Starlight is still before its 1.0 version (we run Astro 7 and Starlight 0.43), so its settings can change; one already did during the pilot. And how locked in we are.
7. A one-screen summary the owner can reread months later.

How to write it (read docs/OWNER-PREFERENCES.md first; the newest copy is on the branch batch/v1-shared-service):
- One statement per line. No walls of text. A diagram before a paragraph (Mermaid is fine).
- Plain language. One realistic example per idea, taken from our book.
- End with 5 self-check questions, with their answers hidden in <details> blocks.

Deliver:
- One Markdown file, docs/drafts/starlight-mini-course.md, committed and pushed on your own branch cut from origin/drafts/jz-factory-book-consolidation. Change no other file.
- The same course as an interactive HTML page the owner can open on the phone, if your tools allow it.
- Verify every fact against Starlight's and Astro's official documentation, not memory, and say where you were unsure.
- Report back to the Manager with the branch name and the page link.
```
