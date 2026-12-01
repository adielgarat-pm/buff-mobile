# TESTS — pkg/next-day-handoff

> The hard part here is **testing a next-day cron push without waiting a day**, and proving the
> first-touch path (Rule 11) + native-path evidence (Rule 12). This file is "how we verify," not
> just pass/fail. Nothing is "done" on typecheck + web alone (Rule 12).

## 0. The testability problem (read first)
`day1_routine_reminder` fires from a `*/30` cron (migration 065) for families created 12–44h ago, to a tokened parent, in a tz window. You cannot click a button and watch it fire. **Before any manual test we need an on-demand trigger** — one of:
- (preferred) a dev-only RPC / edge-function invoke that runs `scan_day1_routine_reminder` for **one seeded family id now**, ignoring the 12–44h gate; or
- a seeded family whose `created_at` is back-dated into the window and whose scheduled window = the next `*/30` tick.
Flag to Adi: this trigger is test infrastructure, not shipped behavior. Without it, C1 can only be unit-tested + verified via a simulated push, and the true end-to-end waits for a real next-day fire.

## 1. Unit / Jest (fast, CI)
- `resolveRouteAction({type:'day1_routine_reminder', child_id})` → `{kind:'child_preview', childId}`. Add to `notificationRouter` tests.
- `child_preview` dispatch builds the **exact** `ParentApp → ParentDashboard → {previewChildId}` reset shape (snapshot vs UStep8's).
- C2 window-selection: anchor enum → concrete send window; null → earliest-task fallback (unchanged).
- Scan SQL (C2): seed families with/without `day1_reminder_window`, assert the scan picks the right send time and still excludes out-of-window / tokenless / already-sent families.
- C3: `handoff_deeplink_opened` logged on preview-entry-from-push only (not from the dashboard tap path); `child_action_after_handoff` fires on organic (non-`onboarding_first_task`) progress within N h.

## 2. Reachability — first-touch end-to-end (Rule 11, NO dev shortcuts)
The feature exists only if this passes. **Entry point = a real delivered push. No `navigate()` from a test screen, no injected route, no direct `enterChildPreview` call.**

Seed: a test family created "yesterday", parent **tokened**, one child with routine tasks, scheduled window = now (via the §0 trigger).
1. Fire the scan → a real push arrives on the device/browser.
2. **Tap the push** in three app states, each its own run:
   - **a. Cold / killed** (the majority case — parent closed the app last night): app launches → must land **in View-as-Child on the child's dashboard**, not the parent dashboard. This is the hydration-race case.
   - **b. Backgrounded.**
   - **c. Foregrounded** (parent happens to be in-app).
3. Verify: `viewMode === 'child'`, correct `previewChildId`, child's routine visible, `handoff_deeplink_opened` written.
4. Negative: tap with a **deleted/again child id** → no crash, graceful no-op (the `children.find` guard).
5. Pause Mode active → the reminder must **not** have sent (existing push gate) — verify suppression upstream.

## 3. Native-path evidence (Rule 12) — Android
- Pixel_7 via `metro_acquire`. Capture **logcat + screenshot** of the cold-start tapped-push landing in View-as-Child. tsc/jest/web do NOT count as evidence for the native route.

## 4. Web parity (PWA)
- `npm run web`; register web push; fire the scan; **tap the browser notification**; confirm the PWA routes to dashboard + enters preview. Confirm the **data payload survives web-push** (Android Chrome). Note iOS-PWA = no push (documented gap).

## 5. C2 UI
- `ChildAccessStep`: the anchor row renders below the 3 cards, is skippable, writes `day1_reminder_window`, logs the choice; RTL correct; does not block the access-mode selection or the abandon event.

## 6. Values re-check (post-implementation, per TESTS discipline)
- [ ] No failure-count / shame copy anywhere in the reminder or landing.
- [ ] Landing is the child's own routine in their theme/language (not parent chrome).
- [ ] Decline/skip of the anchor is silent, no re-ask.
- [ ] Pause Mode suppresses the reminder.
- [ ] Values check passed for this package.

## 7. Hat-4 (Adi, real device)
- Real next-day fire (or §0 trigger) on a physical Android: receive → tap from cold → land in View-as-Child. Screenshot back to the loop.

## Exit criteria
All of §1 green; §2a (cold start) + §3 evidence captured on Android; §4 passed on web; §6 checklist ticked; STATUS.md + SPEC_SYNC rows written in the same commit.
