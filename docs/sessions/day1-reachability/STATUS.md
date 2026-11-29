# STATUS — pkg/day1-reachability

Branch `pkg/day1-reachability` (from `origin/main` @ `895e8b6`). Built autonomously 2026-11-29. **Not merged. Nothing deployed/OTA'd. Copy is DRAFT.**

| Phase | State | Commit | Tests | Notes |
|---|---|---|---|---|
| P0 — measure the ask | ✅ built | `e139b2a` | jest 1370 + tsc green | Push funnel mirrored into `onboarding_events` (`push_funnel_step`); family id never reaches Sentry. No schema change. |
| P1a — parent_routine variant | ✅ built | `a798c63` | tsc + prompt tests green | Promises one routine-time reminder; `{{task}}`. Copy **DRAFT** (humanizer+Gemini+Adi pending). |
| P1b — wire UStep6 + UStep8 | ✅ built | `257bd98` | tsc green | Primary slot after first_task_complete; fallback at Complete; one slot/session. |
| P1c — tests | ✅ built | `9ba724e` | 8/8 | Slot selection, unsupported-hides, accept/decline. |
| P1d — Web verification | ◻ partial | — | — | Web bundle compiles + boots clean, **0 console errors** (JS-only change, no new native import). In-flow modal visual + real browser permission dialog **deferred to Adi** — reaching UStep6/8 needs a test family in prod. |
| P2 — Day-1 routine reminder | ✅ built, NOT applied | (pending commit) | code review only | New `scan_day1_routine_reminder` + cron (migration 065) + fanout type/copy. **Migration not applied to prod; fanout not deployed** — awaiting Adi (sends real pushes). |
| Exit — draft PR | ✅ | #524 | — | Branch pushed, draft PR open. |

## P2 — built (Adi chose "build it", 2026-11-29)

`day1_routine_reminder`: fires ONCE the next day, in the 30-min window starting at
the child's first routine task time, in the parent's time zone, to a parent with a
live token, deep-linking (v1: opens the app; precise routine deep-link = follow-up).
Mirrors 059's proven structure.

- **Migration 065** (`scan_day1_routine_reminder` + `*/30` cron) — written, **NOT applied**.
- **Fanout** (`push-notification-fanout`) — type added to PARENT_RECIPIENT_TYPES,
  `notif_activation_nudges` preference, he+en copy (DRAFT). **NOT deployed.**

### Why not applied autonomously
This schedules **real pushes to real parents** next-day — outward-facing and
un-unsendable. Per the schema-change gate + "confirm outward-facing actions", the
apply is Adi's go. Existing-user impact: **additive, near-zero** — the scan only
looks at families created in the last 44h, so no historical family is touched; no
column/table change.

### To go live (Adi)
1. Apply migration 065 (via `apply_migration`).
2. Deploy the `push-notification-fanout` edge function.
3. Finalize the DRAFT push copy (he+en) + the card copy.

### Known v1 limitations (follow-ups, not blockers)
- The card shows the task picked nearest to signup time; the reminder fires at the
  *earliest* task of the day. Usually the same routine, can differ — align later.
- No precise deep-link into the routine yet (opens app; consistent with all other
  types, none of which deep-link).
- tz fallback is Asia/Jerusalem (from 059). New international families set their tz
  at onboarding, so the fallback rarely applies; revisit if a null-tz family appears.

## Open for Adi (before merge/ship)
- Finalize DRAFT copy (`pushPrePrompt.parentRoutine.*`, en+he) via humanizer + Gemini.
- Decide P2 option 1 vs 2.
- Android device check (Hat-4): modal appears after first task + at Complete; "Not now" is one tap; OS dialog fires on accept.
