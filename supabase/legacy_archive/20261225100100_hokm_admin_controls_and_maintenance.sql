create table if not exists public.hokm_service_settings (
 id smallint primary key default 1 check(id=1),
 maintenance_enabled boolean not null default false,
 maintenance_message text not null default 'بازی حکم موقتاً در دست تعمیر است.',
 announcement text not null default '',
 updated_by uuid references public.game_profiles(id),
 updated_at timestamptz not null default now()
);
insert into public.hokm_service_settings(id) values(1) on conflict(id) do nothing;
alter table public.hokm_service_settings enable row level security;

create or replace function public.hokm_get_service_settings()
returns jsonb language sql stable security definer set search_path=public as $$
 select jsonb_build_object('maintenance_enabled',maintenance_enabled,'maintenance_message',maintenance_message,
 'announcement',announcement,'updated_at',updated_at) from public.hokm_service_settings where id=1;
$$;
create or replace function public.hokm_admin_update_service_settings(p_maintenance boolean,p_maintenance_message text,p_announcement text)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 insert into public.hokm_service_settings(id,maintenance_enabled,maintenance_message,announcement,updated_by,updated_at)
 values(1,coalesce(p_maintenance,false),left(trim(coalesce(p_maintenance_message,'')),500),
 left(trim(coalesce(p_announcement,'')),1000),auth.uid(),now())
 on conflict(id) do update set maintenance_enabled=excluded.maintenance_enabled,
 maintenance_message=excluded.maintenance_message,announcement=excluded.announcement,
 updated_by=excluded.updated_by,updated_at=excluded.updated_at;
 return true;
end $$;

create or replace function public.hokm_admin_list_rooms()
returns table(room_id uuid,code text,status text,owner_name text,player_count integer,entry_fee bigint,target_hands integer,pot bigint,created_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 return query select r.id,r.code,r.status,gp.username,
  (select count(*)::integer from public.hokm_players hp where hp.room_id=r.id and not hp.is_bot),
  r.entry_fee,r.target_hands,r.pot,r.created_at
 from public.hokm_rooms r join public.game_profiles gp on gp.id=r.owner_id
 where r.status in ('waiting','choosing_trump','playing') order by r.created_at desc limit 200;
end $$;

create or replace function public.hokm_active()
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.game_profiles gp where gp.id=auth.uid() and gp.status='active'
  and (gp.role in ('manager','owner') or not coalesce((select s.maintenance_enabled from public.hokm_service_settings s where s.id=1),false)));
$$;

create or replace function public.hokm_maintenance_write_guard()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare maintenance boolean;
begin
 select coalesce(maintenance_enabled,false) into maintenance from public.hokm_service_settings where id=1;
 if coalesce(maintenance,false) and not public.game_is_manager() then raise exception 'hokm_maintenance'; end if;
 if auth.uid() is not null and not public.game_is_manager()
  and not exists(select 1 from public.game_profiles where id=auth.uid() and status='active') then raise exception 'account_not_active'; end if;
 if TG_OP='DELETE' then return old; end if;
 return new;
end $$;
drop trigger if exists hokm_rooms_write_guard on public.hokm_rooms;
create trigger hokm_rooms_write_guard before insert or update or delete on public.hokm_rooms for each row execute function public.hokm_maintenance_write_guard();
drop trigger if exists hokm_players_write_guard on public.hokm_players;
create trigger hokm_players_write_guard before insert or update or delete on public.hokm_players for each row execute function public.hokm_maintenance_write_guard();
drop trigger if exists hokm_private_state_write_guard on public.hokm_private_state;
create trigger hokm_private_state_write_guard before insert or update or delete on public.hokm_private_state for each row execute function public.hokm_maintenance_write_guard();
drop trigger if exists hokm_chat_write_guard on public.hokm_chat_messages;
create trigger hokm_chat_write_guard before insert or update or delete on public.hokm_chat_messages for each row execute function public.hokm_maintenance_write_guard();

revoke all on function public.hokm_admin_update_service_settings(boolean,text,text) from public,anon;
grant execute on function public.hokm_admin_update_service_settings(boolean,text,text) to authenticated;
revoke all on function public.hokm_admin_list_rooms() from public,anon;
grant execute on function public.hokm_admin_list_rooms() to authenticated;
revoke all on function public.hokm_capture_match_history() from public,anon,authenticated;
revoke all on function public.hokm_maintenance_write_guard() from public,anon,authenticated;
revoke all on function public.hokm_get_service_settings() from public,anon;
grant execute on function public.hokm_get_service_settings() to authenticated;
