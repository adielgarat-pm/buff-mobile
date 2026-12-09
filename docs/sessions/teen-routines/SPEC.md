# Teen Routines — SPEC

> Package `pkg/teen-routines`. Approved directly in chat (Adi, 2026-12-09).
> Trigger: the חגי/שחק onboarding case (see INTEGRATION_LEARNINGS IN-2026-12-09-01).

## Problem

A parent registered a 15-18 teen (goal `planning_org`) and the onboarding
generator produced an **evening "get ready for school" routine** — "pack your
bag using tomorrow's schedule", "lay out tomorrow's clothes" — which reads as a
young child's prep, not a teenager's. Root cause:

- `planning_org` → domain 3 → `MOMENT_FOR_DOMAIN[3]='evening'` → the evening
  routine, whose first two slots (`d3_pack_timetable`, `d1_layout_clothes`) have
  **no teen-appropriate alternative**, and `routineMainDomainBonus` pushes the
  bag-packing step to the top.
- The genuinely teen executive-function tasks existed in the library but sat in
  the "wrong" moment/slots, so they never surfaced.

## Scope (this package)

Fix the goals that fit the single-moment routine model cleanly:

- **planning_org** (domain 3) and **self_management** (domain 6) at **12-18** →
  a new **`evening_ef`** executive-function evening routine.
- **academic_perf** (domain 2 → afternoon): audited, **left unchanged** — its
  afternoon focus routine is already concrete and age-appropriate.
- Clean separation: *academic_perf = afternoon focus · planning_org +
  self_management = evening metacognition.*

**Deferred to a future package (B):** `social_media` (domain 4) and
`life_independence` (domain 7). Their real teen content is thin in the library
**and spans morning/afternoon/evening**, which the single-moment routine model
can't express. B needs a cross-moment "teen day" generation shape — a real
engine extension, out of scope here. (FLAG, see STATUS.)

## The evening_ef routine (concrete + daily + teen)

Design principle (Adi, 2026-12-09): every step is **concrete, daily-repeatable,
and reads as a teenager's** — not abstract ("look at your whole week") and not
conditional ("spread a big assignment"), which a daily anchor can't carry.

| # | Task (he) | id | status | evidence |
|---|---|---|---|---|
| 1 | לכתוב את 1–2 הדברים הכי חשובים למחר | `d6_tomorrow_top` | **new** | HOPS / ADDitude-planner — prioritize + externalize |
| 2 | לכתוב מה הצעד הראשון של המשימה הכי גדולה | `d6_first_step` | **new** | CHP / backward-planning — task initiation |
| 3 | לכוון לעצמך שעון מעורר למחר | `d1_set_alarm` | existing | autonomy, concrete, daily |
| 4 | מסכים כבויים חצי שעה לפני השינה | `d4_screens_off` | existing | AAP — late-night use is the key harmful pathway |
| 5 | להגיד דבר טוב אחד שקרה היום | `d5_one_good_thing` | existing | Grinblat 2025 — the after-moment drives QoL |

Dropped from the teen routine: `d4_charge_outside` (off-domain sleep step, low
teen adherence). Rejected as abstract/conditional: `d6_week_view`,
`d6_spread_assignment`, `d6_plan_tomorrow` (vague "plan").

Evidence base: HOPS (Langberg) and CHP (Evans) — the strongest organization/
planning interventions for adolescents; Grinblat & Rosenblum 2025 — metacognition
(plan/organize + initiate) explains more ADHD quality-of-life than any
time-skill, and the EF profile shifts from behavior-regulation (childhood) to
metacognition (adolescence). See `docs/research/` and the sources in chat.

## Mechanism

- `taskLibrary.ts` — 2 new tasks, domain 6, `timeOfDay:'evening'`,
  `ageBands:['12-14','15-18']`, `baseWeight 3`.
- `routines.ts` — new `RoutineKey` type (`RoutineMoment | 'evening_ef'`); new
  `evening_ef` routine (`moment:'evening'`, 19:30, 10-min spacing, 5
  single-option slots). Shares wind-down steps with the `evening` routine by
  design → slot-id uniqueness is now enforced **per-routine**.
- `generateStarterTasks.ts` — `routineKeyFor(mainDomain, ageGroup, moment?)`:
  teens (12-18) + domain ∈ {3,6} → `evening_ef`; an explicit parent `moment`
  (RoutineEditor) overrides and yields a plain moment routine.

**Age scope decision (Adi, 2026-12-09):** extended to **12-18**, not 15-18 only.
There is no clean adolescence cutoff — WHO adolescence is 10-19, mid-adolescence
(autonomy inflection) ~14-15, and ADHD lags executive age ~30% (Barkley) — so a
fixed 15-18 gate would misfire. The parent can still re-pick tasks in Edit Focus.

## Values Check (3 pillars)

- **Intrinsic Motivation** — ✓ no change to rewards/economy; tasks are
  self-directed micro-actions, not external pressure.
- **Positive Coaching** — ✓ titles are plain, inviting actions with no embedded
  "why" and no failure framing; the day closes on "one good thing" (the
  after-moment lever, Grinblat).
- **Independence-Building** — ✓ strengthened: a teen now gets genuine EF
  scaffolding (prioritize, initiate, self-manage) instead of parent-era prep
  (bag/clothes). Directly serves "the app you outgrow."
- No pillar regressed. ✓

## Platform Parity

Pure TypeScript data + logic — identical on Android (native) and Web. No
platform-split. Verified by the deterministic generator unit tests on both
bundles (same code path).

## Tests

- `typecheck` ✓
- `starterTasks` suites 42/42 ✓ (incl. new `evening_ef` + pre-teen-exclusion tests)
- onboarding/unified + EditFocus: 112/112 across 16 suites ✓

## Proposed (NOT applied — Adi's reviewed docs)

Add `d6_tomorrow_top` / `d6_first_step` to
`docs/sessions/onboarding-starter-tasks/STARTER_TASK_TABLE.md` and a one-line
note in `DOMAIN_RESEARCH.md` §Domain-6. Left for Adi to apply/approve.
