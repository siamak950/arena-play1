create or replace function public.game_admin_moderation_snapshot()
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 return jsonb_build_object(
 'rules',(select coalesce(jsonb_agg(to_jsonb(r) order by r.id),'[]'::jsonb) from public.game_moderation_rules r),
 'cases',(select coalesce(jsonb_agg(to_jsonb(x) order by x.priority desc,x.created_at asc),'[]'::jsonb) from (
  select c.*,p.username,
   (select coalesce(jsonb_agg(jsonb_build_object('reporter',rp.username,'reason',ur.reason,'created_at',ur.created_at) order by ur.created_at desc),'[]'::jsonb)
    from public.game_user_reports ur left join public.game_profiles rp on rp.id=ur.reporter_id
    where ur.target_id=c.user_id and ur.created_at>=c.created_at-make_interval(secs=>coalesce((c.evidence->>'window_seconds')::integer,300))) reports
  from public.game_moderation_cases c left join public.game_profiles p on p.id=c.user_id
  where c.status='open' order by c.priority desc,c.created_at asc limit 100) x),
 'stats',jsonb_build_object('open_cases',(select count(*) from public.game_moderation_cases where status='open'),
 'reports_24h',(select count(*) from public.game_user_reports where created_at>now()-interval '24 hours'),
 'limited_24h',(select count(*) from public.game_moderation_cases where rule_id='reports_3_in_5m' and created_at>now()-interval '24 hours')));
end $$;