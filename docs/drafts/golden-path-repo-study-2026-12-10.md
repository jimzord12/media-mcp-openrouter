# Study: three repositories for the golden path and the Golden Example

**Outcome:** D60 (the template is a fork of blur-stack, kept as one package) and D61 (ibuiltthis is the Golden Example), both chosen by the owner on 10 December 2026. The sections below are the study as written before those choices.

Written on 10 December 2026 by the Factory design session, at the owner's request. The owner found three public repositories. This note says what each one is, how it fits the JZ Factory book's golden path ([chapter 10](jz-factory-book/10-golden-path.md)) and the Golden Example (D57), and what to take from it. Each was read from a shallow clone on that date.

## Summary

| Repository | What it is | Fit | Use |
|---|---|---|---|
| [blurridge/blur-stack](https://github.com/blurridge/blur-stack) | A Next.js 16 starter: Hono mounted in Next.js with OpenAPI, Better Auth, Drizzle, Postgres, shadcn | Closest to our stack; the wiring we must prove in slice 1 already works there | Slice 1's starting point (the owner's call on how: fork or seed) |
| [Jascuas/aureo](https://github.com/Jascuas/aureo) | A personal-finance app, still in progress: Next.js 16, Hono, Clerk, Neon, Drizzle, OpenRouter | Good practices, wrong auth | Patterns to borrow: feature folders, agent-instruction authority, CI |
| [kulkarniankita/ibuiltthis](https://github.com/kulkarniankita/ibuiltthis) | A small Product Hunt-like community app from a YouTube build: Next.js 16, Clerk, Neon, Drizzle, server actions | Right size and shape for the Golden Example | Golden Example candidate |

## blur-stack

**Facts.**

- One commit (February 2026), one author.
- Licence: the README says MIT. There is no LICENSE file, so we keep the README's notice and credit the author in our template.
- About 70 source files.
- Next.js 16 (App Router, Turbopack), React 19, pnpm.

**What matches the golden path.**

- Hono mounted inside Next.js at `app/api/[[...route]]` through `hono/vercel`. This is exactly D13's single-deploy shape.
- `@hono/zod-openapi` routes, with Scalar API docs outside production.
- A typed `hono/client` built from the exported `AppType`.
- Better Auth handled inside the Hono app (`/api/auth/*`), with a session middleware that puts the user on the context.
- Drizzle with Postgres, an environment schema in Zod, and Pino logging through `hono-pino`.
- Tailwind and shadcn/ui.

So the slice 1 risk "Hono mounted in Next.js: the typed client, Better Auth's routes and cookies on one domain" is already solved in working code. That is the main value.

**What differs.** These are not minor changes:

| Area | blur-stack | The golden path | Change |
|---|---|---|---|
| Sign-in | Email and password, usernames, organisations, 4-layer role-based access control (RBAC) | Social sign-in only, one user per account (D10) | Remove the organisation plugin, the RBAC files (about 10) and the password settings; add GitHub sign-in |
| Tests | None | Vitest, Playwright, PGlite, a test-only sign-in | Add all of it. This is the largest piece, and the testing design session shapes it |
| Shape | One package, with the API under `src/lib/rpc` | Workspaces: `apps/web`, `apps/api`, `packages/shared`, `packages/db` (D13) | Split it into workspaces, or revisit D13 (see below) |
| Database | `postgres-js`, with a leftover `supabase/` folder | Neon; migrations in the Vercel build | Neon connection string; build command runs migrations |
| CI and deploy | No workflows, no `vercel.json` | GitHub Actions with read-only permissions; Git deployments off for `m/**` and `plan` | Add both |
| Lint | ESLint | oxlint and Prettier | Swap |
| Extras | Zustand, TanStack Query, Husky hooks | Not in the locked stack | Keep TanStack Query (it fits the typed client); drop or keep the rest on purpose |

**A finding for D13.** Both blur-stack and aureo keep the Hono service inside one package, with a folder boundary instead of workspaces. Two independent projects chose the simpler shape. A single package, with a lint rule that only the server folder may import the database, is easier for agents and keeps D13's real rule: only the service touches the database. The cost: moving the service to its own host later is harder. This is worth one owner decision before slice 1.

## aureo

**Facts.**

- 53 commits (August to September 2026), still in progress.
- MIT licence.
- About 25,000 lines.
- Based on a "Code With Antonio" finance tutorial, then heavily refactored.

**Fit.** Next.js 16, Hono, Neon (serverless driver), Drizzle, OpenRouter, TanStack Query. Sign-in is Clerk, not Better Auth, so it is not a template.

**Worth borrowing.**

- **Feature folders.** `features/<name>/{api,server,lib,components,hooks}` keeps each feature's client and server code together, and the tests sit beside the code.
- **One instruction source for agents.** `AGENTS.md` is the only agent instruction file. It says which document governs what (product, design, exceptions, current refactors), and that the target rule wins over code that does not yet comply.
- **CI.** The workflow has `contents: read`, a frozen lockfile and `--ignore-scripts`, which matches the book's supply-chain rules. One `pnpm check` runs lint, types and tests.
- **Domain tests.** Examples: authorisation by owned reference (`owned-reference-authorization.test.ts`), and contract tests for imports.

## ibuiltthis (Golden Example candidate)

**Facts.**

- 20 commits (December 2025).
- MIT licence, stated in the README.
- About 2,250 lines: small.
- Built along a YouTube tutorial, so the real app's behaviour is shown on video.

**What it does.**

- Creators submit products, with name, tagline, description, link and tags.
- Products wait for admin approval: pending, approved or rejected.
- Featured and recently launched feeds, and an explore page.
- Upvotes and downvotes.
- A user dashboard and an admin panel.

**Fit as the Golden Example.**

- **For.** Its size is close to Finish Line's. Its features are clear and easy to check. It exercises sign-in, roles (admin), states (moderation), a counter written by many users (votes), lists and detail pages. It already uses Neon and Drizzle.
- **Adaptation** (the owner estimates 8 to 12 hours of agent work):
  - Clerk becomes Better Auth with GitHub sign-in.
  - Server actions become a Hono service called through the typed client (D13).
  - Then deploy it, and write its feature checklist and walkthroughs.
- **Against.**
  - It does not touch the LLM slot. Finish Line will.
  - The owner must want it, since the Golden Example should be an app the owner would use.
  - A "Product Hunt-like" vague idea is common, so the factory's web research will find similar apps, though not this repository unless it is named.
