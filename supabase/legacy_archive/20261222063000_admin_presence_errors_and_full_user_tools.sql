create table if not exists public.game_presence(user_id uuid primary key references auth.users(id) on delete cascade,last_seen_at timestamptz not null default now());
create index if not exists game_presence_seen on public.game_presence(last_seen_at desc);
create table if not exists public.game_client_errors(id bigint generated always as identity primary key,user_id uuid references auth.users(id),route text not null default '',message text not null,stack text not null default '',created_at timestamptz not null default now());
create index if not exists game_client_errors_time on public.game_client_errors(created_at desc);
alter table public.game_presence enable row level security;
alter table public.game_client_errors enable row level security;
revoke all on public.game_presence,public.game_client_errors from anon,authenticated;
create or replace function public.game_presence_ping() returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not public.game_is_active() then return false; end if;
 insert into public.game_presence(user_id,last_seen_at) values(auth.uid(),now()) on conflict(user_id) do update set last_seen_at=excluded.last_seen_at;
 return true;
end $$;
create or replace function public.game_report_client_error(p_route text,p_message text,p_stack text default '') returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null then return false; end if;
 insert into public.game_client_errors(user_id,route,message,stack) values(auth.uid(),left(coalesce(p_route,''),120),left(coalesce(p_message,''),1000),left(coalesce(p_stack,''),4000));
 return true;
end $$;
create or replace function public.game_admin_live_metrics() returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 return jsonb_build_object('online_users',(select count(*) from public.game_presence where last_seen_at>now()-interval '2 minutes'),'client_errors_24h',(select count(*) from public.game_client_errors where created_at>now()-interval '24 hours'),'recent_errors',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from (select e.id,e.route,e.message,e.stack,e.created_at,p.username from public.game_client_errors e left join public.game_profiles p on p.id=e.user_id order by e.created_at desc limit 50) x));
end $$;
create or replace function public.game_admin_search_users(p_query text default '',p_limit integer default 50,p_offset integer default 0) returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare v jsonb;
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 if p_limit<1 or p_limit>100 or p_offset<0 then raise exception 'invalid_page'; end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into v from (select id,username,display_name,role,status,coins,created_at,suspended_until,bio,avatar_url from public.game_profiles where coalesce(p_query,'')='' or username ilike '%'||p_query||'%' or display_name ilike '%'||p_query||'%' or id::text ilike '%'||p_query||'%' order by created_at desc limit p_limit offset p_offset) x;
 return v;
end $$;
create or replace function public.game_admin_user_detail(p_user uuid) returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 if not exists(select 1 from public.game_profiles where id=p_user) then raise exception 'user_not_found'; end if;
 return jsonb_build_object('profile',(select to_jsonb(p) from public.game_profiles p where p.id=p_user),'ledger',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from (select id,delta,reason,reference_id,created_at from public.game_coin_ledger where user_id=p_user order by created_at desc limit 100) x),'requests',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from (select id,amount,price_toman,note,status,receipt_path,created_at,reviewed_at from public.game_coin_requests where user_id=p_user order by created_at desc limit 50) x));
end $$;
create or replace function public.game_admin_remove_group_member(p_group uuid,p_user uuid) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 delete from public.game_group_members where group_id=p_group and user_id=p_user;
 if not found then raise exception 'group_member_not_found'; end if;
 return true;
end $$;
revoke all on function public.game_presence_ping(),public.game_report_client_error(text,text,text),public.game_admin_live_metrics(),public.game_admin_search_users(text,integer,integer),public.game_admin_user_detail(uuid),public.game_admin_remove_group_member(uuid,uuid) from public;
grant execute on function public.game_presence_ping(),public.game_report_client_error(text,text,text),public.game_admin_live_metrics(),public.game_admin_search_users(text,integer,integer),public.game_admin_user_detail(uuid),public.game_admin_remove_group_member(uuid,uuid) to authenticated;