# ROADMAP — pkg/next-day-handoff

Ship chunk-by-chunk; diff + approval between chunks. Recommended order puts the cheap, OTA-able win and its measurement before the schema change.

## Phase C1 — Deep-link the reminder into View-as-Child
- `notificationRouter`: add `day1_routine_reminder` → `child_preview`.
- Dispatcher: `child_preview` → reset to `ParentApp/ParentDashboard` with `previewChildId` (reuse UStep8 shape + the existing `ParentDashboardScreen:591` consumer).
- Handle the cold-start hydration race (defer preview entry until `profile` + `children` ready).
- Verify fanout payload carries `child_id` for this type.
- **Stop:** §2a (cold) + §3 (Android evidence) + §4 (web) pass. Client-only → OTA-able.

## Phase C3 — Measure the handoff
- `handoff_deeplink_opened`, `child_action_after_handoff` via `logOnboardingEvent` (no schema change).
- **Stop:** events fire correctly in §1 + show up on the admin board.

## Phase C2 — "When tomorrow?" anchor (schema change — Adi gate)
- Migration: `profiles.day1_reminder_window` (text, nullable; null = current behavior).
- `ChildAccessStep`: skippable 3-chip row; persist + log.
- `scan_day1_routine_reminder` (065): schedule to the chosen window; null → earliest-task fallback.
- **Stop:** §5 + the C2 scan tests pass; migration additive/backward-compatible confirmed.

## Gate before any of this
#524 merged + its P1 token ask live (else reminders don't send). See SPEC §7.
