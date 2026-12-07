# STATUS — pkg/teen-new-quests-push

| State | Date | Commit | Tests | Notes |
|---|---|---|---|---|
| Built (code complete) | 2026-12-07 | `04064f7` | 6/6 unit green; tsc clean; scan dry-run → 1 teen (Itay) | Branch `pkg/teen-new-quests-push` off `origin/main`, PR #540. |
| **ACTIVATED in prod + E2E PASS** | 2026-12-07 | — | E2E: real delivery to Itay, 1 token, `suppressed_reason=null` | Edge fn v28 deployed; migration 070 applied; cron `scan_for_teen_new_tasks @ */30` live. |

## Activation + E2E result (2026-12-07 07:08 Asia/Jerusalem)
- **Edge fn** `push-notification-fanout` → version 28 ACTIVE (adds `teen_tasks_added`).
- **Migration 070** applied: `scan_for_teen_new_tasks()` + cron `*/30 * * * *` registered.
- **E2E through the real pipeline:** inserted one `teen_tasks_added` for Itay (mirrors scan output) → webhook → fanout processed in ~2s → `recipient_token_count=1`, `suppressed_reason=null`, token NOT pruned. The EN Option A copy ("Your plan, your call") was accepted by Expo (status ok) for Itay's native token. Full chain verified: new type recognized → teen recipient resolved → copy → native dispatch → clean audit.
- **Not torn down on purpose:** the E2E row is identical to the cron's output and consumed today's 24h dedupe slot, so the 15:00 cron will NOT double-send to Itay. Deleting it would break ≤1/day.
- **Finding:** Itay's token (85 days old) is alive — he is reachable. Web path not exercised (0 web subs for Itay); covered structurally by the shared fanout.

## What shipped in code (branch / PR)
- **Client:** `notificationRouter.ts` routes `teen_tasks_added` → `child_dashboard` (open-only). Unit test added.
- **Edge (`push-notification-fanout`):** `teen_tasks_added` added to `KID_RECIPIENT_TYPES`, mapped to `notif_child_reminders`, locked Option A copy (he/en). **Staged in repo; NOT yet deployed to prod.**
- **DB (`070_teen_new_quests_push.sql`):** `scan_for_teen_new_tasks()` + `*/30` cron. **Staged in repo; NOT yet applied to prod.**

## Prod activation (the gated step — order matters)
1. Deploy the edge function first (additive/backward-compatible; no-op until a `teen_tasks_added` row exists).
2. Apply migration 070 (creates the function + activates the cron) → first real pushes begin.
Additive only — no table/column/RLS change → zero existing-user data impact.

## Flags (not fixed here — pre-existing)
- **Duplicate "Itay" profile** (orphan, 0 new tasks) — the known ChildJoin duplicate-profile issue (IN-2026-05-14-03). Excluded by the content gate here; worth a separate cleanup.
- **Token scarcity** — ~5.5% reachability; frame v1 as "capture reachable teens", a complement to ignition, not standalone reactivation.

## Decisions carried from SPEC
- Option A copy LOCKED (Adi 2026-12-06); category + explicit reward framing dropped.
- Teen gate is STRICTER than the UI experience band (excludes known 6–11 gamer-skinned kids).
