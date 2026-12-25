create or replace function public.game_is_active()
returns boolean language plpgsql volatile security definer
set search_path=public,pg_temp as $$
begin
 if auth.uid() is null then return false; end if;
 update public.game_profiles set status='active',suspended_until=null,updated_at=now()
 where id=auth.uid() and status='suspended'
 and suspended_until is not null and suspended_until<=now();
 return exists(select 1 from public.game_profiles where id=auth.uid() and status='active');
end $$;