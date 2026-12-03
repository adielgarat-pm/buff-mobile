# SPEC — pkg/child-first-contact (P2: Co-Design first contact) — v2

> **Mode:** Plan Mode — design only. No code/schema/deps until `approved, proceed`.
> **v2 (2026-12-02):** folds in the GO-WITH-CHANGES from the 4-discipline review (`REVIEW.md`, incl. round 2). Two key decisions resolved (§7).
> **Canonical** on conflict (Hebrew review copy: `SPEC.he.md`, also v2). **Source:** `docs/sessions/child-onboarding-ideas/IDEAS.md` P2, after next-day-handoff (P1) shipped (#526/#528). **Author:** CC.
> **Copy direction approved** (Gemini-checked + Adi, 2026-12-03 — see §7.1); exact final strings may be tuned at implementation.
> **Build approved** (Adi, 2026-12-03): C1 is a self-contained feature (no deps, no schema, reuse-only) → chunk-by-chunk build underway.

---

## 0. What changed from v1 (post-review)

1. **Choice = anchored default + visible consequence, not presentation-only-empty.** One default already selected ("this one first") + an option to swap; the chosen task becomes the single highlighted "now" card. Ephemeral (no DB write), but the consequence shows. *(Product P-1/P-2 + ADHD-parent)*
2. **"Best with parent, works without."** A soft parent-facing coaching line at first contact (Idea F folded into C1); the child makes the choice; **no blocking gate** — a child alone still completes it. *(Round 2 — decision #2 resolved)*
3. **Flag = per-childId + mark-on-shown + source-of-truth** (not per-family, not event-dependent). *(QA Q-1/Q-2/Q-4)*
4. **A dedicated `FirstContactGate` + `useFirstContactSeen(childId)` helper** — not inlined into the dashboard. *(Architect A-1/A-2)*
5. **Degrade matrix for `pickFirstMission`** (0/1/all-untimed) → TESTS. *(QA Q-5)*

---

## 0.5 Capability Check (Capabilities & Bottlenecks)

| # | What | Here |
|---|---|---|
| 1 | **What CC does** | Writes all code (RN components, the ranking fn, the gate, events), migrations if any (none here), git ops, Hat-1 (jest/tsc/i18n) + Hat-3 (emulator adb) verification. |
| 2 | **What Adi must do** | Per-chunk `approved, proceed`; Hat-4 live auth-gated run (child first-open → moment) on Android + web; final copy sign-off; merge the PR. |
| 3 | **Bottleneck** | First contact is auth-gated — web preview / emulator can't reach a real child session fully, so end-to-end lives at Hat-4 (Adi). Copy is gated on humanizer + Gemini + Adi. |
| 4 | **Dependencies / deps** | No new npm deps. No schema. Reuses `pickFirstMission`, `band`, `NextTaskCard`, `BuddyNameModal`, `child_first_open`, AsyncStorage. New: `rankMissionsByProximity`, `FirstContactGate`, `useFirstContactSeen`. |

---

## 1. Problem

next-day-handoff (P1, shipped) delivers the child to their first screen; but what they meet is the parent's finished setup — parent chose goal, challenges, motivators, reward, buddy skin and name. The child **chooses nothing** at the moment ownership forms. Against the data (IDEAS §28), the ignition signal is **a child action within ~48h** (`project_kid_own_login_ignition`). First contact today gives the child nothing of their own to *do*.

**Already exists (reuse, not greenfield):** `band === 'junior'` already renders a single next-task card (`ChildDashboardScreen.tsx:339`); `child_first_open` + `first_task_complete` already logged (`firstWinTelemetry.ts`); `BuddyNameModal(visible,name,onSave,onCancel)` exists; `PresenceAnswer` reserves `'said_no'` for P2 (`onboardingFunnel.ts:125`); `useWelcomeBack` shows the AsyncStorage flag pattern.

---

## 2. The design — one first-contact co-design moment

**Trigger:** the child's first landing on their dashboard (child surface only — `isChildPreview` or child device), behind a **per-childId** "first-contact seen" flag. Fires **once**, **marked on first render** (mark-on-shown), fully **skippable**, never blocks.

**Surface:** a light kid-themed overlay (Mint/Gamer, **not** `PARENT_THEME`) over the dashboard, in its theme context. One screen, body-double voice, one-tap skip.

**Content, in order:**
1. **Soft parent-facing coaching line** *(Idea F — "best with parent, works without")* — one dismissible line to the parent: *"Sit with {name} and let *them* tap the first one."* **No presence-gate** — an invitation, not a condition; a child alone continues.
2. **The real choice — "What do we start with?"** — one default **already selected** (nearest-now via `pickFirstMission`) + one or two "maybe this instead?" options. Choice from an anchor, not a blank shelf (anti analysis-paralysis). **The child** taps (even if the parent is alongside). The chosen task becomes the **single highlighted "now"** card — visible consequence. Ephemeral: no DB write, resets on reload (fine for a one-time moment).
3. **Single-focus framing** *(Idea E — already built for juniors)* — lead with the chosen card; rest below. Juniors → existing `NextTaskCard`; teens → one-card *framing* at first contact only, no hard content-hiding (IDEAS §141).
4. **Buddy moment — age-gated, optional** — **junior only (≈6–11):** buddy waves + 1-tap name from 3 suggestions (`BuddyNameModal` or chips). **Teens don't see it.** Always skippable; never gates the choice. Optional one body-double buddy line (Idea G).

**Out of scope** (deferred, IDEAS §94): child-authored reward (Idea D — own package); skin picker at first contact (Idea C); energy check-in — reuse Vibe Check, don't build.

---

## 3. Chunks (each independent, parity-clean, reversible)

| Chunk | What | Reuse | Effort |
|---|---|---|---|
| **C1 — `FirstContactGate` + coaching line + anchored choice + single-focus** | sibling component reading the flag + child surface; soft parent coaching line; 2-option choice with default selected → highlights one task (ephemeral); `useFirstContactSeen(childId)` (mark-on-shown). | `pickFirstMission`, `band`, `NextTaskCard`, `useWelcomeBack` pattern, `child_first_open`, `ThemeContext` | M |
| **C2 — age-gated buddy moment** | junior-only buddy intro + 1-tap name; teen-suppressed; skippable; optional greeting (G). | `BuddyNameModal`, `PetDisplay`, `buddy_relationship` | S–M |
| **C3 — co-design measurement** | co-design events only; reuse `child_first_open`/`first_task_complete` for payoff; derivation SQL. | `logOnboardingEvent`, `firstWinTelemetry` | S |

Order: **C1 → C3 → C2**.

---

## 4. Platform parity (Android + Web PWA)

- RN components + theme context + AsyncStorage — **identical both platforms, no native API.**
- Flag in AsyncStorage **per-childId** (not per-family), device-local: right for the 65% shared-device case. **Limitation:** a child first opening on a different device won't carry the flag — accepted for v1 (§7.1).
- Verify both (Hat-3 + `npm run web`); auth-gated first contact is Hat-4.
- **Interaction with next-day-handoff:** the `reset` into View-as-Child → dashboard mounts → `child_first_open` → overlay. Good synergy; confirm the reset settles before the gate reads the flag (same hydration concern as the bridge).

---

## 5. Values Check (9/9 — stronger than v1)

**P1:** (1) wanted without reward? **Yes.** (2) child-chosen reward? **Yes — the whole move is the child's choice.** (3) "I want" not "I must"? **"I want" — a choice, skippable.**
**P2:** (1) demeaning wording? **No — body-double.** (2) fail→empathy? **Yes — skip is first-class, nothing lost.** (3) buddy suffering/anger? **No — presence only.**
**P3:** (1) more capable without the app? **Yes — practicing the choice is the skill.** (2) child has a voice? **Yes — the whole point.** (3) in 6 months done its job? **Yes — once-per-child; seeds the habit, steps aside.**

**Verdict: 9/9.** The coaching line strengthens P3 (fading scaffold, not dependency). Re-verified against implemented behavior at exit.

**Constraints:** ❌ no kid-login; ✅ family tool (coaching line embodies it without requiring it); ✅ body-double microcopy; ✅ English-first, draft copy.

---

## 6. Measurement (C3)

**Reuse:** `child_first_open`, `first_task_complete` (non-seed source).
**Add (co-design, leaves no other trace):** `start_choice_shown`/`start_choice_made` (`variant`=option/`skipped`); `buddy_intro_shown`/`buddy_named` (junior; `method`=`suggested|custom|skipped`).
**Derived:** `scripts/child-first-contact-funnel.sql` correlates `start_choice_made` with subsequent child action. Tiny N → qualitative. **Success metric predefined** (Product P-3): `first_task_complete` within 48h for children who saw the moment vs. historical baseline.
**No schema** (`onboarding_events.event_type` is free text → client union only).

---

## 7. Decisions

**All resolved (Adi, 2026-12-03):**
1. ✅ **Flag storage = AsyncStorage** for v1 (per-childId, no migration, covers 65%); cross-device gap logged; column only if data demands.
2. ✅ **Anchored choice with visible consequence** (ephemeral) — not presentation-only-empty, no DB write.
3. ✅ **"Best with parent, works without"** — soft coaching line, no presence-gate, child-alone never stuck.
4. ✅ **Teens:** start choice + single-focus framing, **no buddy moment** (buddy stays junior-only ~6–11). A waving/naming character reads childish to a teen; teens get autonomy, not emotional presence from a pet.
5. ✅ **Scope:** Idea D (child-authored reward) and Idea C (skin picker at first contact) stay **out** — each a future package of its own. Keeps C1 small and shippable.
6. ✅ **Copy direction** set below (Gemini-checked + Adi-approved; final string polish at implementation).

### 7.1 Approved copy direction

| Item | String | Notes |
|---|---|---|
| Parent coaching line (once, dismissible) | `Let {name} take this first one — you can sit right there with them.` | Ours — keeps the **parent present** (family-tool pillar), not a hand-off-and-leave. |
| Choice header — junior (~6–11) | `Your pick.` | No "more coming" weight. |
| Choice header — teen (~12–18) | `Your call.` | Autonomy, zero adult-agenda. |
| Swap affordance | `Or this one` | Casual, confident. |
| Buddy greeting — junior only | `Hey! I'm right here with you.` | Body-double presence; no tasks/reward. |
| Buddy name prompt — junior only | `Got a name for me?` | Playful, tight. |

Strings are the **approved direction**; exact final microcopy may be tuned in code review. en + he i18n keys both required.

---

## 8. Order & exit deliverables

Per `CLAUDE.md`: each chunk shows a diff and waits for approval; exit deliverables per `SPEC_SYNC.md`; a `STATUS.md` row per chunk; Values re-check against implemented behavior; `INTEGRATION_LEARNINGS.md` on surprises; **TESTS** incl. the `pickFirstMission` degrade matrix (0/1/all-untimed), per-child flag with 2 children, child-alone path with no dead-end, RTL, web parity. Nothing is built until `approved, proceed`.

*No code written. On approval → Package Design → chunk-by-chunk build.*
