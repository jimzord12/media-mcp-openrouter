Checks to run:
1. Commit identity and pnpm version checks.
2. shared/: install --frozen-lockfile, format, lint, typecheck, test, build.
3. Run `docker info` once. Cloud session, no Docker Desktop. If it does not answer, do not start or install an engine; say the image was not built here.
4. If it does answer: `docker build --file shared/Dockerfile shared` from the root, report, remove the image.
5. Never docker login/push/tag for GHCR; release.yml builds the image after a push to the Batch Branch.
6. No smoke:compose (Manager's approval, needs Docker).
7. Quote the old and new FROM tag and the install line.
Notes: wrote from files only; Docker's absence is an assumption.
(agent: 84030 tokens, 4 tool uses, 19 s, opus, effort medium)
