# STATUS — pkg/parent-coach-push

| Date | State | Commit | Tests | Notes |
|---|---|---|---|---|
| 2026-12-16 | Phase 0 — reach foundation + win-anchored opt-in (PR open) | (this PR) | tsc 0; jest nudges/push green (15); CoachOptin + PushPrePrompt + OnboardingRoutinePushAsk pass | Token-mint `projectId` fix (the ~65% `get_token` failure) + win-anchored `coach-optin` nudge. Device/preview flow confirmation = Hat-4 (Adi); parent_win copy pending Gemini pass. |

## Phase map (SPEC v2 §7)
- [x] Phase 0 — reach audit + foundation (mint fix) + win-anchored opt-in **(this PR)**
- [ ] Phase 1 — kid-triggered Win Share + reward-approval loop
- [ ] Phase 2 — weekly Mirror email
- [ ] Phase 3 — age-split visibility + on-demand coach screen
- [ ] Phase 4 — push as amplifier (deep-link routing + fanout-to-all-parents + win push)
- [ ] Phase 5 — opt-in pre-prompt polish + retrofit (silent re-register + one win-back)
- [ ] Phase 6 — store listing + measure

## Carried / deferred
- Stale/duplicate `device_tokens` pruning (154 rows / 16 parents) — hygiene, not a reach lever; deferred.
- Canonical-doc sync (INTEGRATION_LEARNINGS projectId-mint lesson, GAP_ANALYSIS, RELEASE_QUEUE row) — at merge.
- parent_win strings → Adi's Gemini/humanizer pass before a release build.
