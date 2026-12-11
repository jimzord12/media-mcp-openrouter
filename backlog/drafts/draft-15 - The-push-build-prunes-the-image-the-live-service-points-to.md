---
id: DRAFT-15
title: The push build prunes the image the live service points to
status: Draft
assignee: []
created_date: '2026-12-11T16:25:00Z'
updated_date: '2026-12-11T18:50:35Z'
labels:
  - work-request
  - batch:v1-video-submissions
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Bug Report. Request Source: Release, when a Release fails (Release Batch v1-shared-service, version v1.0.0, found on 11 December 2026 in the read-only diagnosis after the rollback). No Size Score yet: Planning gives it one.

**What the spec says.** The runbook (`docs/DEPLOY.md`, "Verify the Release Candidate's image" and "Northflank: the role, the token, the job and the service") has the owner create the Northflank job `media-mcp-migrate` and the service `media-mcp` from the Release Candidate's verified image by digest: the `build-<SHA>` image of the Batch Branch's last checked commit. The push build's last step, `Prune old build images` (`scripts/prune-build-images.mjs`, `KEEP = 5`), deletes every `build-<SHA>` version of the GHCR package `media-mcp` beyond the newest five, and never a version-tagged one.

**What happened.**
- The owner created the job and the service from the verified image of `5300e66` (`ghcr.io/jimzord12/media-mcp@sha256:90a88e71840d…`).
- Release Readiness then pushed more records-only commits to the Batch Branch. Each push built and pushed another `build-<SHA>` image, and the pruning deleted `5300e66`'s.
- The service and the job still point at that deleted digest.

**Evidence.**
- `POST /v1/projects/default/services/media-mcp/resume` at 16:18:19 UTC answered HTTP 404, `nf-external-image-not-found` ("The external image could not be found"). The service stayed unserved and was paused again at 16:18:39 UTC.
- An anonymous registry `HEAD` of `ghcr.io/v2/jimzord12/media-mcp/manifests/sha256:90a88e71840d306a768f8858a4c24ae7d41a0f9d932b9544df247286ba3a5b02` at about 16:19 UTC answered 404.
- The package's tags at that time: `v1.0.0` (manifest `sha256:4b0198be…`, HEAD 200) and five `build-<SHA>` tags (`af38891`, `c11dc76`, `1a971f1`, `6989aab`, `cd62d0e`). That is exactly the five the prune keeps.

**Effect.**
- The "verified image" the owner sets Northflank up from can be deleted before the deploy, by commits Release itself makes on the Batch Branch.
- A resume or restart of the service before a deploy fails.
- The migration job cannot run from its own image either.
- The deploy itself is probably unaffected: it switches the service to the version's own image, which pruning keeps.
- A rollback uses the version tag's image, so it is unaffected.

**Fix options, not chosen here:**
1. Never prune the image the Northflank service or job currently runs.
2. Never prune the Release Candidate's image, for example the `build-<SHA>` of a commit that a version tag or an open Release points at.
3. Prune only on pushes that change code, not on records-only pushes.
4. Change the runbook so the owner creates the service and the job from the version's own image, after Version Tagging, instead of from a `build-<SHA>` image.

This does not block the deploy of the fix release: the deploy switches the image to the version's own, which exists.
<!-- SECTION:DESCRIPTION:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Planning Intake of Release Batch v1-video-submissions, 11 December 2026, Product Analyst. Planning Input Kind: Bug Report (the runbook and the push build already describe the wanted behaviour: the verified image the owner sets Northflank up from must exist until the deploy; pruning breaks it). Request Source: Release (Release Batch v1-shared-service, v1.0.0). Duplicates: none in the batch or the Work Request Pool (DRAFT-14 of v1-deploy-fix is the paused-service read, a different fault). Owner-approved Spec carried out: none; the runbook (docs/DEPLOY.md) and the push build come from the Approved Spec of v1-shared-service, which the owner approved, but the request fixes behaviour, it does not carry out a decision. Size Score: 2 (two or three Tasks: the prune or runbook fix the Solutions Architect chooses, with its tests, and the runbook text; option 1 or 2 would also need the Northflank or Git lookup it depends on). Fix options stay open: a technical choice, the Solutions Architect's. Batch Planning Path: Feature Request (the strictest kind in the batch); this request's part of the spec is a Delta Spec (expected against actual behaviour), and the Intent Interview and Option Shaping ask nothing about it. Full record: docs/specs/v1-video-submissions/planning-intake.md.
<!-- SECTION:NOTES:END -->
