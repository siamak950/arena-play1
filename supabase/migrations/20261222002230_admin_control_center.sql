-- Arena Play admin control center. Includes the applied secure admin RPCs and refund safeguards.\nCREATE OR REPLACE FUNCTION public.game_admin_adjust_coins(p_user uuid, p_delta bigint, p_reason text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare actor_role text; target_role text; new_balance bigint;
begin
 select role into actor_role from game_profiles where id=auth.uid() and status='active';
 if actor_role is null or actor_role not in ('manager','owner') then raise exception 'admin_required'; end if;
 if p_delta is null or p_delta=0 or p_delta < -1000000 or p_delta > 1000000 then raise exception 'invalid_delta'; end if;
 select role into target_role from game_profiles where id=p_user for update;
 if not found then raise exception 'user_not_found'; end if;
 if target_role='owner' and actor_role<>'owner' then raise exception 'owner_protected'; end if;
 update game_profiles set coins=coins+p_delta,updated_at=now()
  where id=p_user and coins+p_delta>=0 returning coins into new_balance;
 if not found then raise exception 'insufficient_or_invalid_balance'; end if;
 insert into game_coin_ledger(user_id,delta,reason) values(p_user,p_delta,'admin:'||left(coalesce(p_reason,'adjustment'),120));
 return new_balance;
end $function$
;\nCREATE OR REPLACE FUNCTION public.game_admin_cancel_hokm_room(p_room uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare room_fee bigint; player record;
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 select entry_fee into room_fee from hokm_rooms where id=p_room and status='waiting' for update;
 if not found then raise exception 'hokm_room_not_waiting'; end if;
 for player in select user_id from hokm_players where room_id=p_room and not is_bot for update loop
  update game_profiles set coins=coins+room_fee,updated_at=now() where id=player.user_id;
  insert into game_coin_ledger(user_id,delta,reason,reference_id)
   values(player.user_id,room_fee,'admin_hokm_cancel_refund',p_room);
 end loop;
 update hokm_rooms set status='cancelled',finished_at=now() where id=p_room;
 return true;
end $function$
;\nCREATE OR REPLACE FUNCTION public.game_admin_cancel_room(p_room uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare room_bet bigint; player record;
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 select bet into room_bet from game_rooms where id=p_room and status='waiting' for update;
 if not found then raise exception 'room_not_waiting'; end if;
 for player in select user_id from game_room_players where room_id=p_room and ready for update loop
  update game_profiles set coins=coins+room_bet,updated_at=now() where id=player.user_id;
  insert into game_coin_ledger(user_id,delta,reason,reference_id)
   values(player.user_id,room_bet,'admin_room_cancel_refund',p_room);
 end loop;
 update game_rooms set status='cancelled',finished_at=now() where id=p_room;
 return true;
end $function$
;\nCREATE OR REPLACE FUNCTION public.game_admin_delete_chat_message(p_scope text, p_message_id bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 case p_scope
  when 'lobby' then delete from game_lobby_chat_messages where id=p_message_id;
  when 'private' then delete from game_private_messages where id=p_message_id;
  when 'group' then delete from game_group_messages where id=p_message_id;
  when 'room' then delete from game_chat_messages where id=p_message_id;
  else raise exception 'invalid_chat_scope';
 end case;
 return true;
end $function$
;\nCREATE OR REPLACE FUNCTION public.game_admin_mute_group_member(p_group uuid, p_user uuid, p_muted_until timestamp with time zone)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 update game_group_members set muted_until=p_muted_until where group_id=p_group and user_id=p_user;
 if not found then raise exception 'group_member_not_found'; end if;
 return true;
end $function$
;\nCREATE OR REPLACE FUNCTION public.game_admin_review_coin_request(p_request uuid, p_approve boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare actor_role text; req game_coin_requests%rowtype;
begin
 select role into actor_role from game_profiles where id=auth.uid() and status='active';
 if actor_role is null or actor_role not in ('manager','owner') then raise exception 'admin_required'; end if;
 select * into req from game_coin_requests where id=p_request for update;
 if not found or req.status<>'pending' then raise exception 'request_not_pending'; end if;
 if p_approve then
  update game_profiles set coins=coins+req.amount,updated_at=now() where id=req.user_id;
  insert into game_coin_ledger(user_id,delta,reason,reference_id) values(req.user_id,req.amount,'coin_request_approved',req.id);
 end if;
 update game_coin_requests set status=case when p_approve then 'approved' else 'rejected' end,
  reviewed_by=auth.uid(),reviewed_at=now() where id=req.id;
 return true;
end $function$
;\nCREATE OR REPLACE FUNCTION public.game_admin_set_announcement(p_message text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 insert into game_announcements(id,message,updated_at) values(1,left(coalesce(p_message,''),1000),now())
 on conflict(id) do update set message=excluded.message,updated_at=now();
 return true;
end $function$
;\nCREATE OR REPLACE FUNCTION public.game_admin_set_group_active(p_group uuid, p_active boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 update game_groups set is_active=p_active,updated_at=now() where id=p_group;
 if not found then raise exception 'group_not_found'; end if;
 return true;
end $function$
;\nCREATE OR REPLACE FUNCTION public.game_admin_set_multiplier(p_multiplier numeric)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare old_value numeric; actor_role text;
begin
 select role into actor_role from game_profiles where id=auth.uid() and status='active';
 if actor_role is null or actor_role not in ('manager','owner') then raise exception 'admin_required'; end if;
 if p_multiplier is null or p_multiplier not between 1 and 10 then raise exception 'invalid_multiplier'; end if;
 select multiplier into old_value from game_global_settings where id=1 for update;
 update game_global_settings set multiplier=p_multiplier,updated_at=now(),updated_by=auth.uid() where id=1;
 insert into game_multiplier_audit(old_multiplier,new_multiplier,changed_by) values(old_value,p_multiplier,auth.uid());
 return true;
end $function$
;\nCREATE OR REPLACE FUNCTION public.game_admin_snapshot()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v jsonb;
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 select jsonb_build_object(
  'stats',jsonb_build_object('users',(select count(*) from game_profiles),
   'active_users',(select count(*) from game_profiles where status='active'),
   'pending_users',(select count(*) from game_profiles where status='pending'),
   'suspended_users',(select count(*) from game_profiles where status='suspended'),
   'coins',(select coalesce(sum(coins),0) from game_profiles),
   'pending_requests',(select count(*) from game_coin_requests where status='pending'),
   'open_rooms',(select count(*) from game_rooms where status in ('waiting','playing')),
   'groups',(select count(*) from game_groups where is_active)),
  'users',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from
   (select id,username,display_name,role,status,coins,created_at,suspended_until,bio,avatar_url from game_profiles order by created_at desc limit 300) x),
  'requests',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from
   (select q.id,q.user_id,p.username,q.amount,q.price_toman,q.note,q.receipt_path,q.status,q.created_at
    from game_coin_requests q join game_profiles p on p.id=q.user_id order by q.created_at desc limit 100) x),
  'ledger',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from
   (select l.id,l.user_id,p.username,l.delta,l.reason,l.created_at from game_coin_ledger l
    left join game_profiles p on p.id=l.user_id order by l.created_at desc limit 60) x),
  'banks',(select coalesce(jsonb_agg(to_jsonb(b)),'[]'::jsonb) from game_piggybanks b),
  'bank_ledger',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from
   (select l.id,l.bank_type,l.delta,l.reason,l.created_at,p.username from game_piggybank_ledger l
    left join game_profiles p on p.id=l.player_id order by l.created_at desc limit 40) x),
  'rooms',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from
   (select r.id,r.code,r.status,r.bet,r.multiplier,r.capacity,r.created_at,p.username owner
    from game_rooms r left join game_profiles p on p.id=r.owner_id order by r.created_at desc limit 60) x),
  'hokm_rooms',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from
   (select r.id,r.code,r.status,r.entry_fee,r.pot,r.target_hands,r.created_at,p.username owner
    from hokm_rooms r left join game_profiles p on p.id=r.owner_id order by r.created_at desc limit 60) x),
  'groups',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from
   (select g.id,g.name,g.visibility,g.is_active,g.created_at,p.username owner,
    (select count(*) from game_group_members m where m.group_id=g.id) members
    from game_groups g left join game_profiles p on p.id=g.owner_id order by g.created_at desc limit 100) x),
  'group_members',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from
   (select m.group_id,m.user_id,p.username,m.member_role,m.muted_until from game_group_members m
    join game_profiles p on p.id=m.user_id) x),
  'global_settings',(select to_jsonb(s) from game_global_settings s where id=1),
  'multiplier_audit',(select coalesce(jsonb_agg(to_jsonb(x) order by x.changed_at desc),'[]'::jsonb) from
   (select a.old_multiplier,a.new_multiplier,a.changed_at,p.username from game_multiplier_audit a
    left join game_profiles p on p.id=a.changed_by order by a.changed_at desc limit 20) x),
  'shop_settings',(select to_jsonb(s) from game_coin_shop_settings s where id=true),
  'announcement',(select to_jsonb(a) from game_announcements a where id=1),
  'lobby_messages',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from
   (select m.id,m.game_key,m.body,m.created_at,p.username from game_lobby_chat_messages m
    left join game_profiles p on p.id=m.sender_id order by m.created_at desc limit 40) x),
  'private_messages',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from
   (select m.id,m.channel,m.body,m.created_at,a.username sender,b.username recipient
    from game_private_messages m left join game_profiles a on a.id=m.sender_id
    left join game_profiles b on b.id=m.recipient_id order by m.created_at desc limit 40) x),
  'group_messages',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from
   (select m.id,m.group_id,g.name group_name,m.body,m.created_at,p.username
    from game_group_messages m left join game_groups g on g.id=m.group_id
    left join game_profiles p on p.id=m.sender_id order by m.created_at desc limit 40) x),
  'room_messages',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from
   (select m.id,m.room_id,m.body,m.created_at,p.username from game_chat_messages m
    left join game_profiles p on p.id=m.sender_id order by m.created_at desc limit 40) x)
 ) into v;
 return v;
end $function$
;\nCREATE OR REPLACE FUNCTION public.game_admin_update_coin_shop(p_price_per_100 bigint, p_card_number text, p_card_holder text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 if p_price_per_100<1 or p_price_per_100>1000000000 then raise exception 'invalid_price'; end if;
 update game_coin_shop_settings set price_per_100=p_price_per_100,
  card_number=left(trim(coalesce(p_card_number,'')),40),
  card_holder=left(trim(coalesce(p_card_holder,'')),100),updated_at=now() where id=true;
 return true;
end $function$
;\nCREATE OR REPLACE FUNCTION public.game_admin_update_profile(p_user uuid, p_username text, p_display_name text, p_role text, p_status text, p_suspended_until timestamp with time zone, p_bio text, p_avatar_url text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare actor_role text; target_role text; clean text:=lower(trim(coalesce(p_username,'')));
begin
 select role into actor_role from game_profiles where id=auth.uid() and status='active';
 if auth.uid() is null or actor_role is null or actor_role not in ('manager','owner') then raise exception 'admin_required'; end if;
 select role into target_role from game_profiles where id=p_user for update;
 if not found then raise exception 'user_not_found'; end if;
 if actor_role<>'owner' and (target_role in ('manager','owner') or p_role in ('manager','owner')) then raise exception 'owner_only'; end if;
 if p_role is null or p_status is null or p_role not in ('player','manager','owner') or p_status not in ('pending','active','rejected','suspended') then raise exception 'invalid_role_or_status'; end if;
 if target_role='owner' and p_role<>'owner' and (select count(*) from game_profiles where role='owner' and status='active')<=1 then raise exception 'last_owner_protected'; end if;
 if clean !~ '^[a-zA-Z0-9_]{5,32}$' then raise exception 'invalid_username'; end if;
 update game_profiles set username=clean,display_name=left(trim(coalesce(p_display_name,'')),60),
  role=p_role,status=p_status,suspended_until=p_suspended_until,bio=left(coalesce(p_bio,''),500),
  avatar_url=nullif(trim(coalesce(p_avatar_url,'')),''),profile_updated_at=now(),updated_at=now() where id=p_user;
 return true;
end $function$
;\nrevoke execute on function public.game_admin_snapshot() from public,anon;\nrevoke execute on function public.game_admin_update_profile(uuid,text,text,text,text,timestamptz,text,text) from public,anon;\nrevoke execute on function public.game_admin_adjust_coins(uuid,bigint,text) from public,anon;\nrevoke execute on function public.game_admin_review_coin_request(uuid,boolean) from public,anon;\nrevoke execute on function public.game_admin_set_multiplier(numeric) from public,anon;\nrevoke execute on function public.game_admin_update_coin_shop(bigint,text,text) from public,anon;\nrevoke execute on function public.game_admin_set_announcement(text) from public,anon;\nrevoke execute on function public.game_admin_cancel_room(uuid) from public,anon;\nrevoke execute on function public.game_admin_cancel_hokm_room(uuid) from public,anon;\nrevoke execute on function public.game_admin_set_group_active(uuid,boolean) from public,anon;\nrevoke execute on function public.game_admin_mute_group_member(uuid,uuid,timestamptz) from public,anon;\nrevoke execute on function public.game_admin_delete_chat_message(text,bigint) from public,anon;\ngrant execute on function public.game_admin_snapshot() to authenticated;\ngrant execute on function public.game_admin_update_profile(uuid,text,text,text,text,timestamptz,text,text) to authenticated;\ngrant execute on function public.game_admin_adjust_coins(uuid,bigint,text) to authenticated;\ngrant execute on function public.game_admin_review_coin_request(uuid,boolean) to authenticated;\ngrant execute on function public.game_admin_set_multiplier(numeric) to authenticated;\ngrant execute on function public.game_admin_update_coin_shop(bigint,text,text) to authenticated;\ngrant execute on function public.game_admin_set_announcement(text) to authenticated;\ngrant execute on function public.game_admin_cancel_room(uuid) to authenticated;\ngrant execute on function public.game_admin_cancel_hokm_room(uuid) to authenticated;\ngrant execute on function public.game_admin_set_group_active(uuid,boolean) to authenticated;\ngrant execute on function public.game_admin_mute_group_member(uuid,uuid,timestamptz) to authenticated;\ngrant execute on function public.game_admin_delete_chat_message(text,bigint) to authenticated;\n