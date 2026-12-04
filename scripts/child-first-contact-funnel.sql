-- child-first-contact-funnel.sql — did the first-contact co-design moment lift child activation?
--
-- pkg/child-first-contact C3. The moment sits in the activation funnel exactly
-- where it leaks — between child_first_open and first_task_complete (the child
-- opens the app but never acts). Two emitted events (src/lib/firstContactTelemetry.ts):
--   - start_choice_shown  (EMITTED): the moment actually rendered for this child.
--     A render leaves no other trace, so it is an event. `variant` = band
--     ('junior' | 'teen'), `source` = child surface ('child_device' | 'view_as_child').
--     Deduped once per child per JS session.
--   - start_choice_made   (EMITTED): the child committed or dismissed. `variant` =
--     'rank_0' (kept the nearest-now default) | 'rank_1' | 'rank_2' (swapped to
--     another card) | 'skipped'. Once per child per session.
-- The payoff is NOT a new event — first_task_complete within 48h (firstWinTelemetry,
-- the North Star) already records it, so this sub-funnel stays directly comparable
-- to the activation metric. "First win" source rules mirror first-win-funnel.sql:
-- counted = child_device | view_as_child | onboarding_handoff | legacy NULL; never
-- onboarding_first_task (seed) / parent.
--
-- ⚠️ READ QUALITATIVELY. Volume is tiny (tens of children) and this is OBSERVATIONAL,
-- not a powered A/B: the moment is on for everyone post-ship, so §2's pre/post is a
-- historical before-vs-after, not a randomized control — confounded by anything else
-- that shipped in the window. In v1 the pick is ephemeral (it closes the moment, it
-- does NOT auto-start the task), so §1/§3 measure "did offering a choice move the
-- child to act", not per-task follow-through. Set <C3 deploy date> before running §2.
--
-- Read-only. Run in the Supabase SQL editor (admin) or via the MCP execute_sql tool.

-- ── 1. The co-design sub-funnel (post-ship), split by surface + band ─────────
-- shown → made (pick vs skip) → first win within 48h of being shown. One row per
-- (source, band). The drop from shown→made→won is the leak inside the moment.
with shown as (
  select distinct on (child_id)
    family_id, child_id,
    source                          as surface,   -- child_device | view_as_child
    variant                         as band,      -- junior | teen
    occurred_at                     as shown_at
  from onboarding_events
  where event_type = 'start_choice_shown'
    and occurred_at >= now() - interval '90 days'
  order by child_id, occurred_at    -- the first time the moment showed this child
),
made as (
  select distinct on (child_id) child_id, variant as choice, occurred_at as made_at
  from onboarding_events
  where event_type = 'start_choice_made'
    and occurred_at >= now() - interval '90 days'
  order by child_id, occurred_at
),
chain as (
  select
    s.surface, s.band, s.child_id, s.shown_at,
    m.choice,
    (m.choice is not null and m.choice <> 'skipped')                 as picked,
    (m.choice = 'skipped')                                           as skipped,
    -- first counted win within 48h AFTER the moment was shown (the moment's own
    -- payoff window; the North Star's window is 48h from signup — see §2).
    exists (
      select 1 from daily_progress dp
      where dp.child_id = s.child_id
        and dp.completed = true
        and dp.revoked_at is null
        and coalesce(dp.source,'child_device') in ('child_device','view_as_child','onboarding_handoff')
        and dp.completed_at >  s.shown_at
        and dp.completed_at <= s.shown_at + interval '48 hours'
    )                                                                as won_48h
  from shown s
  left join made m on m.child_id = s.child_id
)
select
  surface,
  band,
  count(*)                                              as shown,
  count(*) filter (where choice is not null)            as made_any,
  count(*) filter (where choice = 'rank_0')             as kept_default,
  count(*) filter (where choice in ('rank_1','rank_2')) as swapped,
  count(*) filter (where skipped)                       as skipped,
  count(*) filter (where won_48h)                       as won_48h,
  round(100.0 * count(*) filter (where won_48h) / nullif(count(*),0), 1) as pct_won_48h
from chain
group by rollup (surface, band)
order by surface nulls last, band nulls last;

-- ── 2. Lift vs pre-ship baseline: child_first_open → first win within 48h ────
-- OBSERVATIONAL before-vs-after. Cohort = children whose family opened the child
-- app (child_first_open), split by whether that open was BEFORE or AFTER the C3
-- deploy, and by surface. The moment can only act on post-ship opens, so a real
-- lift shows as a higher post-ship won-48h rate — read with the confound caveat above.
-- Set the deploy date before running.
with params as (
  select timestamptz '<C3 deploy date>' as deployed_at     -- e.g. '2026-12-05'
),
opens as (
  select distinct on (e.child_id)
    e.family_id, e.child_id, e.source as surface, e.occurred_at as opened_at,
    (e.occurred_at >= p.deployed_at)   as post_ship
  from onboarding_events e cross join params p
  where e.event_type = 'child_first_open'
    and e.source in ('child_device','view_as_child')
    and e.occurred_at >= p.deployed_at - interval '60 days'   -- symmetric-ish window
  order by e.child_id, e.occurred_at
)
select
  case when post_ship then 'post-ship (moment on)' else 'pre-ship (baseline)' end as cohort,
  surface,
  count(*)                                             as children_opened,
  count(*) filter (where exists (
    select 1 from daily_progress dp
    where dp.child_id = opens.child_id
      and dp.completed = true and dp.revoked_at is null
      and coalesce(dp.source,'child_device') in ('child_device','view_as_child','onboarding_handoff')
      and dp.completed_at >  opens.opened_at
      and dp.completed_at <= opens.opened_at + interval '48 hours'
  ))                                                   as won_48h,
  round(100.0 * count(*) filter (where exists (
    select 1 from daily_progress dp
    where dp.child_id = opens.child_id
      and dp.completed = true and dp.revoked_at is null
      and coalesce(dp.source,'child_device') in ('child_device','view_as_child','onboarding_handoff')
      and dp.completed_at >  opens.opened_at
      and dp.completed_at <= opens.opened_at + interval '48 hours'
  )) / nullif(count(*),0), 1)                          as pct_won_48h
from opens
group by 1, surface
order by 1, surface;

-- ── 3. Does committing (vs skipping) correlate with acting? (post-ship) ──────
-- Among children the moment was shown, compare the first-win-48h rate for those
-- who picked a mission vs those who skipped vs those who did neither (closed the
-- app / no made event). Correlation only — not causal, tiny N.
with shown as (
  select distinct on (child_id) child_id, occurred_at as shown_at
  from onboarding_events
  where event_type = 'start_choice_shown'
    and occurred_at >= now() - interval '90 days'
  order by child_id, occurred_at
),
made as (
  select distinct on (child_id) child_id, variant as choice
  from onboarding_events
  where event_type = 'start_choice_made'
    and occurred_at >= now() - interval '90 days'
  order by child_id, occurred_at
)
select
  case
    when m.choice is null        then 'no choice (closed)'
    when m.choice = 'skipped'    then 'skipped'
    else 'picked'
  end                                                    as outcome,
  count(*)                                               as children,
  count(*) filter (where exists (
    select 1 from daily_progress dp
    where dp.child_id = s.child_id
      and dp.completed = true and dp.revoked_at is null
      and coalesce(dp.source,'child_device') in ('child_device','view_as_child','onboarding_handoff')
      and dp.completed_at >  s.shown_at
      and dp.completed_at <= s.shown_at + interval '48 hours'
  ))                                                     as won_48h,
  round(100.0 * count(*) filter (where exists (
    select 1 from daily_progress dp
    where dp.child_id = s.child_id
      and dp.completed = true and dp.revoked_at is null
      and coalesce(dp.source,'child_device') in ('child_device','view_as_child','onboarding_handoff')
      and dp.completed_at >  s.shown_at
      and dp.completed_at <= s.shown_at + interval '48 hours'
  )) / nullif(count(*),0), 1)                            as pct_won_48h
from shown s
left join made m on m.child_id = s.child_id
group by 1
order by 1;
