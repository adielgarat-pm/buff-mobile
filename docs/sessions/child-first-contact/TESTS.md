# TESTS — pkg/child-first-contact

Pass/fail per chunk. Hat-1 = jest/tsc/i18n (CC). Hat-3 = emulator adb (CC). Hat-4 = real device / auth-gated (Adi). Web parity = `npm run web` + preview tools. Values re-check at each exit (not just SPEC text).

## C1

### Hat-1 (CC) — ✅ all green (2026-12-03)
- [x] `rankMissionsByProximity` unit tests: order by distance-to-now; timeless tasks last; tie → earlier clock; **matches `pickFirstMission` for rank[0]** (ran the existing `pickFirstMission.test.ts` too — 15/15).
- [x] Degrade matrix: 0 tasks → no choice, moment still completes/skips; 1 task → shown, no "choose" affordance; 1-timed + rest untimed → default = timed; all-untimed → stable first, no crash. (Covered in both `pickFirstMission.test.ts` and `FirstContactMoment.test.tsx`.)
- [x] `useFirstContactSeen(childId)`: per-**childId** key; mark-on-shown (does not self-hide); failed read shows once; failed write does not re-block. (7/7)
- [x] `FirstContactGate`: renders only on a child surface; null childId / seen / loading → no moment, no fetch; zero visible task → no moment and one-shot preserved. (6/6)
- [x] tsc clean (exit 0); i18n keys present (en + he, parity check green); no-raw-alert clean. Full suite 172 suites / 1418 tests.

### Hat-3 / Reachability (CC where possible, Rule 11)
- [ ] **Full first-touch path** (no dev shortcuts): day-1 reminder push → tap → reset into View-as-Child → `ChildTabs` mounts → `child_first_open` → **FirstContactGate shows the moment** on the right child. (Links C1 to next-day-handoff.)
- [ ] Two children in one family: each child gets their own first-contact moment (per-childId flag, not per-family).
- [ ] Skip path: dismiss / skip → dashboard fully usable, moment never re-blocks.
- [ ] Choice consequence: picking option B highlights B as the single "now" card.

### Web parity
- [ ] AsyncStorage persists to localStorage; flag survives reload; moment shows once on web.
- [ ] RTL (Hebrew): overlay + chips mirror (reuse `ChildAccessStep` `isRTL`).

### Hat-4 (Adi)
- [ ] Live auth-gated run on Android + web: real child first-open → moment appears, child taps the chosen task, first organic `first_task_complete` records.

### Values re-check (against implemented behavior)
- [ ] 9/9 still pass — especially P2 skip = empathy (no penalty/sad buddy) and P3 child makes the choice.

## C3
- [ ] `start_choice_shown/made`, `buddy_intro_shown/named` fire on real paths; deduped sensibly; `child_id`/`familyId` correct.
- [ ] `child-first-contact-funnel.sql` dry-runs clean on prod; derives child-action-after-moment within the window; excludes day-0 seed.
- [ ] No schema change (free-text event type).

## C2
- [ ] Junior band sees buddy intro; teen band never does; `band` deterministic at first render (no teen flash).
- [ ] 1-tap name from 3 suggestions writes `buddy_name`; skip leaves default; `BuddyNameModal` reused with no settings-screen dependency.
- [ ] Buddy moment never gates the start choice.
