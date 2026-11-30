-- 066_winback_email_candidates.sql
--
-- pkg/winback-email — candidate selector for the automated win-back email.
-- Read-only SECURITY DEFINER function the `lifecycle-email-send` edge function
-- calls (service role) to get the cohort + merge fields. Email itself is NOT
-- returned here (it lives in auth.users); the edge function resolves it per row
-- via auth.admin.getUserById(user_id).
--
-- Hard gate (Adi, lifecycle-emails SPEC 2026-07-17): send ONLY to parents with
-- marketing_consent = true. Never default anyone to true.
--
-- Cohort = "was active, then went quiet":
--   - family established (created > 30 days ago),
--   - >= 1 completed task ever, last completion 21–120 days ago (churned, not ancient),
--   - parent consented, reachable (has auth user), not deleted,
--   - NOT already sent 'lc_winback' (belt-and-braces with email_logs_lifecycle_once),
--   - global cool-down: no lifecycle email (template_key like 'lc\_%') in the last 72h,
--   - basic test/internal exclusion by display name (refine against the dry-run list).
--
-- EXISTING-USER IMPACT: read-only function, changes nothing. Applying it is safe;
-- it does not send anything. Sending is the edge function + its schedule, armed
-- separately by Adi (deploy + RESEND_API_KEY + enable cron).

CREATE OR REPLACE FUNCTION public.winback_email_candidates()
RETURNS TABLE (
  profile_id   uuid,
  user_id      uuid,
  parent_name  text,
  child_name   text,
  language     text,
  completions  integer,
  task_1       text,
  task_2       text,
  task_3       text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  WITH parent AS (
    SELECT DISTINCT ON (p.family_id)
      p.id AS profile_id, p.user_id, p.family_id,
      p.display_name AS parent_name,
      COALESCE(p.preferred_language, 'he') AS language
    FROM public.profiles p
    WHERE p.role = 'parent'
      AND COALESCE(p.is_deleted, false) = false
      AND COALESCE(p.marketing_consent, false) = true   -- HARD consent gate
      AND p.user_id IS NOT NULL                          -- reachable by email
    ORDER BY p.family_id, p.created_at ASC
  ),
  child AS (
    SELECT DISTINCT ON (c.family_id)
      c.family_id, c.id AS child_id, c.display_name AS child_name
    FROM public.profiles c
    WHERE c.role = 'child' AND COALESCE(c.is_deleted, false) = false
    ORDER BY c.family_id, c.created_at ASC
  ),
  activity AS (
    SELECT d.family_id,
           COUNT(*) FILTER (WHERE d.completed) AS completions,
           MAX(NULLIF(d.date, '')::date) FILTER (WHERE d.completed) AS last_done
    FROM public.daily_progress d
    GROUP BY d.family_id
  )
  SELECT
    pa.profile_id, pa.user_id, pa.parent_name, ch.child_name, pa.language,
    act.completions::int,
    (SELECT t.title FROM public.tasks t WHERE t.assigned_to = ch.child_id ORDER BY t.created_at ASC OFFSET 0 LIMIT 1),
    (SELECT t.title FROM public.tasks t WHERE t.assigned_to = ch.child_id ORDER BY t.created_at ASC OFFSET 1 LIMIT 1),
    (SELECT t.title FROM public.tasks t WHERE t.assigned_to = ch.child_id ORDER BY t.created_at ASC OFFSET 2 LIMIT 1)
  FROM parent pa
  JOIN public.families f ON f.id = pa.family_id
  JOIN child ch          ON ch.family_id = pa.family_id
  JOIN activity act      ON act.family_id = pa.family_id
  WHERE f.created_at <= now() - INTERVAL '30 days'
    AND act.completions >= 1
    AND act.last_done <= current_date - 21
    AND act.last_done >= current_date - 120
    -- never twice (also enforced by the email_logs_lifecycle_once unique index)
    AND NOT EXISTS (
      SELECT 1 FROM public.email_logs e
      WHERE e.profile_id = pa.profile_id AND e.template_key = 'lc_winback'
    )
    -- global 72h lifecycle cool-down
    AND NOT EXISTS (
      SELECT 1 FROM public.email_logs e
      WHERE e.profile_id = pa.profile_id
        AND e.template_key LIKE 'lc\_%'
        AND e.sent_at > now() - INTERVAL '72 hours'
    )
    -- basic test/internal exclusion (refine against the dry-run list before arming)
    AND pa.parent_name !~* '(test|demo|qa|internal)';
$fn$;

-- Service role (the edge function) executes this; no anon/authenticated grant.
REVOKE ALL ON FUNCTION public.winback_email_candidates() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.winback_email_candidates() TO service_role;
