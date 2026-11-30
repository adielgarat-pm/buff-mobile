# STATUS — pkg/winback-email

Branch `pkg/winback-email`. **FIRST BATCH SENT LIVE 2026-11-30 — 2 emails.**

## Sent (2026-11-30)
- Migrations 066 + 067 (exclude self/test) + 068 (completions >= 5) applied to prod.
- `lifecycle-email-send` deployed; copy Gemini-reviewed + Adi-approved.
- Dry-run clean list = **2 real churned families**; both sent + logged `sent` (no error):
  - tal (child אייל) — **573 completions**, verified real (42 active days / 5 months, churned Oct). Power family that lapsed.
  - Efrat (child Omer) — 51 completions.
- Excluded: Adi's own/test logins + בדיקה/FREE names (067); Shira/גילעד (2 completions, "never connected", 068).
- Function restored to `verify_jwt=true` after the manual send.

## Still open
- **pg_cron NOT scheduled** — manual batch only. Recommend: watch these 2 for replies/unsubscribes ~1-2 weeks, then weekly cron if clean.
- `git push` of 068 + this STATUS was classifier-blocked this session (066/067/copy are on origin). Push manually.
- No PR to main yet.

## Infra (done earlier, with Adi)
- Resend account + `send.buffadhd.com` **VERIFIED** (DNS in Vercel; Workspace untouched). See [[project_winback_email_pkg]].
- Reused live infra: `email-unsubscribe` edge fn (HMAC token), `email_logs_lifecycle_once` unique index (`lc_` keys), approved lifecycle templates/voice.

## Code built this session (on branch)
| Piece | File | Notes |
|---|---|---|
| Candidate selector | `supabase/migrations/066_winback_email_candidates.sql` | `winback_email_candidates()` SECURITY DEFINER. Consent-gated, churned (last done 21–120d), established family (>30d), not-already-sent, 72h cool-down, basic test exclusion. Read-only — safe to apply; sends nothing. |
| Sender | `supabase/functions/lifecycle-email-send/index.ts` | **Dry-run by default** (`?send=1` to actually send). Resolves email from auth.users, renders DRAFT copy, HMAC unsubscribe + List-Unsubscribe headers, logs to `email_logs` with `lc_winback` (idempotent). From `hello@send.buffadhd.com`, Reply-To `adi@buffadhd.com`. |

## Real audience (live count 2026-11-30)
**11** consented churned families (of 23 reachable; the gap is the OAuth consent — 19/40 reachable parents are Google-signups hardcoded `marketing_consent=false`). Growing this past 11 needs the OAuth consent ask (lifecycle-emails SPEC Phase 2, a client build) — separate.

## To arm (Adi's go — each is outward-facing / her call)
1. Set Supabase secret `RESEND_API_KEY` (she does it in the dashboard).
2. **Finalize the DRAFT copy** in `lifecycle-email-send` (humanizer + Gemini + Adi) — it's a first draft only.
3. Apply migration 066 (safe, read-only function).
4. Deploy `lifecycle-email-send`, invoke once with **`?dry=1`** → review the candidate list.
5. Then `?send=1` for the first real batch; then schedule the daily pg_cron (via pg_net) — NOT set up yet, intentionally.

## Not covered / deferred
- No automated test (SQL fn + Deno edge fn, outside jest). Verify via dry-run.
- pg_cron scheduling left for arm-time (don't schedule sends before copy + dry-run review).
- OAuth consent ask (grows audience) — separate package.
