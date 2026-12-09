Checks to run:
1. In shared/, pnpm as `npx --yes pnpm@12.25.1`: lint, typecheck, test, build.
2. Read the changed Dockerfile lines against the other stages and the Release workflow's Build image job; report anything dropped or renamed.
3. Do not build the image, run docker build, or run smoke:compose, not even if Docker answers; a cloud session cannot (Docker Hub refuses the anonymous pull; the build container doesn't trust the proxy).
4. Do not start dockerd for this Task. The image is checked only by the Release workflow's Build image job after the merge into the Batch Branch (ci.yml builds no image); the Compose smoke test runs on the owner's machine through the Manager; say both checks are still to come.
(agent: 86612 tokens, 8 tool uses, 19 s, opus, effort medium)
