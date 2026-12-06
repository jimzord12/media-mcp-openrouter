# A generated media file can carry provider metadata that identifies the generation

- **Status:** done
- **Raised by:** team lead, TASK-2 (fixture playback), 2026-12-06
- **Decided by:** owner, 2026-12-06, accepted. Carried out in the Company protocol's "Before pushing" rule and the team-lead profile, by pull request #55

## Problem

The owner supplied an MP4 generated on a provider, to be bundled in the public repository byte for byte. Its size and hash matched the brief, and the brief called it safe to publish. The file's `udta/meta` atom held an AI-content label written by the provider: a provider code, an ID of that one generation, and two signature blobs. The provider can map that ID to the request, and so to the account that paid for it. The rule "read the whole diff for secrets and private identifiers before pushing" does not catch this, because a binary file shows nothing in a diff. It was found only because the team lead printed the file's readable strings before copying it.

## Proposal

Add one line to the "Before pushing" rule in the Company protocol: for a binary file new in the diff (video, image, audio, PDF), read its embedded metadata before the first push, for example its readable strings or `ffprobe -show_format -show_streams`, and treat a generation ID, account ID, device name, location or author field as a private identifier. Prefer media produced by a committed, deterministic command (for example ffmpeg's `lavfi` sources) over media downloaded from a provider, so there is nothing to inspect.

Alternative considered: a CI check that fails on known metadata keys. It would only know the keys someone thought of, and it runs after the push, when the file is already public.
