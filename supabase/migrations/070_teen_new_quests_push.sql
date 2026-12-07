-- pkg/teen-new-quests-push — tell a TEEN when a parent added new task(s).
--
-- Mirrors the proven cron-scan batching pattern (scan_day1_routine_reminder,
-- scan_for_activation_nudge): a pg_cron function INSERTs ONE `teen_tasks_added`
-- row per eligible teen; the existing notifications-INSERT webhook → the existing
-- push-notification-fanout edge function delivers to native (Expo) AND web (VAPID),
-- so Android+Web parity is inherent (no new delivery infra, no new webhook).
--
-- Additive only: one SECURITY DEFINER function + one cron row. No table/column/RLS
-- change → zero existing-user data impact. The function is called by pg_cron, so
-- no anon/auth GRANTs are needed.
--
-- Values guardrails baked into the SQL (BUFF_VALUES Pillars 1 & 3):
--   * Teen-scoped, STRICTER than the UI experience band — a known 6–11 child never
--     receives teen voice (keeps the kid body-double principle, IN-2026-05-19-03).
--   * Content-triggered ONLY — fires on genuine PARENT-added new tasks, never on a
--     bare schedule (Pillar 3: no DAU-as-goal nag).
--   * Frequency-capped ≤1/24h per teen; today's 59-insert batch → exactly ONE push.
--   * Re-engagement signal: only teens away ≥24h (don't interrupt an in-app teen;
--     the fanout also suppresses last_seen < 5 min).
--   * Pause-mode + tz daytime window (15:00–20:00 local) respected (quiet hours).

CREATE OR REPLACE FUNCTION public.scan_for_teen_new_tasks()
 RETURNS TABLE(teen_tasks_added_inserts integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  insert_count INT := 0;
BEGIN
  WITH candidates AS (
    SELECT
      c.id AS child_id, c.family_id, c.display_name AS child_name,
      (SELECT pp.id FROM public.profiles pp
         WHERE pp.family_id = c.family_id AND pp.role = 'parent'
           AND COALESCE(pp.is_deleted, false) = false
         ORDER BY pp.created_at ASC LIMIT 1) AS parent_id
    FROM public.profiles c
    WHERE c.role = 'child'
      AND c.family_id IS NOT NULL
      AND COALESCE(c.is_deleted, false) = false
      -- STRICT teen gate (stricter than the UI experience band): a real teen age
      -- band, OR no stored age but the gamer-skin legacy bridge. A known 6–11
      -- child is NEVER included — they keep the BUDDY presence nudge.
      AND (
        (c.pro_settings->>'age_group') IN ('12-14', '15-18')
        OR (
          (c.pro_settings->>'age_group') IS NULL
          AND (c.pro_settings->>'child_theme') = 'gamer'
        )
      )
      -- Re-engagement, not interrupt: only teens away ≥24h.
      AND (c.last_seen_at IS NULL OR c.last_seen_at < now() - INTERVAL '24 hours')
      -- Content-trigger: ≥1 genuinely new PARENT-added task in the last 24h.
      AND EXISTS (
        SELECT 1 FROM public.tasks t
        WHERE t.assigned_to = c.id
          AND COALESCE(t.created_by_child, false) = false
          AND t.created_at >= now() - INTERVAL '24 hours'
      )
      -- Frequency cap: at most one teen_tasks_added per teen per 24h (dedup).
      AND NOT EXISTS (
        SELECT 1 FROM public.notifications n
        WHERE n.type = 'teen_tasks_added'
          AND n.child_id = c.id
          AND n.created_at >= now() - INTERVAL '24 hours'
      )
  ),
  eligible AS (
    SELECT ca.*
    FROM candidates ca
    JOIN public.profiles p ON p.id = ca.parent_id
    LEFT JOIN public.app_settings aps ON aps.family_id = ca.family_id
    WHERE ca.parent_id IS NOT NULL
      -- Pause mode suppresses all nudges.
      AND NOT (
        COALESCE(aps.pause_mode_active, FALSE) = TRUE
        AND (aps.pause_until IS NULL OR aps.pause_until > now())
      )
      -- Daytime window in the family's timezone: 15:00–20:00 local (afternoon /
      -- early evening, when a teen has agency; never school-day / late night).
      AND (now() AT TIME ZONE COALESCE(
            CASE WHEN p.timezone IN (SELECT name FROM pg_timezone_names) THEN p.timezone END,
            'Asia/Jerusalem'))::time >= TIME '15:00'
      AND (now() AT TIME ZONE COALESCE(
            CASE WHEN p.timezone IN (SELECT name FROM pg_timezone_names) THEN p.timezone END,
            'Asia/Jerusalem'))::time <  TIME '20:00'
  ),
  inserted_rows AS (
    INSERT INTO public.notifications (family_id, parent_id, type, child_id, child_name, entity_name)
    -- entity_name intentionally '' — the locked Option A copy carries no category,
    -- no count, no reward (Pillar 1). The fanout copy ignores entity_name for this type.
    SELECT family_id, parent_id, 'teen_tasks_added', child_id, child_name, ''
    FROM eligible
    RETURNING 1
  )
  SELECT COUNT(*)::INT INTO insert_count FROM inserted_rows;
  RETURN QUERY SELECT insert_count;
END;
$function$;

-- Every 30 min, same cadence as the other re-engagement scans. The tz window +
-- 24h dedup mean each eligible teen fires exactly once per batch of new tasks.
SELECT cron.unschedule('scan_for_teen_new_tasks')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'scan_for_teen_new_tasks');

SELECT cron.schedule(
  'scan_for_teen_new_tasks',
  '*/30 * * * *',
  $$SELECT public.scan_for_teen_new_tasks();$$
);
