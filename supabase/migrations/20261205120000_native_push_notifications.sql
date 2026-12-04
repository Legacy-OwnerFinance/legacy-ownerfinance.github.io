-- v61: native push (iPhone / Android) + fewer, more important notifications. Additive except the weekly report
-- (digest_due / build_status_digests are replaced; the rollback file restores the daily versions exactly).
-- RLS is ON with NO policies on every new table: only the api Edge Function (service role) reads or writes them.
-- NOT applied to production until Fernando says "publícalo".

-- 1) Device tokens from the store apps (APNs device token on iOS, FCM registration token on Android).
create table if not exists public.native_push_tokens (
  id text primary key,
  user_id text not null references public.app_users(id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  token text not null,
  apns_env text not null default 'production' check (apns_env in ('production', 'sandbox')),
  lang text not null default 'es' check (lang in ('es', 'en')),
  app_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_ok_at timestamptz,
  fail_count integer not null default 0
);
create unique index if not exists native_push_tokens_token_uidx on public.native_push_tokens (token);
create index if not exists native_push_tokens_user_idx on public.native_push_tokens (user_id);
alter table public.native_push_tokens enable row level security;
revoke all on public.native_push_tokens from anon, authenticated;

-- 2) Per-user notification settings (which push categories are on). Missing row = defaults (everything on).
create table if not exists public.notification_prefs (
  user_id text primary key references public.app_users(id) on delete cascade,
  prefs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.notification_prefs enable row level security;
revoke all on public.notification_prefs from anon, authenticated;

-- 3) Instant pushes that land in quiet hours (9 PM-7 AM Chicago) wait here and go out at 7 AM.
--    One row per (user, tag): a newer notice about the same thing replaces the older one.
create table if not exists public.push_outbox (
  id text primary key,
  user_id text not null references public.app_users(id) on delete cascade,
  tag text not null,
  category text not null,
  payload jsonb not null,
  deliver_after timestamptz not null,
  status text not null default 'queued' check (status in ('queued', 'sending', 'sent', 'failed', 'dropped')),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists push_outbox_due_idx on public.push_outbox (deliver_after) where status = 'queued';
alter table public.push_outbox enable row level security;
revoke all on public.push_outbox from anon, authenticated;

-- 4) One daily property push per person (~9 AM Chicago): new / pending / sold / back on market / price drops.
create table if not exists public.push_daily_summaries (
  id text primary key,
  user_id text not null references public.app_users(id) on delete cascade,
  summary_date date not null,
  scope text not null default 'all' check (scope in ('all', 'mine', 'favorites', 'mixed')),
  counts jsonb not null default '{}'::jsonb,
  items jsonb not null default '[]'::jsonb,
  item_count integer not null default 0,
  push_status text not null default 'queued' check (push_status in ('queued', 'sent', 'failed', 'none')),
  attempts integer not null default 0,
  claimed_at timestamptz,
  sent_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique (user_id, summary_date)
);
alter table public.push_daily_summaries enable row level security;
revoke all on public.push_daily_summaries from anon, authenticated;

-- 5) Price history so the daily push can say "bajó de precio". Written only by the trigger below.
create table if not exists public.listing_price_history (
  id bigserial primary key,
  listing_id text not null,
  old_price numeric, new_price numeric,
  old_down numeric, new_down numeric,
  old_monthly numeric, new_monthly numeric,
  changed_at timestamptz not null default now()
);
create index if not exists listing_price_history_changed_idx on public.listing_price_history (changed_at);
alter table public.listing_price_history enable row level security;
revoke all on public.listing_price_history from anon, authenticated;

create or replace function app_private.record_listing_price_change()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'app_private'
as $function$
begin
  if tg_op <> 'UPDATE' then return new; end if;
  if old.asking_price is not distinct from new.asking_price
     and old.down_payment is not distinct from new.down_payment
     and old.monthly_payment is not distinct from new.monthly_payment then
    return new;
  end if;
  begin
    insert into public.listing_price_history (listing_id, old_price, new_price, old_down, new_down, old_monthly, new_monthly)
    values (new.id, old.asking_price, new.asking_price, old.down_payment, new.down_payment, old.monthly_payment, new.monthly_payment);
  exception when others then
    -- never block a listing update because of the notification history
    raise warning 'listing_price_history insert failed: %', sqlerrm;
  end;
  return new;
end $function$;
revoke all on function app_private.record_listing_price_change() from public, anon, authenticated;

drop trigger if exists trg_listings_price_history on public.listings;
create trigger trg_listings_price_history
  after update of asking_price, down_payment, monthly_payment on public.listings
  for each row execute function app_private.record_listing_price_change();

-- 6) Weekly summary report (Monday 8 AM Chicago) instead of the daily 7 AM digest: in-app + email for agents,
--    in-app for Admin. No push (the daily property push already covers phones).
create or replace function public.digest_due()
 returns boolean
 language plpgsql
 stable
 set search_path to 'public'
as $function$
declare t timestamptz := now(); h int := extract(hour from (t at time zone 'America/Chicago'))::int;
        dow int := extract(isodow from (t at time zone 'America/Chicago'))::int;
        d text := ((t at time zone 'America/Chicago')::date)::text; last text;
begin
  select value into last from public.app_private_config where key = 'digest_last_date';
  return dow = 1 and coalesce(last,'') <> d and h >= 8 and h < 21;
end $function$;

create or replace function public.build_status_digests(p_force boolean default false, p_only_test boolean default false)
 returns integer
 language plpgsql
 set search_path to 'public'
as $function$
declare t_now timestamptz := now(); v_date date := (now() at time zone 'America/Chicago')::date; v_start timestamptz; v_vs text; n integer := 0;
begin
  if not p_only_test and not p_force and not public.digest_due() then return -1; end if;
  if p_only_test then v_start := t_now - interval '7 days';
  else
    select value into v_vs from public.app_private_config where key = 'digest_window_end';
    v_start := coalesce(case when v_vs ~ '^\d{4}-' then v_vs::timestamptz end, t_now - interval '7 days');
    if v_start < t_now - interval '8 days' then v_start := t_now - interval '8 days'; end if;
    if v_start > t_now - interval '7 days' then v_start := t_now - interval '7 days'; end if;
  end if;
  with kv as (select value from public.app_kv_store where key = 'legacy_of_state_v1'),
  kv_users as (select elem->>'id' id, coalesce(elem->>'approvalStatus','APPROVED') approval from kv cross join lateral jsonb_array_elements(coalesce(value->'users','[]'::jsonb)) elem),
  agents as (
    select u.id user_id, u.email, 'AGENT'::text kind from public.app_users u left join kv_users ku on ku.id = u.id
    where (upper(u.role) = 'AGENT' or lower(u.email) = 'admin@therivaslegacygroup.com') and coalesce(ku.approval,'APPROVED') = 'APPROVED'
  ),
  admins as (
    select u.id user_id, u.email, 'ADMIN'::text kind from public.app_users u
    where (upper(u.role) = 'ADMIN' or lower(u.email) in ('fer.okc94@gmail.com','admin@legacy.app','fernando@legacy.app','admin@legacyownerfinance.net'))
      and not exists (select 1 from agents a where a.user_id = u.id)
  ),
  recips as (select * from agents union all select * from admins),
  prefs as (select p.user_id, coalesce((p.prefs->>'weekly')::boolean, true) weekly from public.notification_prefs p),
  net as (
    select h.listing_id,
           (array_agg(h.old_status order by h.id))[1] old_status,
           (array_agg(h.new_status order by h.id desc))[1] new_status,
           max(h.changed_at) changed_at
    from public.listing_status_history h
    where h.changed_at > v_start and h.changed_at <= t_now and h.old_status is not null and h.source = 'UPDATE'
      and (not p_only_test or h.listing_id like 'legacytest%')
    group by h.listing_id
  ),
  items as (
    select n.listing_id, n.old_status, n.new_status, n.changed_at,
      btrim(regexp_replace(btrim(regexp_replace(coalesce(nullif(btrim(l.approx_location->>'streetOnly'), ''), coalesce(l.address, '')), '^\s*\d+[A-Za-z\-]*\s+', '')), '^\s*\d+[A-Za-z\-]*\s+', '')) street,
      btrim(coalesce(l.city,'')) city
    from net n join public.listings l on l.id = n.listing_id
    where n.old_status is distinct from n.new_status
  ),
  per as (
    select r.user_id, r.email, r.kind,
           jsonb_agg(jsonb_build_object('listingId', i.listing_id, 'street', i.street, 'city', i.city, 'oldStatus', i.old_status, 'newStatus', i.new_status, 'changedAt', i.changed_at) order by i.changed_at) its,
           count(*) cnt
    from recips r join items i on ((i.listing_id like 'legacytest%') = (r.user_id like 'legacytest%'))
    where not p_only_test or r.user_id like 'legacytest%'
    group by r.user_id, r.email, r.kind
  ),
  ins as (
    insert into public.status_digests (id, user_id, digest_date, window_start, window_end, kind, items, item_count, email_status, push_status)
    select 'sd' || md5(per.user_id || ':' || v_date::text), per.user_id, v_date, v_start, t_now, per.kind, per.its, per.cnt::int,
           case when per.kind = 'AGENT' and per.email is not null and btrim(per.email) <> '' and coalesce(pf.weekly, true) then 'queued' else 'none' end, 'none'
    from per left join prefs pf on pf.user_id = per.user_id
    on conflict (user_id, digest_date) do nothing
    returning 1
  )
  select count(*) into n from ins;
  if not p_only_test then
    insert into public.app_private_config(key, value) values ('digest_last_date', v_date::text), ('digest_window_end', t_now::text)
    on conflict (key) do update set value = excluded.value;
  end if;
  return n;
end $function$;

-- Daily homes push starts in test_only (legacytest accounts + Admin only). Change the value to 'on' when Fernando says so.
insert into public.app_private_config(key, value) values ('daily_push_mode', 'test_only')
on conflict (key) do nothing;
