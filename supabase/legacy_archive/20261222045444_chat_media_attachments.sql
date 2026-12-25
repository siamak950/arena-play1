alter table public.game_private_messages add column if not exists attachment_url text;
alter table public.game_private_messages add column if not exists attachment_type text;
alter table public.game_group_messages add column if not exists attachment_url text;
alter table public.game_group_messages add column if not exists attachment_type text;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('arena-chat-media','arena-chat-media',true,12582912,
 array['image/jpeg','image/png','image/webp','application/pdf','text/plain'])
on conflict(id) do update set public=true,file_size_limit=12582912,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "arena chat media upload own folder" on storage.objects;
create policy "arena chat media upload own folder" on storage.objects for insert to authenticated
with check(bucket_id='arena-chat-media' and (storage.foldername(name))[1]=auth.uid()::text);
create or replace function public.game_private_send(p_to_username text,p_body text,p_channel text default 'player',
 p_attachment_url text default null,p_attachment_type text default null)
returns bigint language plpgsql security definer set search_path=public as $$
declare target uuid; myrole text; targetrole text; mid bigint; clean text:=trim(coalesce(p_body,''));
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if char_length(clean) not between 1 and 500 then raise exception 'invalid_message'; end if;
 if p_channel not in ('player','admin') then raise exception 'invalid_channel'; end if;
 select role into myrole from public.game_profiles where id=auth.uid() and status='active';
 select id,role into target,targetrole from public.game_profiles where username=lower(trim(coalesce(p_to_username,''))) and status='active';
 if target is null or target=auth.uid() then raise exception 'recipient_not_found'; end if;
 if p_channel='admin' and not ((myrole='owner' and targetrole in ('player','manager')) or
  (targetrole='owner' and myrole in ('player','manager'))) then raise exception 'invalid_admin_thread'; end if;
 if p_channel='player' and (myrole='owner' or targetrole='owner') then raise exception 'use_admin_channel'; end if;
 if p_attachment_url is not null and (p_attachment_type not in ('image','file') or
  position('/storage/v1/object/public/arena-chat-media/'||auth.uid()::text||'/' in p_attachment_url)=0)
 then raise exception 'invalid_attachment'; end if;
 insert into public.game_private_messages(sender_id,recipient_id,channel,body,attachment_url,attachment_type)
 values(auth.uid(),target,p_channel,clean,p_attachment_url,p_attachment_type) returning id into mid;
 return mid;
end $$;
create or replace function public.game_social_group_send(p_group uuid,p_body text,
 p_attachment_url text default null,p_attachment_type text default null)
returns bigint language plpgsql security definer set search_path=public as $$
declare mid bigint; clean text:=trim(coalesce(p_body,''));
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if char_length(clean) not between 1 and 500 then raise exception 'invalid_message'; end if;
 if not exists(select 1 from public.game_group_members where group_id=p_group and user_id=auth.uid()
  and (muted_until is null or muted_until<now())) then raise exception 'not_group_member_or_muted'; end if;
 if p_attachment_url is not null and (p_attachment_type not in ('image','file') or
  position('/storage/v1/object/public/arena-chat-media/'||auth.uid()::text||'/' in p_attachment_url)=0)
 then raise exception 'invalid_attachment'; end if;
 insert into public.game_group_messages(group_id,sender_id,body,attachment_url,attachment_type)
 values(p_group,auth.uid(),clean,p_attachment_url,p_attachment_type) returning id into mid;
 return mid;
end $$;
create or replace function public.game_social_group_snapshot(p_group uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v jsonb;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if not exists(select 1 from public.game_group_members where group_id=p_group and user_id=auth.uid()) then raise exception 'not_group_member'; end if;
 select jsonb_build_object('group',(select to_jsonb(g) from public.game_groups g where g.id=p_group),
  'balance',(select coalesce(t.balance,0) from public.game_group_treasuries t where t.group_id=p_group),
  'members',(select coalesce(jsonb_agg(jsonb_build_object('username',p.username,'role',m.member_role) order by m.joined_at),'[]'::jsonb)
   from public.game_group_members m join public.game_profiles p on p.id=m.user_id where m.group_id=p_group),
  'messages',(select coalesce(jsonb_agg(z order by z.id),'[]'::jsonb) from (
   select x.id,x.body,x.created_at,x.attachment_url,x.attachment_type,p.username,(x.sender_id=auth.uid()) mine
   from public.game_group_messages x join public.game_profiles p on p.id=x.sender_id
   where x.group_id=p_group order by x.id desc limit 60) z)) into v;
 return v;
end $$;
revoke all on function public.game_private_send(text,text,text,text,text) from public,anon;
revoke all on function public.game_social_group_send(uuid,text,text,text) from public,anon;
grant execute on function public.game_private_send(text,text,text,text,text) to authenticated;
grant execute on function public.game_social_group_send(uuid,text,text,text) to authenticated;