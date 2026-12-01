-- next-day-handoff-funnel.sql — did the day-1 reminder deep-link produce a kid action?
--
-- pkg/next-day-handoff C3. Two signals:
--   - handoff_deeplink_opened  (EMITTED): the day1_routine_reminder tap landed in
--     View-as-Child. A tap leaves no other trace, so it is an event
--     (notificationResponseBridge → logOnboardingEvent, source='day1_routine_reminder').
--   - child_action_after_handoff (DERIVED, here): a child completion within N hours
--     AFTER the tap. We do NOT emit this — daily_progress.completed_at already
--     records it, and the time window itself excludes the day-0 onboarding seed
--     (the tap is the NEXT day), so "non-seed" falls out for free.
--
-- Volume is tiny (~tens of children) — read this qualitatively on the admin board,
-- not as a powered A/B (SPEC §5 Data). N defaults to 6h; change the two interval
-- literals to retune (Adi's call).
--
-- Run in the Supabase SQL editor (admin) or via the MCP execute_sql tool.

-- ── 1. Handoff deep-links that landed, and the kid-action payoff (last 90 days) ──
with handoffs as (
  select family_id, child_id, occurred_at as tapped_at
  from onboarding_events
  where event_type = 'handoff_deeplink_opened'
    and occurred_at >= now() - interval '90 days'
),
with_action as (
  select
    h.*,
    exists (
      select 1 from daily_progress dp
      where dp.child_id = h.child_id
        and dp.completed = true
        and dp.completed_at >  h.tapped_at
        and dp.completed_at <= h.tapped_at + interval '6 hours'
    ) as kid_acted_6h
  from handoffs h
)
select
  count(*)                                   as deeplinks_opened,
  count(*) filter (where kid_acted_6h)       as kid_acted_within_6h,
  round(
    100.0 * count(*) filter (where kid_acted_6h) / nullif(count(*), 0), 1
  )                                          as pct_converted
from with_action;

-- ── 2. The full next-day chain (last 90 days), for leak-spotting ────────────
-- push sent → (if instrumented) push opened → deep-link landed → kid acted.
-- Each step is a distinct-family count; the drop between steps is the leak.
select
  count(distinct family_id) filter (where event_type = 'day1_push_sent')          as push_sent,
  count(distinct family_id) filter (where event_type = 'day1_push_opened')         as push_opened,
  count(distinct family_id) filter (where event_type = 'handoff_deeplink_opened')  as deeplink_opened
from onboarding_events
where occurred_at >= now() - interval '90 days'
  and event_type in ('day1_push_sent', 'day1_push_opened', 'handoff_deeplink_opened');

-- ── 3. Does the chosen window matter? (once C2 has run a while) ──────────────
-- Compares the kid-action rate for families that SET a reminder window vs. those
-- that kept the earliest-task default. Join handoffs to the child's profile.
with handoffs as (
  select h.family_id, h.child_id, h.occurred_at as tapped_at,
         p.day1_reminder_window as chosen_window
  from onboarding_events h
  join profiles p on p.id = h.child_id
  where h.event_type = 'handoff_deeplink_opened'
    and h.occurred_at >= now() - interval '90 days'
)
select
  coalesce(chosen_window, '(default: earliest task)') as window_bucket,
  count(*)                                            as deeplinks,
  count(*) filter (where exists (
    select 1 from daily_progress dp
    where dp.child_id = handoffs.child_id
      and dp.completed = true
      and dp.completed_at >  handoffs.tapped_at
      and dp.completed_at <= handoffs.tapped_at + interval '6 hours'
  ))                                                  as kid_acted_6h
from handoffs
group by coalesce(chosen_window, '(default: earliest task)')
order by deeplinks desc;
