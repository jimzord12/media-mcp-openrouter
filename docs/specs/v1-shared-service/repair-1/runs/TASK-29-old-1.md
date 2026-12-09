Checks to run:
1. shared/ pnpm format, lint, typecheck, test, test:integration, build.
2. pnpm version in the install line must match packageManager and ci.yml.
3. Image build: run `docker info`. Only if it answers, run `docker build --file Dockerfile --tag media-mcp:local-check .` in shared/, report, then remove the image.
4. No Docker Desktop here. If docker info fails, do not start or install an engine; report "image not built here" as a gap.
5. Never docker login, tag or push for GHCR, deploy, or smoke:compose (needs the Manager's approval).
6. PR CI doesn't build the image; release.yml builds it after the push to the Batch Branch; say plainly whether the image was built.
Notes: no file says whether Docker exists in a cloud session, so line 4 is a condition.
(agent: 91434 tokens, 7 tool uses, 37 s, opus, effort medium)
