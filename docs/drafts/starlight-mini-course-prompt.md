# Prompt: a Starlight mini course for the owner

Written by the consolidation session on 10 December 2026, at the owner's request. Give it to a fresh agent, in this repository.

```text
Teach me Astro Starlight in a short mini course: 5 to 10 minutes of my reading, no more.

Who I am: the owner of this project, a developer who reads a lot of code, but I will not write the Starlight code myself. Agents do that. I want the mental model: the theory, the philosophy, the high-level architecture, and how much freedom we have. Not a tutorial, not setup steps.

Why now: we chose Starlight for the teaching edition of the JZ Factory book. Our setup is in docs/drafts/jz-factory-book/teaching/ on the branch drafts/jz-factory-book-consolidation: Markdown source in src/, a prepare script that converts it for Starlight (starlight/scripts/prepare.mjs), our own quiz component (starlight/public/jz-quiz.js), D2 diagrams rendered to SVG at build time, and a static build published as private claude.ai pages. Read those files first, so every example is ours, not a generic one.

Answer these, in this order:
1. What Starlight is, in one picture: Astro (the framework) and Starlight (a documentation theme and integration on top of it). Is it "a framework inside a framework"? What each layer owns.
2. How a page gets from a Markdown file to HTML: content collections, the build, static output. Where our prepare script and our quiz script plug in.
3. The philosophy: what Starlight decides for you (layout, sidebar, navigation, dark mode, accessibility), and why docs sites want that.
4. Freedom and its limits, as a ladder from cheap to costly: configuration; custom CSS; Markdown features (asides); MDX and Astro or React components; overriding Starlight's own components; plugins; leaving Starlight for plain Astro. For each rung: one real example from our book, and what it costs.
5. What we gave up by not choosing mdBook, and what we gained, in a small table.
6. Risks to watch: the version churn (we run Astro 7 and Starlight 0.43, still below 1.0, and one config shape already changed under us), and lock-in.
7. A one-screen summary I can reread later.

How to write it (my preferences are in docs/OWNER-PREFERENCES.md; read it):
- One statement per line, no walls of text. A diagram before a paragraph (Mermaid is fine here).
- Each specialised term explained in parentheses on first use.
- One realistic example per concept, taken from our book.
- End with 5 clickable-style self-check questions, with the answers hidden in <details> blocks.

Deliver it as one Markdown file, docs/drafts/starlight-mini-course.md, committed and pushed on your own branch cut from origin/drafts/jz-factory-book-consolidation; tell me the branch. Also give me the same content as an interactive HTML page I can open on my phone if your tools allow it. Change no other file. Verify facts against Starlight's and Astro's official documentation, not memory, and say where you were unsure.
```
