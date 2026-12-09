Checks to run:
- pnpm as `npx --yes pnpm@12.25.1` in shared/; install --frozen-lockfile first.
- lint, typecheck, test, build in shared/ (they don't read the Dockerfile).
- Do not build the image (docker build, docker compose build), pull the new base tag, or run smoke:compose. Do not try them even if Docker answers. A cloud session cannot (Docker Hub refuses the anonymous pull; the build container doesn't trust the proxy).
- Do not start dockerd for this Task (only for the integration tests' PostgreSQL, not needed here).
- Report the image unbuilt and unchecked; the Release workflow's Build image job checks it once merged into the Batch Branch; ci.yml builds no image; the Compose smoke test runs on the owner's machine through the Manager.
(agent: 84881 tokens, 6 tool uses, 18 s, opus, effort medium)
