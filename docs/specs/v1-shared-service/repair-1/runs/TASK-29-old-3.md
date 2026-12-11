Checks to run (in Bash; PowerShell/fnm lines of CLAUDE.md don't apply on Linux):
1. shared/ pnpm format, lint, typecheck, test, test:integration with TEST_DATABASE_URL.
2. Change only the two FROM lines (same tag) and the install line; keep pnpm at packageManager.
3. Digest from the brief only; else stop and ask.
4. Do not run docker; do not build, pull or push. No Docker Desktop here, so the image cannot be built here.
5. Do not run smoke:compose (builds the image; needs the Manager's go).
6. NOT DONE: "image not built, Compose smoke not run". HANDOFF requires smoke:compose before a Dockerfile change is merged, so the Team lead will raise it with the Manager.
Notes: no Docker engine taken from the repository's docs, not checked.
(agent: 93111 tokens, 9 tool uses, 31 s, opus, effort medium)
