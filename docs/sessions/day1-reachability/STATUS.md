# STATUS — pkg/day1-reachability

Branch `pkg/day1-reachability` (from `origin/main` @ `895e8b6`). Built autonomously 2026-11-29. **Not merged. Nothing deployed/OTA'd. Copy is DRAFT.**

| Phase | State | Commit | Tests | Notes |
|---|---|---|---|---|
| P0 — measure the ask | ✅ built | `e139b2a` | jest 1370 + tsc green | Push funnel mirrored into `onboarding_events` (`push_funnel_step`); family id never reaches Sentry. No schema change. |
| P1a — parent_routine variant | ✅ built | `a798c63` | tsc + prompt tests green | Promises one routine-time reminder; `{{task}}`. Copy **DRAFT** (humanizer+Gemini+Adi pending). |
| P1b — wire UStep6 + UStep8 | ✅ built | `257bd98` | tsc green | Primary slot after first_task_complete; fallback at Complete; one slot/session. |
| P1c — tests | ✅ built | `9ba724e` | 8/8 | Slot selection, unsupported-hides, accept/decline. |
| P1d — Web verification | ◻ partial | — | — | Web bundle compiles + boots clean, **0 console errors** (JS-only change, no new native import). In-flow modal visual + real browser permission dialog **deferred to Adi** — reaching UStep6/8 needs a test family in prod. |
| P2 — Day-1 reminder timing | ⚠️ FINDING | — | — | **See below — needs an Adi decision.** |
| Exit — draft PR | ⏳ | — | — | Branch pushed, draft PR opened, loop stopped. |

## P2 finding — the promise has no backend (decision for Adi)

The P1 card promises "a reminder tomorrow when it's time for {task}." **Nothing in the backend sends a routine-time Day-1 reminder.** The nearest notification types:
- `child_invite_reminder` (migration 059): fires 1–30h after child creation — ~Day-1 — but only when the child has **not** joined/has no login, once, and its content is "invite your child," not the routine. Suppressed when the parent has no token (`all_dead`), which is most families.
- `activation_nudge` (L8) / `kid_engagement`: gated on `scan_disengaged_users` = **5+ days** of inactivity. Far past Day 1.

So P1 gets the token and makes a promise we don't currently keep. **Two options, Adi's call:**
1. **Build it** — a new `day1_routine_reminder` scan + type: ~24h after family creation, at the first routine task's time, to a tokened parent, deep-linking to the routine. This is a **schema + cron change** → not done autonomously (hard stop).
2. **Narrow the promise** — change the card copy to match an existing delivery (e.g. a generic "we'll check in tomorrow"). Weaker, but no backend work.

Recommendation: option 1 — the whole point of getting the token is to keep that specific promise. It's a small, values-safe scan. Flag it as the natural P2 follow-up package.

## Open for Adi (before merge/ship)
- Finalize DRAFT copy (`pushPrePrompt.parentRoutine.*`, en+he) via humanizer + Gemini.
- Decide P2 option 1 vs 2.
- Android device check (Hat-4): modal appears after first task + at Complete; "Not now" is one tap; OS dialog fires on accept.
