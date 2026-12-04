-- Rollback for v61 native push. Restores the daily 7 AM digest functions exactly as they were before (copied from production on Dec 4, 2026).
drop trigger if exists trg_listings_price_history on public.listings;
drop function if exists app_private.record_listing_price_change();
drop table if exists public.listing_price_history;
drop table if exists public.push_daily_summaries;
drop table if exists public.push_outbox;
drop table if exists public.notification_prefs;
drop table if exists public.native_push_tokens;
delete from public.app_private_config where key = 'daily_push_mode';
CREATE OR REPLACE FUNCTION public.digest_due()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare t timestamptz := now(); h int := extract(hour from (t at time zone 'America/Chicago'))::int; d text := ((t at time zone 'America/Chicago')::date)::text; last text;
begin
  select value into last from public.app_private_config where key = 'digest_last_date';
  return coalesce(last,'') <> d and h >= 7 and h < 21;
end $function$;
CREATE OR REPLACE FUNCTION public.build_status_digests(p_force boolean DEFAULT false, p_only_test boolean DEFAULT false)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare t_now timestamptz := now(); v_date date := (now() at time zone 'America/Chicago')::date; v_start timestamptz; v_vs text; n integer := 0;
begin
  if not p_only_test and not p_force and not public.digest_due() then return -1; end if;
  if p_only_test then v_start := t_now - interval '24 hours';
  else
    select value into v_vs from public.app_private_config where key = 'digest_window_end';
    v_start := coalesce(case when v_vs ~ '^\d{4}-' then v_vs::timestamptz end, t_now - interval '24 hours');
    if v_start < t_now - interval '48 hours' then v_start := t_now - interval '48 hours'; end if;
  end if;
  with kv as (select value from public.app_kv_store where key = 'legacy_of_state_v1'),
  kv_users as (select elem->>'id' id, coalesce(elem->>'approvalStatus','APPROVED') approval from kv cross join lateral jsonb_array_elements(coalesce(value->'users','[]'::jsonb)) elem),
  agents as (
    select u.id user_id, u.email, 'AGENT'::text kind from public.app_users u left join kv_users ku on ku.id = u.id
    where (upper(u.role) = 'AGENT' or lower(u.email) = 'admin@therivaslegacygroup.com') and coalesce(ku.approval,'APPROVED') = 'APPROVED'
  ),
  admins as (
    select u.id user_id, u.email, 'ADMIN'::text kind from public.app_users u
    where (upper(u.role) = 'ADMIN' or lower(u.email) in ('fer.okc94@gmail.com','admin@legacy.app','fernando@legacy.app'))
      and not exists (select 1 from agents a where a.user_id = u.id)
  ),
  recips as (select * from agents union all select * from admins),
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
           case when per.kind = 'AGENT' and per.email is not null and btrim(per.email) <> '' then 'queued' else 'none' end, 'queued'
    from per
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
