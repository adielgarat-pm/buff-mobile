-- 071_reward_savings_mode.sql
-- pkg/money-reward-choice — the BUFFs→cash reward can now be framed two ways:
--   'spend' (legacy / default): the parent pays out cash each redemption.
--   'save':  the money is kept with the parent as savings; each approved
--            redemption adds the reward's cash_value to store_rewards.saved_total,
--            a running total the teen watches grow (delayed-gratification reward).
--
-- Additive + backward-compatible: existing cash rewards have cash_mode NULL,
-- which reads as 'spend'; saved_total defaults to 0. No backfill needed.
-- (Companion: docs/sessions/money-reward-choice/SPEC.md)

begin;

-- ─── Columns ──────────────────────────────────────────────────────────────────
alter table public.store_rewards
  add column if not exists cash_mode   text,
  add column if not exists saved_total numeric not null default 0;

alter table public.store_rewards
  drop constraint if exists chk_cash_mode;
alter table public.store_rewards
  add constraint chk_cash_mode
  check (cash_mode is null or cash_mode in ('spend', 'save'));

-- ─── approve_reward_redemption — one additive step ──────────────────────────────
-- Recreated VERBATIM from migration 057, plus a single UPDATE after the atomic
-- deduct+approve: bump the reward's running savings total when it is a save-mode
-- cash reward. Everything on the money-critical path is unchanged.
create or replace function public.approve_reward_redemption(p_redemption_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_caller_id    uuid;
  v_caller_fam   uuid;
  v_red          public.reward_redemptions%rowtype;
  v_vault_id     uuid;
  v_balance      integer;
  v_cost         integer;
  v_child_name   text;
begin
  -- Caller must be a parent.
  select id, family_id into v_caller_id, v_caller_fam
    from profiles
   where user_id = auth.uid() and role = 'parent'
   limit 1;
  if v_caller_id is null then
    return jsonb_build_object('ok', false, 'error', 'not_a_parent');
  end if;

  -- Lock the redemption row.
  select * into v_red from public.reward_redemptions
   where id = p_redemption_id
   for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if v_red.family_id <> v_caller_fam then
    return jsonb_build_object('ok', false, 'error', 'wrong_family');
  end if;
  if v_red.status not in ('requested','discussing') then
    return jsonb_build_object('ok', false, 'error', 'invalid_state');
  end if;

  -- Re-read the LIVE reward price — the authority, never the stored value.
  select credits_needed into v_cost
    from public.store_rewards where id = v_red.reward_id;
  if v_cost is null then
    return jsonb_build_object('ok', false, 'error', 'reward_gone');
  end if;

  -- Lock the child's vault and verify funds against the live cost.
  select id, total_balance into v_vault_id, v_balance
    from public.credit_vault
   where family_id = v_red.family_id and child_id = v_red.child_id
   for update;
  if v_vault_id is null then
    return jsonb_build_object('ok', false, 'error', 'no_vault');
  end if;
  if v_balance < v_cost then
    return jsonb_build_object('ok', false, 'error', 'insufficient_funds',
                              'balance', v_balance, 'needed', v_cost);
  end if;

  -- Deduct the live cost + mark approved (single transaction).
  update public.credit_vault
     set total_balance = total_balance - v_cost,
         updated_at    = now()
   where id = v_vault_id;

  update public.reward_redemptions
     set status = 'approved', resolved_at = now(), resolved_by = v_caller_id
   where id = p_redemption_id;

  -- pkg/money-reward-choice — grow the running savings total for save-mode cash
  -- rewards. No-op for spend-mode or non-cash rewards. Display aggregate only;
  -- the real payout stays an offline parent action.
  update public.store_rewards
     set saved_total = coalesce(saved_total, 0) + coalesce(cash_value, 0)
   where id = v_red.reward_id
     and cash_mode = 'save'
     and cash_value is not null;

  -- Notify the child.
  select display_name into v_child_name from profiles where id = v_red.child_id;
  insert into notifications (family_id, parent_id, type, child_id, child_name, entity_id, entity_name, is_read)
  values (v_red.family_id, v_caller_id, 'reward_approved', v_red.child_id,
          coalesce(v_child_name, ''), v_red.reward_id, coalesce(v_red.reward_title, ''), false);

  return jsonb_build_object('ok', true, 'new_balance', v_balance - v_cost);
end;
$function$;

grant execute on function public.approve_reward_redemption(uuid) to authenticated, anon;

commit;
