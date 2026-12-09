Checks to run:
1. From shared/, with `npx --yes pnpm@12.25.1`: format, lint, typecheck, test, test:integration with TEST_DATABASE_URL; real results with counts.
2. Do not build the image (docker build) and do not run smoke:compose; this session cannot (Docker Hub refuses the anonymous pull; the build container doesn't trust the TLS proxy). Do not try them even if docker info answers.
3. No check reads the Dockerfile and ci.yml builds no image; report the new tag and install line unverified; the Release workflow's Build image job checks them once merged into the Batch Branch; the Compose smoke test runs on the owner's machine through the Manager.
4. Change only the FROM tag and the install line; keep the pnpm pin matching packageManager.
(agent: 93498 tokens, 6 tool uses, 16 s, opus, effort medium)
