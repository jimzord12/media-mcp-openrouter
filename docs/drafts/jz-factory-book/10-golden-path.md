---
chapter: 10
title: Golden path
status: agreed except D10
decisions: [D8, D9, D10]
updated: 2026-12-08
---

# 10. Golden path

## The problem

"Predefined options" is the factory's main lever: agents are most reliable on a stack they know well and the factory has seen before. But every slot the golden path supports must be built, documented in Provider Notes, and tested. A slot no version 1 app uses is waste.

## How it works

**The apps come first (D8).** Version 1's two apps are chosen, then the golden path supports exactly the slots they need. A slot neither app needs waits until after version 1.

**The locked stack.** Version 1's golden path is exactly what the two apps need. A slot neither app needs waits until after version 1.

| Slot | Choice | Why | Used by | Needs an account |
|---|---|---|---|---|
| Language, runtime, packages | TypeScript (strict), Node LTS, pnpm | The JS/TS constraint; pnpm is fast and strict about dependencies | Both | No |
| Framework | Next.js (App Router) | The framework agents know best; UI and API in one deploy | Both | No |
| UI | Tailwind CSS + shadcn/ui | Copy-in components agents use fluently | Both | No |
| Validation | Zod | One schema for forms, API and environment | Both | No |
| Database | PostgreSQL on Neon | Serverless Postgres with branches per preview. To check: Netlify DB (Neon behind Netlify) would remove one account | Both | Yes (unless Netlify DB) |
| ORM | Drizzle | Typed SQL, plain migrations | Both | No |
| Auth | Better Auth | Lives in the app's own database, no extra vendor. Method: D10 | Both | Depends on D10 |
| Hosting | Netlify | Free plan allows commercial use; previews per pull request | Both | Yes |
| LLM | OpenRouter through the Vercel AI SDK | One key, many models; the AI SDK is the standard TS interface | Video Brief Planner | Yes |
| PDF rendering | Typst, compiled on the server | The CV library is Typst | CVgen Studio | No |
| Tests | Vitest + Playwright | Unit and end-to-end | Both | No |
| Lint and format | oxlint + Prettier | Owner's choice: fast linting, the formatter agents know best | Both | No |
| CI | GitHub Actions | Already on GitHub | Both | No (GitHub) |

Not in version 1: email, payments, file storage, background workers, realtime. A CV portrait is small, so it is stored in the database with a size cap rather than adding a storage slot.

Each provider gets a **Provider Notes** file: setup, settings, limits, quirks, and what the walking skeleton must check.

**Walking-skeleton risks**, to prove first in each app:

- Netlify runs Next.js through an adapter: the newest Next.js features may arrive later than on Vercel.
- Netlify's free plan: 300 credits a month; over it, the site is suspended until the next month.
- Typst on Netlify Functions: a native or WebAssembly compiler must run inside the function's size and time limits.
- LLM calls on Netlify Functions: long generations must stream, or run as background functions.

## The two apps (D8)

Read on 8 December 2026 from the owner's repositories, for the idea only. Each is rebuilt from scratch as a greenfield web app.

### Medium: CVgen Studio (from `cvgen`)

- **Today:** a Typst library of premium, domain-themed CVs (merchant marine first), with a local PDF workflow and a pending web application. "Design is the product": the templates are the hand-crafted part.
- **Version 1 app:** a web app where a person signs in, fills in their career facts through guided forms (marine domain), picks a template, theme and layout, previews, and downloads the PDF; several CVs per account.
- **Cut:** new template or artwork design (the existing library is used as a dependency, so the factory is judged on the app, not on design taste), other domains, payments.
- **New slot it brings:** PDF rendering with Typst on the server (a walking-skeleton risk on Netlify Functions).
- **Size:** fits 2 to 4 weeks.

### Small: Video Brief Planner (from `ai-video-maker`) (D9)

- **Today:** a local agent workflow: discovery with the creator, a script, a treatment, a scene plan with a spending cap, then generation, editing and rendering with ffmpeg and Remotion.
- **As it stands it is not small:** long rendering jobs, a worker and a queue, large media storage, paid generation providers. None fits a weekend or Netlify Functions.
- **Version 1 app:** the pre-production part only. A creator signs in, describes the video and uploads nothing; an AI interview shapes the brief; the app produces the script, treatment, scene plan and a cost estimate; the creator approves a version and exports it.
- **Cut:** media upload, generation, rendering, editing.
- **New slot it brings:** an LLM provider (OpenRouter through the Vercel AI SDK).
- **Size:** fits a weekend.

## Why this and not something else

Settled so far: Netlify over Vercel, because Vercel's free plan is for non-commercial use only and Netlify's is not; oxlint and Prettier over Biome, the owner's preference. Still on the table: React Router or TanStack Start instead of Next.js; Supabase instead of Neon plus Better Auth; Prisma instead of Drizzle.

## Example

A small app on this path needs three accounts in the Owner Setup List: GitHub, Netlify, Neon.

## For visuals

- A stack of labelled bricks, the ones needing an account marked with a key icon.
