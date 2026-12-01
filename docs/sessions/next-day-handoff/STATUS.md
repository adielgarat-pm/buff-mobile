# STATUS — pkg/next-day-handoff

Branch `pkg/next-day-handoff` (from `origin/main` @ `2a7df22`). Adi: "start developing" 2026-12-01; PR tonight.

**Package CODE-COMPLETE 2026-12-01** — all chunks built (C1a, C1b native, C1b web, C2, C3), 7 commits, NOT pushed. Migration 069 APPLIED to prod. jest + tsc green throughout. Remaining = Adi's: open the PR (ships the client); Hat-4 device/web verification of the real tapped-push → View-as-Child (Rule 12, see IN-2026-12-01-02 for the web manual steps); confirm final chip copy via humanizer + Gemini.

| Phase | State | Commit | Tests | Notes |
|---|---|---|---|---|
| C1a — resolver + in-app dispatch → View-as-Child | ✅ built | 89b2a74 | jest + tsc green | `child_preview` action + `day1_routine_reminder` case; bell-row tap enters View-as-Child via `previewChildId`. Migration-free, OTA-able. In-app path only. |
| **C1b — system-tray tap → navigation bridge (native)** | ✅ **built** (Adi "Build C1b" 2026-12-01) | 680e90c | jest 13/13 + tsc green | `navigationRef` + `currentRootRouteName()` attached to the container; `notificationResponseBridge` wires warm (`addNotificationResponseReceivedListener`) + cold-start (`getLastNotificationResponseAsync`) → resolver → `navigationRef`, init'd from `NotificationGate`. Hydration gate = dispatch only when root route is `ParentApp` (children already loaded), 10s fail-open TTL. `child_preview` → `reset` (UStep8 seam); `parent_*` → `navigate`. Also fixes REVIEW F6 for parent-side pushes. **Unverified on device (Rule 12).** |
| **C1b-web — web-push tap parity** | ✅ **built** (Adi "handle the web side" 2026-12-01) | (this commit) | jest 13/13 + tsc green | Extracted shared `notificationResponseBridgeCore.ts`; added `notificationResponseBridge.web.ts` (SW `postMessage` + `?__buffNotif` cold-open param). `service-worker.js` `notificationclick` now routes by `event.notification.data` (the fanout already attaches `{type,child_id}` to the web push too — IN-2026-12-01-02). Same core → same destinations as native. **Runtime-unverified (auth-gated + needs a real web push); manual steps in IN-2026-12-01-02.** |
| **C3 — measure the handoff** | ✅ **built** (Adi "Build C3" 2026-12-01) | (this commit) | jest 16/16 + tsc green; derivation SQL dry-ran clean on prod | `handoff_deeplink_opened` EMITTED from the bridge when a day-1 tap actually dispatches into View-as-Child (a tap leaves no other trace). `child_action_after_handoff` is DERIVED, not emitted: `scripts/next-day-handoff-funnel.sql` correlates it with `daily_progress` (the 6h window excludes the day-0 seed by construction) — the project's "emit only what leaves no trace, derive the rest" pattern. No schema change. |
| **C2 — "when tomorrow" anchor** | ✅ **built in code** (Adi "Start C2" 2026-12-01); **migration NOT applied** | (this commit) | tsc + i18n 5/5 green; scan SQL dry-run OK on prod | `ChildAccessStep` quiet skippable chip row (morning/afternoon/evening, evergreen keys, draft labels) → writes `profiles.day1_reminder_window`; migration `069` adds the column + `scan_day1_routine_reminder` now anchors to the window (NULL = earliest-task default, backward-compatible). Times set by Adi: **08:00 / 17:00 / 20:00**. Chip labels evergreen (Morning / Afternoon / Evening). **Migration `069` APPLIED to prod 2026-12-01** (col `text` + CHECK present, scan runs clean = 0 inserts, `*/30` cron still scheduled). Inert until the client ships + a parent sets a window. |

## C1b — what shipped
Building C1a revealed that tapping a **system push** routed nowhere (only the in-app bell feed consumed `resolveRouteAction` — IN-2026-12-01-01, REVIEW F6). Adi approved building the bridge ("Build C1b", 2026-12-01). What's now wired:
- **`src/navigation/navigationRef.ts`** — `createNavigationContainerRef` so non-React code can drive the one container; `currentRootRouteName()` reports the mounted auth branch. Attached `ref={navigationRef}` on the container in `RootNavigator`.
- **`src/lib/notificationResponseBridge.ts`** — `routeActionToNavigation` (pure, unit-tested) + `initNotificationResponseBridge` (warm listener + cold-start `getLastNotificationResponseAsync` + nav-state flush). Init'd once from `NotificationGate`'s mount effect.
- **Hydration gate:** a parent-app deep link fires only once `currentRootRouteName() === 'ParentApp'`. RootNavigator mounts that branch *after* children load, so the `previewChildId` consumer (ParentDashboard ~L591) always sees a populated child list. Pending action flushed on every nav-state change; dropped after a 10s fail-open TTL (worst case = app opens where it was, i.e. today's behavior).
- **Dispatch seams:** `child_preview` → `reset` into ParentApp/ParentDashboard (byte-for-byte UStep8_Complete's shared-device handoff); `parent_dashboard`/`parent_tasks`/`parent_rewards` → `navigate` (mirrors NotificationFeedScreen). Kid-side `child_dashboard`/`child_rewards` → open-only (deferred).
- **Scope bonus:** parent-side pushes (SOS, reward, activation nudge) now route on a tray tap, not just the day-1 reminder — closes REVIEW F6 on the parent surface.

## Verification done
- jest: `notificationResponseBridge.test.ts` (new) + `nextDayHandoffRouting.test.ts` = 13/13; `NotificationGate.banner` 7/7 (no regression); `npx tsc --noEmit` exit 0.
- **NOT done — pending:** Rule 12 Android device run (the listener + cold-start + reset were not exercised on a device — only the pure layer is unit-verified); web parity (service-worker payload routing — IN-2026-12-01-02); Rule 11 first-touch end-to-end (needs a real next-day cron push + a device).

## Gate
Runtime reach still depends on #524 merged + its P1 token ask live (SPEC §7). This branch is independent code-wise, but produces no user-visible next-day behavior until C1b + #524.

## Open for Adi (SPEC §8 + this session)
1. **C1b built** → needs a **Hat-4 Android device check**: send/trigger a `day1_routine_reminder` push, tap it from the tray (and from a cold kill), confirm it lands in View-as-Child on the right child. (Rule 12 — code is jest+tsc only.) Web parity likewise: see IN-2026-12-01-02 manual steps.
2. **C2 built + migration `069` APPLIED to prod (2026-12-01, verified healthy).**
   - Clock times live: **08:00 / 17:00 / 20:00**. Inert until the client ships (no family has a window set yet).
   - Chip labels evergreen draft (Morning / Afternoon / Evening); final via humanizer + Gemini.
   - Ships to users with the next client build/OTA (your PR).
3. Confirm sequencing after #524.
4. Copy direction (final via humanizer + Gemini).

## Open for Adi (SPEC §8)
1. Approve package + chunk order (C1 → C3 → C2).
2. Approve schema add for C2.
3. Pick morning / after-school / before-dinner send windows.
4. Confirm sequencing after #524.
5. Copy direction (final via humanizer + Gemini).
