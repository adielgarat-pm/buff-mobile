# Teen Rewards — Status

> Package `pkg/teen-rewards`. Approved in chat (Adi, 2026-12-10). Branch
> `pkg/teen-rewards` off `main`.

## Phases

| פאזה | מצב | תאריך | Commit | Tests | Learnings |
|---|---|---|---|---|---|
| 1 — REWARD_PICKS teen bands (social + privileges) | _passed_ | 2026-12-10 | (this) | tsc ✓ | IN-2026-12-10-01 |
| 2 — tests (teen set, money-never-seeded, 9-11 intact) | _passed_ | 2026-12-10 | (this) | seedRewards 6/6; unified 109/109 ✓ | IN-2026-12-10-01 |
| 3 — Exit deliverables (SPEC/STATUS/LEARNINGS) | _passed_ | 2026-12-10 | (this) | — | IN-2026-12-10-01 |

## What shipped

Teen (12-18) onboarding reward menu re-anchored on parent-provided **access**
(friends + their own space, rides, autonomy) instead of young defaults:
- `social`: a night with friends (living room theirs) · extended curfew.
- `privileges`: a special ride · the living room for the evening · favorite
  activity/hobby.
- `money`: unchanged — BUFFs→cash stays a parent-confirmed, never-seeded
  suggestion at the 5×70% key.

Removed from teen bands: pajama party, family movie night, chef-for-a-night,
pick-weekend. **6-8 / 9-11 untouched.** Pure TS seed data → new onboardings only.

## Open / follow-ups

- **admin-web mirror** (`admin-web/src/lib/starterTasks/onboardingData.ts`) not
  synced — admin board preview only; Adi's call whether to sync.
- **Money in UStep5 preview** — left as the existing post-onboarding suggestion.
- **Hat-4:** eyeball a teen's seeded reward menu on Android + Web.
