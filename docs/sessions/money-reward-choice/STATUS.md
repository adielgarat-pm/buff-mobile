# STATUS — pkg/money-reward-choice

| State | Date | Commit | Tests | Notes |
|---|---|---|---|---|
| BUILT | 2026-12-10 | _(PR open — pkg/money-reward-choice)_ | tsc 0 · i18n clean · ChildRewardsScreen.progress 8/8 · Reward+redemption suites 23/23 | migration 071 applied LIVE to prod (buff-production) 2026-12-10 |

## What shipped

A1 from [`TEEN_FEATURES_2026-12-10.md`](../../research/TEEN_FEATURES_2026-12-10.md) — the BUFFs→cash reward now has two framings:

- **`spend`** (legacy / default): parent pays out cash each redemption. Unchanged behaviour.
- **`save`**: the money is kept with the parent as savings; each approved redemption adds `cash_value` to `store_rewards.saved_total`, a running total **the teen sees grow** on their own reward card (the one deliberate exception to the money-free child side — Adi's call, IN-2026-12-10-02).

## Changes

- **DB — migration 071** (`071_reward_savings_mode.sql`, applied to prod):
  - `store_rewards.cash_mode text` (null/`spend`/`save`; check constraint) + `saved_total numeric not null default 0`.
  - `approve_reward_redemption` recreated **verbatim from 057** + one additive `UPDATE`: bump `saved_total` for save-mode cash rewards after the atomic deduct. Money-critical path unchanged.
- **`ParentRewardsScreen.tsx`** — spend/save toggle in the cash-mode modal; writes `cash_mode` on insert + edit; card shows the savings badge in save mode; refetches rewards after an approval so the total updates; duplicate-to-sibling carries `cash_mode` (fresh `saved_total`).
- **`ChildRewardsScreen.tsx` + `GamerRewardsScreen.tsx`** — both child themes show the running `savedSoFar` line for save-mode cash rewards only; spend mode stays money-free.
- **i18n** (en+he) — `parentRewards.modal.moneyModeLabel/modeSpend/modeSave/modeSpendHint/modeSaveHint`, `parentRewards.savedBadge`, `childRewards.savedSoFar`.
- **Tests** — 2 new cases in `ChildRewardsScreen.progress.test.tsx` (save-mode shows the line; spend-mode does not).

## Backward-compatibility

Additive + nullable. Existing cash rewards have `cash_mode = NULL` → read as `spend`; `saved_total` defaults to 0. No backfill. No behaviour change for any existing reward until a parent opts a reward into `save`.

## Values Check

Verified against the implemented behaviour — all 9 pass (see SPEC.md §Values Check). Pillar 3 is the core: save mode builds real savings/money-management habits; the teen watches it grow.

## Open / deferred

- **Hat-4 (Adi, auth-gated):** on device/web — create a cash reward in `save` mode, approve a redemption, confirm the running total grows on the parent card **and** on both child themes (Mint + Gamer).
- **RELEASE_QUEUE row** — added post-merge (separate chore PR, per the #545 pattern).
- **v1.1 (Out of scope):** teen suggests the framing (parent confirms); savings goal + reach-celebration + withdrawal flow.
- **Copy review:** the 7 new strings are functional drafts — Adi's user-facing-copy sign-off pending (CLAUDE.md), humanizer/Gemini pass if she wants.
