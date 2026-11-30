-- 065_day1_routine_reminder.sql
--
-- pkg/day1-reachability P2 — the backend behind the onboarding push ask.
--
-- The onboarding card (P1) promises the parent "one quiet reminder when it's
-- time for {task}". Before this migration nothing delivered that: the nearest
-- types were child_invite_reminder (059 — "invite your child", not the routine)
-- and activation_nudge (gated on 5+ days of inactivity). This closes the gap.
--
-- scan_day1_routine_reminder() inserts ONE 'day1_routine_reminder' notification,
-- routed to the PARENT, when:
--   - the family was created 12–44 hours ago (so it fires the NEXT day, once);
--   - it is now within the 30-min window starting at the child's FIRST routine
--     task time, in the PARENT's own time zone (same tz handling as 059);
--   - the parent has at least one live device_token (we only promise a push to
--     a reachable parent — the whole point of the P1 opt-in);
--   - the parent has not opted out (day1_push_optout) and the family is not in
--     Pause Mode (full formula incl. pause_until expiry, per IN kid-nudge §2.O1);
--   - cap 1: no day1_routine_reminder was ever inserted for this family.
-- The fanout's own gates still apply (notif_activation_nudges preference,
-- 5-minute activity suppression, idempotency). entity_name carries the first
-- task title for the push body ({task}).
--
-- Server-side (not a device-local notification) for platform parity: a web PWA
-- cannot schedule anything while its tab is closed. Goes through the existing
-- notifications → push-notification-fanout path (Expo + Web Push + in-app bell).
--
-- pg_cron every 30 minutes, matching 059 so :30-offset zones get their slot too.
--
-- EXISTING-USER IMPACT: additive. The scan only looks at families created in the
-- last 44 hours, so no historical family is ever touched. No column/table change
-- (reuses notifications + the new type string). Requires the fanout to be
-- deployed with the 'day1_routine_reminder' case (see push-notification-fanout).

CREATE OR REPLACE FUNCTION public.scan_day1_routine_reminder()
RETURNS TABLE(day1_routine_reminder_inserts integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  insert_count INT := 0;
BEGIN
  WITH candidates AS (
    SELECT
      f.id AS family_id,
      (SELECT pp.id FROM public.profiles pp
         WHERE pp.family_id = f.id AND pp.role = 'parent'
           AND COALESCE(pp.is_deleted, false) = false
         ORDER BY pp.created_at ASC LIMIT 1) AS parent_id,
      (SELECT cc.id FROM public.profiles cc
         WHERE cc.family_id = f.id AND cc.role = 'child'
           AND COALESCE(cc.is_deleted, false) = false
         ORDER BY cc.created_at ASC LIMIT 1) AS child_id
    FROM public.families f
    WHERE f.created_at <= now() - INTERVAL '12 hours'
      AND f.created_at >= now() - INTERVAL '44 hours'
      AND NOT EXISTS (
        SELECT 1 FROM public.notifications n
        WHERE n.type = 'day1_routine_reminder' AND n.family_id = f.id
      )
  ),
  with_task AS (
    SELECT
      ca.family_id, ca.parent_id, ca.child_id,
      c.display_name AS child_name,
      (SELECT NULLIF(t."time", '')::time
         FROM public.tasks t
         WHERE t.assigned_to = ca.child_id AND NULLIF(t."time", '') IS NOT NULL
         ORDER BY NULLIF(t."time", '')::time ASC LIMIT 1) AS first_task_time,
      (SELECT t.title
         FROM public.tasks t
         WHERE t.assigned_to = ca.child_id AND NULLIF(t."time", '') IS NOT NULL
         ORDER BY NULLIF(t."time", '')::time ASC LIMIT 1) AS first_task_title
    FROM candidates ca
    JOIN public.profiles c ON c.id = ca.child_id
    WHERE ca.parent_id IS NOT NULL AND ca.child_id IS NOT NULL
  ),
  eligible AS (
    SELECT w.*
    FROM with_task w
    JOIN public.profiles p ON p.id = w.parent_id
    LEFT JOIN public.app_settings aps ON aps.family_id = w.family_id
    WHERE w.first_task_time IS NOT NULL
      AND EXISTS (SELECT 1 FROM public.device_tokens d WHERE d.profile_id = w.parent_id)
      AND COALESCE(p.day1_push_optout, false) = false
      AND NOT (
        COALESCE(aps.pause_mode_active, FALSE) = TRUE
        AND (aps.pause_until IS NULL OR aps.pause_until > now())
      )
      AND (now() AT TIME ZONE COALESCE(
            CASE WHEN p.timezone IN (SELECT name FROM pg_timezone_names) THEN p.timezone END,
            'Asia/Jerusalem'))::time >= w.first_task_time
      AND (now() AT TIME ZONE COALESCE(
            CASE WHEN p.timezone IN (SELECT name FROM pg_timezone_names) THEN p.timezone END,
            'Asia/Jerusalem'))::time <  w.first_task_time + INTERVAL '30 minutes'
  ),
  inserted_rows AS (
    INSERT INTO public.notifications (family_id, parent_id, type, child_id, child_name, entity_name)
    SELECT family_id, parent_id, 'day1_routine_reminder', child_id, child_name, first_task_title
    FROM eligible
    RETURNING 1
  )
  SELECT COUNT(*)::INT INTO insert_count FROM inserted_rows;
  RETURN QUERY SELECT insert_count;
END;
$function$;

DO $cron$
BEGIN
  PERFORM cron.unschedule('scan_day1_routine_reminder');
EXCEPTION WHEN OTHERS THEN NULL;
END;
$cron$;

SELECT cron.schedule('scan_day1_routine_reminder', '*/30 * * * *', 'SELECT public.scan_day1_routine_reminder();');
