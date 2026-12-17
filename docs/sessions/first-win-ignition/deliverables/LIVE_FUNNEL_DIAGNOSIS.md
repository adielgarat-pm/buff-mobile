# Live Funnel Diagnosis — First-Win Ignition (why the number isn't moving)

**Date:** 2026-12-17 · **Source:** `onboarding_events` (prod), last 90 days, by platform.
**Query:** Section 2 of `scripts/first-win-funnel.sql` (the post-save onboarding funnel),
run live. 90-day window naturally excludes Lovable legacy (dark since 2026-06).

## The finding in one line
The first-win ignition mechanism is **fully built, shipped and instrumented** (UStep6
co-completion, `firstWinTelemetry`, `ResumeHandoffBanner`, child-first-contact C3). The
number isn't moving because of **volume at the top** and a **dead web co-completion** — not
a missing feature. Building more activation UX will not move it.

## The data (90d, distinct families)
| | reached UStep6 | said "together" | said "not now" | seed win | organic win | resume shown→sent |
|---|---|---|---|---|---|---|
| **Android** | 9 | 6 | 4 | 7 | 5 | 6→5 |
| **Web** | 4 | **1** | 4 | **0** | 2 | 2→2 |
| **Total** | **13** | 7 | 8 | 7 | 7 | 8→7 |

## Three conclusions
1. **Volume is the binding constraint.** Only **13 families in 90 days reached the first-task
   step at all.** Everything downstream is single digits. A +20% lift on the activation
   *rate* moves ~1 family. The leverage for every KPI is top-of-funnel volume (acquisition).
2. **Web co-completion is dead.** Web: 4 reached, **1 said "together", 0 seed wins.** Web
   parents answer "not now" (4/4) — the child isn't beside them at a desktop signup. The
   "win on web first" model has no actor. Web's real path is the handoff → native install →
   child completes on their device (what `ResumeHandoffBanner` + the join link already do).
3. **The mechanism works on Android where used** (6/9 "together", 7 seed wins) — but the seed
   is a UX milestone, not a habit: 7 seed → 5 organic. Seed completion ≠ organic return.

## Implication for the +20% mandate
Activation mechanics are already shipped across 5 packages (#345, #484/#495, #497, #524,
#532). The +20% target can't be won by more ignition UX. **Reordered leverage:**
1. **Acquisition / volume (#1 by leverage)** — ASO + organic push (parallel session already
   on it). This is the only lever that lifts all three KPIs at this N.
2. Retention — meaningful only once more families enter.
3. Activation — one specific, small fix left: the dead web "together" moment (~4 families/90d);
   likely "skip together on web, lean on handoff→install" rather than new build.

## Status of pkg/first-win-ignition
**Closed as a diagnosis, no build.** The feature exists; this package's contribution is this
finding + the corrected KPI ordering. The web-together fix is noted as a small optional
follow-up for whoever owns the activation surface (not urgent at this volume).
