---
chapter: 10
title: Golden path
status: agreed
decisions: [D8, D10, D12, D13, D14]
updated: 2026-12-08
---

# 10. Golden path

## The problem

"Predefined options" is the factory's main lever: agents are most reliable on a stack they know well and the factory has seen before. But every slot the golden path supports must be built, documented in Provider Notes, and tested. A slot no version 1 app uses is waste.

## How it works

**The apps come first (D8).** Version 1's two apps are chosen, then the golden path supports exactly the slots they need. A slot neither app needs waits until after version 1.

**One Release target: hosted (D14).** Both apps deploy to Netlify with Neon. A local, personal target (clone, Docker, run) was in for a few hours on 8 December 2026 and moved to Later: two harder hosted apps prove more of what the factory is for, which is real projects that can earn income; a local app can be a third app whenever wanted.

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
- Both deploy to one Netlify site, the service mounted under `/api` as a Netlify Function, so sign-in cookies need no cross-domain setup. To prove in the walking skeleton.

**The locked stack.** Version 1's golden path is exactly what the two apps need. A slot neither app needs waits until after version 1.

| Slot | Choice | Why | Used by | Needs an account |
|---|---|---|---|---|
| Language, runtime, packages | TypeScript (strict), Node LTS, pnpm | The JS/TS constraint; pnpm is fast and strict about dependencies | Both | No |
| Frontend and BFF | Next.js (App Router), as the backend for the frontend only (D13) | The framework agents know best. It renders pages and calls the service; it holds no business logic and never touches the database | Both | No |
| Backend service | Hono, on Node (D13) | Runs on Netlify Functions, Node, Bun and Docker unchanged; Web-standard requests; a typed client (`hono/client`) gives the BFF end-to-end types; Zod validation and OpenAPI built in | Both | No |
| UI | Tailwind CSS + shadcn/ui | Copy-in components agents use fluently | Both | No |
| Validation | Zod | One schema for forms, API and environment | Both | No |
| Database | PostgreSQL on Neon | Serverless Postgres with branches per preview. To check: Netlify DB (Neon behind Netlify) would remove one account | Both | Yes (unless Netlify DB) |
| ORM | Drizzle | Typed SQL, plain migrations | Both | No |
| Auth | Better Auth, social sign-in only, inside the service (D10) | Lives in the app's own database, no extra vendor; no email slot, no domain, no passwords. The provider is a setting: Google for CVgen Studio, GitHub for Finish Line | Both | An OAuth client per provider |
| Hosting | Netlify | Its free plan allows commercial use; previews per pull request | Both | Yes |
| LLM | The Vercel AI SDK as the one interface; the provider is a setting | Swapping the provider changes no app code. Providers: Anthropic API (Haiku for tests), OpenRouter (paid or free models). A user's own subscription cannot serve a hosted app | Finish Line (one button) | Yes |
| PDF rendering | Typst, compiled on the server | The CV library is Typst | CVgen Studio | No |
| GitHub data | A GitHub App, read-only (Metadata, Contents, Issues), through Octokit's App helpers | Fine-grained: the user picks the repositories; short-lived installation tokens; no write access | Finish Line | A GitHub App registration |
| Tests | Vitest + Playwright | Unit and end-to-end | Both | No |
| Lint and format | oxlint + Prettier | Owner's choice: fast linting, the formatter agents know best | Both | No |
| CI | GitHub Actions | Already on GitHub | Both | No (GitHub) |

Not in version 1: email, payments, file storage, background workers, realtime, the local target, desktop packaging, local models (such as Ollama). A CV portrait is small, so it is stored in the database with a size cap rather than adding a storage slot.

Each provider gets a **Provider Notes** file: setup, settings, limits, quirks, and what the walking skeleton must check.

**Walking-skeleton risks**, to prove first in each app:

- Netlify runs Next.js through an adapter: the newest Next.js features may arrive later than on Vercel.
- Netlify's free plan: 300 credits a month; over it, the site is suspended until the next month.
- Typst on Netlify Functions: a native or WebAssembly compiler must run inside the function's size and time limits.
- GitHub App: the private key as a Netlify secret, the install and uninstall flow, tokens refreshed.

## The two apps (D8)

Read on 8 December 2026 from the owner's repositories, for the idea only. Each is rebuilt from scratch as a greenfield web app.

### Medium: CVgen Studio (from `cvgen`), hosted

- **Today:** a Typst library of premium, domain-themed CVs (merchant marine first), with a local PDF workflow and a pending web application. "Design is the product": the templates are the hand-crafted part.
- **Version 1 app:** a web app where a person signs in, fills in their career facts through guided forms (marine domain), picks a template, theme and layout, previews, and downloads the PDF; several CVs per account.
- **Cut:** new template or artwork design (the existing library is used as a dependency, so the factory is judged on the app, not on design taste), other domains, payments.
- **New slot it brings:** PDF rendering with Typst on the server (a walking-skeleton risk on Netlify Functions).
- **Size:** the serious prototype: about a month of a senior engineer's work.

### Small: Finish Line, hosted (D12, D14)

- **The idea:** a side-project tracker built to get projects finished, for people (like the owner) who leave projects half done.
- **Version 1 app:** the user signs in with GitHub and installs the Finish Line GitHub App on the repositories they choose; the app reads each one's last push, last commit and open issues. Each project gets a **finish-line checklist**. **Only one project can be active at a time**; the others are Parked or in the Graveyard, each with a reason. One button asks an LLM (through the AI SDK, on the owner's API credits) to suggest a smaller finish line.
- **Cut:** time tracking, a stats dashboard, writing to GitHub, webhooks, several active projects, unpushed local work (a hosted app cannot see it).
- **Slots it brings:** GitHub sign-in, a read-only GitHub App, an LLM through the AI SDK.
- **Size:** a little over a weekend; about a week of a senior engineer's work.
- **Why it was chosen:** it exercises the whole golden path (database, service, sign-in, a third-party API, an LLM), is useful to the owner every week, and its story sells the factory: "the factory built the app that makes me finish projects".
- **Replaced:** the Video Brief Planner (D9, 8 December 2026). The AI Video Maker turned out to be a playbook for agents, not an app with AI inside: a good idea, but not a test app.

## Why this and not something else

Settled:

- **Hono over Fastify and Elysia** for the service (D13). Fastify is mature and the fastest on Node, but expects a long-running server, which Netlify Functions are not, so it would need a second hosting provider. Elysia has excellent ergonomics but is Bun-first, which would add a second runtime beside Node. Hono runs on Netlify Functions as they are, and on every other target unchanged.
- **Next.js as BFF, not the whole backend** (D13). The whole backend in Next.js was simpler; the owner prefers the split for the complex platforms the factory targets.
- **One hosted target, not a local one as well** (D14).
- **Netlify over Vercel**: Vercel's free plan is for non-commercial use only; Netlify's is not.
- **oxlint and Prettier over Biome**: the owner's preference.

Still on the table: React Router or TanStack Start instead of Next.js; Supabase instead of Neon plus Better Auth; Prisma instead of Drizzle.

## Example

Finish Line's Owner Setup List: GitHub, a GitHub App registration, Netlify, Neon (or none, with Netlify DB), an API key for the LLM. CVgen Studio's: GitHub, Netlify, Neon, a Google OAuth client.

## For visuals

- A stack of labelled bricks, the ones needing an account marked with a key icon.
