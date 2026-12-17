# KPI Action Plan — +20% on Every Parameter

**Mandate (Adi 2026-12-17):** improve every current parameter by +20% — new-user
acquisition, retention of existing families, and kid-connection (activation). Build an
action plan to hit it.

**All baselines exclude Lovable legacy** (`reference_lovable_legacy_segment`) and QA.
Data: prod, 2026-12-16. Active BUFF-native base = **74 families**.

---

## ⚠️ Read first — the volume reality (CONFIRMED by live funnel, 2026-12-17)
The live funnel (`deliverables/LIVE_FUNNEL_DIAGNOSIS.md`) settled the question: only **13
families in 90 days reached the first-task step at all**, and the ignition mechanism is
already fully shipped. So activation *rate* is NOT the lever — **volume at the top of the
funnel is.** A +20% activation-rate lift moves ~1 family. The ordering below is therefore
**leverage order, acquisition first** (reversed from the original chain). Treat +20% as a
floor; the real target is more families entering.

---

## KPI 1 — Kid-connection / activation (first win) — **the highest-leverage**
The parent→kid handoff: a child set up actually completes a first task.

| Metric | Baseline | +20% target |
|---|---|---|
| First-win rate, 90d cohort | 64% (9/14) | **77%** |
| First-win rate, all-native | 35% (26/74) | **42%** |
| First-win rate, **web** (weak spot) | 21% (5/24) | **≥25%** (stretch: 40%) |

- **Why it's #1:** every other funnel compounds off it. No first win → no retention → no
  reviews → weaker ASO rank → weaker acquisition.
- **Owning package:** `pkg/first-win-ignition` (this one). In-session co-completion
  (skippable), kid-as-actor, web-win-then-install, durable re-entry points.
- **Measure:** first-win rate by platform, in-session vs later, on each new weekly cohort.

## KPI 2 — Retention (existing families)
Families that keep coming back after the first win.

| Metric | Baseline | +20% target |
|---|---|---|
| Active last 30d (native) | 7 | **9** |
| Active last 7d (native) | 3 | **4** |
| Reached ≥1 winning day (all-native) | 15 | **18** |

- **Gate:** retention is meaningless without ignition — you can only retain a family that
  started. So KPI 1 feeds KPI 2. The 26→3 collapse (ever-completed → active-7d) is the
  retention leak proper.
- **Owning work (sequenced after ignition):** the coach→next loop
  (`project_buff_core_loop_coach_to_next`), lifecycle/onboarding emails
  (`project_lifecycle_emails_pkg`), win-back for lapsed (`project_winback_email_pkg`). Email,
  not push (reachability ~5.5%).
- **Measure:** week-N retention curve of each new cohort (not a single snapshot).

## KPI 3 — Acquisition (new families)
New BUFF-native families entering.

| Metric | Baseline | +20% target |
|---|---|---|
| Play installs / 90d | 54 | **65** |
| Native families created / 90d | 14 | **17** |
| Store impression→visit tap-through | 1.6% | **1.9%** |

- **What gates it:** top-of-funnel volume (impressions up +26% but installs flat) and the
  search-result first-impression (icon, rating, first screenshot). Review volume is
  retention-gated (see ASO findings) — so acquisition is downstream of KPI 1+2 too.
- **Owning work:** impression→tap A/B (icon / first screenshot) via Store Listing Experiment;
  organic push (`project_organic_launch_kit`, 100/wk); the active parallel ASO-HE session.
  NOT paid UA yet (invest after attribution — `project_google_acquisition_channel`).
- **Measure:** installs/week + tap-through, segmented by source where Play allows.

---

## The sequence (REVISED 2026-12-17 — leverage order, acquisition first)
The live funnel showed ignition is built and the base is only ~13 families/90d reaching it,
so leverage runs **acquisition first**:

1. **Now — KPI 3 (acquisition / volume):** the only lever that lifts all three KPIs at this N.
   ASO first-impression A/B (icon / first screenshot) + organic push + the parallel ASO-HE
   session. NOT paid UA yet (`project_google_acquisition_channel`).
2. **Next — KPI 2 (retention):** post-win coach→next loop + lifecycle email, as volume grows.
3. **Smallest — KPI 1 (activation):** mechanism already shipped. One specific fix left — the
   dead **web "together" moment** (0 web seed wins / 90d; ~4 families). Likely "skip together
   on web, lean on handoff→install," not new build. Low priority at this volume.

## Measurement ritual (how we'll know)
- **Weekly funnel snapshot**, Lovable + QA excluded, by platform: families → child → first
  win → winning day → active-7d/30d, plus Play installs + tap-through.
- Track **by weekly cohort**, not lifetime totals (lifetime hides whether new fixes work).
- Checkpoint the +20% targets at 4 and 8 weeks; re-baseline as volume grows.

## Honest caveat
At 74 active families, hitting +20% on retention/activation is a handful of families and can
swing on noise. The plan is built to move the *rate* structurally; the absolute +20% is the
first checkpoint, not the finish line. Acquisition +20% specifically needs top-of-funnel
volume, which conversion fixes alone won't deliver.
