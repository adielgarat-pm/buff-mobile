# ROADMAP — pkg/child-first-contact

Build order **C1 → C3 → C2** (build the choice, make it measurable, then polish the buddy). Each phase: CC shows plan → Adi `approved, proceed` → chunk-by-chunk diffs → TESTS → exit deliverables in one commit. Next phase only if tests pass.

## C1 — FirstContactGate + coaching line + anchored choice + single-focus
**Goal:** the first-contact moment appears once per child, offers an anchored start choice with a visible single-focus consequence, and a dismissible parent coaching line. Never blocks; child-alone completes it.
**Key build items (from C1 review, REVIEW.md §7):**
- `rankMissionsByProximity(tasks, now): T[]` extracted beside `pickFirstMission` (same tie-break); default = rank[0], swap options = rank[1..2].
- `FirstContactGate` mounted in `ChildTabs` (single child-app root, where `child_first_open` fires).
- `useFirstContactSeen(childId)` — per-childId AsyncStorage flag, mark-on-shown, failure-resilient.
- Degrade matrix for 0 / 1 / 1-timed / all-untimed tasks.
**Stop condition:** moment shows once per child on both platforms; Reachability path (day1-push → View-as-Child → moment) tested; child-alone path has no dead-end; no regression to UStep6 (`pickFirstMission`).

## C3 — co-design measurement
**Goal:** instrument the moment. Add `start_choice_shown`/`start_choice_made`, `buddy_intro_shown`/`buddy_named`; reuse `child_first_open`/`first_task_complete` for payoff; `scripts/child-first-contact-funnel.sql`.
**Stop condition:** events fire on the real paths; derivation SQL dry-runs clean on prod; no schema change.

## C2 — age-gated buddy moment
**Goal:** junior-only (≈6–11) buddy intro + 1-tap name (reuse `BuddyNameModal`); teen-suppressed; skippable; optional one-line greeting.
**Stop condition:** junior sees it, teen never does; skip is clean; `band` deterministic at render.

## Out of scope (future packages)
Idea D (child-authored reward), Idea C (skin picker at first contact), energy check-in (reuse Vibe Check).
