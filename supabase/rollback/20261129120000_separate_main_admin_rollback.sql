-- Roll back 20261129120000_separate_main_admin.sql.
-- DO NOT RUN unless the owner asks to undo the account split.
-- Idempotent. Does not delete accounts and does not email anyone.
-- It cannot restore message and offer ids that were moved if those rows
-- were edited again after the forward migration. It puts the license
-- profile back on admin@therivaslegacygroup.com and makes
-- fer.okc94@gmail.com the owner-admin again when that is still safe
-- (no other is_owner row, or the only owner is admin@legacyownerfinance.net).

do $$
declare
  main_email constant text := 'admin@legacyownerfinance.net';
  agent_email constant text := 'fer.okc94@gmail.com';
  source_email constant text := 'admin@therivaslegacygroup.com';
  profile_id constant text := 'cmvrdnn1400059d7qvhmjlsxm';
  fer_id text;
  src_id text;
  main_id text;
  ap jsonb;
begin
  select id into fer_id from public.app_users where lower(email) = agent_email;
  select id into src_id from public.app_users where lower(email) = source_email;
  select id into main_id from public.app_users where lower(email) = main_email;

  if main_id is not null then
    update public.app_users
      set is_owner = false,
          updated_at = now()
      where id = main_id
        and is_owner;
  end if;

  if fer_id is not null and src_id is not null and exists (
    select 1 from public.app_users where id = fer_id and agent_profile->>'id' = profile_id
  ) and not exists (
    select 1 from public.app_users where id = src_id and coalesce(agent_profile->>'id', '') <> ''
  ) then
    select agent_profile into ap from public.app_users where id = fer_id;
    ap := ap || jsonb_build_object('userId', src_id);
    update public.app_users
      set agent_profile = ap,
          updated_at = now()
      where id = src_id
        and agent_profile is null;
    update public.app_users
      set agent_profile = null,
          name = case when name = 'Fernando Rivas Montelongo' then 'Legacy Admin' else name end,
          updated_at = now()
      where id = fer_id
        and agent_profile->>'id' = profile_id;
    -- Offers, favorites, messages and agent_user_id links are not moved back.
    -- fer.okc94 may have added new ones after the split. Restore those by hand
    -- if a full undo is required.
  end if;

  if fer_id is not null and not exists (
    select 1 from public.app_users where is_owner and id <> fer_id
  ) then
    update public.app_users
      set role = 'ADMIN',
          is_owner = true,
          updated_at = now()
      where id = fer_id
        and (role is distinct from 'ADMIN' or is_owner is not true);
  end if;

  raise notice 'ROLLBACK_DONE: review app_users for %, %, and % before deploying an older api.', agent_email, source_email, main_email;
end $$;
