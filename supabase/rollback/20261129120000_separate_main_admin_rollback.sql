-- Roll back 20261129120000_separate_main_admin.sql.
-- DO NOT RUN unless the owner asks to undo the account split.
-- Idempotent. Does not delete accounts and does not email anyone.
-- It cannot restore message and offer ids that were moved if those rows
-- were edited again after the forward migration. It puts the license
-- profile back on admin@therivaslegacygroup.com and makes
-- fer.okc94@gmail.com the owner-admin again when that is still safe
-- (no other is_owner row). It also renames app_users id
-- cmvrdnmld00009d7q1jfpbfke back to admin@legacy.app when that address is free.
-- The password hash is not changed.

do $$
declare
  old_email constant text := 'admin@legacy.app';
  new_email constant text := 'admin@legacyownerfinance.net';
  admin_id constant text := 'cmvrdnmld00009d7q1jfpbfke';
  agent_email constant text := 'fer.okc94@gmail.com';
  source_email constant text := 'admin@therivaslegacygroup.com';
  profile_id constant text := 'cmvrdnn1400059d7qvhmjlsxm';
  fer_id text;
  src_id text;
  current_email text;
  auth_old uuid;
  auth_new uuid;
  ap jsonb;
begin
  select lower(email) into current_email from public.app_users where id = admin_id;
  if current_email = new_email and exists (
    select 1 from public.app_users where lower(email) = old_email and id <> admin_id
  ) then
    raise exception 'EMAIL_TAKEN: cannot restore % because another app_users row uses it. No rows were changed.', old_email;
  end if;

  begin
    select id into auth_new from auth.users where lower(email) = new_email limit 1;
    select id into auth_old from auth.users where lower(email) = old_email limit 1;
    if auth_new is not null and auth_old is not null and auth_new <> auth_old then
      raise exception 'AUTH_EMAIL_TAKEN: cannot restore % because a different auth.users row uses it. No rows were changed.', old_email;
    end if;
    if auth_new is not null and auth_old is null then
      update auth.users set email = old_email where id = auth_new;
    end if;
  exception
    when undefined_table then
      null;
  end;

  if current_email = new_email then
    update public.app_users
      set email = old_email,
          is_owner = false,
          updated_at = now()
      where id = admin_id
        and lower(email) = new_email;
  elsif current_email = old_email then
    update public.app_users
      set is_owner = false,
          updated_at = now()
      where id = admin_id
        and is_owner;
  end if;

  select id into fer_id from public.app_users where lower(email) = agent_email;
  select id into src_id from public.app_users where lower(email) = source_email;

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

  raise notice 'ROLLBACK_DONE: review app_users id % and %, %.', admin_id, agent_email, source_email;
end $$;
