create table if not exists public.game_moderation_rules (
 id text primary key,title text not null,enabled boolean not null default false,
 threshold integer not null check(threshold between 2 and 1000),
 window_seconds integer not null check(window_seconds between 1 and 86400),
 action text not null check(action in ('flag','limit')),
 duration_minutes integer not null default 15 check(duration_minutes between 1 and 10080),
 updated_by uuid references auth.users(id),updated_at timestamptz not null default now());
create table if not exists public.game_user_reports (
 id bigint generated always as identity primary key,reporter_id uuid not null references auth.users(id),
 target_id uuid not null references auth.users(id),reason text not null check(char_length(reason) between 3 and 500),
 created_at timestamptz not null default now());
create index if not exists game_user_reports_target_time on public.game_user_reports(target_id,created_at desc);
create table if not exists public.game_moderation_events (
 id bigint generated always as identity primary key,user_id uuid not null references auth.users(id),
 event_type text not null,created_at timestamptz not null default now());
create index if not exists game_moderation_events_user_time on public.game_moderation_events(user_id,event_type,created_at desc);
create table if not exists public.game_moderation_cases (
 id bigint generated always as identity primary key,user_id uuid not null references auth.users(id),
 rule_id text not null references public.game_moderation_rules(id),reason text not null,
 evidence jsonb not null default '{}'::jsonb,status text not null default 'open' check(status in ('open','confirmed','dismissed')),
 priority integer not null default 50,created_at timestamptz not null default now(),
 reviewed_by uuid references auth.users(id),reviewed_at timestamptz);
create index if not exists game_moderation_cases_queue on public.game_moderation_cases(status,priority desc,created_at);
create unique index if not exists game_moderation_one_open_case on public.game_moderation_cases(user_id,rule_id) where status='open';
alter table public.game_moderation_rules enable row level security;
alter table public.game_user_reports enable row level security;
alter table public.game_moderation_events enable row level security;
alter table public.game_moderation_cases enable row level security;
revoke all on public.game_moderation_rules,public.game_user_reports,public.game_moderation_events,public.game_moderation_cases from anon,authenticated;
insert into public.game_moderation_rules(id,title,enabled,threshold,window_seconds,action,duration_minutes)
values ('reports_3_in_5m','۳ گزارش از کاربران متفاوت در ۵ دقیقه',true,3,300,'limit',15),
('rapid_game_actions','رفتار کلیک/اقدام غیرعادی در بازی',true,30,5,'flag',5)
on conflict(id) do nothing;
create or replace function public.game_submit_report(p_target uuid,p_reason text)
returns bigint language plpgsql security definer set search_path=public,pg_temp as $$
declare rid bigint; cnt integer; rule public.game_moderation_rules%rowtype; limited boolean:=false;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if p_target is null or p_target=auth.uid() or char_length(trim(coalesce(p_reason,''))) not between 3 and 500 then raise exception 'invalid_report'; end if;
 perform pg_advisory_xact_lock(hashtext(p_target::text));
 if not exists(select 1 from public.game_profiles where id=p_target and status='active') then raise exception 'target_unavailable'; end if;
 if exists(select 1 from public.game_user_reports where reporter_id=auth.uid() and target_id=p_target and created_at>now()-interval '5 minutes') then raise exception 'already_reported_recently'; end if;
 insert into public.game_user_reports(reporter_id,target_id,reason) values(auth.uid(),p_target,left(trim(p_reason),500)) returning id into rid;
 select * into rule from public.game_moderation_rules where id='reports_3_in_5m' and enabled;
 if found then
  select count(distinct reporter_id) into cnt from public.game_user_reports where target_id=p_target and created_at>now()-make_interval(secs=>rule.window_seconds);
  if cnt>=rule.threshold and not exists(select 1 from public.game_moderation_cases where user_id=p_target and rule_id=rule.id and status='open') then
   if rule.action='limit' then update public.game_profiles set status='suspended',suspended_until=now()+make_interval(mins=>rule.duration_minutes),updated_at=now() where id=p_target and role='player' and status='active'; limited:=found; end if;
   insert into public.game_moderation_cases(user_id,rule_id,reason,evidence,priority) values(p_target,rule.id,'گزارش‌های متعدد از کاربران متفاوت',jsonb_build_object('distinct_reports',cnt,'window_seconds',rule.window_seconds,'auto_limited',limited),100) on conflict do nothing;
  end if;
 end if; return rid;
end $$;
create or replace function public.game_track_action(p_action text)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare rule public.game_moderation_rules%rowtype; cnt integer;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if p_action not in ('game_tap','game_submit','room_join') then raise exception 'invalid_action'; end if;
 insert into public.game_moderation_events(user_id,event_type) values(auth.uid(),p_action);
 select * into rule from public.game_moderation_rules where id='rapid_game_actions' and enabled;
 if found then
  select count(*) into cnt from public.game_moderation_events where user_id=auth.uid() and event_type=p_action and created_at>now()-make_interval(secs=>rule.window_seconds);
  if cnt>=rule.threshold and not exists(select 1 from public.game_moderation_cases where user_id=auth.uid() and rule_id=rule.id and status='open' and created_at>now()-interval '1 hour') then
   insert into public.game_moderation_cases(user_id,rule_id,reason,evidence,priority) values(auth.uid(),rule.id,'نرخ اقدامات بازی بالاتر از آستانه',jsonb_build_object('action',p_action,'count',cnt,'window_seconds',rule.window_seconds),80) on conflict do nothing;
   if rule.action='limit' then update public.game_profiles set status='suspended',suspended_until=now()+make_interval(mins=>rule.duration_minutes),updated_at=now() where id=auth.uid() and role='player'; end if;
  end if;
 end if; return true;
end $$;
create or replace function public.game_admin_moderation_snapshot()
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 return jsonb_build_object(
 'rules',(select coalesce(jsonb_agg(to_jsonb(r) order by r.id),'[]'::jsonb) from public.game_moderation_rules r),
 'cases',(select coalesce(jsonb_agg(to_jsonb(x) order by x.priority desc,x.created_at asc),'[]'::jsonb) from (select c.*,p.username from public.game_moderation_cases c left join public.game_profiles p on p.id=c.user_id where c.status='open' order by c.priority desc,c.created_at asc limit 100) x),
 'stats',jsonb_build_object('open_cases',(select count(*) from public.game_moderation_cases where status='open'),'reports_24h',(select count(*) from public.game_user_reports where created_at>now()-interval '24 hours'),'limited_24h',(select count(*) from public.game_moderation_cases where rule_id='reports_3_in_5m' and created_at>now()-interval '24 hours')));
end $$;
create or replace function public.game_admin_update_moderation_rule(p_id text,p_enabled boolean,p_threshold integer,p_window_seconds integer,p_action text,p_duration_minutes integer)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not exists(select 1 from public.game_profiles where id=auth.uid() and role='owner' and status='active') then raise exception 'owner_required'; end if;
 if p_threshold not between 2 and 1000 or p_window_seconds not between 1 and 86400 or p_action not in ('flag','limit') or p_duration_minutes not between 1 and 10080 then raise exception 'invalid_rule'; end if;
 update public.game_moderation_rules set enabled=p_enabled,threshold=p_threshold,window_seconds=p_window_seconds,action=p_action,duration_minutes=p_duration_minutes,updated_by=auth.uid(),updated_at=now() where id=p_id;
 if not found then raise exception 'rule_not_found'; end if; return true;
end $$;
create or replace function public.game_admin_review_moderation_case(p_case bigint,p_decision text)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare c public.game_moderation_cases%rowtype;
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 if p_decision not in ('confirmed','dismissed') then raise exception 'invalid_decision'; end if;
 select * into c from public.game_moderation_cases where id=p_case and status='open' for update;
 if not found then raise exception 'case_not_open'; end if;
 update public.game_moderation_cases set status=p_decision,reviewed_by=auth.uid(),reviewed_at=now() where id=p_case;
 if p_decision='dismissed' and c.rule_id='reports_3_in_5m' and coalesce((c.evidence->>'auto_limited')::boolean,false) then
  update public.game_profiles set status='active',suspended_until=null,updated_at=now() where id=c.user_id and role='player' and suspended_until>now();
 end if; return true;
end $$;
create or replace function public.game_private_players()
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare outv jsonb;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'username',p.username,'role',p.role) order by p.username),'[]'::jsonb)
 into outv from public.game_profiles p where p.status='active' and p.id<>auth.uid() and p.role in ('player','owner','manager');
 return outv;
end $$;
revoke all on function public.game_submit_report(uuid,text),public.game_track_action(text),public.game_admin_moderation_snapshot(),public.game_admin_update_moderation_rule(text,boolean,integer,integer,text,integer),public.game_admin_review_moderation_case(bigint,text) from public;
grant execute on function public.game_submit_report(uuid,text),public.game_track_action(text) to authenticated;
grant execute on function public.game_admin_moderation_snapshot(),public.game_admin_update_moderation_rule(text,boolean,integer,integer,text,integer) to authenticated;
grant execute on function public.game_admin_review_moderation_case(bigint,text) to authenticated;