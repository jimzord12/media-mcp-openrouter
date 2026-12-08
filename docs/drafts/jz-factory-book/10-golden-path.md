---
chapter: 10
title: Golden path
status: agreed except D10
decisions: [D8, D9, D10, D11]
updated: 2026-12-08
---

# 10. Golden path

## The problem

"Predefined options" is the factory's main lever: agents are most reliable on a stack they know well and the factory has seen before. But every slot the golden path supports must be built, documented in Provider Notes, and tested. A slot no version 1 app uses is waste.

## How it works

**The apps come first (D8).** Version 1's two apps are chosen, then the golden path supports exactly the slots they need. A slot neither app needs waits until after version 1.

**Two Release targets.** Version 1 supports exactly two, each proven by one app (owner, 8 December 2026: not every project is an online service; someone may want a personal local app):

| Target | Means | Runs where | Proven by |
|---|---|---|---|
| Hosted | Deployed for anyone to use | Netlify + Neon | CVgen Studio |
| Local | A personal app: clone the repo, have Docker, run it | The user's own machine; Docker for services such as Postgres | Video Brief Planner |

A local app is single-user, so it needs no sign-in and no hosting account, and can use the user's own AI subscription for the user's own use.

**The locked stack.** Version 1's golden path is exactly what the two apps need. A slot neither app needs waits until after version 1.

| Slot | Choice | Why | Used by | Needs an account |
|---|---|---|---|---|
| Language, runtime, packages | TypeScript (strict), Node LTS, pnpm | The JS/TS constraint; pnpm is fast and strict about dependencies | Both | No |
| Framework | Next.js (App Router) | The framework agents know best; UI and API in one deploy | Both | No |
| UI | Tailwind CSS + shadcn/ui | Copy-in components agents use fluently | Both | No |
| Validation | Zod | One schema for forms, API and environment | Both | No |
| Database | PostgreSQL: on Neon when hosted, in Docker when local | The same database and the same Drizzle code on both targets. To check: Netlify DB (Neon behind Netlify) would remove one account | Both | Hosted: yes (unless Netlify DB). Local: no |
| ORM | Drizzle | Typed SQL, plain migrations | Both | No |
| Auth | Better Auth, hosted target only | Lives in the app's own database, no extra vendor. Method: D10 | CVgen Studio | Depends on D10 |
| Hosting | Netlify (hosted target); Docker Compose (local target) | Netlify's free plan allows commercial use; Compose is the standard way to run local services | One each | Netlify: yes |
| LLM | The Vercel AI SDK as the one interface; the provider is a setting | Swapping the provider changes no app code. Providers: Anthropic API (Haiku for tests), OpenRouter (paid or free models), and on the local target the user's own Claude Code or Codex (D11) | Video Brief Planner | API providers: yes. Own subscription: no |
| PDF rendering | Typst, compiled on the server | The CV library is Typst | CVgen Studio | No |
| Tests | Vitest + Playwright | Unit and end-to-end | Both | No |
| Lint and format | oxlint + Prettier | Owner's choice: fast linting, the formatter agents know best | Both | No |
| CI | GitHub Actions | Already on GitHub | Both | No (GitHub) |

Not in version 1: email, payments, file storage, background workers, realtime, desktop packaging, one app on both targets, local models (such as Ollama). A CV portrait is small, so it is stored in the database with a size cap rather than adding a storage slot.

Each provider gets a **Provider Notes** file: setup, settings, limits, quirks, and what the walking skeleton must check.

**Walking-skeleton risks**, to prove first in each app:

- Netlify runs Next.js through an adapter: the newest Next.js features may arrive later than on Vercel.
- Netlify's free plan: 300 credits a month; over it, the site is suspended until the next month.
- Typst on Netlify Functions: a native or WebAssembly compiler must run inside the function's size and time limits.
- Local target: a fresh clone must start with one command and pass its smoke checks; the AI provider must be reachable from the app (D11).

## The two apps (D8)

Read on 8 December 2026 from the owner's repositories, for the idea only. Each is rebuilt from scratch as a greenfield web app.

### Medium: CVgen Studio (from `cvgen`), hosted

- **Today:** a Typst library of premium, domain-themed CVs (merchant marine first), with a local PDF workflow and a pending web application. "Design is the product": the templates are the hand-crafted part.
- **Version 1 app:** a web app where a person signs in, fills in their career facts through guided forms (marine domain), picks a template, theme and layout, previews, and downloads the PDF; several CVs per account.
- **Cut:** new template or artwork design (the existing library is used as a dependency, so the factory is judged on the app, not on design taste), other domains, payments.
- **New slot it brings:** PDF rendering with Typst on the server (a walking-skeleton risk on Netlify Functions).
- **Size:** the serious prototype: about a month of a senior engineer's work.

### Small: Video Brief Planner (from `ai-video-maker`) (D9), local

- **Today:** a local agent workflow: discovery with the creator, a script, a treatment, a scene plan with a spending cap, then generation, editing and rendering with ffmpeg and Remotion.
- **As it stands it is not small:** long rendering jobs, a worker and a queue, large media storage, paid generation providers. None fits a weekend or Netlify Functions.
- **Version 1 app:** the pre-production part only, as a personal local app. The creator clones the repo, starts it with Docker, describes the video and uploads nothing; an AI interview shapes the brief; the app produces the script, treatment, scene plan and a cost estimate; the creator approves a version and exports it.
- **Cut:** media upload, generation, rendering, editing.
- **New slots it brings:** an LLM through the AI SDK, and the local target.
- **Size:** fits a weekend.

## Why this and not something else

Settled so far: Netlify over Vercel, because Vercel's free plan is for non-commercial use only and Netlify's is not; oxlint and Prettier over Biome, the owner's preference. Still on the table: React Router or TanStack Start instead of Next.js; Supabase instead of Neon plus Better Auth; Prisma instead of Drizzle.

## Example

A small app on this path needs three accounts in the Owner Setup List: GitHub, Netlify, Neon.

## For visuals

- A stack of labelled bricks, the ones needing an account marked with a key icon.
