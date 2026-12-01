-- 069_day1_reminder_window.sql
--
-- pkg/next-day-handoff C2 — let the parent choose WHEN tomorrow they'll sit down
-- with the child, instead of the day-1 reminder guessing from the earliest task.
--
-- At ChildAccessStep the parent can pre-pick a time-of-day window (or skip). We
-- store it on the CHILD's profile and schedule scan_day1_routine_reminder (065)
-- to that window instead of the first-task-time guess.
--
-- The window is stored EVERGREEN (time-of-day, not season-bound) so the copy can
-- say whatever Adi approves ("After school", "Before dinner") without baking a
-- season into the data:
--   morning | afternoon | evening | NULL (skip)
--
-- SEND-WINDOW CLOCK TIMES — set by Adi 2026-12-01 (SPEC §8.3).
-- Aligned to :00 / :30 so the */30 cron actually lands inside the 30-min slot:
--   morning   → 08:00
--   afternoon → 17:00  (after school)
--   evening   → 20:00  (evening — pairs with an "Evening" label, not "before dinner")
-- Change these three literals to retune; nothing else depends on them.
--
-- EXISTING-USER IMPACT: additive + backward-compatible.
--   - New column is NULLABLE with no default → every existing child row is NULL.
--   - NULL window → anchor stays the earliest-task time → byte-identical to 065.
--   - The scan still only looks at families created in the last 44h, so no
--     historical family is ever touched. No RLS change (column is written by the
--     child's own family via the existing profiles update path in onboarding).
--   - A window set WITHOUT any timed task now CAN fire (anchor = window time),
--     which 065 could not — intended: the parent committed to a time.

-- ── 1. The anchor column (on the child's profile row) ────────────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS day1_reminder_window text
  CHECK (day1_reminder_window IN ('morning', 'afternoon', 'evening'));

COMMENT ON COLUMN public.profiles.day1_reminder_window IS
  'pkg/next-day-handoff C2: parent-chosen next-day handoff window for the day1_routine_reminder (evergreen time-of-day). NULL = use the child''s earliest task time (065 default).';

-- ── 2. Scan reads the window; NULL falls back to the earliest-task time ───────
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
      -- C2: the parent-chosen window wins; NULL falls back to earliest task time.
      COALESCE(
        CASE c.day1_reminder_window
          WHEN 'morning'   THEN TIME '08:00'
          WHEN 'afternoon' THEN TIME '17:00'
          WHEN 'evening'   THEN TIME '20:00'
          ELSE NULL
        END,
        (SELECT NULLIF(t."time", '')::time
           FROM public.tasks t
           WHERE t.assigned_to = ca.child_id AND NULLIF(t."time", '') IS NOT NULL
           ORDER BY NULLIF(t."time", '')::time ASC LIMIT 1)
      ) AS anchor_time,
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
    WHERE w.anchor_time IS NOT NULL
      AND EXISTS (SELECT 1 FROM public.device_tokens d WHERE d.profile_id = w.parent_id)
      AND COALESCE(p.day1_push_optout, false) = false
      AND NOT (
        COALESCE(aps.pause_mode_active, FALSE) = TRUE
        AND (aps.pause_until IS NULL OR aps.pause_until > now())
      )
      AND (now() AT TIME ZONE COALESCE(
            CASE WHEN p.timezone IN (SELECT name FROM pg_timezone_names) THEN p.timezone END,
            'Asia/Jerusalem'))::time >= w.anchor_time
      AND (now() AT TIME ZONE COALESCE(
            CASE WHEN p.timezone IN (SELECT name FROM pg_timezone_names) THEN p.timezone END,
            'Asia/Jerusalem'))::time <  w.anchor_time + INTERVAL '30 minutes'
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

-- Cron is already scheduled by 065 (every 30 min). CREATE OR REPLACE above keeps
-- the same function name, so no re-schedule is needed; left intentionally absent
-- to avoid touching the live job.
