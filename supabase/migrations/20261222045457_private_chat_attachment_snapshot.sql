create or replace function public.game_private_snapshot(p_other_username text,p_channel text default 'player')
returns jsonb language plpgsql security definer set search_path=public as $$
declare other_id uuid; myrole text; otherrole text; result jsonb;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if p_channel not in ('player','admin') then raise exception 'invalid_channel'; end if;
 select role into myrole from public.game_profiles where id=auth.uid() and status='active';
 select id,role into other_id,otherrole from public.game_profiles
 where username=lower(trim(coalesce(p_other_username,''))) and status='active';
 if myrole is null or other_id is null or other_id=auth.uid() then raise exception 'recipient_not_found'; end if;
 if p_channel='admin' and not ((myrole='owner' and otherrole in ('player','manager')) or
  (otherrole='owner' and myrole in ('player','manager'))) then raise exception 'invalid_admin_thread'; end if;
 if p_channel='player' and (myrole='owner' or otherrole='owner') then raise exception 'use_admin_channel'; end if;
 update public.game_private_messages set read_at=now()
 where channel=p_channel and recipient_id=auth.uid() and sender_id=other_id and read_at is null;
 select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'body',m.body,'created_at',m.created_at,
  'sender',sp.username,'mine',m.sender_id=auth.uid(),'read_at',m.read_at,
  'attachment_url',m.attachment_url,'attachment_type',m.attachment_type) order by m.id),'[]'::jsonb)
 into result from (select * from public.game_private_messages where channel=p_channel and
  ((sender_id=auth.uid() and recipient_id=other_id) or (sender_id=other_id and recipient_id=auth.uid()))
  order by id desc limit 100) m join public.game_profiles sp on sp.id=m.sender_id;
 return jsonb_build_object('messages',result);
end $$;
revoke all on function public.game_private_snapshot(text,text) from public,anon;
grant execute on function public.game_private_snapshot(text,text) to authenticated;