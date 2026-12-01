# SPEC — pkg/next-day-handoff

> **Status:** DRAFT for Adi. No code until `approved, proceed`. Plan Mode.
> **Author:** CC (child-onboarding-ideas session), 2026-12-01
> **Slug:** `next-day-handoff`
> **Proposed branch:** `pkg/next-day-handoff` (from fresh `origin/main`)
> **Depends on:** `pkg/day1-reachability` (#524) merged + its P1 token-ask shipped. See §7.

---

## 1. Problem

Adoption is organic-only (no paid acquisition; the product is free except AI). That makes **activation the growth engine, not just a rate** — every family is unbuyable, and only activated families generate the referrals/word-of-mouth that bring the next ones. The single biggest leak is Day-0: ~18/19 parents never return, and the forensic ignition signal is **the kid taking their own first action within ~48h** (`project_kid_own_login_ignition`).

**Why "next-day" specifically — our own data (`onboarding_events`, all history):**

| Local time band | family_created | child_created | steps |
|---|---|---|---|
| Morning 05–11 | 5 | 8 | 16 |
| Afternoon 12–16 | 9 | 11 | 33 |
| Evening 17–20 | 8 | 12 | 30 |
| **Night 21–04** | **12** | **15** | **64** |

Evening+night ≈ **59%** of children created, **66%** of steps. A parent finishing at 22:00–01:00 **cannot** hand the device to a sleeping child, so for the majority the child's first moment must be **scheduled for the next day**, not assumed in-session.

**What already exists (#524, LIVE 2026-11-29):** `day1_routine_reminder` — one push, next day, in the 30-min window starting at the child's first routine task time, in the parent's tz, to a parent **with a live token**. Migration 065 + cron applied; fanout v26 active.

**The two gaps this package closes (verified in code):**
1. **The reminder lands cold.** v1 "just opens the app" (`STATUS.md` P2) — `notificationRouter.resolveRouteAction` has **no `day1_routine_reminder` case**, so a tap falls through to a default app-open on the *parent* dashboard. The parent then has to manually discover "View as child." The reminder's entire promise is *"sit with {name} now, at routine time"* — it should land **inside the child's routine screen (View-as-Child)**, zero navigation.
2. **The reminder fires at a guessed time, not a committed one.** It uses the *earliest task of the day* (known v1 limitation, `STATUS.md`). We never asked the parent **when tomorrow they'll actually sit with the kid**. An explicit "when?" at the access step is both a better schedule and a commitment device (implementation intentions — Gollwitzer).

---

## 2. Scope

### In scope (3 chunks, ship chunk-by-chunk)
| Chunk | What | Risk |
|---|---|---|
| **C1 — Deep-link the reminder into View-as-Child** | Add a `day1_routine_reminder` case to `resolveRouteAction` → a new `child_preview` route action. Dispatch lands on `ParentDashboard` with `previewChildId = data.child_id`, reusing the **existing** consumer at `ParentDashboardScreen.tsx:591` that calls `enterChildPreview`. Fanout already attaches `child_id` (verify payload). No new preview logic. | Low–Med; client + payload. Cold-start hydration race is the real risk (§5 Eng). OTA-able. |
| **C2 — "When tomorrow?" time anchor** | At `ChildAccessStep`, one optional forced-choice: *morning / after school / before dinner* (3 chips, skippable). Persist it; `scan_day1_routine_reminder` (065) schedules the reminder to that window instead of the earliest-task guess. | Med; **schema add** (one column) → Improvement Package gate, Adi approves. Server cron change. |
| **C3 — Measure the handoff** | New events via `logOnboardingEvent`: `handoff_deeplink_opened` (reminder tapped → preview entered) and `child_action_after_handoff` (any *organic*, non-seed `daily_progress` within N hours of the tap). No schema change (`event_type` free text). | ~0 |

### Out of scope (tracked)
- **Making the channel exist** (parent gets a push token at all; email as a fallback channel). That is #524 P1 (token ask, not yet merged) + `pkg/lifecycle-emails` Phase 0 (Resend+DNS, **Adi**). This package improves *what happens when the reminder lands*; its reach is capped by those. See §7.
- **iOS native** (not shipped yet) — N/A.
- Precise in-routine deep-link beyond View-as-Child (land on a specific task). Follow-up.

---

## 3. Design detail

**C1 route (reuses the proven UStep8 path):**
- `notificationRouter.ts`: `case 'day1_routine_reminder': return { kind: 'child_preview', childId: data.child_id }`.
- Dispatcher (the `createNavigationContainerRef` consumer — **verify exact location**, grep shows the mapping is in `notificationRouter`, the dispatch is wired separately): on `child_preview`, `navigationRef.reset({ routes: [{ name: 'ParentApp', params: { screen: 'ParentDashboard', params: { previewChildId: childId } } }] })` — byte-identical to `UStep8_Complete` shared-device reset, which is known to enter preview.
- **Cold start:** the push may launch the app from killed. `enterChildPreview` needs `profile.role==='parent'` and the `children` list loaded (`ParentDashboardScreen:593` does `children.find`). Must defer the preview-entry until auth+children hydrate, or the param is consumed against an empty list and silently no-ops. **This is the load-bearing engineering detail** (see §5, §TESTS).

**C2 anchor:**
- `ChildAccessStep`: below the three access cards, one quiet row — *"When will you two sit down tomorrow?"* → `[ Morning ] [ After school ] [ Before dinner ]`, plus an implicit skip (choosing nothing keeps today's earliest-task behavior). Parent-facing copy; no child screen, no BUDDY.
- Persist: `profiles.day1_reminder_window` (text enum) on the child row — **new column, migration, Adi gate**. `scan_day1_routine_reminder` reads it; null → current earliest-task behavior (fully backward-compatible).
- Maps to a concrete send window per band (exact clock times = Adi/product call).

**Draft copy (EN-first, DRAFT — humanizer + Gemini + Adi before ship):**
> *When will you two sit down tomorrow?* — one quiet reminder then, nothing else.
> `[ Morning ]  [ After school ]  [ Before dinner ]`

**Platform parity:**
| | Android | Web (PWA) |
|---|---|---|
| Push tap → route | FCM data `{type, child_id}` → `resolveRouteAction` → preview | web-push data payload → same resolver → PWA navigates to dashboard+preview |
| Anchor UI | RN chips | same component |
| Limitation | — | iOS Safari non-PWA: no web push → reminder never sends (channel gap, not this pkg). Verify data payload survives web-push on Android Chrome. |
| Verify | Pixel_7 via `metro_acquire`, real tapped push | `npm run web` + preview tools, real browser push |

---

## 4. Values Check

**P1 — Intrinsic Motivation.** (1) Wanted without virtual reward? Yes — it opens the kid's own routine, no coins. (2) Toward a reward they chose? Neutral/supportive — keeps the routine alive so chosen rewards stay reachable. (3) "I want" vs "I have to"? Parent-side opt-in; the kid's moment is an invitation, not a summons.
**P2 — Positive Coaching.** (1) Shame/compare/failure-count? No — "sit down together," never "you missed yesterday." (2) Decline = empathy? Yes — skipping the anchor is silent, no re-ask. (3) Suffering/loss mechanic? No. Pause Mode still suppresses all push (existing gate — **verify the day1 reminder honors it**).
**P3 — Independence-Building.** (1) More capable without the app? It's a Phase-1 scaffold (parent+app remind) meant to fade. (2) Kid voice? The **anchor is parent-side** (an OS reminder on the parent's device) — same honest note as #524: no kid voice here by nature. The kid's voice lives in the *landing* (their routine, their screen). (3) Necessary in 6 months? It's one-time setup; doesn't grow.
**Result: passes.** Same flagged note as #524 (P3.2 parent-side permission).

---

## 5. Multi-discipline review

**Product / Growth.** ✅ Highest-leverage increment that touches activation *and* the organic-growth loop in one change, mostly reusing shipped code. ⚠️ Impact is **capped by reach** — if the parent has no token, nothing fires (2/7 pre-#524). Honest expectation: this raises *conversion of the reminders that do send*, not the number sent. **Ask:** sequence after #524 P1 merges, or impact is invisible.

**UX / Design.** ✅ Zero-nav landing in the exact moment the copy promised is a textbook first-touch win. ⚠️ Cold-start to View-as-Child can flash the parent dashboard before the swap — needs a clean transition (no flicker, same as UStep8). ⚠️ The anchor must not become a 4th decision that overwhelms the access step — keep it one skippable row, visually secondary.

**Child psychology / Values.** ✅ Parent-coached, body-double landing, no counts. ⚠️ The kid sees their routine screen "cold" the next day — pair with the §Idea note: a one-line BUDDY presence line on first contact would warm it (that's P2 of the child-onboarding ideas doc, not this pkg). Keep scope honest.

**Engineering / Architecture.** ✅ Reuses `enterChildPreview` + the `previewChildId` param consumer — no new mode logic. ⚠️ **Cold-start hydration race is the top risk**: preview entry must wait for `profile` + `children`. ⚠️ Confirm the push-dispatch wiring location (notificationRouter maps; the ref-dispatch is elsewhere) and that web-push delivers a data payload the same resolver reads. ⚠️ C2 adds a column → migration via `apply_migration`, additive, backward-compatible (null = old behavior).

**Data / Analytics.** ✅ C3 closes the one real gap (does the landing produce a kid action?). ⚠️ Volume is tiny (~46 children/5mo) — treat as a **mechanism bet watched qualitatively** on the admin board, not a powered A/B. Define the window N (e.g. 6h) with Adi.

**QA / Reachability (Rule 11/12).** ⚠️ A next-day cron push is hard to test without waiting 24h — need an on-demand scan trigger for a seeded family (§TESTS). The feature is "done" only when a **real tapped push** lands in View-as-Child on Android *and* web, from a cold start — no dev shortcuts.

**Privacy / Security.** ✅ Push payload carries only `{type, child_id, family_id}` (existing shape) — no PII, consistent with Sentry scrubbing. ⚠️ Confirm RLS: the deep-link enters preview for a child in the parent's own family only (the consumer already does `children.find`, so an unknown id no-ops — good).

**Platform parity.** ⚠️ The hard gate: verify the data payload round-trips on **web push (Android Chrome PWA)**, not just FCM. iOS-PWA has no push — documented channel gap, not a regression.

**Copy / Localization.** ⚠️ All strings DRAFT → humanizer + Gemini + Adi. HE/EN both; RTL for the anchor chips. English-first.

---

## 6. Capability Check
1. **CC can now:** read code/DB, write the package docs, (on approval) edit client code, add migration via `apply_migration`, deploy fanout via MCP, verify web via preview tools + Android via Hat-3 emulator.
2. **CC will do:** C1 routing + dispatch, C2 UI + migration + scan change, C3 events, tests.
3. **Adi must:** approve plan + copy direction; approve the schema add; decide the send-window clock times; do the Hat-4 real-device tapped-push check; the upstream channel work (#524 P1 merge, lifecycle-emails Phase 0).
4. **Bottleneck:** reach (token/email) is upstream and partly Adi-gated; a real next-day push needs either a 24h wait or the on-demand trigger tooling (§TESTS).

## 7. Dependencies & sequencing
- **Hard dep:** #524 merged + its P1 token ask live (OTA/web). Without tokens, reminders don't send and this package is invisible. **Recommend: merge #524 first, then this.**
- Soft: `pkg/lifecycle-emails` Phase 0 would add a second channel (email) for tokenless parents — biggest reach unlock, but Adi-blocked and out of scope here.

## 8. Decisions needed from Adi
1. Approve the package + chunk order (C1 → C3 → C2, so the cheap win + measurement land before the schema change).
2. Approve the **schema add** (`profiles.day1_reminder_window`) for C2.
3. Pick the send-window clock times for morning / after-school / before-dinner.
4. Confirm sequencing after #524 merges (else impact is unmeasurable).
5. Copy direction for the anchor row (final wording via humanizer + Gemini).
