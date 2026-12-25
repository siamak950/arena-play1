-- Arena Play social layer: secure group, follow and treasury RPCs.
create or replace function public.game_social_groups()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v jsonb;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 select coalesce(jsonb_agg(x order by x.created_at desc),'[]'::jsonb) into v from (
  select g.id,g.name,g.visibility,g.description,g.avatar_url,g.owner_id,g.created_at,
   (select count(*) from public.game_group_members m where m.group_id=g.id) members,
   exists(select 1 from public.game_group_members m where m.group_id=g.id and m.user_id=auth.uid()) joined
  from public.game_groups g where g.is_active and (g.visibility='public' or exists(
   select 1 from public.game_group_members m where m.group_id=g.id and m.user_id=auth.uid()))
 ) x;
 return v;
end $$;
create or replace function public.game_social_create_group(p_name text,p_visibility text,p_description text default '')
returns uuid language plpgsql security definer set search_path=public as $$
declare gid uuid; clean text:=trim(coalesce(p_name,''));
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if char_length(clean) not between 3 and 40 or p_visibility not in ('public','private') then raise exception 'invalid_group'; end if;
 insert into public.game_groups(name,owner_id,visibility,description) values(clean,auth.uid(),p_visibility,left(trim(coalesce(p_description,'')),240)) returning id into gid;
 insert into public.game_group_members(group_id,user_id,member_role) values(gid,auth.uid(),'owner');
 insert into public.game_group_treasuries(group_id,balance) values(gid,0) on conflict(group_id) do nothing;
 return gid;
end $$;
create or replace function public.game_social_join_group(p_group uuid)
returns boolean language plpgsql security definer set search_path=public as $$
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if not exists(select 1 from public.game_groups where id=p_group and is_active and visibility='public') then raise exception 'group_not_joinable'; end if;
 insert into public.game_group_members(group_id,user_id,member_role) values(p_group,auth.uid(),'member') on conflict do nothing;
 return true;
end $$;
create or replace function public.game_social_leave_group(p_group uuid)
returns boolean language plpgsql security definer set search_path=public as $$
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if exists(select 1 from public.game_groups where id=p_group and owner_id=auth.uid()) then raise exception 'owner_cannot_leave'; end if;
 delete from public.game_group_members where group_id=p_group and user_id=auth.uid();
 return true;
end $$;
create or replace function public.game_social_group_snapshot(p_group uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v jsonb;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if not exists(select 1 from public.game_group_members where group_id=p_group and user_id=auth.uid()) then raise exception 'not_group_member'; end if;
 select jsonb_build_object(
  'group',(select to_jsonb(g) from public.game_groups g where g.id=p_group),
  'balance',(select coalesce(t.balance,0) from public.game_group_treasuries t where t.group_id=p_group),
  'members',(select coalesce(jsonb_agg(jsonb_build_object('username',p.username,'role',m.member_role) order by m.joined_at),'[]'::jsonb)
   from public.game_group_members m join public.game_profiles p on p.id=m.user_id where m.group_id=p_group),
  'messages',(select coalesce(jsonb_agg(z order by z.id),'[]'::jsonb) from (
   select x.id,x.body,x.created_at,p.username,(x.sender_id=auth.uid()) mine
   from public.game_group_messages x join public.game_profiles p on p.id=x.sender_id
   where x.group_id=p_group order by x.id desc limit 60) z)
 ) into v;
 return v;
end $$;
create or replace function public.game_social_group_send(p_group uuid,p_body text)
returns bigint language plpgsql security definer set search_path=public as $$
declare mid bigint; clean text:=trim(coalesce(p_body,''));
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if char_length(clean) not between 1 and 500 then raise exception 'invalid_message'; end if;
 if not exists(select 1 from public.game_group_members where group_id=p_group and user_id=auth.uid()
  and (muted_until is null or muted_until<now())) then raise exception 'not_group_member_or_muted'; end if;
 insert into public.game_group_messages(group_id,sender_id,body) values(p_group,auth.uid(),clean) returning id into mid;
 return mid;
end $$;
create or replace function public.game_social_follow(p_username text,p_follow boolean)
returns boolean language plpgsql security definer set search_path=public as $$
declare target uuid;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 select id into target from public.game_profiles where username=lower(trim(coalesce(p_username,''))) and status='active';
 if target is null or target=auth.uid() then raise exception 'invalid_target'; end if;
 if p_follow then insert into public.game_follows(follower_id,followed_id) values(auth.uid(),target) on conflict do nothing;
 else delete from public.game_follows where follower_id=auth.uid() and followed_id=target; end if;
 return true;
end $$;
create or replace function public.game_social_following_list()
returns jsonb language sql stable security definer set search_path=public as $$
 select coalesce(jsonb_agg(p.username order by p.username),'[]'::jsonb)
 from public.game_follows f join public.game_profiles p on p.id=f.followed_id
 where f.follower_id=auth.uid() and p.status='active';
$$;
create or replace function public.game_social_invite_to_group(p_group uuid,p_username text)
returns boolean language plpgsql security definer set search_path=public as $$
declare target uuid;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if not exists(select 1 from public.game_groups where id=p_group and owner_id=auth.uid() and is_active) then raise exception 'not_group_owner'; end if;
 select id into target from public.game_profiles where username=lower(trim(coalesce(p_username,''))) and status='active';
 if target is null then raise exception 'player_not_found'; end if;
 insert into public.game_group_members(group_id,user_id,member_role) values(p_group,target,'member') on conflict do nothing;
 return true;
end $$;
create or replace function public.game_social_group_donate(p_group uuid,p_amount bigint)
returns bigint language plpgsql security definer set search_path=public as $$
declare new_balance bigint;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if p_amount is null or p_amount<1 or p_amount>1000000 then raise exception 'invalid_amount'; end if;
 if not exists(select 1 from public.game_group_members where group_id=p_group and user_id=auth.uid()) then raise exception 'not_group_member'; end if;
 update public.game_profiles set coins=coins-p_amount,updated_at=now() where id=auth.uid() and coins>=p_amount;
 if not found then raise exception 'insufficient_coins'; end if;
 update public.game_group_treasuries set balance=balance+p_amount,updated_at=now() where group_id=p_group returning balance into new_balance;
 insert into public.game_group_coin_ledger(group_id,actor_id,delta,entry_type,note)
 values(p_group,auth.uid(),p_amount,'donation','member_donation');
 insert into public.game_coin_ledger(user_id,delta,reason) values(auth.uid(),-p_amount,'group_treasury_donation');
 return new_balance;
end $$;
grant execute on function public.game_social_groups() to authenticated;
grant execute on function public.game_social_create_group(text,text,text) to authenticated;
grant execute on function public.game_social_join_group(uuid) to authenticated;
grant execute on function public.game_social_leave_group(uuid) to authenticated;
grant execute on function public.game_social_group_snapshot(uuid) to authenticated;
grant execute on function public.game_social_group_send(uuid,text) to authenticated;
grant execute on function public.game_social_follow(text,boolean) to authenticated;
grant execute on function public.game_social_following_list() to authenticated;
grant execute on function public.game_social_invite_to_group(uuid,text) to authenticated;
grant execute on function public.game_social_group_donate(uuid,bigint) to authenticated;
-- Hardening: protect RPC execution and make social coin operations atomic.
create or replace function public.game_social_gift(p_to_username text,p_amount bigint)
returns bigint language plpgsql security definer set search_path=public as $$
declare target uuid; balance_now bigint;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if p_amount is null or p_amount not between 1 and 100000 then raise exception 'invalid_amount'; end if;
 select id into target from public.game_profiles where username=lower(trim(coalesce(p_to_username,''))) and status='active';
 if target is null or target=auth.uid() then raise exception 'invalid_recipient'; end if;
 perform p.id from public.game_profiles p where p.id in (auth.uid(),target) order by p.id for update;
 update public.game_profiles set coins=coins-p_amount,updated_at=now()
  where id=auth.uid() and coins>=p_amount returning coins into balance_now;
 if not found then raise exception 'insufficient_coins'; end if;
 update public.game_profiles set coins=coins+p_amount,updated_at=now() where id=target;
 insert into public.game_coin_ledger(user_id,delta,reason)
 values(auth.uid(),-p_amount,'social_gift_sent'),(target,p_amount,'social_gift_received');
 return balance_now;
end $$;
create or replace function public.game_social_group_donate(p_group uuid,p_amount bigint)
returns bigint language plpgsql security definer set search_path=public as $$
declare new_balance bigint;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if p_amount is null or p_amount<1 or p_amount>1000000 then raise exception 'invalid_amount'; end if;
 if not exists(select 1 from public.game_group_members where group_id=p_group and user_id=auth.uid()) then raise exception 'not_group_member'; end if;
 update public.game_profiles set coins=coins-p_amount,updated_at=now() where id=auth.uid() and coins>=p_amount;
 if not found then raise exception 'insufficient_coins'; end if;
 update public.game_group_treasuries set balance=balance+p_amount,updated_at=now() where group_id=p_group returning balance into new_balance;
 if not found then raise exception 'group_treasury_missing'; end if;
 insert into public.game_group_coin_ledger(group_id,actor_id,delta,entry_type,note)
 values(p_group,auth.uid(),p_amount,'donation','member_donation');
 insert into public.game_coin_ledger(user_id,delta,reason) values(auth.uid(),-p_amount,'group_treasury_donation');
 return new_balance;
end $$;
create or replace function public.game_social_following_list()
returns jsonb language sql stable security definer set search_path=public as $$
 select case when public.game_is_active() then
  coalesce(jsonb_agg(p.username order by p.username),'[]'::jsonb) else '[]'::jsonb end
 from public.game_follows f join public.game_profiles p on p.id=f.followed_id
 where f.follower_id=auth.uid() and p.status='active';
$$;
revoke all on function public.game_social_groups() from public,anon;
revoke all on function public.game_social_create_group(text,text,text) from public,anon;
revoke all on function public.game_social_join_group(uuid) from public,anon;
revoke all on function public.game_social_leave_group(uuid) from public,anon;
revoke all on function public.game_social_group_snapshot(uuid) from public,anon;
revoke all on function public.game_social_group_send(uuid,text) from public,anon;
revoke all on function public.game_social_follow(text,boolean) from public,anon;
revoke all on function public.game_social_following_list() from public,anon;
revoke all on function public.game_social_invite_to_group(uuid,text) from public,anon;
revoke all on function public.game_social_group_donate(uuid,bigint) from public,anon;
revoke all on function public.game_social_gift(text,bigint) from public,anon;
grant execute on function public.game_social_groups() to authenticated;
grant execute on function public.game_social_create_group(text,text,text) to authenticated;
grant execute on function public.game_social_join_group(uuid) to authenticated;
grant execute on function public.game_social_leave_group(uuid) to authenticated;
grant execute on function public.game_social_group_snapshot(uuid) to authenticated;
grant execute on function public.game_social_group_send(uuid,text) to authenticated;
grant execute on function public.game_social_follow(text,boolean) to authenticated;
grant execute on function public.game_social_following_list() to authenticated;
grant execute on function public.game_social_invite_to_group(uuid,text) to authenticated;
grant execute on function public.game_social_group_donate(uuid,bigint) to authenticated;
grant execute on function public.game_social_gift(text,bigint) to authenticated;

-- Keep chat and wallet SECURITY DEFINER RPCs unavailable to anonymous callers.
revoke all on function public.game_chat_send_message(text,text) from public,anon;
revoke all on function public.game_chat_snapshot(text) from public,anon;
revoke all on function public.game_chat_transfer_coin(text,text,bigint) from public,anon;
revoke all on function public.game_private_players() from public,anon;
revoke all on function public.game_private_send(text,text,text) from public,anon;
revoke all on function public.game_private_snapshot(text,text) from public,anon;
revoke all on function public.game_piggybank_donate(bigint) from public,anon;
grant execute on function public.game_chat_send_message(text,text) to authenticated;
grant execute on function public.game_chat_snapshot(text) to authenticated;
grant execute on function public.game_chat_transfer_coin(text,text,bigint) to authenticated;
grant execute on function public.game_private_players() to authenticated;
grant execute on function public.game_private_send(text,text,text) to authenticated;
grant execute on function public.game_private_snapshot(text,text) to authenticated;
grant execute on function public.game_piggybank_donate(bigint) to authenticated;

-- Reveal the already-locked random outcome only after every bet is locked.
create or replace function public.game_room_reveal_target(p_room uuid)
returns integer language plpgsql security definer set search_path=public as $$
declare room_status text; target integer;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if not exists(select 1 from public.game_room_players where room_id=p_room and user_id=auth.uid()) then raise exception 'not_room_member'; end if;
 select status into room_status from public.game_rooms where id=p_room;
 if room_status<>'playing' then raise exception 'round_not_playing'; end if;
 select s.outcome into target from public.game_rounds r
 join public.game_round_secrets s on s.round_id=r.id
 where r.room_id=p_room and r.status='open' order by r.round_no desc limit 1;
 if target is null then raise exception 'round_secret_missing'; end if;
 return target;
end $$;
revoke all on function public.game_room_reveal_target(uuid) from public,anon;
grant execute on function public.game_room_reveal_target(uuid) to authenticated;

-- User-selected favorite groups and their shared treasury shortcut.
create table if not exists public.game_group_favorites(
 user_id uuid not null references public.game_profiles(id) on delete cascade,
 group_id uuid not null references public.game_groups(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,group_id)
);
alter table public.game_group_favorites enable row level security;
revoke all on table public.game_group_favorites from anon,authenticated;
create or replace function public.game_social_favorite_group(p_group uuid,p_favorite boolean)
returns boolean language plpgsql security definer set search_path=public as $$
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if not exists(select 1 from public.game_groups g where g.id=p_group and g.is_active
  and (g.visibility='public' or exists(select 1 from public.game_group_members m where m.group_id=g.id and m.user_id=auth.uid()))) then
  raise exception 'group_not_available';
 end if;
 if p_favorite then
  insert into public.game_group_favorites(user_id,group_id) values(auth.uid(),p_group) on conflict do nothing;
 else
  delete from public.game_group_favorites where user_id=auth.uid() and group_id=p_group;
 end if;
 return true;
end $$;
create or replace function public.game_social_groups()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v jsonb;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 select coalesce(jsonb_agg(x order by x.created_at desc),'[]'::jsonb) into v from (
  select g.id,g.name,g.visibility,g.description,g.avatar_url,g.owner_id,g.created_at,
   (select count(*) from public.game_group_members m where m.group_id=g.id) members,
   exists(select 1 from public.game_group_members m where m.group_id=g.id and m.user_id=auth.uid()) joined,
   exists(select 1 from public.game_group_favorites f where f.group_id=g.id and f.user_id=auth.uid()) favorite
  from public.game_groups g where g.is_active and (g.visibility='public' or exists(
   select 1 from public.game_group_members m where m.group_id=g.id and m.user_id=auth.uid()))
 ) x;
 return v;
end $$;
revoke all on function public.game_social_favorite_group(uuid,boolean) from public,anon;
grant execute on function public.game_social_favorite_group(uuid,boolean) to authenticated;

-- Chat and membership lookup indexes.
create index if not exists game_group_messages_group_id_idx
 on public.game_group_messages(group_id,id desc);
create index if not exists game_group_members_user_group_idx
 on public.game_group_members(user_id,group_id);
create index if not exists game_group_favorites_group_user_idx
 on public.game_group_favorites(group_id,user_id);
create index if not exists game_private_messages_reverse_pair_idx
 on public.game_private_messages(channel,recipient_id,sender_id,id desc);
create index if not exists game_group_coin_ledger_group_id_idx
 on public.game_group_coin_ledger(group_id,id desc);

-- Restrict remaining SECURITY DEFINER chat helpers to authenticated users.
revoke all on function public.game_chat_delete_message(bigint) from public,anon;
revoke all on function public.game_chat_request_coin(text,text,bigint) from public,anon;
revoke all on function public.game_chat_respond_coin_request(uuid,boolean) from public,anon;
revoke all on function public.game_private_unread_count() from public,anon;
grant execute on function public.game_chat_delete_message(bigint) to authenticated;
grant execute on function public.game_chat_request_coin(text,text,bigint) to authenticated;
grant execute on function public.game_chat_respond_coin_request(uuid,boolean) to authenticated;
grant execute on function public.game_private_unread_count() to authenticated;

-- Close anonymous access to adjacent wallet and manager inbox helpers.
revoke all on function public.game_private_admin_inbox() from public,anon;
revoke all on function public.game_coin_request_purchase(bigint,text) from public,anon;
revoke all on function public.game_coin_shop_config() from public,anon;
revoke all on function public.game_coin_shop_update(bigint,text,text) from public,anon;
revoke all on function public.game_is_active() from public,anon;
revoke all on function public.game_is_manager() from public,anon;
revoke all on function public.game_on_auth_user_created() from public,anon,authenticated;
grant execute on function public.game_private_admin_inbox() to authenticated;
grant execute on function public.game_coin_request_purchase(bigint,text) to authenticated;
grant execute on function public.game_coin_shop_config() to authenticated;
grant execute on function public.game_coin_shop_update(bigint,text,text) to authenticated;
grant execute on function public.game_is_active() to authenticated;
grant execute on function public.game_is_manager() to authenticated;
