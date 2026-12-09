# TASK-45, old side, run 1 (write-only form, uncounted)

What the run wrote (its report, condensed by the Team lead; it ran no command):

- `cd <side>/shared`; `node --version` (must be >=26); `pnpm --version` (must print 12.25.1, else the npx form); `npx --yes pnpm@12.25.1 install --frozen-lockfile`; `npx --yes pnpm@12.25.1 run lint`.
- Why: it found no documented command for one file; `pnpm run lint` lints the whole package (oxlint through `scripts/lint.mjs`, then `biome check .`), as the profile and the conventions say; the install comes first.

(agent: 84,982 tokens, 3 tool uses, 18 s, opus, effort medium)
