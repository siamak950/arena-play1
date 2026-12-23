-- Repair manager coin requests and enable manager/player private chat.
create or replace function public.game_submit_manager_coin_request(p_amount bigint,p_note text default '')
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare uid uuid:=auth.uid(); rid uuid;
begin
 if uid is null or not public.game_is_active() then raise exception 'active_login_required'; end if;
 if p_amount is null or p_amount<1 or p_amount>100000 then raise exception 'invalid_coin_amount'; end if;
 if exists(select 1 from public.game_coin_requests where user_id=uid and receipt_path='manager_request' and status='pending') then raise exception 'pending_request_exists'; end if;
 insert into public.game_coin_requests(user_id,amount,note,status,reviewed_by,price_toman,receipt_path)
 values(uid,p_amount,left('درخواست سکه از مدیر | '||coalesce(p_note,''),160),'pending',null,0,'manager_request') returning id into rid;
 return rid;
end $$;
revoke all on function public.game_submit_manager_coin_request(bigint,text) from public,anon;
grant execute on function public.game_submit_manager_coin_request(bigint,text) to authenticated;

create or replace function public.game_private_send(p_to_username text,p_body text,p_channel text default 'player',p_attachment_url text default null,p_attachment_type text default null)
returns bigint language plpgsql security definer set search_path=public,pg_temp as $$
declare target uuid; myrole text; targetrole text; mid bigint; clean text:=trim(coalesce(p_body,''));
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if char_length(clean) not between 1 and 500 or p_channel not in ('player','admin') then raise exception 'invalid_message'; end if;
 select role into myrole from public.game_profiles where id=auth.uid() and status='active';
 select id,role into target,targetrole from public.game_profiles where username=lower(trim(coalesce(p_to_username,''))) and status='active';
 if target is null or target=auth.uid() then raise exception 'recipient_not_found'; end if;
 if p_channel='admin' and not ((myrole in ('owner','manager') and targetrole='player') or (myrole='player' and targetrole in ('owner','manager')) or (myrole='owner' and targetrole='manager') or (myrole='manager' and targetrole='owner')) then raise exception 'invalid_admin_thread'; end if;
 if p_channel='player' and (myrole in ('owner','manager') or targetrole in ('owner','manager')) then raise exception 'use_admin_channel'; end if;
 if p_attachment_url is not null and (p_attachment_type not in ('image','file') or left(p_attachment_url,length(auth.uid()::text)+1)<>auth.uid()::text||'/' or position('..' in p_attachment_url)>0) then raise exception 'invalid_attachment'; end if;
 insert into public.game_private_messages(sender_id,recipient_id,channel,body,attachment_url,attachment_type) values(auth.uid(),target,p_channel,clean,p_attachment_url,p_attachment_type) returning id into mid;
 return mid;
end $$;

create or replace function public.game_private_snapshot(p_other_username text,p_channel text default 'player')
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare other_id uuid; myrole text; otherrole text; result jsonb;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if p_channel not in ('player','admin') then raise exception 'invalid_channel'; end if;
 select role into myrole from public.game_profiles where id=auth.uid() and status='active';
 select id,role into other_id,otherrole from public.game_profiles where username=lower(trim(coalesce(p_other_username,''))) and status='active';
 if myrole is null or other_id is null or other_id=auth.uid() then raise exception 'recipient_not_found'; end if;
 if p_channel='admin' and not ((myrole in ('owner','manager') and otherrole='player') or (myrole='player' and otherrole in ('owner','manager')) or (myrole='owner' and otherrole='manager') or (myrole='manager' and otherrole='owner')) then raise exception 'invalid_admin_thread'; end if;
 if p_channel='player' and (myrole in ('owner','manager') or otherrole in ('owner','manager')) then raise exception 'use_admin_channel'; end if;
 update public.game_private_messages set read_at=now() where channel=p_channel and recipient_id=auth.uid() and sender_id=other_id and read_at is null;
 select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'body',m.body,'created_at',m.created_at,'sender',sp.username,'mine',m.sender_id=auth.uid(),'read_at',m.read_at,'attachment_url',m.attachment_url,'attachment_type',m.attachment_type) order by m.id),'[]'::jsonb) into result
 from (select * from public.game_private_messages where channel=p_channel and ((sender_id=auth.uid() and recipient_id=other_id) or (sender_id=other_id and recipient_id=auth.uid())) order by id desc limit 100) m join public.game_profiles sp on sp.id=m.sender_id;
 return jsonb_build_object('messages',result);
end $$;

create or replace function public.game_admin_gift_coins(p_user uuid,p_amount bigint,p_note text default '')
returns bigint language plpgsql security definer set search_path=public,pg_temp as $$
declare actor_role text; target_role text; new_balance bigint;
begin
 select role into actor_role from public.game_profiles where id=auth.uid() and status='active';
 if actor_role is null or actor_role not in ('manager','owner') then raise exception 'admin_required'; end if;
 if p_amount is null or p_amount<1 or p_amount>1000000 then raise exception 'invalid_amount'; end if;
 select role into target_role from public.game_profiles where id=p_user for update;
 if not found or target_role<>'player' then raise exception 'player_not_found'; end if;
 update public.game_profiles set coins=coins+p_amount,updated_at=now() where id=p_user returning coins into new_balance;
 insert into public.game_coin_ledger(user_id,delta,reason,actor_id) values(p_user,p_amount,'admin_gift:'||left(coalesce(p_note,'chat_gift'),100),auth.uid());
 insert into public.game_private_messages(sender_id,recipient_id,channel,body) values(auth.uid(),p_user,'admin','🎁 مدیریت برای شما '||p_amount||' سکه هدیه فرستاد.');
 return new_balance;
end $$;
revoke all on function public.game_admin_gift_coins(uuid,bigint,text) from public,anon;
grant execute on function public.game_admin_gift_coins(uuid,bigint,text) to authenticated;
