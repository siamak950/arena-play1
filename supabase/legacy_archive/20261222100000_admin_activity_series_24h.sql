create or replace function public.game_admin_activity_series()
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_role text; v_result jsonb;
begin
 select role into v_role from public.game_profiles where id=auth.uid() and status='active';
 if coalesce(v_role,'') not in ('manager','owner') then raise exception 'admin access required'; end if;
 select jsonb_agg(jsonb_build_object(
  'hour',to_char(h,'HH24:00'),
  'messages',(select count(*) from public.game_lobby_chat_messages m where m.created_at>=h and m.created_at<h+interval '1 hour')
   +(select count(*) from public.game_private_messages m where m.created_at>=h and m.created_at<h+interval '1 hour')
   +(select count(*) from public.game_group_messages m where m.created_at>=h and m.created_at<h+interval '1 hour')
   +(select count(*) from public.game_chat_messages m where m.created_at>=h and m.created_at<h+interval '1 hour'),
  'games',(select count(*) from public.game_rounds r where coalesce(r.settled_at,r.created_at)>=h and coalesce(r.settled_at,r.created_at)<h+interval '1 hour'),
  'users',(select count(*) from public.game_profiles p where p.created_at>=h and p.created_at<h+interval '1 hour')
 ) order by h) into v_result
 from generate_series(date_trunc('hour',now())-interval '23 hours',date_trunc('hour',now()),interval '1 hour') h;
 return coalesce(v_result,'[]'::jsonb);
end $$;
revoke all on function public.game_admin_activity_series() from public;
grant execute on function public.game_admin_activity_series() to authenticated;