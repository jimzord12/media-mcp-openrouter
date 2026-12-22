# Claude clients: what TASK-2 found

What the TASK-2 spike learned about Claude on the web and the Claude Android app talking to the shared service, so an agent reproducing the project on a fresh clone need not run the spike again. Each finding carries the date it was observed; client apps change, so recheck anything a decision depends on. Keys, test-user identifiers, tunnel addresses and local paths are not here: the operator details live in the ignored `.local/DEPLOYMENT.md`.

## Clients and account

| Date | Client | Version | Notes |
|---|---|---|---|
| 2026-12-03 | Claude web (claude.ai) | current at that date | Owner's personal Max account. |
| 2026-12-03 | Claude Android app | 1.261130.19 | Realme RMX3370, Android 13. |
| 2026-12-06 | Claude Android app | 1.261202.19 | Same phone and account; model Fable 5.2, Medium effort. |

iOS: not tested. No iOS device was available (2026-12-06).

## Connecting the shared service

- **Auth (2026-12-03, rechecked 2026-12-06).** A personal account sends the `x-api-key` header on every MCP call, from the web and from the Android app. No change to the service's auth model was needed.
- **Adding the connector (2026-12-06).** Custom connectors are added on claude.ai, in the connector settings ("Add custom connector"); the Android app then uses the same connector. The dialog detected the API key scheme and offered the sign-in method "API key (Detected)", with "Send as" set to `x-api-key`. That works. On 2026-12-03 the same dialog offered only a request header, which also worked. The owner types the key; an agent never enters it into claude.ai.
- **What Claude calls first (both dates).** Before the key is set, one or two `POST /mcp` calls get 401, then three lookups of OAuth metadata get 404 (the service has none), then every call is 200 once the key is in place. Nothing needs to change for this.
- **Tool permissions.** Each tool can be set to "Always allow" on the connector page. With that set, the Android app ran every tool call in these tests without a prompt.
- **Connector name.** Claude shows the connector under the name the owner typed (in these tests the tunnel's host name). Prompts named the tools directly (`mobile_fixture`, `create_upload_link`, `inspect_upload`), and Claude picked the right connector every time.

## Images: native attachments do not reach the service (2026-12-06)

No tool of the shared service takes image bytes (`generate_video` takes upload references), and Claude does not pass attachment bytes to a connector on its own.

- **One image.** A red PNG attached in the Android app, with a request to call `mobile_fixture` describing it: the stored job had `representation: none` and no image hash; the prompt was Claude's text description ("A solid red rectangle…"). Claude said plainly that it could not pass the file to any tool.
- **Three images with roles.** A PNG, a JPEG and a WebP attached together, with first frame, last frame and reference named by colour: again no bytes arrived. Claude's prompt listed each file by its file name and colour with the right role, so Claude sees names and contents, but only text reaches the connector.
- **Attaching on Android.** "+" → Files opens the Android document picker; a long press starts multi-select. "+" → Photos opens the gallery.

So the upload page is the way images reach the service, as the spec's fallback describes.

## Images: the upload page works from the Android app (2026-12-06)

- `create_upload_link` returns a link; the app shows it as a tappable link. Tapping it asks "Open this website?" with the full address, then opens a Chrome Custom Tab on the upload page.
- The page's "Choose File" opens the Google Photos picker. The role list offers First frame, Last frame and Reference.
- After the upload the page shows the reference and a "Copy reference" button; pasting it back into the chat works.
- `inspect_upload` then reported exactly what was sent: a 175-byte 64×36 PNG as first frame; a 282-byte 48×48 JPEG as last frame; an 80-byte 32×32 WebP as reference. The database rows matched, all owned by the test user. The log showed `GET /uploads/open` 200 and `POST /uploads/open` 201 for each upload.
- One link takes one image. For several images, ask for several links; Claude does so in one turn.

## Playback: the signed fixture link plays on Android (2026-12-06)

- `mobile_fixture` returns `playback_url`, a 10-minute signed link to `/playback/fixture/<request_id>` that serves the bundled clip `shared/fixtures/fixture-rgb-3s.mp4` (see [its README](../shared/fixtures/README.md)).
- Claude shows the URL as a link. Tapping it asks "Open this website?", then Chrome's native video player opens in a Custom Tab, showing 0:00 / 0:03 and the clip's first frame. It did not play inline inside the chat.
- Playback ran to 0:03. Screenshots taken during playback showed red with a small circle, green with a medium one and blue with a large one, so the right bytes arrived and decoded.
- The log showed five `GET` requests for the link: four 200 and one 206. The clip keeps its index at the end of the file, so the player had to ask for a byte range. The signature never appears in the log.

## Making the test video

The owner first generated the clip on OpenRouter (2026-12-06) with this prompt, and the frames came out as asked:

```
A 3-second video, 16:9, static locked-off camera, no camera motion, no people, no text.
The entire frame is one flat, evenly lit, solid color that changes with hard cuts (no fades, no transitions):
- 0.0 to 1.0 seconds: pure red (#FF0000) fills the whole frame.
- 1.0 to 2.0 seconds: pure green (#00FF00) fills the whole frame.
- 2.0 to 3.0 seconds: pure blue (#0000FF) fills the whole frame.
In the center of each color, a large plain white circle stays perfectly still: small in the first second, medium in the second, large in the third.
No texture, no grain, no gradients, no lighting changes. No audio.
```

The provider writes an AI-content label with a generation ID into the file, so the committed fixture is an ffmpeg-made equivalent instead; its command is in [the fixture README](../shared/fixtures/README.md). Flat colours are easier for a model to get right than digits or text, and easy to check: take frames at 0.5, 1.5 and 2.5 seconds and look for red, green and blue.

## Reproducing the setup

1. **Database.** A throwaway PostgreSQL 18 container on a loopback port, for example `docker run -d --name <name> -e POSTGRES_USER=media -e POSTGRES_PASSWORD=<throwaway> -e POSTGRES_DB=media -p 127.0.0.1:<port>:5432 postgres:18`.
2. **Tunnel first.** `cloudflared tunnel --no-autoupdate --url http://127.0.0.1:<service port>` prints a temporary `https://<words>.trycloudflare.com` origin. Start it before the service, because `PUBLIC_ORIGIN` must equal that origin: the upload page's POST checks `Origin` against it, and links are built from it. Restarting the service keeps the address; restarting cloudflared gives a new one.
3. **Service env file** in `.local/` (ignored): `MEDIA_PROVIDER=fake`, `PUBLIC_ORIGIN=<tunnel origin>`, `DATABASE_URL` to the container, a `PORT`, and freshly generated `ADMIN_BEARER_TOKEN`, `OPENROUTER_KEY_ENCRYPTION_SECRET` and `PLAYBACK_SIGNING_SECRET` (see `shared/.env.example`). Never a real OpenRouter key.
4. **Run it** from `shared/`: `node --env-file=<env file> src/db/migrate.ts`, then `node --env-file=<env file> src/main.ts`.
5. **One test user** through `POST /admin/users` (see [ADMIN.md](ADMIN.md)); keep its key in a `.local/` file and give the owner the file's path. The owner adds the connector with the URL `<tunnel origin>/mcp` and the key.
6. **Driving the phone over ADB** (USB debugging on): `adb exec-out screencap -p > shot.png` to see the screen; `adb shell input tap <x> <y>`; `adb shell input text <text>` with spaces written as `%s` and no quotes or shell characters; `adb shell input keyevent 279` pastes the clipboard and `keyevent 4` goes back (it also hides the keyboard). Push test images with `adb push` into a folder under `/sdcard/Download/` so the Files picker lists them, and send a media-scan broadcast so the gallery sees them.
7. **Cleanup.** Stop the tunnel and the service, remove the container, delete the `.local/` env and key files and the test images on the phone; the owner removes the connector.
