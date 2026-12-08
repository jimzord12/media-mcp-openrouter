---
chapter: 10
title: Golden path
status: agreed
decisions: [D8, D10, D11, D12, D13, D14]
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
| Local | A personal app: clone the repo, have Docker, run it | The user's own machine: the app runs on the host, Docker runs services such as Postgres (D11) | Finish Line |

A local app is single-user, so it needs no sign-in and no hosting account, and can use the user's own AI subscription for the user's own use.

**The shape of every app (D13).** The owner prefers that Next.js is only the backend for the frontend (BFF) and the real logic lives in a separate service:

```mermaid
flowchart LR
    Browser --> Web["Next.js: pages + BFF"]
    Web -->|"typed client (hono/client)"| API["Hono service: logic, auth, data"]
    API --> DB[("Postgres")]
    API --> Ext["External APIs (GitHub, LLM)"]
    Shared["packages/shared: Zod schemas, types"] -.-> Web
    Shared -.-> API
```

- One repository, pnpm workspaces: `apps/web` (Next.js), `apps/api` (Hono), `packages/shared` (Zod schemas and types), `packages/db` (Drizzle schema, used by the service only).
- The boundary: only the service touches the database and external APIs, and only the service holds business rules.
- Hosted: both deploy to one Netlify site, the service mounted under `/api` as a Netlify Function, so sign-in cookies need no cross-domain setup. To prove in the walking skeleton.

**The locked stack.** Version 1's golden path is exactly what the two apps need. A slot neither app needs waits until after version 1.

| Slot | Choice | Why | Used by | Needs an account |
|---|---|---|---|---|
| Language, runtime, packages | TypeScript (strict), Node LTS, pnpm | The JS/TS constraint; pnpm is fast and strict about dependencies | Both | No |
| Frontend and BFF | Next.js (App Router), as the backend for the frontend only (D13) | The framework agents know best. It renders pages and calls the service; it holds no business logic and never touches the database | Both | No |
| Backend service | Hono, on Node (D13) | Runs on Netlify Functions, Node, Bun and Docker unchanged; Web-standard requests; a typed client (`hono/client`) gives the BFF end-to-end types; Zod validation and OpenAPI built in | Both | No |
| UI | Tailwind CSS + shadcn/ui | Copy-in components agents use fluently | Both | No |
| Validation | Zod | One schema for forms, API and environment | Both | No |
| Database | PostgreSQL: on Neon when hosted, in Docker when local | The same database and the same Drizzle code on both targets. To check: Netlify DB (Neon behind Netlify) would remove one account | Both | Hosted: yes (unless Netlify DB). Local: no |
| ORM | Drizzle | Typed SQL, plain migrations | Both | No |
| Auth | Better Auth, social sign-in only, inside the service (D10) | Lives in the app's own database, no extra vendor; no email slot, no domain, no passwords. The provider is a setting: Google for CVgen Studio, GitHub for Finish Line | Both | An OAuth client per provider |
| Hosting | Netlify (hosted target); Docker Compose (local target) | Netlify's free plan allows commercial use; Compose is the standard way to run local services | One each | Netlify: yes |
| LLM | The Vercel AI SDK as the one interface; the provider is a setting | Swapping the provider changes no app code. Providers: Anthropic API (Haiku for tests), OpenRouter (paid or free models), and on the local target the user's own Claude Code or Codex (D11) | Finish Line (one optional button) | API providers: yes. Own subscription: no |
| PDF rendering | Typst, compiled on the server | The CV library is Typst | CVgen Studio | No |
| GitHub data | Octokit, read-only, with the token of the user's existing `gh` login | Agents know it well; no OAuth app, no webhooks; the GitHub CLI login is already on every Owner Setup List | Finish Line | No (GitHub) |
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

### Small: Finish Line, local (D12)

- **The idea:** a side-project tracker built to get projects finished, for people (like the owner) who leave projects half done.
- **Version 1 app:** point it at a projects folder; it reads each repository's last local commit and, through the GitHub API, its last push and open issues. Each project gets a **finish-line checklist**. **Only one project can be active at a time**; the others are Parked or in the Graveyard, each with a reason. One optional button asks the user's own Claude Code or Codex to suggest a smaller finish line.
- **Cut:** time tracking, a stats dashboard, writing to GitHub, webhooks, several active projects.
- **Slots it brings:** the local target, read-only GitHub data, an LLM through the user's own CLI (optional; the app ships without it).
- **Size:** a weekend.
- **Why it was chosen:** it is naturally local (it reads the user's disk and Git), useful to the owner every week, and its story sells the factory: "the factory built the app that makes me finish projects".
- **Replaced:** the Video Brief Planner (D9, 8 December 2026). The AI Video Maker turned out to be a playbook for agents, not an app with AI inside: a good idea, but not a test app.

## Why this and not something else

Settled so far: Hono over Fastify and Elysia for the service (D13). Fastify is mature and the fastest on Node, but expects a long-running server, which Netlify Functions are not, so it would need a second hosting provider. Elysia has excellent ergonomics but is Bun-first, which would add a second runtime beside Node. Hono runs on Netlify Functions as they are and on every other target unchanged. Next.js as the whole backend was simpler, but the owner prefers the BFF split for the complex platforms the factory targets; the small app is local and runs on the host, with Docker for services only, so it can use the user's own CLI login as-is and the same Postgres and Drizzle code as the hosted app (D11; running everything in Docker would put the user's login token inside a container); Netlify over Vercel, because Vercel's free plan is for non-commercial use only and Netlify's is not; oxlint and Prettier over Biome, the owner's preference. Still on the table: React Router or TanStack Start instead of Next.js; Supabase instead of Neon plus Better Auth; Prisma instead of Drizzle.

## Example

A small app on this path needs three accounts in the Owner Setup List: GitHub, Netlify, Neon.

## For visuals

- A stack of labelled bricks, the ones needing an account marked with a key icon.
