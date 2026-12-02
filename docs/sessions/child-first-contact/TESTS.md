# TESTS — pkg/child-first-contact

Pass/fail per chunk. Hat-1 = jest/tsc/i18n (CC). Hat-3 = emulator adb (CC). Hat-4 = real device / auth-gated (Adi). Web parity = `npm run web` + preview tools. Values re-check at each exit (not just SPEC text).

## C1

### Hat-1 (CC)
- [ ] `rankMissionsByProximity` unit tests: order by distance-to-now; timeless tasks last; tie → earlier clock; **matches `pickFirstMission` for rank[0]** (no UStep6 regression — run the existing `pickFirstMission.test.ts` too).
- [ ] Degrade matrix: 0 tasks → no choice, moment still completes/skips; 1 task → shown, no "choose" affordance; 1-timed + rest untimed → default = timed; all-untimed → stable first, no crash.
- [ ] `useFirstContactSeen(childId)`: per-**childId** key; mark-on-shown; a failed AsyncStorage write does not re-block the same session.
- [ ] `FirstContactGate`: renders only when `openedChildId != null` (child surface). Parent (role=parent, not preview) → `openedChildId` null → **no moment** rendered.
- [ ] tsc clean; i18n keys present (en + he); no-raw-alert.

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
