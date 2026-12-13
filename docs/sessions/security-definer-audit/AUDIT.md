# SECURITY DEFINER Audit — Phase 0 (read-only)

> Package: `pkg/security-definer-audit` · Phase 0 = enumerate + classify, **no schema change**.
> Source flag: `INTEGRATION_LEARNINGS.md:90` (IN-2026-10-10-02) — _"the advisor still lists 52 anon-executable SECURITY DEFINER functions … each needs a caller check review."_
> Phase 1 (the REVOKEs) is a **separate package pending Adi's approval** (grant changes = schema per CLAUDE.md).

---

SNAPSHOT — 2026-12-11 (audit run) / written 2026-12-13
Files read (live, project `gfrongfnyigxsexuofrg` = buff-production):
- `pg_proc` catalog — all `prosecdef=true` functions in schema `public` (76 total), with decoded `proacl` EXECUTE grants
- `cron.job` — all 10 scheduled jobs
- function bodies (`prosrc`) for the 15 unguarded anon-callable functions
Files read (repo, source anchors):
- `src/lib/pushTokens.ts:202`, `src/screens/auth/ChildJoinScreen.tsx:107`
- migrations `013`, `026`, `050`, `059`, `064`, `065`, `069`, `070`
Files requested but not read: none.

---

## 1. Headline correction — "52" is the wrong count, in both directions

The advisor's "52 anon-executable SECURITY DEFINER functions" conflates two things and misses an ACL subtlety:

- **ACL subtlety.** In `aclexplode(proacl)`, grantee OID `0` = the **PUBLIC** pseudo-role, which `pg_get_userbyid()` renders as `"unknown (OID=0)"` — easy to mistake for a dropped role. PostgreSQL's default on `CREATE FUNCTION` is `GRANT EXECUTE TO PUBLIC`, and Supabase does **not** revoke it. So any function that was never explicitly `REVOKE`d from PUBLIC is anon-reachable even though its grant list looks like it only names `postgres`/`service_role`. A first-pass query that keys on the role name `anon` **undercounts**; one that counts every PUBLIC grant without excluding trigger functions **overcounts**.

- **Trigger functions aren't API-callable.** `returns trigger` functions (≈40 of the 76) are invoked by triggers, never exposed by PostgREST, so their PUBLIC grant is not an attack surface.

**Precise picture (live catalog, 2026-12-11):**

| Bucket | Count |
|---|---|
| `SECURITY DEFINER` functions in `public` | 76 |
| …that are trigger functions (not API-callable) | 41 |
| **…non-trigger AND anon-callable (PUBLIC or explicit anon)** | **35** |
| …of those, with an internal caller-guard (`auth.uid()` / `is_admin()` / `has_role()`) | 20 |
| **…of those, with NO caller-guard** | **15** |

The 15 unguarded are the real review surface. The 20 guarded are defense-in-depth cleanups (no active leak). Classification below.

Method is reproducible — the two catalog queries are in `§6`.

---

## 2. Findings — unguarded, anon-callable (the 15)

Severity uses the repo's own convention: **P1** = unauthenticated side-effect or integrity manipulation; **P2** = PII exposure pending a product decision; **P3** = defense-in-depth, no active leak.

### P1 — Cron-only batch functions reachable by anyone with the public anon key

All eight run **only** on `pg_cron` as `username=postgres` (verified in `cron.job`, jobs 2–10) and are **not called by any client or edge function** (grep of `src/`, `admin-web/`, `landing-web/`, `supabase/functions/` is empty for them). They are anon-callable purely because PUBLIC was never revoked.

| Function | Returns | Cron job | What anon can do | Anchor |
|---|---|---|---|---|
| `run_buddy_eod_for_all()` | void | `buddy-eod-run` (55 20 * * *) | Loop **all** children → call `compute_buddy_eod_for_child` for each, off-schedule | `migrations/…buddy`; live |
| `compute_buddy_eod_for_child(p_child_id, p_check_date)` | void | (called by above) | **Integrity:** pass an arbitrary `p_check_date` for any child → write `buddy_daily_check`, bump `successful_days_count`, trigger a friendship **level-up + gift** (`buddy_gifts_history`). Gamification can be fabricated for any child id. | live body |
| `scan_disengaged_users()` | table | `scan_disengaged_users_daily` (0 6 * * *) | Force off-schedule → INSERT `kid_engagement`/`parent_engagement` notifications → DB webhook → **real push fanout** | `migrations/013` |
| `scan_for_anchor_recovery()` | table | job 4 (5 6 * * *) | same (anchor_recovery pushes) | `migrations/013` |
| `scan_for_activation_nudge()` | table | job 5 (10 6 * * *) | same (activation_nudge pushes) | `migrations/013` |
| `scan_for_child_invite_reminder()` | table | job 8 (*/30) | same (child_invite_reminder pushes) | `migrations/059` |
| `scan_day1_routine_reminder()` | table | job 9 (*/30) | same (day1 pushes) | `migrations/065`,`069` |
| `scan_for_teen_new_tasks()` | table | job 10 (*/30) | same (teen_tasks_added pushes) | `migrations/070` |

**Blast radius is bounded, not zero.** Each scan has an internal `NOT EXISTS (… notifications of type X within N days …)` dedup and a local-time window gate, so an attacker cannot spam unbounded rows — but they **can** force notifications/pushes to fire *off the intended schedule* (e.g. a day-1 reminder outside the 08:00/17:00/20:00 window if the clock-time gate is satisfied), burning FCM quota and degrading UX. `compute_buddy_eod_for_child`'s arbitrary-date parameter is the one true **integrity** hole (fabricated success days / gifts), though low real-world stakes.

**Recommended Phase-1 fix (safe):** `REVOKE EXECUTE … FROM PUBLIC, anon, authenticated;` on all eight. Owner `postgres` always retains EXECUTE, so **every cron job is unaffected** — this is exactly the "Friday cron unaffected" pattern from the 063 lockdown (IN-2026-10-10-02). No client path breaks (none call them). **REVOKE only — no DROP** (DROP hangs 60s in the MCP per IN-2026-10-10-02).

### P1 — Unauthenticated write to another family's row

| Function | What anon can do | Anchor |
|---|---|---|
| `backfill_family_platform(p_profile_id, p_platform)` | Set `families.platform` for **any** family (resolved via a profile id) when it is currently NULL. Value is CHECK-constrained to `android/ios/web` and the write is a one-shot no-op once set, so impact is low — but it is still an unauthenticated cross-family write. | `migrations/026`; call site `src/lib/pushTokens.ts:202` |

**Recommended fix:** `REVOKE … FROM PUBLIC, anon;` — **keep `authenticated`**. The only caller (`backfillFamilyPlatform`, run on app-open after sign-in) is authenticated, so keeping `authenticated` preserves it.

### P2 — Children's-name enumeration (known; belongs to S2, do NOT revoke here)

| Function | Exposure | Anchor |
|---|---|---|
| `list_family_children(p_family_code)` | Anon → `{display_name, avatar, linked}` for **every child** in a family, keyed by the 6-char family code. Children's first names are PII (Pillar 2). | live body; call site `src/screens/auth/ChildJoinScreen.tsx:107` |

This is **intentionally anon** — the child-join screen calls it **before** the child authenticates, so a blanket revoke would break joins. It is already tracked as part of the **S2 child-credential package** (IN-2026-10-10-02). Fix is a product decision (rate-limit the code space / return less / gate behind a nonce), **not** a grant flip. **Leave as-is; this audit only confirms and anchors it.**

### P3 — Defense-in-depth (no active leak)

| Function | Note | Rec |
|---|---|---|
| `has_role(_user_id, _role)` | Anon can probe whether any uid holds a role (boolean only, no PII). Used inside RLS. | `REVOKE FROM PUBLIC, anon;` keep `authenticated` |
| `is_admin(uid)` | Anon can probe whether a uid is admin (boolean only). | `REVOKE FROM PUBLIC, anon;` keep `authenticated` |

---

## 3. Findings — guarded, anon-callable (the 20) — consistency cleanup

These are anon-callable at the grant level but gate internally on `is_admin()` / `auth.uid()`, so anon calls no-op or raise — **no active leak**. The inconsistency: migration 063 hardened `get_admin_smart_insights` by **revoking PUBLIC** on top of the internal check, but these peers still carry the PUBLIC default:

`get_admin_app_pulse`, `get_admin_app_pulse_v2`, `get_admin_families_overview`, `get_admin_family_drilldown`, `get_admin_orphaned_users`, `get_admin_profiles_overview`, `get_admin_tester_board`, `admin_install_cta_funnel`, `admin_set_pro_status`, plus the authenticated-gated user RPCs (`approve_reward_redemption`, `adjust_credit_vault`, `award_instant_buff`, `create_child_profile`, `delete_child_profile`, `exit_off_routine`, `get_my_family_id`, `get_or_create_referral_code`, `redeem_referral`, `update_child_credits`, `update_child_profile_settings`, `use_buddy_gift`).

**Recommended:** low-priority `REVOKE … FROM PUBLIC` sweep so the grant matches the guard (belt-and-suspenders, matches 063). No behavior change. Can fold into Phase 1 or defer.

---

## 4. Intended-public — keep as-is (no change)

| Function | Why anon is correct |
|---|---|
| `lookup_family_by_code(p_short_code)` | Returns only a family **UUID** for a valid 6-char code; needed pre-auth by the join flow. No PII. |
| `get_founding_count()` | Public founding-member counter (F-003); returns a single integer. |
| `preflight_claim_orphan(p_family_code, p_display_name)` | Pre-auth step of child-join; by design. (Pairs with the P2 `list_family_children` S2 review.) |

---

## 5. Proposed Phase-1 package (NOT applied — awaiting Adi)

Single migration, **REVOKE-only**, zero behavior change (cron = `postgres`, no client path touched except where `authenticated` is kept):

```sql
-- pkg/security-definer-harden (PROPOSED — do not apply without approval)
-- P1: cron-only batch fns → service/owner only
REVOKE EXECUTE ON FUNCTION
  public.run_buddy_eod_for_all(),
  public.compute_buddy_eod_for_child(uuid, date),
  public.scan_disengaged_users(),
  public.scan_for_anchor_recovery(),
  public.scan_for_activation_nudge(),
  public.scan_for_child_invite_reminder(),
  public.scan_day1_routine_reminder(),
  public.scan_for_teen_new_tasks()
FROM PUBLIC, anon, authenticated;

-- P1: cross-family write → authenticated only
REVOKE EXECUTE ON FUNCTION public.backfill_family_platform(uuid, text) FROM PUBLIC, anon;

-- P3: helper probes → authenticated only (RLS still works; definer context unaffected)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin(uuid)          FROM PUBLIC, anon;

-- P3 (optional sweep): admin RPCs → match the 063 pattern
-- REVOKE EXECUTE ON FUNCTION public.get_admin_app_pulse() ... FROM PUBLIC;  (full list in §3)
```

**Verification plan for Phase 1 (read-only, before + after):**
1. Re-run the `§6` query → the eight P1 scans + `backfill`/`has_role`/`is_admin` drop out of the anon-callable set.
2. Confirm `cron.job` unchanged; manually `SELECT scan_day1_routine_reminder()` as `postgres`/`service_role` still runs.
3. `get_advisors(security)` before/after to show the count drop.

**Explicitly out of scope / left for S2:** `list_family_children` (product decision).

---

## 6. Reproducible queries (read-only)

```sql
-- (A) every anon-callable, non-trigger SECURITY DEFINER fn + guard heuristic
WITH fns AS (
  SELECT p.oid, p.proname fn, pg_get_function_identity_arguments(p.oid) args,
    (p.prorettype='pg_catalog.trigger'::regtype) returns_trigger, p.proacl acl, p.prosrc body
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE p.prosecdef AND n.nspname='public'),
g AS (SELECT f.oid,
    bool_or(a.grantee=0) public_exec,
    bool_or(a.grantee=(SELECT oid FROM pg_roles WHERE rolname='anon')) anon_grant,
    bool_or(a.grantee=(SELECT oid FROM pg_roles WHERE rolname='authenticated')) auth_grant
  FROM fns f LEFT JOIN LATERAL aclexplode(f.acl) a ON a.privilege_type='EXECUTE' GROUP BY f.oid)
SELECT f.fn, f.args, (f.acl IS NULL OR g.public_exec OR g.anon_grant) anon_callable, g.auth_grant,
  (f.body ILIKE '%auth.uid()%' OR f.body ILIKE '%is_admin%' OR f.body ILIKE '%has_role%') has_guard
FROM fns f JOIN g ON g.oid=f.oid
WHERE NOT f.returns_trigger AND (f.acl IS NULL OR g.public_exec OR g.anon_grant)
ORDER BY has_guard, f.fn;
```

Key reminder: `aclexplode` grantee `0` = PUBLIC; `proacl IS NULL` also = PUBLIC-default. Both mean anon-reachable.
