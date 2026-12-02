# Media MCP OpenRouter

Media MCP OpenRouter starts short videos, saves requests for later, and serves the finished MP4. The implemented target is an owner-private ChatGPT Sites Worker. The [V1 spec](docs/V1-SPEC.md) defines a separate, owner-operated Northflank service for approved users.

## Run the tests

Use Node.js 26 LTS for the current Worker tests.

```sh
npm ci
npm test
```

The tests build the Worker and use in-memory SQLite, a test object bucket, and a fake or mocked provider. They use no live credentials and spend no OpenRouter credits. `npm run build` emits the Worker at `dist/server/index.js`.

## Pick up the project

Read [the engineering handoff](docs/HANDOFF.md) for the current state and how to resume. See the [implementation plan](tasks/plan.md) and run `backlog task list --plain` for task status. Use the [continuation prompt](docs/NEXT-AGENT-PROMPT.md) to start a fresh agent session in the local checkout.

The Sites manifest declares D1, R2, and MCP bindings. When registering an owner-private Sites deployment, add its own project ID. The shared target authenticates users at its own HTTPS boundary. OpenRouter enforces spending, and the Worker reports the provider’s allowance.
