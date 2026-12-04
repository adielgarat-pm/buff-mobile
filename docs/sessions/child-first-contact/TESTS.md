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
- [x] **Approved by Adi 2026-12-03 (sign-off).** Accepted on Hat-1 green (1418 tests) + widget review of both themes; separate live device run waived. Note: in v1 the pick is ephemeral — tapping the chosen card closes the moment (it does not auto-start the task); the pick→start wiring is C3.

### Values re-check (against implemented behavior)
- [x] 9/9 hold (see STATUS.md § "C1 Values re-check", 2026-12-03) — P2 skip = empathy (× closes, nothing lost, no sad state), P3 the child makes the choice.

## C3 (co-design measurement — `start_choice_*` only; `buddy_*` is C2)
- [x] `start_choice_shown` fires on real render (band + surface), `start_choice_made` on commit (rank_0/1/2) and skip; deduped once per child/session (module-level Set, not a ref — gate unmounts on dismiss); `childId`/`familyId` carried; skipped without a family scope. Covered: `firstContactTelemetry.test.ts` (7) + `FirstContactGate.test.tsx` C3 block (5). Hat-1 green (jest 1430, tsc 0).
- [x] No schema change — both events are free-text `event_type` on `onboarding_events` (confirmed against `logOnboardingEvent`).
- [ ] **Hat-4 (post-deploy, Adi):** `child-first-contact-funnel.sql` run on prod after OTA — set `<C3 deploy date>` in §2; reads qualitatively (tiny N, observational before/after, v1 pick ephemeral). Payoff = first_task_complete within 48h (North Star), not a new event; §1/§3 anchor the 48h to the moment's shown-time. No prod data until the moment has shipped and shown.

## C2
- [ ] Junior band sees buddy intro; teen band never does; `band` deterministic at first render (no teen flash).
- [ ] 1-tap name from 3 suggestions writes `buddy_name`; skip leaves default; `BuddyNameModal` reused with no settings-screen dependency.
- [ ] Buddy moment never gates the start choice.
