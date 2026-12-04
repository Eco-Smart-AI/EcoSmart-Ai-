-- Escrow wallet (test mode) + saved scans.
--
-- Money flow per pickup:
--   recycler accepts  -> the estimate is held from the recycler's wallet (escrow)
--   recycler weighs   -> the hold grows to the weighed amount if needed
--   household accepts -> the held amount is released to the household's wallet,
--                        anything left over goes back to the recycler
--   cancelled         -> the hold goes back to the recycler
--   disputed          -> the hold stays until an admin decides
-- Until a licensed payment partner is connected, payments_mode = 'test':
-- recyclers add test money, and cash-outs are approved by an admin without real transfers.

-- ---------------------------------------------------------------- settings
create table if not exists private.app_settings (key text primary key, value text not null);
insert into private.app_settings(key, value) values ('payments_mode', 'test') on conflict (key) do nothing;

create or replace function public.payments_mode()
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select value from private.app_settings where key = 'payments_mode'), 'test');
$$;
grant execute on function public.payments_mode() to anon, authenticated;

-- ---------------------------------------------------------------- ledger
do $$
declare c record;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.wallet_transactions'::regclass and contype = 'c'
              and pg_get_constraintdef(oid) like '%tx_type%'
  loop
    execute format('alter table public.wallet_transactions drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.wallet_transactions
  add constraint wallet_transactions_tx_type_check check (tx_type in (
    'pickup_earning', 'cashout', 'dispute_adjustment', 'refund',
    'topup', 'escrow_hold', 'escrow_release', 'escrow_refund')),
  add column if not exists is_test boolean not null default false,
  add column if not exists note text,
  add column if not exists decided_by uuid references public.profiles(id) on delete set null,
  add column if not exists decided_at timestamptz;

alter table public.wallets
  add constraint wallets_account_number_10_digits
  check (account_number is null or account_number ~ '^[0-9]{10}$');

create table if not exists public.escrow_holds (
  pickup_id uuid primary key references public.pickup_requests(id) on delete cascade,
  recycler_id uuid not null references public.profiles(id) on delete cascade,
  household_id uuid not null references public.profiles(id) on delete cascade,
  amount_naira integer not null default 0 check (amount_naira >= 0),
  status text not null default 'held' check (status in ('held', 'released', 'refunded')),
  is_test boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.escrow_holds enable row level security;
create policy escrow_holds_parties_or_admin on public.escrow_holds for select
  using (auth.uid() = recycler_id or auth.uid() = household_id or private.is_admin());

-- ---------------------------------------------------------------- escrow helpers
create or replace function private.escrow_lock(p public.pickup_requests, p_target integer)
returns void language plpgsql security definer set search_path = 'public' as $$
declare
  h public.escrow_holds;
  extra integer;
  have integer;
  test boolean := public.payments_mode() = 'test';
begin
  if p.recycler_id is null or coalesce(p_target, 0) <= 0 then return; end if;
  select * into h from public.escrow_holds where pickup_id = p.id for update;
  if h.pickup_id is not null and h.status <> 'held' then return; end if;
  extra := p_target - coalesce(h.amount_naira, 0);
  if extra <= 0 then return; end if;

  update public.wallets
     set balance_naira = balance_naira - extra, pending_naira = pending_naira + extra
   where user_id = p.recycler_id and balance_naira >= extra;
  if not found then
    select coalesce(balance_naira, 0) into have from public.wallets where user_id = p.recycler_id;
    raise exception 'Wallet needs ₦% more to cover this pickup. Add money in Wallet first.',
      extra - coalesce(have, 0) using errcode = 'P0001';
  end if;
  update public.wallets set pending_naira = pending_naira + extra where user_id = p.household_id;

  insert into public.escrow_holds(pickup_id, recycler_id, household_id, amount_naira, is_test)
  values (p.id, p.recycler_id, p.household_id, extra, test)
  on conflict (pickup_id) do update
    set amount_naira = public.escrow_holds.amount_naira + extra, updated_at = now();

  insert into public.wallet_transactions(user_id, pickup_id, tx_type, amount_naira, status, is_test, note)
  values (p.recycler_id, p.id, 'escrow_hold', extra, 'completed', test, 'Held for ' || p.request_code);
end $$;

create or replace function private.escrow_release(p public.pickup_requests)
returns void language plpgsql security definer set search_path = 'public' as $$
declare
  h public.escrow_holds;
  payout integer;
  back integer;
begin
  perform private.escrow_lock(p, coalesce(p.final_payout_naira, p.estimated_payout_naira));
  select * into h from public.escrow_holds where pickup_id = p.id for update;
  if h.pickup_id is null or h.status <> 'held' then return; end if;
  payout := least(coalesce(p.final_payout_naira, h.amount_naira), h.amount_naira);
  back := h.amount_naira - payout;

  update public.wallets
     set pending_naira = pending_naira - h.amount_naira, balance_naira = balance_naira + back
   where user_id = h.recycler_id;
  update public.wallets
     set pending_naira = pending_naira - h.amount_naira,
         balance_naira = balance_naira + payout,
         total_earned_naira = total_earned_naira + payout
   where user_id = h.household_id;
  update public.escrow_holds set status = 'released', updated_at = now() where pickup_id = p.id;

  insert into public.wallet_transactions(user_id, pickup_id, tx_type, amount_naira, status, is_test, note)
  values (h.recycler_id, p.id, 'escrow_release', payout, 'completed', h.is_test, 'Paid for ' || p.request_code),
         (h.household_id, p.id, 'pickup_earning', payout, 'completed', h.is_test, 'Sale ' || p.request_code);
  if back > 0 then
    insert into public.wallet_transactions(user_id, pickup_id, tx_type, amount_naira, status, is_test, note)
    values (h.recycler_id, p.id, 'escrow_refund', back, 'completed', h.is_test, 'Unused hold · ' || p.request_code);
  end if;
end $$;

create or replace function private.escrow_refund(p public.pickup_requests)
returns void language plpgsql security definer set search_path = 'public' as $$
declare h public.escrow_holds;
begin
  select * into h from public.escrow_holds where pickup_id = p.id for update;
  if h.pickup_id is null or h.status <> 'held' then return; end if;
  update public.wallets set pending_naira = pending_naira - h.amount_naira,
         balance_naira = balance_naira + h.amount_naira
   where user_id = h.recycler_id;
  update public.wallets set pending_naira = pending_naira - h.amount_naira where user_id = h.household_id;
  update public.escrow_holds set status = 'refunded', updated_at = now() where pickup_id = p.id;
  insert into public.wallet_transactions(user_id, pickup_id, tx_type, amount_naira, status, is_test, note)
  values (h.recycler_id, p.id, 'escrow_refund', h.amount_naira, 'completed', h.is_test,
          'Returned · ' || p.request_code || ' cancelled');
end $$;

-- An admin changes the amount of a pickup that was already paid out.
create or replace function private.escrow_adjust_paid(p public.pickup_requests, p_old integer)
returns void language plpgsql security definer set search_path = 'public' as $$
declare
  h public.escrow_holds;
  diff integer := coalesce(p.final_payout_naira, 0) - coalesce(p_old, 0);
  payer uuid;
  payee uuid;
begin
  select * into h from public.escrow_holds where pickup_id = p.id;
  if h.pickup_id is null or h.status <> 'released' or diff = 0 then return; end if;
  if diff > 0 then payer := h.recycler_id; payee := h.household_id;
  else payer := h.household_id; payee := h.recycler_id; diff := -diff; end if;

  update public.wallets set balance_naira = balance_naira - diff
   where user_id = payer and balance_naira >= diff;
  if not found then
    raise exception 'The other wallet has less than ₦% available, so this change can''t be paid from it.', diff
      using errcode = 'P0001';
  end if;
  update public.wallets set balance_naira = balance_naira + diff,
         total_earned_naira = total_earned_naira + case when payee = h.household_id then diff else 0 end
   where user_id = payee;
  update public.wallets set total_earned_naira = greatest(0, total_earned_naira - diff)
   where user_id = h.household_id and payer = h.household_id;

  insert into public.wallet_transactions(user_id, pickup_id, tx_type, amount_naira, status, is_test, note)
  values (payer, p.id, 'dispute_adjustment', -diff, 'completed', h.is_test, 'EcoSmart decision · ' || p.request_code),
         (payee, p.id, 'dispute_adjustment', diff, 'completed', h.is_test, 'EcoSmart decision · ' || p.request_code);
end $$;

create or replace function private.escrow_on_pickup()
returns trigger language plpgsql security definer set search_path = 'public' as $$
begin
  if new.status = old.status and new.final_payout_naira is not distinct from old.final_payout_naira then
    return new;
  end if;

  if new.status = 'accepted' and old.status = 'pending' then
    perform private.escrow_lock(new, coalesce(new.estimated_payout_naira, 0));
  elsif new.status = 'weighed' and new.final_payout_naira is not null then
    perform private.escrow_lock(new, new.final_payout_naira);
  elsif new.status = 'completed' and old.status <> 'completed' then
    perform private.escrow_release(new);
  elsif new.status = 'cancelled' and old.status <> 'cancelled' then
    perform private.escrow_refund(new);
  elsif new.status = 'completed' and old.status = 'completed' then
    perform private.escrow_adjust_paid(new, old.final_payout_naira);
  end if;
  return new;
end $$;

drop trigger if exists escrow_on_pickup on public.pickup_requests;
create trigger escrow_on_pickup after update on public.pickup_requests
  for each row execute function private.escrow_on_pickup();

-- ---------------------------------------------------------------- wallet actions
-- Test money for recyclers while no payment partner is connected.
create or replace function public.add_test_money(p_amount integer)
returns integer language plpgsql security definer set search_path = 'public' as $$
declare bal integer;
begin
  if public.payments_mode() <> 'test' then
    raise exception 'Test money is switched off.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'recycler' and status = 'active') then
    raise exception 'Only recyclers add money to pay for pickups.' using errcode = '42501';
  end if;
  if p_amount is null or p_amount < 100 or p_amount > 500000 then
    raise exception 'Add between ₦100 and ₦500,000 at a time.' using errcode = '22023';
  end if;
  update public.wallets set balance_naira = balance_naira + p_amount
   where user_id = auth.uid() and balance_naira + p_amount <= 2000000
  returning balance_naira into bal;
  if bal is null then
    raise exception 'Test wallets can hold up to ₦2,000,000.' using errcode = '22023';
  end if;
  insert into public.wallet_transactions(user_id, tx_type, amount_naira, status, is_test, note, provider_ref)
  values (auth.uid(), 'topup', p_amount, 'completed', true, 'Test money', 'TEST-' || substr(gen_random_uuid()::text, 1, 8));
  return bal;
end $$;

create or replace function public.request_cashout(p_amount integer)
returns uuid language plpgsql security definer set search_path = 'public' as $$
declare
  w public.wallets;
  tx uuid;
begin
  select * into w from public.wallets where user_id = auth.uid() for update;
  if w.user_id is null then raise exception 'Wallet not found.' using errcode = 'P0002'; end if;
  if coalesce(w.bank_name, '') = '' or w.account_number is null or coalesce(w.account_name, '') = '' then
    raise exception 'Add your bank details first.' using errcode = '22023';
  end if;
  if p_amount is null or p_amount < 500 then
    raise exception 'The smallest cash-out is ₦500.' using errcode = '22023';
  end if;
  if p_amount > w.balance_naira then
    raise exception 'You can cash out up to ₦%.', w.balance_naira using errcode = '22023';
  end if;
  update public.wallets set balance_naira = balance_naira - p_amount where user_id = auth.uid();
  insert into public.wallet_transactions(user_id, tx_type, amount_naira, status, is_test, note)
  values (auth.uid(), 'cashout', p_amount, 'pending', public.payments_mode() = 'test',
          'To ' || w.bank_name || ' ····' || right(w.account_number, 4))
  returning id into tx;
  return tx;
end $$;

create or replace function public.decide_cashout(p_tx uuid, p_paid boolean, p_note text default null)
returns void language plpgsql security definer set search_path = 'public' as $$
declare t public.wallet_transactions;
begin
  if not private.is_admin() then
    raise exception 'Only admins can decide cash-outs.' using errcode = '42501';
  end if;
  select * into t from public.wallet_transactions where id = p_tx and tx_type = 'cashout' for update;
  if t.id is null or t.status <> 'pending' then
    raise exception 'This cash-out is already decided.' using errcode = 'P0002';
  end if;
  if p_paid then
    update public.wallet_transactions
       set status = 'completed', decided_by = auth.uid(), decided_at = now(),
           provider_ref = coalesce(nullif(trim(p_note), ''), case when t.is_test then 'TEST-PAID' end)
     where id = p_tx;
  else
    if coalesce(trim(p_note), '') = '' then
      raise exception 'Add a reason the user will see.' using errcode = '22023';
    end if;
    update public.wallet_transactions
       set status = 'failed', failure_reason = p_note, decided_by = auth.uid(), decided_at = now()
     where id = p_tx;
    update public.wallets set balance_naira = balance_naira + t.amount_naira where user_id = t.user_id;
  end if;
  insert into public.audit_logs(actor_id, action, target_type, target_id, details)
  values (auth.uid(), case when p_paid then 'Marked cash-out paid' else 'Failed cash-out (money returned)' end,
          'wallet', t.user_id::text, jsonb_build_object('amount_naira', t.amount_naira, 'note', p_note, 'test', t.is_test));
end $$;

revoke all on function public.add_test_money(integer), public.request_cashout(integer),
  public.decide_cashout(uuid, boolean, text) from public, anon;
grant execute on function public.add_test_money(integer), public.request_cashout(integer),
  public.decide_cashout(uuid, boolean, text) to authenticated;
revoke all on function private.escrow_lock(public.pickup_requests, integer), private.escrow_release(public.pickup_requests),
  private.escrow_refund(public.pickup_requests), private.escrow_adjust_paid(public.pickup_requests, integer),
  private.escrow_on_pickup() from public, anon, authenticated;

-- ---------------------------------------------------------------- saved scans
alter table public.waste_scans
  add column if not exists ai_confidence text,
  add column if not exists ai_label text,
  add column if not exists ai_model text,
  add column if not exists confirmed_bucket_id text references public.market_rates(bucket_id),
  add column if not exists confirmed_kg numeric,
  add column if not exists confirmed_at timestamptz;

-- The household confirms or corrects what Scan said (teaches us where Scan is wrong).
create or replace function public.confirm_scan(p_scan_id uuid, p_material text, p_kg numeric)
returns void language plpgsql security definer set search_path = 'public' as $$
begin
  update public.waste_scans
     set confirmed_bucket_id = p_material,
         confirmed_kg = greatest(0, least(coalesce(p_kg, 0), 5000)),
         confirmed_at = now()
   where id = p_scan_id and user_id = auth.uid();
end $$;
revoke all on function public.confirm_scan(uuid, text, numeric) from public, anon;
grant execute on function public.confirm_scan(uuid, text, numeric) to authenticated;

-- Private bucket for scan photos: each person sees their own, admins see all.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('scan-photos', 'scan-photos', false, 6000000, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "scan photos upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'scan-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "scan photos read own or admin" on storage.objects for select to authenticated
  using (bucket_id = 'scan-photos' and ((storage.foldername(name))[1] = auth.uid()::text or private.is_admin()));
create policy "scan photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'scan-photos' and (storage.foldername(name))[1] = auth.uid()::text);
