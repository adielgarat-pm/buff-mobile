# TESTS — pkg/teen-new-quests-push

## Unit (Hat 1) — green
- `src/lib/__tests__/teenNewQuestsRouting.test.ts` — `teen_tasks_added` → `child_dashboard` (open-only, kid side); neighbouring kid-recipient types (`kid_engagement`, `reward_approved`) and `unknown_type` unchanged. **6/6 pass** (run with the sibling day1 routing suite).
- `npx tsc --noEmit` — no new errors (client change is one additive switch case).

## Scan logic (Hat 1, read-only dry run against prod — no insert)
Ran the `scan_for_teen_new_tasks()` candidate gate as a `SELECT` on prod (2026-12-07). Result: **exactly one** teen targeted — Itay (`age_group 15-18`, gamer skin, inactive since 2026-09-12, 59 parent-added tasks in the last 24h, no prior `teen_tasks_added`). This confirms:
- **Content-trigger:** fires only on real parent-added new work (`created_by_child=false`).
- **Batching:** Itay's 59 task inserts → **one** candidate row → one push (the §4 ⚠️ risk, solved by the scan).
- **Strict teen gate:** all juniors and the 30 no-signal (null-age / non-gamer) legacy kids excluded; the duplicate "Itay" orphan (0 new tasks) excluded by the content gate for free.

## Values Check (BUFF_VALUES — verified against implemented behavior)
- **Pillar 1 (Intrinsic):** copy is Option A ownership — no coins/skins/count/reward dangle. `entity_name=''`; fanout copy for this type uses neither name nor count. **Pass.**
- **Pillar 2 (Positive Coaching):** no counts ("59"), no "you missed", no chase — one invite, then silence. **Pass.**
- **Pillar 3 (Independence):** content-triggered ONLY (never a bare schedule), ≤1/24h, teen-scoped, teen can opt out via `notif_child_reminders`. **Pass** — the two drift-risk lines (reward framing; scheduled nag) are both closed in SQL + copy.

## Platform parity (Android + Web) — structural
- The push is delivered by `push-notification-fanout`, which already dispatches to **native (Expo)** and **web (VAPID)** from the one `notifications` INSERT — parity is inherent, no platform split needed.
- `notificationRouter.ts` is a shared, pure module (no `.android`/`.web`), so tap-routing is identical on both.

## Deferred to device (Hat 3/4 — after prod activation)
- Real end-to-end delivery depends on a live push token. Itay's lone token is 85 days old → likely `DeviceNotRegistered` (fanout auto-prunes); the first real send may silently no-op. Not a bug — re-engagement needs a live token, which needs a recent open.
- Measure **opens within 24h**, not sends (Pillar 3 bans DAU-as-goal).
