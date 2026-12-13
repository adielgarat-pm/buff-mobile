# STATUS — pkg/security-definer-audit

| Phase | State | Date | Notes |
|---|---|---|---|
| Phase 0 — enumerate + classify | ✅ done (read-only, no schema change) | 2026-12-13 | `AUDIT.md`. Live catalog of 76 `SECURITY DEFINER` fns; 35 anon-callable non-trigger, **15 unguarded**. |
| Phase 1 — harden (REVOKE package) | ⏸ proposed, **awaiting Adi approval** | — | REVOKE-only migration drafted in `AUDIT.md §5`. Grant change = schema → needs explicit approval per CLAUDE.md. |

**Headline:** the advisor's "52 anon-executable" overcounts (counts non-callable trigger fns) and the role-name scan undercounts (misses PUBLIC-default grants, which anon reaches). True surface = **15 unguarded anon-callable** functions.

**Top risks (P1):** 8 cron-only batch/scan functions (`run_buddy_eod_for_all`, `compute_buddy_eod_for_child`, 6× `scan_*`) are anon-callable off-schedule → forced notification/push fanout + fabricatable buddy level-ups; `backfill_family_platform` = unauthenticated cross-family write.

**Known / deferred:** `list_family_children` children's-name enumeration — confirmed, belongs to the **S2 child-credential package** (product decision, not a grant flip). Not fixed here.

**Safety of the proposed REVOKE:** all cron jobs run as `postgres` (verified in `cron.job`); owner retains EXECUTE, so cron is unaffected. No client/edge path calls the 8 scan/buddy fns; `backfill`/`has_role`/`is_admin` keep `authenticated`. REVOKE-only (no DROP — DROP hangs in MCP per IN-2026-10-10-02).

**Values Check (Pillar 2 — children's data):** the audit surfaces unauthenticated reach to children's rows/notifications; hardening strengthens Pillar 2. No user-facing behavior change in Phase 1.

**No commit yet** — docs sit on branch `claude/upbeat-sagan-otts31`, unstaged, pending Adi's read.
