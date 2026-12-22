create or replace function public.game_social_inbox()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare result jsonb;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 with private_last as (
  select distinct on (m.channel, case when m.sender_id=auth.uid() then m.recipient_id else m.sender_id end)
   m.channel, case when m.sender_id=auth.uid() then m.recipient_id else m.sender_id end peer_id,
   m.body,m.created_at,m.sender_id,
   (select count(*) from public.game_private_messages u
    where u.channel=m.channel and u.sender_id=case when m.sender_id=auth.uid() then m.recipient_id else m.sender_id end
    and u.recipient_id=auth.uid() and u.read_at is null) unread
  from public.game_private_messages m
  where m.sender_id=auth.uid() or m.recipient_id=auth.uid()
  order by m.channel,case when m.sender_id=auth.uid() then m.recipient_id else m.sender_id end,m.id desc
 ), items as (
  select jsonb_build_object('kind','private','id',p.peer_id,'username',g.username,
   'title',g.display_name,'channel',p.channel,'preview',p.body,'created_at',p.created_at,
   'mine',p.sender_id=auth.uid(),'unread',p.unread,'avatar_url',g.avatar_url) item,
   p.created_at sort_at from private_last p join public.game_profiles g on g.id=p.peer_id
  union all
  select jsonb_build_object('kind','group','id',gr.id,'title',gr.name,'preview',coalesce(last.body,''),
   'created_at',coalesce(last.created_at,gr.created_at),'unread',0,'members',
   (select count(*) from public.game_group_members mm where mm.group_id=gr.id)) item,
   coalesce(last.created_at,gr.created_at) sort_at
  from public.game_groups gr join public.game_group_members gm on gm.group_id=gr.id and gm.user_id=auth.uid()
  left join lateral (select body,created_at from public.game_group_messages
   where group_id=gr.id order by id desc limit 1) last on true
 )
 select coalesce(jsonb_agg(item order by sort_at desc),'[]'::jsonb) into result from items;
 return result;
end $$;
revoke all on function public.game_social_inbox() from public,anon;
grant execute on function public.game_social_inbox() to authenticated;