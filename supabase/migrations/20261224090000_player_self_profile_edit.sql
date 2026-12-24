insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('game-avatars','game-avatars',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "game avatar upload own folder" on storage.objects;
create policy "game avatar upload own folder" on storage.objects for insert to authenticated
with check(bucket_id='game-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "game avatar update own folder" on storage.objects;
create policy "game avatar update own folder" on storage.objects for update to authenticated
using(bucket_id='game-avatars' and (storage.foldername(name))[1]=auth.uid()::text)
with check(bucket_id='game-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create or replace function public.game_update_my_profile(p_username text,p_display_name text,p_bio text,p_avatar_url text)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare clean text:=lower(trim(coalesce(p_username,'')));
begin
 if auth.uid() is null or not public.game_is_active() then raise exception 'not_active'; end if;
 if clean !~ '^[a-z0-9_]{5,32}$' then raise exception 'invalid_username'; end if;
 if exists(select 1 from public.game_profiles where username=clean and id<>auth.uid()) then raise exception 'username_taken'; end if;
 if length(coalesce(p_display_name,''))>60 or length(coalesce(p_bio,''))>500 then raise exception 'profile_text_too_long'; end if;
 update public.game_profiles set username=clean,display_name=nullif(trim(p_display_name),''),bio=left(coalesce(p_bio,''),500),
 avatar_url=nullif(trim(coalesce(p_avatar_url,'')),''),profile_updated_at=now(),updated_at=now() where id=auth.uid();
 return true;
end $$;
revoke all on function public.game_update_my_profile(text,text,text,text) from public;
grant execute on function public.game_update_my_profile(text,text,text,text) to authenticated;
