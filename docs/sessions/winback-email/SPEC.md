# SPEC — pkg/winback-email

> **Status:** DRAFT for Adi. No code until `approved, proceed`.
> **Author:** Claude Code, 2026-11-29
> **Slug:** `winback-email` · **Branch:** `pkg/winback-email` (from `origin/main`)

## 1. Why this, and why email

Families that were active and went quiet aren't reachable by push: the
re-engagement scans (`anchor_recovery`, `scan_disengaged_users`) already run, but
most lapsed families have no device token, so the pushes die `all_dead`/`pref_off`.
**Email is the only channel that doesn't depend on a token** — the parent left an
address at signup. A manual Gmail win-back proved it works (~9% conversion; 3/18
returned within 48h of the 2026-07-14 batch).

## 2. The population (live counts, 2026-11-29)

Families created >30 days ago:
- **40** were ever active (≥1 completion).
- **36** have gone quiet (no completion in 21+ days) = churned.
- **23** of those are reachable by email (parent has an auth account) — **19 EN, 4 HE**.
- The other 13 are legacy Lovable families with no auth account → **no email, skip**.

So the addressable set is **~23 families**, mostly English. Small — this is a
retention-hygiene lever, not a growth engine. Set expectations accordingly.

## 3. This is an ACTIVATION of existing work, not a new build

`pkg/lifecycle-emails` already did most of this and stalled. What's already built
(see its STATUS.md):
- ✅ Adi-approved, Gemini-refined win-back templates (T2 "set up, never completed",
  T3 "inactive") — founder-personal, kid's real data up front, zero pressure.
- ✅ Idempotency index (`lifecycle_email_idempotency`) applied to prod.
- ✅ `email-unsubscribe` edge function (HMAC, one-click) ACTIVE in prod.

So win-back doesn't start from zero. It needs the last mile wired and armed.

## 4. What remains to arm win-back

| # | Item | Owner | Notes |
|---|---|---|---|
| A | **Resend account + DNS** (SPF/DKIM for buffadhd.com) | **Adi** | THE blocker. Sender `hello@buffadhd.com`, Reply-To `adi@buffadhd.com`. Nothing sends without this. |
| B | **Sender edge function** (`lifecycle-email-send`) | CC | Reads a due row, renders the template with live merge fields, calls Resend, logs to `email_logs`, respects idempotency + unsubscribe. Dormant/no-op without the Resend key (same pattern as the DSN-less Sentry dev profile) → safe to ship before A. |
| C | **Win-back scan + cron** (`scan_winback_candidates`) | CC | Selects the 23-type cohort: ever-active, quiet 21+ days, has auth email, consent OK, no win-back email in the last N days. Inserts a due row. Mirrors the 059/065 scan pattern. |
| D | **Consent posture** — may we email existing churned families? | **Adi** | The lifecycle SPEC is consent-gated, but the consent ask never shipped, so these 23 predate it. A relationship win-back with one-click unsubscribe is normally fine, but this is Adi's call, not CC's. Decides whether B/C gate on a consent flag or send to all reachable churned. |

## 5. Sequence (once armed)

One or two emails, not a drip:
1. **Win-back #1** at ~21 days quiet — template T3 ("inactive"), the kid's real
   past wins up front, one honest line from Adi, one-click unsubscribe.
2. **Win-back #2** at ~35 days, only if #1 wasn't opened/returned — final, shorter.
No third. A family that doesn't come back after two is left alone (Pillar 2).

## 6. Values Check
- **P1 Intrinsic:** reminds the parent of the kid's own past wins, not app mechanics. No coins/streaks.
- **P2 Positive coaching:** "we miss you" / Welcome-Back voice — never "you abandoned it", never a failure count. One-click unsubscribe, hard stop after two. Parents only, never children.
- **P3 Independence:** a light touch to restart the family loop, not a dependency hook; a family that doesn't return is let go.

## 7. Open decisions for Adi
1. Set up Resend + DNS (item A) — the one true blocker.
2. Consent posture (item D) — email all 23 reachable churned, or only consented?
3. Want CC to build B + C now (dormant, ready-to-arm the moment Resend is up), or wait?

## 8. Non-goals
- Push win-back (exists; it's the reachability problem, not this).
- Marketing broadcasts / newsletters (lifecycle only).
- Emailing the 13 Lovable families with no auth account (unreachable).
- Re-opening the full `pkg/lifecycle-emails` scope — this is the win-back slice only.
