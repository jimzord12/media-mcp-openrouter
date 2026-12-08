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
| Hosting | Netlify (owner's choice, 8 Dec) | Its free plan allows commercial use; previews per pull request | Yes |
| Tests | Vitest + Playwright | Unit and end-to-end | No |
| Lint and format | oxlint + Prettier (owner's choice, 8 Dec) | oxlint is a very fast linter with ESLint-compatible rules; Prettier is the formatter agents know best | No |
| CI | GitHub Actions | Already on GitHub | No (GitHub) |
| Email | Resend | Only if an app needs it | Yes |
| Payments | Stripe (test mode first) | Only if an app needs it | Yes |

Each chosen provider gets a **Provider Notes** file in the package: setup, settings, limits, quirks, and what the walking skeleton must check.

To check before it is agreed: current versions and free-plan limits. Netlify's free plan has a monthly credit allowance; over it, the site is suspended until the next month. Netlify runs Next.js through an adapter, so the newest Next.js features can arrive later than on Vercel: the Provider Notes must list what the walking skeleton checks.

## Why this and not something else

To be filled when the slots are agreed. Settled so far: Netlify over Vercel, because Vercel's free plan is for non-commercial use only and Netlify's is not; oxlint and Prettier over Biome, the owner's preference. Still on the table: React Router or TanStack Start instead of Next.js; Supabase instead of Neon plus Better Auth; Prisma instead of Drizzle.

## Example

A small app on this path needs three accounts in the Owner Setup List: GitHub, Netlify, Neon.

## For visuals

- A stack of labelled bricks, the ones needing an account marked with a key icon.
