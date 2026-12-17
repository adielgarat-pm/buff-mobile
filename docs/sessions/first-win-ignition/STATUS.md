# First-Win Ignition — Status

## 🛑 STOP — package is already shipped (found 2026-12-17, code inspection)
The mechanism this package specced is **already live on main**, do NOT rebuild:
- `UStep6_FirstTask.tsx` — in-session co-completion ("do the first mission together now"),
  presence-gated, write-then-celebrate, skippable, kid-as-actor. Wired in RootNavigator.
  Shipped #345 + #495.
- `src/lib/firstWinTelemetry.ts` — first-win telemetry (`child_first_open`,
  `first_task_complete`, `isFirstCountedCompletion`). Shipped #484. **Counts the first
  ORGANIC win — `onboarding_first_task` (the UStep6 seed) is deliberately EXCLUDED.**
- `ResumeHandoffBanner.tsx` — the re-entry point, mounted on ParentDashboard (line 651):
  never-activated child → one-tap share join link. Shipped #345. + concierge #497.
- Day-1 reachability #524; an active `child-first-contact` thread (C1/C3) on main is
  CONTINUING this exact problem — likely another session owns it (collision risk).

**CLOSED as diagnosis, no build (Adi 2026-12-17).** Live funnel run (Section 2 of
`first-win-funnel.sql`) → `deliverables/LIVE_FUNNEL_DIAGNOSIS.md`. Verdict: only 13
families/90d reach UStep6; **volume is the binding constraint**, web co-completion is dead
(0 web seed wins). KPI plan reordered to acquisition-first. Build steps below void. One
small optional follow-up logged: the dead web "together" moment (~4 families/90d).

| Phase | State | Date | Commit | Tests | Notes |
|---|---|---|---|---|---|
| 0 — Diagnosis + SPEC | ⚠️ superseded | 2026-12-17 | (branch) | — | SPEC written, THEN code inspection found the feature already shipped (see STOP above). Funnel finding stands (59→26; web 21% vs android 60%) but the fix exists. |
| 1 — Behavior Contract locked | ⏳ awaiting Adi | — | — | — | Open UX/scope decisions below. Needs Adi before code. |
| 2 — First-win telemetry | ⬜ planned | — | — | — | Event: platform · in-session vs later · time-to-first-win. Backend-arch = CC. |
| 3 — In-session co-completion | ⬜ planned | — | — | — | End-of-onboarding "do one together now"; kid as actor; BUDDY celebration. UX = Adi. |
| 4 — Web→native branch | ⬜ planned | — | — | — | Route web handoff to native install / smart join link (#301). |
| 5 — 48h fallback (phase 2) | ⬜ deferred | — | — | — | Email nudge (not push: ~5.5% reachability). Likely its own pkg. |
| 6 — Exit | ⬜ planned | — | — | — | SPEC_SYNC updates, STATUS, Values re-check vs final UX, RELEASE_QUEUE at merge. |

## Decisions
1. ✅ **Skippable (Adi 2026-12-17).** No onboarding friction. Skip is not a dead end — it
   arms the re-entry points (flag below).
2. ✅ **Web = win first, then install (Adi 2026-12-17).** Complete the first win on web, THEN
   offer native install. Never gate the win behind the install wall.

### 🚩 Flagged design item (Adi asked to mark) — ignition re-entry points
Because onboarding is skippable, the first-win moment must be **re-offerable elsewhere** —
ignition is a family *state* (child+tasks, 0 completions), not a one-shot screen. Candidate
surfaces: persistent parent-dashboard card, next-open re-prompt, 48h email, child-side hook;
auto-clears on first completion. v1 scope + per-surface frequency/tone = open. See SPEC
§"Ignition re-entry points".

3. ✅ **Kid is the actor (Adi 2026-12-17).** The child must tap — parent's device or own.
   Nothing fictitious. Warm "hand it to [kid]" handoff; no kid login required.
4. ✅ **Target: +20% on every current parameter (Adi 2026-12-17)** — acquisition, retention,
   kid-connection. See `deliverables/KPI_ACTION_PLAN.md`.

## Notes
- Runs in a docs-only worktree (`C:/Users/adiel/wt-first-win-ignition`); no node_modules yet.
  When code starts, set up the worktree junction per `reference_web_verify_sibling_worktree`
  (and heed `feedback_worktree_node_modules_junction` on removal).
- Plan Mode: no code until Adi says `approved, proceed`.
