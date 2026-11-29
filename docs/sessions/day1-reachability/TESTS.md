# TESTS — pkg/day1-reachability

## Automated (green on branch)
- `src/lib/__tests__/pushTelemetry.funnelMirror.test.ts` (6) — P0 mirror: scope gating, source/variant shape, role fill-in, per-session dedupe, family-switch reset, **family id never reaches Sentry**.
- `src/lib/__tests__/pushTelemetry.test.ts` — existing, unchanged behavior (onboardingFunnel mocked).
- `src/screens/onboarding/unified/__tests__/OnboardingRoutinePushAsk.test.tsx` (8) — P1c: unknown-only eligibility, one-slot-per-session (primary wins / fallback no-ops), accept registers+dismisses, decline quiet, inactive renders nothing.
- Full suite: **1378 passing** (168 suites; +8 from P1c over the 1370 that already included P0's 6), `tsc --noEmit` clean.

## Platform parity
- **Web:** `npm run web` bundles (1803 modules) + boots, **0 console errors**. JS-only change; no new native import; reuses the already-shipped `registerWebPush` path. ✅ compile/boot. ◻ modal visual + browser permission dialog → Adi.
- **Android:** not device-checked (Hat-4). Logic covered by unit tests; modal visual + OS permission dialog → Adi.

## Values Check (per SPEC §4) — re-verified against built behavior
- **Pillar 1:** opt-in, one tap, asked once; reminder is about the child's own routine, no coins/BUFFs. ✅
- **Pillar 2:** no shame/compare/failure copy; "Not now" has no penalty and no same-session re-ask. ✅
- **Pillar 3:** parent-side scaffold ([[feedback_family_tool_parent_always_involved]] — parent is a participant); one-time setup, doesn't grow dependency. P3.2 "no kid voice" is inherent (OS permission on parent device) — flagged, not hidden. ✅

## P2 backend (migration 065 + fanout) — coverage
- **No automated test.** The scan is SQL (pg_cron) and the fanout is a Deno edge
  function — neither is in the jest/tsc scope. Verified by **code review against the
  proven 059 template** (same candidate/eligible/insert structure, same tz + Pause
  gates). Runtime verification needs the migration applied + a seeded Day-1 family
  (Adi, or a controlled test row) → check one `day1_routine_reminder` inserts in the
  task-time window and dispatches to the parent token.

## Not covered / deferred
- End-to-end web walkthrough to the modal (would create a prod test family).
- Android real device (Hat-4).
- P2 backend reminder (does not exist yet — see STATUS).
