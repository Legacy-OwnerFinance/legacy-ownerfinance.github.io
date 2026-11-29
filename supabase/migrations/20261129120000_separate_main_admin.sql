-- Separate the main admin from Fernando's agent login.
--
-- DO NOT RUN THIS AGAINST PRODUCTION FROM THE APP OR FROM CI.
-- The owner (or their assistant) applies it by hand after review.
-- It is idempotent: running it again does not create a second owner,
-- does not duplicate the agent profile, and does not move rows that
-- already point at the agent account.
--
-- What it does
-- 1. The existing admin row (id cmvrdnmld00009d7q1jfpbfke, today
--    admin@legacy.app, role ADMIN, is_owner false). legacy.app is another
--    company's domain, so this script renames that same row to
--    admin@legacyownerfinance.net. The id and password_hash stay. It then
--    sets role = ADMIN and is_owner = true, and clears is_owner on every
--    other row. If a different row already uses the new email, the script
--    raises EMAIL_TAKEN and changes nothing. auth.users is renamed the
--    same way when a matching row exists. Signing in with admin@legacy.app
--    is an alias in the app, not a second account.
-- 2. fer.okc94@gmail.com
--    - role becomes AGENT, is_owner becomes false.
--    - Password, id, and existing rows on that id are kept.
--    - The licensed agent profile (Fernando Rivas Montelongo, OREC 208083,
--      D2D-385TSN, KLC Real Estate, LLC, profile id
--      cmvrdnn1400059d7qvhmjlsxm) currently lives on
--      admin@therivaslegacygroup.com. This script moves that same profile
--      id onto fer.okc94@gmail.com and repoints his clients' agent user id,
--      his offers, favorites, agent messages, and agent_user_id links.
--      Messages that are only between those two logins are left in place
--      so they do not become a message to himself.
--    - The old admin@therivaslegacygroup.com login stays (role AGENT) but
--      no longer holds the license profile.
-- 3. The Rivas Legacy Group (company co41edfdb69d347b47334774) is NOT given
--    a new member. Agents already see the full home catalog, including that
--    company's homes. Company membership is the seller/investor power and
--    stays with the existing investor member.
-- 4. No other account is updated, including fer.okc94+legacytest-* accounts.
--    No email is sent. Stripe amounts are not touched.
--
-- After this SQL, deploy supabase/functions/api/index.ts (v59) so the
-- server stops treating fer.okc94@gmail.com and the old alias emails as
-- admin. If the owner's assistant still runs apply_v55.py and
-- apply_v58_selfdelete.py before an api deploy, run those first, then
-- deploy this v59 source (it already includes the live v58 behavior).

do $$
declare
  old_email constant text := 'admin@legacy.app';
  main_email constant text := 'admin@legacyownerfinance.net';
  admin_id constant text := 'cmvrdnmld00009d7q1jfpbfke';
  agent_email constant text := 'fer.okc94@gmail.com';
  source_email constant text := 'admin@therivaslegacygroup.com';
  profile_id constant text := 'cmvrdnn1400059d7qvhmjlsxm';
  fer_id text;
  src_id text;
  main_id text;
  current_email text;
  other_id text;
  auth_old uuid;
  auth_new uuid;
  ap jsonb;
  moved boolean := false;
  kv jsonb;
  next_kv jsonb;
  users jsonb;
  profiles jsonb;
  offers jsonb;
  favorites jsonb;
  messages jsonb;
begin
  select lower(email) into current_email from public.app_users where id = admin_id;
  if current_email is null then
    raise exception 'ADMIN_ROW_MISSING: app_users id % was not found. No rows were changed.', admin_id;
  elsif current_email <> main_email and current_email <> old_email then
    raise exception 'ADMIN_EMAIL_UNEXPECTED: app_users id % has email %, expected % or %. No rows were changed.', admin_id, current_email, old_email, main_email;
  end if;

  select id into other_id from public.app_users where lower(email) = main_email and id <> admin_id;
  if other_id is not null then
    raise exception 'EMAIL_TAKEN: % is already used by app_users id %. No rows were changed.', main_email, other_id;
  end if;

  begin
    select id into auth_old from auth.users where lower(email) = old_email limit 1;
    select id into auth_new from auth.users where lower(email) = main_email limit 1;
    if auth_old is not null and auth_new is not null and auth_old <> auth_new then
      raise exception 'AUTH_EMAIL_TAKEN: % is already used by a different auth.users row than %. No rows were changed.', main_email, old_email;
    end if;
    if auth_old is not null and auth_new is null then
      update auth.users set email = main_email where id = auth_old;
      begin
        update auth.identities
          set identity_data = jsonb_set(coalesce(identity_data, '{}'::jsonb), '{email}', to_jsonb(main_email::text))
          where user_id = auth_old
            and lower(coalesce(identity_data->>'email', '')) = old_email;
      exception
        when undefined_table then
          null;
      end;
    end if;
  exception
    when undefined_table then
      null;
  end;

  if current_email = old_email then
    update public.app_users
      set email = main_email,
          updated_at = now()
      where id = admin_id
        and lower(email) = old_email;
  end if;
  main_id := admin_id;

  select id into fer_id from public.app_users where lower(email) = agent_email;
  select id into src_id from public.app_users where lower(email) = source_email;

  if fer_id is not null then
    update public.app_users
      set role = 'AGENT',
          is_owner = false,
          updated_at = now()
      where id = fer_id
        and (role is distinct from 'AGENT' or is_owner);

    select agent_profile into ap from public.app_users where id = fer_id;
    if ap is null or coalesce(ap->>'id', '') = '' then
      select agent_profile into ap
        from public.app_users
        where id = src_id
          and (agent_profile->>'id' = profile_id or agent_profile->>'inviteCode' = 'D2D-385TSN');
      if ap is not null then
        ap := ap || jsonb_build_object('userId', fer_id);
        update public.app_users
          set agent_profile = ap,
              name = case when name is null or btrim(name) = '' or name = 'Legacy Admin'
                          then 'Fernando Rivas Montelongo' else name end,
              brokerage = coalesce(nullif(btrim(brokerage), ''), ap->>'brokerage', 'KLC Real Estate, LLC'),
              updated_at = now()
          where id = fer_id
            and (agent_profile is null or coalesce(agent_profile->>'id', '') = '');
        moved := true;
      end if;
    elsif ap->>'userId' is distinct from fer_id and ap->>'id' = profile_id then
      update public.app_users
        set agent_profile = agent_profile || jsonb_build_object('userId', fer_id),
            updated_at = now()
        where id = fer_id
          and agent_profile->>'id' = profile_id;
    end if;

    if exists (
      select 1 from public.app_users
      where id = fer_id and agent_profile->>'id' = profile_id
    ) and src_id is not null then
      update public.app_users
        set agent_profile = null,
            updated_at = now()
        where id = src_id
          and agent_profile->>'id' = profile_id;
      moved := true;
    end if;
  else
    raise notice 'AGENT_ACCOUNT_MISSING: % is not in public.app_users. Nothing was downgraded.', agent_email;
  end if;

  if fer_id is not null and src_id is not null and exists (
    select 1 from public.app_users where id = fer_id and agent_profile->>'id' = profile_id
  ) then
    update public.offers set user_id = fer_id, updated_at = now() where user_id = src_id;
    update public.favorites set user_id = fer_id where user_id = src_id;
    update public.offer_closings set agent_user_id = fer_id where agent_user_id = src_id;
    update public.offer_doc_deadlines set agent_user_id = fer_id where agent_user_id = src_id;
    update public.showing_tours set agent_user_id = fer_id where agent_user_id = src_id;
    update public.showing_visits set agent_user_id = fer_id where agent_user_id = src_id;
    update public.showing_feedback set agent_user_id = fer_id where agent_user_id = src_id;
    update public.agent_removals set agent_user_id = fer_id where agent_user_id = src_id;
    update public.messages set agent_id = fer_id where agent_id = src_id;
    update public.messages
      set sender_id = fer_id
      where sender_id = src_id and receiver_id is distinct from fer_id;
    update public.messages
      set receiver_id = fer_id
      where receiver_id = src_id and sender_id is distinct from fer_id;
    update public.offer_clients set added_by = fer_id where added_by = src_id;
    update public.offer_client_invites set invited_by = fer_id where invited_by = src_id;

    select value into kv from public.app_kv_store where key = 'legacy_of_state_v1';
    if kv is not null then
      select coalesce(jsonb_agg(
        case
          when a->>'id' = profile_id then a || jsonb_build_object('userId', fer_id)
          else a
        end
        order by ord
      ), '[]'::jsonb)
        into profiles
        from jsonb_array_elements(coalesce(kv->'agentProfiles', '[]'::jsonb)) with ordinality as t(a, ord);

      select coalesce(jsonb_agg(
        case
          when u->>'id' = fer_id then u || jsonb_build_object(
            'role', 'AGENT',
            'isOwner', false,
            'name', case when u->>'name' is null or u->>'name' = '' or u->>'name' = 'Legacy Admin'
                         then 'Fernando Rivas Montelongo' else u->>'name' end,
            'brokerage', coalesce(nullif(u->>'brokerage', ''), 'KLC Real Estate, LLC'),
            'agentProfile', (select f.agent_profile from public.app_users f where f.id = fer_id)
          )
          when u->>'id' = src_id and coalesce(u->'agentProfile'->>'id', '') = profile_id
            then (u - 'agentProfile') || jsonb_build_object('agentProfile', null)
          else u
        end
        order by ord
      ), '[]'::jsonb)
        into users
        from jsonb_array_elements(coalesce(kv->'users', '[]'::jsonb)) with ordinality as t(u, ord);

      select coalesce(jsonb_agg(
        case when o->>'userId' = src_id then o || jsonb_build_object('userId', fer_id) else o end
        order by ord
      ), '[]'::jsonb)
        into offers
        from jsonb_array_elements(coalesce(kv->'offers', '[]'::jsonb)) with ordinality as t(o, ord);

      select coalesce(jsonb_agg(
        case when fav->>'userId' = src_id then fav || jsonb_build_object('userId', fer_id) else fav end
        order by ord
      ), '[]'::jsonb)
        into favorites
        from jsonb_array_elements(coalesce(kv->'favorites', '[]'::jsonb)) with ordinality as t(fav, ord);

      select coalesce(jsonb_agg(
        case
          when m->>'fromUserId' = src_id and m->>'toUserId' is distinct from fer_id
            then m || jsonb_build_object('fromUserId', fer_id)
          when m->>'toUserId' = src_id and m->>'fromUserId' is distinct from fer_id
            then m || jsonb_build_object('toUserId', fer_id)
          else m
        end
        order by ord
      ), '[]'::jsonb)
        into messages
        from jsonb_array_elements(coalesce(kv->'messages', '[]'::jsonb)) with ordinality as t(m, ord);

      next_kv := jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(
              jsonb_set(kv, '{agentProfiles}', profiles),
            '{users}', users),
          '{offers}', offers),
        '{favorites}', favorites),
      '{messages}', messages);
      if next_kv is distinct from kv then
        update public.app_kv_store
          set value = next_kv,
              updated_at = now()
          where key = 'legacy_of_state_v1';
      end if;
    end if;
  end if;

  if main_id is not null then
    update public.app_users
      set is_owner = false,
          updated_at = now()
      where is_owner
        and id <> main_id;
    update public.app_users
      set role = 'ADMIN',
          is_owner = true,
          email_verified = true,
          updated_at = now()
      where id = main_id
        and (role is distinct from 'ADMIN' or is_owner is not true or email_verified is not true);
    raise notice 'MAIN_ADMIN_READY: % (id %) is ADMIN and the only is_owner row. Password was not changed.', main_email, admin_id;
  end if;

  select value into kv from public.app_kv_store where key = 'legacy_of_state_v1';
  if kv is not null and exists (
    select 1 from jsonb_array_elements(coalesce(kv->'users', '[]'::jsonb)) u
    where u->>'id' = admin_id and lower(coalesce(u->>'email', '')) = old_email
  ) then
    select coalesce(jsonb_agg(
      case
        when u->>'id' = admin_id and lower(coalesce(u->>'email', '')) = old_email
          then u || jsonb_build_object('email', main_email)
        else u
      end
      order by ord
    ), '[]'::jsonb)
      into users
      from jsonb_array_elements(coalesce(kv->'users', '[]'::jsonb)) with ordinality as t(u, ord);
    next_kv := jsonb_set(kv, '{users}', users);
    if next_kv is distinct from kv then
      update public.app_kv_store
        set value = next_kv,
            updated_at = now()
        where key = 'legacy_of_state_v1';
    end if;
  end if;

  if moved then
    raise notice 'AGENT_PROFILE_ON_FER: profile % is on %.', profile_id, agent_email;
  elsif fer_id is not null and exists (
    select 1 from public.app_users where id = fer_id and agent_profile->>'id' = profile_id
  ) then
    raise notice 'AGENT_PROFILE_ALREADY_ON_FER: profile % already belongs to %.', profile_id, agent_email;
  end if;
end $$;
