create or replace function public.game_track_action(p_action text)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare rule public.game_moderation_rules%rowtype; cnt integer; limited boolean:=false;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if p_action not in ('game_tap','game_submit','room_join') then raise exception 'invalid_action'; end if;
 insert into public.game_moderation_events(user_id,event_type) values(auth.uid(),p_action);
 select * into rule from public.game_moderation_rules where id='rapid_game_actions' and enabled;
 if found then
  select count(*) into cnt from public.game_moderation_events where user_id=auth.uid() and event_type=p_action and created_at>now()-make_interval(secs=>rule.window_seconds);
  if cnt>=rule.threshold and not exists(select 1 from public.game_moderation_cases where user_id=auth.uid() and rule_id=rule.id and status='open' and created_at>now()-interval '1 hour') then
   if rule.action='limit' then update public.game_profiles set status='suspended',suspended_until=now()+make_interval(mins=>rule.duration_minutes),updated_at=now() where id=auth.uid() and role='player' and status='active'; limited:=found; end if;
   insert into public.game_moderation_cases(user_id,rule_id,reason,evidence,priority) values(auth.uid(),rule.id,'نرخ اقدامات بازی بالاتر از آستانه',jsonb_build_object('action',p_action,'count',cnt,'window_seconds',rule.window_seconds,'auto_limited',limited),80) on conflict do nothing;
  end if;
 end if; return true;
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
 if p_decision='dismissed' and coalesce((c.evidence->>'auto_limited')::boolean,false) then
  update public.game_profiles set status='active',suspended_until=null,updated_at=now() where id=c.user_id and role='player' and status='suspended' and suspended_until>now();
 end if; return true;
end $$;