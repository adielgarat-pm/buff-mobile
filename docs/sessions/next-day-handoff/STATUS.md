# STATUS — pkg/next-day-handoff

Branch `pkg/next-day-handoff` (from `origin/main` @ `2a7df22`). Adi: "start developing" 2026-12-01; PR tonight.

| Phase | State | Commit | Tests | Notes |
|---|---|---|---|---|
| C1a — resolver + in-app dispatch → View-as-Child | ✅ built | (this commit) | jest 7/7 + tsc green | `child_preview` action + `day1_routine_reminder` case; bell-row tap enters View-as-Child via `previewChildId`. Migration-free, OTA-able. In-app path only. |
| **C1b — system-tray tap → navigation bridge** | 🚩 **flagged, NOT built** | — | — | **The primary next-day value.** No push-response listener exists today (IN-2026-12-01-01). New app-wide, native, cross-cutting infra → needs its own chunk + Hat-4 evidence. **Awaiting Adi go.** |
| C3 — measure handoff | ⏸ deferred | — | — | Worth wiring only once C1b lands (the tray path is the one to measure). `day1_push_opened` already in the event union. |
| C2 — "when tomorrow" anchor | ⏸ held | — | — | Schema add (`day1_reminder_window`) — **Adi gate**, not started per the no-schema-without-approval rule. |

## Why C1 stopped at the in-app half
Building C1a revealed that tapping a **system push** routes nowhere today — only the in-app bell feed consumes `resolveRouteAction` (IN-2026-12-01-01). Shipping a brand-new app-wide notification-response listener unverified (no device, Adi away) would risk every notification type (Rule 12). So: built the safe, pure, tested core; flagged the tray-bridge (C1b) as the real decision.

## Verification done
- jest: `src/lib/__tests__/nextDayHandoffRouting.test.ts` 3/3 + existing routing 4/4. `npx tsc --noEmit` exit 0.
- NOT done: Rule 11 first-touch (needs C1b + a device), web parity, Hat-4. The in-app path is unit-verified only.

## Gate
Runtime reach still depends on #524 merged + its P1 token ask live (SPEC §7). This branch is independent code-wise, but produces no user-visible next-day behavior until C1b + #524.

## Open for Adi (SPEC §8 + this session)
1. **C1b:** approve building the tray→nav bridge (native, needs Hat-4), or hold.
2. Approve schema add for C2 + pick send-window times.
3. Confirm sequencing after #524.
4. Copy direction (final via humanizer + Gemini).

## Open for Adi (SPEC §8)
1. Approve package + chunk order (C1 → C3 → C2).
2. Approve schema add for C2.
3. Pick morning / after-school / before-dinner send windows.
4. Confirm sequencing after #524.
5. Copy direction (final via humanizer + Gemini).
