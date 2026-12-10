# Teen Rewards — SPEC

> Package `pkg/teen-rewards`. Approved directly in chat (Adi, 2026-12-10).
> Continuation of the חגי/שחק case (see [teen-routines](../teen-routines/SPEC.md),
> IN-2026-12-09-01) — the **reward** side of the same problem.

## Problem

The same onboarding that gave חגי's 15-18 teen a child's "pack your bag" routine
also seeded a child's **reward**: *"מסיבת פיג'מות — 2 חברות + סרט"* (`so_3`). For a
teenager (and gender-blind, so a boy got "חברות" too) this reads young and off,
and it was the **`large`** — the headline reward — of the social motivator.

Reward picks are keyed **motivator × age only** (no gender filter,
[seedRewards.ts](../../../src/screens/onboarding/unified/seedRewards.ts)), 2 per
motivator. An audit of the teen bands found `social` and `privileges` carried
young content ("pajama party", "family movie night", "chef for a night") while
the genuinely teen levers were missing.

## Design principle (research-backed)

A teenager doesn't want a *thing* — they want **access**, and the parent is the
gatekeeper of it. The parent-provided levers:

1. **Autonomy / control** — teens seek independence; "freedom beats stuff". →
   extended curfew, picking the plan.
2. **Social access** — ADHD teens are *hyper-responsive* to social reward (a
   strong lever). → a night with friends, the living room as their space.
3. **Money / mobility** — financial independence and **rides** (mobility = the
   key to a teen's social/hobby life). ADHD struggles with delayed reward, so
   each reward must feel **near and concrete**.

Sources: [CHADD](https://chadd.org/attention-article/launching-successful-young-adults-with-adhd/),
[CHADD — motivating an unmotivated teen](https://chadd.org/wp-content/uploads/2021/11/Motivating-an-Unmotivated-Child-or-Teen-with-ADHD.pdf),
[NCBI — social-reward hyper-responsiveness](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC2685404/),
[gohenry — rewarding your teen](https://www.gohenry.com/us/blog/chores/the-ins-and-out-of-rewarding-your-teen).

Adi's anchor: the reward isn't "D&D", it's **the ride to Shoham that makes D&D
possible** — the parent removes the logistics barrier.

## The new teen reward set (12-18, identical both bands, gender-neutral)

`REWARD_PICKS` 12-14 + 15-18 only; **6-8 / 9-11 untouched** (pajama party stays a
legitimate 9-11 social reward).

**❤️ `social`**
| size | he | en |
|---|---|---|
| large | ערב עם חברים/ות — אתם בוחרים, והסלון שלכם | A night with friends — your pick, the living room's yours |
| medium | הארכת שעת חזרה ב-30 דקות | Extended curfew by 30 minutes |

**🌟 `privileges`** (3 slots — the "access" bucket earns the richest menu; the
generator already supports variable length and #439 removed the reward cap)
| size | he | en |
|---|---|---|
| large | הסעה מיוחדת — אתם בוחרים לאן (חברים / חוג / בילוי) | A special ride — you pick where (friends, a club, a hangout) |
| medium | הסלון שלכם לערב — סרט, גיימינג או חברים | The living room's yours for the evening — a movie, gaming, or friends |
| medium | פעילות/תחביב שאתם אוהבים — אתם בוחרים | Your favorite activity or hobby — your pick |

The standalone **living-room** slot is worded neutrally so it serves the teen who
does *not* host friends (Itay: the big screen for gaming/D&D) — the reward is the
space, not the guests.

**💰 `money`** — unchanged. The BUFFs→cash conversion stays a **parent-confirmed
suggestion** at the 5-weekdays × 70%-of-daily-BUFFs key
([calcMoneyRewardCredits](../../../src/screens/onboarding/unified/onboardingData.ts)),
gated on the child's `money` motivator, **never auto-seeded** (cash = the most
extrinsic reward, Pillar 1). See [money-conversion-reward](../money-conversion-reward/SPEC.md).

Removed from teen bands: `so_3` pajama party, `so_2` family movie, `pr_3`
chef/takeout, `pr_5` pick-weekend (its autonomy is folded into the richer set).

## Values Check (3 pillars)

- **Intrinsic Motivation** — ✓ every reward is a real, child-chosen experience of
  autonomy/access, not a virtual token; money is never auto-seeded.
- **Positive Coaching** — ✓ neutral, inviting copy; no comparison or pressure.
- **Independence-Building** — ✓ strengthened: the rewards *are* expanding
  autonomy (freedom, mobility, own space, own choices) — the thing a teen is
  meant to outgrow the app into.
- No pillar regressed. ✓

## Platform Parity

Pure TS seed data — identical on Android + Web. Affects **new onboardings only**;
existing children's reward menus are untouched.

## Tests

- `typecheck` ✓
- `seedRewards` content tests (teen set, money-never-seeded, 9-11 untouched) ✓
- onboarding/unified: 109/109 across 15 suites ✓

## Open / follow-ups

- **admin-web mirror:** `admin-web/src/lib/starterTasks/onboardingData.ts` holds a
  vendored copy of `REWARD_PICKS` (admin-only board). Not synced here — flagged
  for Adi: sync in this package, or leave (admin preview only).
- **Surface money-conversion inside onboarding preview?** Considered; left as the
  existing post-onboarding Rewards-screen suggestion. Adi's call if we want it in
  the UStep5 preview too.
- **Hat-4:** onboard a 12-18 teen with social / privileges and eyeball the seeded
  reward menu on Android + Web (onboarding is auth-gated).
