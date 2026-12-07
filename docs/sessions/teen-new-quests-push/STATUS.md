# STATUS — pkg/teen-new-quests-push

| State | Date | Commit | Tests | Notes |
|---|---|---|---|---|
| Built (code complete, prod activation gated) | 2026-12-07 | _pending_ | 6/6 unit green; tsc clean; scan dry-run → 1 teen (Itay) | Branch `pkg/teen-new-quests-push` off `origin/main`. |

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
