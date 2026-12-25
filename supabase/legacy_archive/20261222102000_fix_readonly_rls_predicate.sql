-- Keep RLS predicates read-only. Expired suspensions are reactivated
-- only in the write-capable presence RPC, never during SELECT policy checks.
create or replace function public.game_is_active()
returns boolean language sql stable security definer
set search_path=public
as $$
 select exists(select 1 from public.game_profiles
 where id=auth.uid() and status='active')
$$;

create or replace function public.game_presence_ping()
returns boolean language plpgsql security definer
set search_path=public,pg_temp
as $$
begin
 if auth.uid() is null then return false; end if;
 update public.game_profiles set status='active',suspended_until=null,updated_at=now()
 where id=auth.uid() and status='suspended'
 and suspended_until is not null and suspended_until<=now();
 if not public.game_is_active() then return false; end if;
 insert into public.game_presence(user_id,last_seen_at) values(auth.uid(),now())
 on conflict(user_id) do update set last_seen_at=excluded.last_seen_at;
 return true;
end $$;
