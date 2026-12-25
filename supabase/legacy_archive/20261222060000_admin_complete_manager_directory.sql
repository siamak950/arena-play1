create or replace function public.game_admin_managers()
returns jsonb language plpgsql stable security definer
set search_path=public,pg_temp as $$
declare v jsonb;
begin
 if auth.uid() is null or not exists(
  select 1 from public.game_profiles
  where id=auth.uid() and role='owner' and status='active'
 ) then raise exception 'owner_required'; end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb)
 into v from (
  select id,username,display_name,role,status,coins,created_at,
   suspended_until,bio,avatar_url
  from public.game_profiles
  where role in ('manager','owner')
  order by created_at desc
 ) x;
 return v;
end $$;
revoke all on function public.game_admin_managers() from public;
grant execute on function public.game_admin_managers() to authenticated;