# Milestone Map Review, Round 1: Release Batch v1-video-submissions

A fresh Reviewer (the `reviewer` profile), started by the Manager at about 19:44 UTC on 11 December 2026, reviewed `milestone-map.md` at `db222f2` against the Approved Spec, and checked the map's claims about the code. Line numbers refer to `db222f2`.

**Verdict:** APPROVE. **Required: 0, Optional: 6, Nit: 1.**

**Criteria:** section 5 of the spec has 34: R1 to R4, V1 to V22, M1 to M8. Milestone 1 has R1 to R4 and M1 to M8 (12; M8 shown live in Release). Milestone 2 has V2, V3, V5 to V14, V16 and V22 (14). Milestone 3 has V1, V4, V15 and V17 to V21 (8; V20 shown live in Release). None is missing or doubled.

**Order:** 1, 2, 3, with no cycle. Milestone 2 depends on 1 (V22's grants and M1's two-role setup), and 3 on 2. Milestone 1 builds nothing on the others. Milestone 1 first departs from the literal "riskiest first" rule but meets its reason, as the map's line 82 says.

**Task limit:** about 3, 6 and 5 Tasks, all within 8. **Spec sections:** 4.1 to 4.5, 6 and 7 are each delivered by a Milestone or by Release.

**Code claims checked and true:** `KEEP = 5`; `GITHUB_API_URL` accepts `http://127.0.0.1`; `noActiveJobs` at `key-store.ts:21` and `service.ts:46`; `claim(…, tx)` takes a transaction and `releaseConsumed` does not; `SMOKE_CHECK_COUNTS` (line 106) and `SMOKE_CHECK_LINE` (line 600); C21 (line 3047); `SMOKE_RUN_ID` at three places in `release.yml`; the hand casts in `users/service.ts:46` and `logger.ts:39`.

## Optional

**MR1-1. Section 2 line 43, and section 4.** Milestone 2 must change `shared/scripts/smoke-live.mjs`, which the map gives to Milestone 3 only. Milestone 2 registers `generate_video`, and smoke check 5 requires an exact tool count (`smoke-live.mjs:342`, 9 names at lines 25 to 35). `smoke-live.spec.ts` runs that script against the real service, so once `generate_video` exists, check 5 fails in every full run and Milestone 2's suite goes red. `shared/tests/unit/app.spec.ts:104` also asserts the exact ordered tool list. **Fix:** Milestone 2 adds `generate_video` to `TOOL_NAMES` (10) and to `app.spec.ts`'s list; Milestone 3 adds `list_video_models` (11). Add `shared/scripts/smoke-live.mjs` (Milestones 2 and 3) to section 4.

**MR1-2. Section 1 line 22, and section 4.** Milestone 2 must touch `openrouter/client.ts`. Spec 4.2 adds `submitVideo` to the `OpenRouterClient` seam (`client.ts:61`), which `createOpenRouterClient` (`client.ts:93`) implements, so a fake `submitVideo` cannot pass typecheck unless the real client gets one too. A stub that throws would let a `MEDIA_PROVIDER=openrouter` request reserve a real job and leave it `reserved` until DRAFT-8. **Fix:** say how Milestone 2 extends the seam, for example a placeholder real `submitVideo`, with `generate_video` refusing before the reservation when the provider is `openrouter` until Milestone 3. List `client.ts` (Milestones 2 and 3) in section 4.

**MR1-3. Section 1 line 21.** The map says the fixture completer touches `videos/fixture-jobs.ts`. That file is `mobile_fixture`'s service over `fixture_jobs`, with no clock and no states, and `chosen-option.md:50` says it stays as it is. **Fix:** the completer is new code in the new `video_jobs` service, beside the reservation, taking the injected clock.

**MR1-4. Section 2 line 44, Milestone 3's risks.** The real call depends on something outside the code: the owner's test key, which `docs/OWNER-PREFERENCES.md:106` places in `.local/` on the owner's machine with an expiry of 9 December 2026. **Fix:** name in Milestone 3's risks where the key comes from and where the call runs, before that Task's Research.

*Manager's note:* the preferences line is out of date. The owner's experiment package of 11 December 2026 put a new test key, with a hard limit of 5 USD and an expiry of 18 December 2026, on the `media-mcp-openrouter` cloud environment for host `openrouter.ai`; the proxy adds it to requests from a cloud session on that environment. The risk line names that instead (decision 19).

**MR1-5. Section 2 lines 43 and 44, section 3 line 84.** Milestone 2 builds step 1's fingerprint conflict, step 4.4's re-lookup and step 2's model refusal for text, whose criteria (V4, V1) sit in Milestone 3 because each also needs images. Milestone 2's Review then sees code no criterion of its own proves, and Milestone 3's Review judges code Milestone 2 merged. **Fix:** keep the criteria in Milestone 3; Milestone 2's proof idea says its tests also cover the text cases of V1 and V4, which Milestone 3 extends.

**MR1-6. Section 2 line 75.** "Forty criteria" is wrong: 4 + 8 + 22 is 34. **Fix:** "Thirty-four criteria".

## Nit

**MR1-7. Section 2 line 44, section 4 line 90.** Milestone 3's runbook change is described as the phone check only, but section 4.4 also replaces the sentence "The smoke user needs no OpenRouter key" (`DEPLOY.md:226`). **Fix:** name it, and add `tests/deploy-runbook.test.mjs` (Milestones 1 and 3) to section 4.

**Friction the Reviewer noted:** the brief's verdict words (`APPROVE` / `CHANGES REQUIRED`) differ from the role's report template (`CHANGES NEEDED`).
