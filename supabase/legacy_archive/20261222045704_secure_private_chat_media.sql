update storage.buckets set public=false where id='arena-chat-media';
drop policy if exists "arena chat media upload own folder" on storage.objects;
create policy "arena chat media upload own folder" on storage.objects for insert to authenticated
with check(bucket_id='arena-chat-media' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "arena chat media participants read" on storage.objects;
create policy "arena chat media participants read" on storage.objects for select to authenticated
using(bucket_id='arena-chat-media' and (
 exists(select 1 from public.game_private_messages m
  where m.attachment_url=storage.objects.name and auth.uid() in (m.sender_id,m.recipient_id))
 or exists(select 1 from public.game_group_messages m join public.game_group_members gm
  on gm.group_id=m.group_id and gm.user_id=auth.uid()
  where m.attachment_url=storage.objects.name)
));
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
  left(p_attachment_url,length(auth.uid()::text)+1)<>auth.uid()::text||'/' or position('..' in p_attachment_url)>0)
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
  left(p_attachment_url,length(auth.uid()::text)+1)<>auth.uid()::text||'/' or position('..' in p_attachment_url)>0)
 then raise exception 'invalid_attachment'; end if;
 insert into public.game_group_messages(group_id,sender_id,body,attachment_url,attachment_type)
 values(p_group,auth.uid(),clean,p_attachment_url,p_attachment_type) returning id into mid;
 return mid;
end $$;
revoke all on function public.game_private_send(text,text,text,text,text) from public,anon;
revoke all on function public.game_social_group_send(uuid,text,text,text) from public,anon;
grant execute on function public.game_private_send(text,text,text,text,text) to authenticated;
grant execute on function public.game_social_group_send(uuid,text,text,text) to authenticated;