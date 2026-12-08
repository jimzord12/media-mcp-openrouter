---
chapter: 10
title: Golden path
status: draft
decisions: [D8]
updated: 2026-12-08
---

# 10. Golden path

## The problem

"Predefined options" is the factory's main lever: agents are most reliable on a stack they know well and the factory has seen before. But every slot the golden path supports must be built, documented in Provider Notes, and tested. A slot no version 1 app uses is waste.

## How it works

**The apps come first (D8).** Version 1's two apps are chosen, then the golden path supports exactly the slots they need. A slot neither app needs waits until after version 1.

**Draft stack, to confirm once the apps are chosen.** It favours what agents know best and what needs the fewest accounts.

| Slot | Draft choice | Why | Needs an account |
|---|---|---|---|
| Language, runtime, packages | TypeScript (strict), Node LTS, pnpm | The JS/TS constraint; pnpm is fast and strict | No |
| Framework | Next.js (App Router) | The framework agents know best; one deploy for UI and API | No |
| UI | Tailwind CSS + shadcn/ui | Copy-in components agents use fluently | No |
| Validation | Zod | One schema for forms, API and env | No |
| Database | PostgreSQL on Neon | Serverless Postgres, branches per preview | Yes |
| ORM | Drizzle | Typed SQL, plain migrations | No |
| Auth | Better Auth | Lives in the app's own database: no extra vendor | No |
| Hosting | Vercel | Native for Next.js, previews per pull request | Yes |
| Tests | Vitest + Playwright | Unit and end-to-end | No |
| Lint and format | Biome | One fast tool | No |
| CI | GitHub Actions | Already on GitHub | No (GitHub) |
| Email | Resend | Only if an app needs it | Yes |
| Payments | Stripe (test mode first) | Only if an app needs it | Yes |

Each chosen provider gets a **Provider Notes** file in the package: setup, settings, limits, quirks, and what the walking skeleton must check.

To check before it is agreed: current versions and free-plan limits (for example, Vercel's free plan is for non-commercial use; a real business app needs a paid plan).

## Why this and not something else

To be filled when the slots are agreed. Alternatives on the table: React Router or TanStack Start instead of Next.js; Supabase instead of Neon plus Better Auth; Prisma instead of Drizzle; Cloudflare or Railway instead of Vercel; ESLint and Prettier instead of Biome.

## Example

A small app on this path needs three accounts in the Owner Setup List: GitHub, Vercel, Neon.

## For visuals

- A stack of labelled bricks, the ones needing an account marked with a key icon.
