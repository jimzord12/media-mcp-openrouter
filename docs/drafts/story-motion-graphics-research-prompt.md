# Research prompt: motion-graphics explainers for the Story

A prompt for a web-research session, written on 10 December 2026 for the Story (the JZ Factory book, chapter 17; open in chapter 7). Not run yet. The owner also has a private list of sources to give the research session directly.

```
Research task: how to make an AI coding agent (Claude Code) generate short, consistent
motion-graphics explainer videos of a software system's architecture and progress.

Context: I'm a solo TypeScript developer building an agent-driven software factory.
I want 1–2 minute videos, in small chunks, that explain how my system works and how it
got to its current state, top-down, with deeper videos on request. They must look and
move consistently from video to video, so I want a small reusable "kit" (components,
colours, transitions, diagram primitives) that the agent fills with content, not a new
design each time. Watched mostly on a phone.

The content I aim for: live-feeling architecture diagrams; flows and pipelines with
things moving through them (a request, an event, a commit); boxes and containers
appearing, connecting and lighting up; state changes; code snippets that type in,
highlight and diff; timelines of progress. Not talking heads, not stock footage.

You MUST carefully inspect these repositories (and are not limited to them): for each,
say what it is, how it works, how an LLM drives it, its licence, and what to reuse:
- https://github.com/Barty-Bart/motion-graphics
- https://github.com/nexu-io/openmotion
- https://github.com/lemomo-ai/lemo-opuscar
- https://github.com/yihui-dev/awesome-opus5-5-videos
- https://github.com/3b1b/manim
- https://github.com/Vincentwei1021/video-shotcraft
- https://github.com/harry0703/MoneyPrinterTurbo (perhaps less relevant; mine it for pipeline ideas)

Also find and compare:
1. Code-first video frameworks an LLM can drive: Remotion, Motion Canvas, Revideo, Manim,
   and anything newer. For each: language, licence and cost, rendering (local, cloud,
   ARM64/Raspberry Pi), how well LLMs write it, diagram/flowchart and code-snippet support.
2. Public repos, articles, talks or agent skills where people had an LLM generate videos
   with these tools. What worked, what failed, how they kept output consistent.
3. Patterns for consistency: component kits, templates, data-driven scenes (the agent
   writes data, the kit renders), design tokens.
4. Rough cost: tokens per minute of video, render time, and failure modes (layout
   overlaps, timing bugs) plus how others caught them (screenshots, previews).

Output: a short report. A comparison table of the tools. The repositories above, one
section each. The 5–10 most relevant other sources with a link and one line each.
A recommended stack and kit shape for my case, with the trade-offs. Open questions.
Cite sources; mark anything you could not verify.
```
