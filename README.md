# Media MCP OpenRouter

Media MCP OpenRouter is a ChatGPT Work integration for starting short videos, returning to a saved request, and playing or downloading the MP4. It was built as an owner-private ChatGPT Sites plugin. The repository contains its Worker, migrations, tests, and synthetic media fixtures.

## Run the tests

Install Node.js 24 or newer and run:

```sh
npm ci
npm test
```

The tests build the Worker and use in-memory SQLite, a test object bucket, and a fake or mocked provider. They use no live credentials and spend no OpenRouter credits. `npm run build` emits the Worker at `dist/server/index.js`.

## Pick up the project

Read [the engineering handoff](docs/HANDOFF.md) for the architecture, storage schema, networking and authorization boundaries, publishing configuration, and known client behavior. The handoff includes a migration and verification checklist.

The tracked hosting manifest declares D1, R2, and MCP bindings. Add your own ChatGPT Sites project ID when registering a Sites deployment. For other hosts, carry over the verified identity and service-download boundaries before routing traffic to the Worker.
