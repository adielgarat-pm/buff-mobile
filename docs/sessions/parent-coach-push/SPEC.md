# SPEC — Parent Coach (`pkg/parent-coach-push`) — v2

> **Status:** DRAFT for Adi's approval. No code until `approved, proceed`.
> **Author:** CC (discovery + architecture). **PM/owner:** Adi.
> **Date:** 2026-12-16. **Version:** v2 (reframed after Gemini cross-check — see §10 changelog).
> **Slug:** `parent-coach-push` (name kept; push is now one channel of several, not the spine).

---

## 1. Problem & evidence

Kid onboarding is live and working (10 child profiles in the last 30d, `child_first_open` firing 2026-12-16; funnel `family_created → child_created → tasks_generated → child_first_open → first_task_complete` active). Activation is **not** this package — set aside per Adi (2026-12-16).

This package is **retention via the parent as coach**. Production data (2026-12-16):

| Signal | Value |
|---|---|
| Live parents | 118 |
| Parents active 7d / 30d | 3 / 18 |
| Families with a child who ever did a task | 49 |
| Sustained families (kid active 7+ distinct days) | 17 |
| Sustained families WITH a returning parent | 16 / 17 (94%) |
| Non-sustained with returning parent | 15 / 32 (47%) |
| **Sustained with ≥1 reward redemption** | **6 / 17 (35%) vs 1 / 32 non-sustained (3%)** |

**Read of the data (v2):** the returning parent correlates with lasting families — but the *mechanism* that best fits our own numbers is **kid → parent pull via the reward loop** (35% vs 3%), not "advice pushed at a disengaged parent." The current coaching surface is dead (`insight_viewed`: 7 in 30d; last `insight_cta_clicked` 2026-07-30), weekly, buried, and not anchored on the parent's chosen battle (`focusArea`: home 19 / homework 17 ≈ 90%; `parent_context` mostly empty).

Promise we already make (`BUFF_BRAND.md`): *"Stop fighting task time. Start coaching it."* / *"Bring calm back home."* / conversation shifts from *"what didn't you do?"* to coaching.

## 2. Goal & success metrics

**Goal:** make the parent a coach who **experiences the kid's wins** and gets a **concrete play when the kid struggles** — delivered at the right moment through whatever channel actually reaches them, and reflecting the home dynamic improving over time. Pull the product toward **100 active families** to prove it works (then revisit monetization — Adi 2026-12-16).

**Primary metrics**
- Reward-loop actions per active family (redemptions, Daily Win Bonus, child-suggestion approvals) — the proven retention signal.
- % sustained families (kid active 7+ days) ↑ from 17.
- Parent WAU ↑ from 3; active families ↑ toward 100.

**Secondary:** win-share send/open rate; weekly email open/click; coach-screen opens; parent push reachability ↑ from ~4/118 (diagnostic, not the headline).

**Anti-metric (`BUFF_VALUES` Pillar 3):** we do not chase parent DAU for its own sake. A kid outgrowing BUFF is success.

## 3. The feature — reframed

### 3.1 Spine: the Win & Reward-Approval loop (kid → parent)
The thing our data already validates. When the kid closes a successful day (~3 tasks, `buddy_daily_check.is_successful_day`) or a win unlocks a parent action (reward request to approve):
- The kid can **share the win** (native share sheet → WhatsApp / SMS / a magic web link) — *"Send to Mom/Dad."* Works Day 1 even if the parent never installed the app or blocked push.
- The parent gets a **1-tap action**: approve the reward / give a Daily Win Bonus / say a word. Participation, not a report (Pillar 2: not surveillance).
This closes the real social loop and is the emotional payoff of "experience your kid's success."

### 3.2 Parent visibility split by age (critical — Pillar 3)
- **Ages 6–12 (Buddy):** collaborative — parent sees wins and coaches alongside.
- **Ages 13–18 (Dashboard/Teen):** **teen-initiated / opt-in only.** The teen chooses to share ("Share my win with Mom"); nothing reports back automatically. A silent parent-visibility model would break Teen trust and contradict our whole Teen autonomy stance — teens would delete the app.

### 3.3 Struggle coaching — on-demand + pre-emptive, NOT an unsolicited after-the-fact push
- **On-demand:** a **"Tough day / need a reset"** control inside the app → the `focusArea`-anchored play (reuse `generate-child-insights`: `headline`/`message`/`action`; wire `focusArea`+`struggles` into `parent_context`).
- **Pre-emptive (test):** one prep tip **before** the week (e.g. Sunday evening), when the parent can still act — not a retroactive 8–9 PM "hard day" alert that arrives after the battle is over and creates regret, not calm.
- We **drop** the unsolicited end-of-day hard-day push from v1.

### 3.4 The Mirror (retention payoff)
Reflect the dynamic changing over weeks — "you used to fight about mornings; this week she started 3/5 on her own." Narrative, not a dashboard. Delivered primarily by the **weekly email** (near-100% reach, calm reflective context). Deeper multi-week trends (30/60/90-day prompted-vs-self-initiated) are the kind of thing a future paid tier could hold.

### 3.5 Channels (don't bet on one pipe)
1. **Kid-triggered share** (share sheet / web link) — Day-1 reach, no OS permission needed.
2. **Weekly "Mirror" email** — via `lifecycle-email-send`, consent-gated, near-100% reach.
3. **Push** — where it works (fix in §4); amplifier, never the only copy. In-app bell always carries everything (`IN-2026-05-19-02`).

### 3.6 Monetization (Adi 2026-12-16)
Coach **free for now** to pull families and prove the product; revisit at ~100 active families. No free-core/premium-depth split in v1. BUFF Coach paid tier stays = non-insight premium (capture photo-to-tasks, timetable imports, deep multi-week trends). See memory `project_coach_insights_free_until_100_families`.

### 3.7 Pacing / calm guardrails
Win pushes capped (not every success — avoid fatigue). No unsolicited struggle pushes. Respect `notif_self_optin` / `day1_push_optout` + quiet hours by `timezone`. Email = one win-back + weekly Mirror, consent-gated.

## 4. Reach fix — sequenced, not the whole bet

Push reaches ~4/118 today. **Phase 0 starts with an audit** to separate the causes before building: (a) technical/permission (broken token registration, `all_dead`, Android-13 prompt timing) vs (b) device topology (app on kid's device, not parent's). We already know real technical causes:
1. **VAPID web push broken** — `setVapidDetails failed: ...65 bytes...` (`IN-2026-09-26-03`) → web parents land `all_dead`. Fix key config.
2. **Fanout picks one recipient** (migration 065) — must fan out to every parent in the family.
3. **No push deep-link routing** (`F-2026-09-24-01`) — taps must open the coach/win target for the right kid.
4. **Dead-token pruning + reliable parent re-register on foreground** (`src/lib/pushTokens.ts`).
5. **`last_seen_at` on web** heartbeat (migrations 060) — confirm it lands.
6. **Coach-motivated opt-in** (pre-prompt, `pushTokens` OQ-A4): *"Want me to tell you when your kid wins?"*

Note (our judgment vs Gemini): in BUFF the parent is usually the device owner (shared device, kids rarely log in), so parent push **can** work once the token bugs are fixed — the fix earns its place, but after the loop + email ship.

## 5. Retrofit for existing families (Adi: silent + one win-back)
- **Silent:** on next app open, existing parents re-register tokens (hardened path) + get the in-app coach + win-share. No interruption.
- **One win-back:** single nudge via `lifecycle-email-send` (consent-gated, `marketing_consent`), via the `winback_outbox` pattern. Not a campaign.

## 6. Values Check (`BUFF_VALUES.md`)
**Pillar 1 — Intrinsic Motivation:** ✅ real wins, real chosen rewards; win routes to the real reward loop.
**Pillar 2 — Positive Coaching:** ✅ celebration + on-demand plays; no shaming/comparison; **no unsolicited failure alert** (removed in v2) — removes the "tattling" risk. Still explicitly **not surveillance**.
**Pillar 3 — Independence:** ✅ teen visibility is opt-in (3.2); on-demand (not pushed) struggle coaching avoids training parent dependence and avoids guilt-grading a tired parent; the Mirror celebrates the kid needing less. Watch-item carried to TESTS: parent-dependence/guilt framing.
**Verdict:** passes; v2 specifically closes the teen-surveillance and parent-guilt risks Gemini raised.

## 7. Implementation plan — chunk by chunk
Each chunk: Android **and** Web parity, Jest + typecheck green, Values re-verified, STATUS.md row, SPEC_SYNC doc sync.
- **Phase 0 — Reach audit + foundation.** Diagnose 4/118 (technical vs topology); fix VAPID web, dead-token pruning, reliable parent re-register, web `last_seen_at`.
- **Phase 1 — Kid-triggered Win Share + Reward-Approval loop.** Share sheet / web link + 1-tap parent approval. Ships value independent of push.
- **Phase 2 — Weekly Mirror email.** `lifecycle-email-send`, consent-gated; measure open/click before heavier build.
- **Phase 3 — Age-split visibility + on-demand coach screen.** 6–12 collaborative, 13–18 opt-in; "tough day / reset" → `focusArea`-anchored play.
- **Phase 4 — Push as amplifier.** Deep-link routing + fanout-to-all-parents + win push (capped), once Phase 0 reach is healthy.
- **Phase 5 — Opt-in pre-prompt + retrofit** (silent re-register + one win-back).
- **Phase 6 — Store listing + measure** (Adi publishes; see `STORE_LISTING_DRAFT.md`).

**Branch:** fresh `pkg/parent-coach-push` from `origin/main`.

## 8. Open questions / risks
- **OQ1 — Pre-emptive prep tip:** Sunday-evening test wanted, or on-demand only for v1?
- **OQ2 — Win-share mechanic:** native share sheet first (fastest), or a hosted magic link (richer, trackable)? Default: share sheet for v1, link in Phase 2.
- **Risk — iOS** out of scope (Android + Web first).

## 9. Exit deliverables (per `SPEC_SYNC.md`)
GAP_ANALYSIS (coach reachability + win-share), INTEGRATION_LEARNINGS (reach-audit findings), RELEASE_QUEUE row per merge, STATUS.md rows, `BUFF_MESSAGING.md §5` store copy synced to what ships.

## 10. Changelog v1 → v2 (Gemini cross-check, 2026-12-16)
Adopted (validated against our data/values): (1) lead with the kid→parent win/reward loop, not a push-advice engine — our 35%-vs-3% reward data backs this; (2) **age-split visibility, teen opt-in** — closes a real Pillar-3/Teen gap v1 missed; (3) drop unsolicited EOD hard-day push → on-demand + pre-emptive (timing created regret, not calm); (4) multi-channel (kid-share + weekly email) so value isn't hostage to a broken push pipe; (5) copy over-promise fixes incl. removing "tells you why" (contradicted our own no-surveillance). Held our own judgment: push-reach fix stays (concrete bugs found; parent is usually the device owner), sequenced after loop+email; monetization set by Adi (insights free now, revisit at 100 families), not re-anchored on a paywall.
