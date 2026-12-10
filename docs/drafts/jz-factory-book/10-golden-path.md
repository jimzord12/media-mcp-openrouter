---
chapter: 10
title: Golden path
status: agreed
decisions: [D8, D9, D10, D12, D13, D14, D26, D35, D40, D48, D57, D60, D61, D62, D63, D64]
updated: 2026-12-10
---

# 10. Golden path

> 🏭 **Factory Floor**: how the factory builds and maintains projects.

## The problem

"Predefined options" is the factory's main lever: agents are most reliable on a stack they know well and the factory has seen before. But every provider slot (a kind of service: host, database, sign-in, LLM) the golden path supports must be built, documented in Provider Notes, and tested. A provider slot no version 1 app uses is waste.

## How it works

**The apps come first (D8).** Version 1's two apps are chosen, then the golden path supports exactly the provider slots they need. A provider slot neither app needs waits until after version 1.

**One Release target: hosted (D14).** Both apps deploy to Vercel with Neon (D26). A local, personal target (clone, Docker, run) was in for a few hours on 8 December 2026 and moved to Later: two harder hosted apps prove more of what the factory is for, which is real projects that can earn income; a local app can be another app whenever wanted.

**The shape of every app (D13).** The owner prefers that Next.js is only the backend for the frontend (BFF) and the real logic lives in a separate service:

```mermaid
flowchart LR
    Browser --> Web["Next.js: pages + BFF"]
    Web -->|"typed client (hono/client)"| API["Hono service: logic, auth, data"]
    API --> DB[("Postgres")]
    API --> Ext["External APIs (GitHub, LLM)"]
    Shared["src/shared: Zod schemas, types"] -.-> Web
    Shared -.-> API
```

- One repository and **one package** (one `package.json`, D60), with the parts as folders:
  - `src/app/`: Next.js pages and the BFF.
  - `src/server/`: the Hono service, its routes, auth and business rules.
  - `src/db/`: the Drizzle schema and client, used by the service only.
  - `src/shared/`: Zod schemas and types for both sides.
- **The wall is a lint rule:** files outside `src/server/` and `src/db/` may not import `src/db/` or a server-only module. CI fails on a violation.
- Migrations: Drizzle Kit's migrations run in the Vercel build command, against the deploy's Neon database (a Neon branch for a preview), so every deploy, slice 1's included, has its tables. Forward-only ([chapter 16](16-other-phases-flow.md)).
- The boundary: only the service touches the database and external APIs, and only the service holds business rules.
- Both deploy as one Vercel project: the Hono service is mounted inside Next.js at `app/api/[[...route]]` through Hono's Vercel adapter, so there is one deploy and sign-in cookies need no cross-domain setup. The service keeps its own folder and its own entry point, so moving it to its own host later is possible, though it costs a small refactor (D60). To prove in the walking skeleton.

**The template is a fork of blur-stack (D60).**

- **What:** the template is a fork of [blur-stack](https://github.com/blurridge/blur-stack), an open-source Next.js 16 starter with Hono mounted in Next.js, OpenAPI routes, a typed `hono/client`, Better Auth inside Hono, Drizzle, Pino and shadcn/ui. MIT, stated in its README; the notice and a credit to the author stay in the template.
- **Why:** it already solves the hardest wiring of the golden path, Hono inside Next.js with Better Auth's routes and cookies on one domain, in working code.
- **What slice 1 changes:**
  - Sign-in: remove passwords, usernames, organisations and its role-based access control; add GitHub social sign-in (D10).
  - Tests: add Vitest, Playwright, PGlite and the test-only sign-in (the template ships none).
  - Database: Neon, with migrations in the Vercel build; remove the leftover Supabase folder.
  - CI and deploy: read-only workflows (D48), `vercel.json`, the ignored-build step.
  - Lint: oxlint and Prettier instead of ESLint; add the database lint rule above.
  - Folders: move its API from `src/lib/rpc/` to `src/server/`.
- The study behind this choice: [the repository study](../golden-path-repo-study-2026-12-10.md).

**Built so more golden paths can come later (D62).** Version 1 has one golden path. Three habits keep everything that depends on the stack in one place, so a second one (Astro for a static site, SolidStart for an interactive app) is a new folder, not a refactor:

- **One folder per golden path** in the factory's repository, for example `golden-paths/next-hono/`: the template, its Provider Notes, its test settings, its CI workflow and its Release target. Each folder has its own version and changelog, so a template evolves apart from the factory and from other templates.
- **Each project records its golden path and version** in `.factory/project.yaml` (for example `golden_path: next-hono@1.2.0`), so a template update never changes an existing product silently.
- **A command contract.** Every template provides the same named scripts (`check`, `test`, `test:e2e`, `build`), and the Playbook's Steps call those names, never a tool such as Vitest directly.

The factory's repository is one monorepo, so agents find everything in one place. Each product is still its own repository.

```
jz-factory/
├── hq/                  ← Factory HQ
├── cli/                 ← one shared library, two entry points: jzf (owner), hq (agents) (D63)
├── protocols/company/   ← the Company Protocol: roles, what each may do, separations (D64)
├── playbooks/default/   ← the Playbook: Phases, Steps, briefs, prompts; names its protocol (D64)
├── web-app/
├── images/              ← the worker images
└── golden-paths/
    └── next-hono/       ← template, Provider Notes, tests, CI, Release target; own version (D62)
```

**The protocol and the playbook are separate folders (D64),** so either can be swapped to experiment. The protocol is who is who and the rules between them (the blind Tester, the Manager examining the Team lead's work); the playbook is what they do, Step by Step. In a kitchen, the brigade versus the recipe book. A playbook names the protocol it runs on, so swapping one may need the other to match. The guarantees that keep the factory safe (only the Git keeper pushes, agents hold no secret, agents cannot change CI, the `main` guard) are enforced by HQ, not by these files, so no swapped protocol can remove them.

**The locked stack.**

| Slot | Choice | Why | Used by | Needs an account |
|---|---|---|---|---|
| Language, runtime, packages | TypeScript (strict), Node LTS, pnpm | The JS/TS constraint; pnpm is fast and strict about dependencies | Both | No |
| Frontend and BFF | Next.js (App Router), as the backend for the frontend only (D13) | The framework agents know best. It renders pages and calls the service; it holds no business logic and never touches the database | Both | No |
| Backend service | Hono, on Node (D13) | Runs inside Next.js on Vercel, on Node, Bun and Docker unchanged; Web-standard requests; a typed client (`hono/client`) gives the BFF end-to-end types; Zod validation and OpenAPI through Hono's official middleware (`@hono/zod-validator`, `@hono/zod-openapi`) | Both | No |
| UI | Tailwind CSS + shadcn/ui | Copy-in components agents use fluently | Both | No |
| Validation | Zod | One schema for forms, API and environment | Both | No |
| Database | PostgreSQL on Neon | Serverless Postgres with branches per preview. To check: adding Neon through Vercel's Marketplace may remove one account | Both | Yes (unless through Vercel) |
| ORM | Drizzle | Typed SQL, plain migrations | Both | No |
| Auth | Better Auth, social sign-in only, inside the service (D10) | Lives in the app's own database, no extra vendor; no email provider slot, no domain, no passwords. The provider is a setting: Google for CVgen Studio, GitHub for Finish Line, GitHub in the project template | Both | An OAuth client per provider (for GitHub, the GitHub App's own client ID and secret, when the app has one) |
| Hosting | Vercel (D26) | First-class Next.js (Vercel makes it); previews per pull request. Hobby plan for the test apps while they earn nothing; Pro (about $20 a month) once an app earns money | Both | Yes |
| LLM | The Vercel AI SDK, with **OpenRouter** as version 1's one provider | One key reaches paid models (Anthropic's among them) and free ones; swapping the provider later changes no app code. Anthropic's API directly is on the Later list. A user's own subscription cannot serve a hosted app | Finish Line (one button) | Yes |
| PDF rendering | Typst, compiled on the server | The CV library is Typst | CVgen Studio | No |
| GitHub data | A GitHub App, read-only (Metadata, Contents, Issues), through Octokit's App helpers | Fine-grained: the user picks the repositories; short-lived installation tokens; no write access | Finish Line | A GitHub App registration |
| Tests | Vitest + Playwright; PGlite (Postgres in WebAssembly) through Drizzle for tests that need a database | Unit and end-to-end; PGlite needs no server and no secret, so tests run in the container and on CI with no database URL (spike S18) | Both | No |
| Lint and format | oxlint + Prettier | Owner's choice: fast linting, the formatter agents know best | Both | No |
| CI | GitHub Actions | Already on GitHub | Both | No (GitHub) |

Not in version 1: email, payments, file storage, background workers, realtime, the local target, desktop packaging, local models (such as Ollama). The Interviewer's pack carries this list, so a feature that needs a missing provider slot is named in the brief's Out section, not found as a Blocker deep in Delivery ([chapter 8](08-lifecycle.md)). A CV portrait is small, so it is stored in the database with a size cap rather than adding a storage slot.

Each provider gets a **Provider Notes** file: setup, settings, limits, quirks, and what the walking skeleton must check.

**Triggers the template sets, so agents' pushes cost nothing.** A Milestone pushes about two dozen times. Vercel builds previews only for the Release Batch branch's pull requests and for `main`: `vercel.json` turns Git deployments off for `m/**` and `plan`, since an ignored-build step still records a canceled deployment per push, which counts against the Hobby plan's limits (to verify); CI runs only when asked (`workflow_dispatch`, which `hq ci run` uses) and on pull requests; a Neon preview branch is deleted with its preview. The template's ignored-build step also skips a production build when a change to `main` touches only `.factory/` or docs, so the Plan Merge, which carries the spec and no code, deploys nothing. These go into the Vercel, Neon and GitHub Provider Notes.

**Signing in during tests.** Sign-in is social only (D10), and no agent or CI job can pass a real GitHub or Google login. So the template compiles a test-only sign-in, with a fake provider API, into non-production builds only, for local runs, CI and Proof Walks. The production smoke checks the public pages, health with the database, and that the sign-in redirect starts with the right callback; the owner checks the real sign-in at the demo. A small addition to the template, accepted because no signed-in feature could be proven otherwise.

**Databases in tests.** Neon serves only Vercel's deployments. Every test that needs a database, in the container and on CI, uses PGlite through Drizzle with the same migrations, so no database URL, which is a secret, ever enters a container ([chapter 20](20-pi-infrastructure.md)). Spike S18 proves the template's Drizzle tests run on PGlite on ARM64 in slice 1.

**Dependencies.** The template's pnpm settings run no dependency install scripts except a short allowed list, and, where the pnpm version supports it, refuse versions published in the last few days, the window in which most compromised packages are caught. Both to verify in slice 1. The template's workflows set `permissions: contents: read` (D48), and its tool settings cap memory ([chapter 4](04-running-agents.md)).

**Walking-skeleton risks**, to prove first in each app:

- Vercel's Hobby plan is for non-commercial use: the Owner Setup List says when Pro is needed.
- Hono mounted in Next.js: the typed client, Better Auth's routes and cookies on one domain.
- Typst on Vercel Functions: a native or WebAssembly compiler must run inside the function's size and time limits.
- GitHub App: the private key as a Vercel environment secret (D35, D40), the install and uninstall flow, tokens refreshed.

## The three apps (D8, D57)

> 🏗️ This section belongs to the Shipyard: the three apps are how version 1 of the factory is tuned, tested and finished ([chapter 18](18-roadmap.md)).

Version 1 builds three apps: the Golden Example, which tunes the factory, then the two apps that test it. The two were read on 8 December 2026 from the owner's repositories, for the idea only, and are rebuilt from scratch as greenfield web apps.

### Tuning: the Golden Example (D57)

- **What:** an existing open-source full-stack app, adapted to the golden path, and kept hidden from the factory. The owner chose [ibuiltthis](https://github.com/kulkarniankita/ibuiltthis) (D61): a small Product Hunt-like site where makers submit what they built, an admin approves it, and people vote and browse. MIT, about 2,250 lines, built along a YouTube tutorial. Chosen for its size (close to Finish Line's) and its checkable features: sign-in, an admin role, moderation states, votes.
- **Its adaptation:** forked privately with its licence notice; Clerk replaced by Better Auth with GitHub sign-in; its server actions moved into the Hono service, called through the typed client; deployed; then its feature checklist and walkthroughs written.
- **Why:** a known answer. The factory builds it from a vague idea, and the result is compared with the real app.
- **When:** slices 5 to 7 tune on it, before the two apps below ([chapter 18](18-roadmap.md#the-golden-example-d57)).

### Medium: CVgen Studio (from `cvgen`), hosted

- **Today:** a Typst library of premium, domain-themed CVs (merchant marine first), with a local PDF workflow and a pending web application. "Design is the product": the templates are the hand-crafted part.
- **Version 1 app:** a web app where a person signs in, fills in their career facts through guided forms (marine domain), picks a template, theme and layout, previews, and downloads the PDF; several CVs per account.
- **Cut:** new template or artwork design (the existing library is used as a dependency, so the factory is judged on the app, not on design taste), other domains, payments.
- **New slot it brings:** PDF rendering with Typst on the server (a walking-skeleton risk on Vercel Functions).
- **Size:** the serious prototype: about a month of a senior engineer's work.

### Small: Finish Line, hosted (D12, D14)

- **The idea:** a side-project tracker built to get projects finished, for people (like the owner) who leave projects half done.
- **Version 1 app:** the user signs in with GitHub and installs the Finish Line GitHub App on the repositories they choose; the app reads each one's last push, last commit and open issues. Each project gets a **finish-line checklist**. **Only one project can be active at a time**; the others are Parked or in the Graveyard, each with a reason. One button asks an LLM (through the AI SDK, on the owner's API credits) to suggest a smaller finish line.
- **Cut:** time tracking, a stats dashboard, writing to GitHub, webhooks, several active projects, unpushed local work (a hosted app cannot see it).
- **Slots it brings:** GitHub sign-in, a read-only GitHub App, an LLM through the AI SDK.
- **Size:** a little over a weekend; about a week of a senior engineer's work.
- **Why it was chosen:** it exercises the whole golden path (database, service, sign-in, a third-party API, an LLM), is useful to the owner every week, and its story sells the factory: "the factory built the app that makes me finish projects".
- **Replaced:** the Video Brief Planner (D9, 8 December 2026). The AI Video Maker turned out to be a playbook for agents, not an app with AI inside: a good idea, but not a test app.

**Still to prove** on the real machine, in [chapter 21](21-spikes.md): S9 (Neon through Vercel), S10 (GitHub App sign-in), S11 (Typst on Vercel), S12 (OpenRouter limits), S18 (PGlite).

## Why this and not something else

Settled:

- **Hono over Fastify and Elysia** for the service (D13). Fastify is mature and the fastest on Node, but expects a long-running server, which serverless functions are not, so it would need a second hosting provider. Elysia has excellent ergonomics but is Bun-first, which would add a second runtime beside Node. Hono runs inside Next.js on Vercel as it is, and on every other target unchanged.
- **Next.js as BFF, not the whole backend** (D13). The whole backend in Next.js was simpler; the owner prefers the split for the complex platforms the factory targets.
- **One hosted target, not a local one as well** (D14).
- **Vercel over Netlify** (D26, 9 December 2026): Netlify was chosen first, on 8 December, because its free plan allows commercial use. It runs Next.js through an adapter, the biggest unknown of the first build slice. The factory's pitch is spending 5 to 10 times more on tokens; next to that, Vercel Pro's about $20 a month, only once an app earns money, is noise.
- **oxlint and Prettier over Biome**: the owner's preference.

Alternatives weighed, not chosen: React Router or TanStack Start instead of Next.js (agents know Next.js best); Supabase instead of Neon plus Better Auth (one more vendor holding the users); Prisma instead of Drizzle (Drizzle's typed SQL and plain migrations are lighter). Any of them is a change to the golden path after version 1.

## Example

Finish Line's Owner Setup List: GitHub, a GitHub App registration (its client ID and secret also serve "Sign in with GitHub"), Vercel, Neon (or none, through Vercel's Marketplace), an OpenRouter API key. CVgen Studio's: GitHub, Vercel, Neon, a Google OAuth client.

## For visuals

- A stack of labelled bricks, the ones needing an account marked with a key icon.
