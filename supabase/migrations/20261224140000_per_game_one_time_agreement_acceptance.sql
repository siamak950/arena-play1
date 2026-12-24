alter table public.game_instructions
 add column if not exists agreement_title text not null default '',
 add column if not exists agreement_text text not null default '',
 add column if not exists agreement_version integer not null default 1;
create table if not exists public.game_instruction_acceptances(
 user_id uuid not null references auth.users(id) on delete cascade,
 game_key text not null references public.game_instructions(game_key) on delete cascade,
 agreement_version integer not null,
 accepted_at timestamptz not null default now(),
 primary key(user_id,game_key)
);
alter table public.game_instruction_acceptances enable row level security;
revoke all on public.game_instruction_acceptances from public,anon,authenticated;
create or replace function public.game_admin_set_instruction(p_game_key text,p_title text,p_description text,p_agreement_title text default '',p_agreement_text text default '')
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 if p_game_key not in ('archer','cups','hokm','dice','backgammon','ludo') then raise exception 'invalid_game_key'; end if;
 if length(coalesce(p_title,''))>80 or length(coalesce(p_description,''))>3000 or length(coalesce(p_agreement_title,''))>120 or length(coalesce(p_agreement_text,''))>8000 then raise exception 'instruction_too_long'; end if;
 insert into public.game_instructions(game_key,title,description,agreement_title,agreement_text,agreement_version,updated_by,updated_at)
 values(p_game_key,trim(coalesce(p_title,'')),trim(coalesce(p_description,'')),trim(coalesce(p_agreement_title,'')),trim(coalesce(p_agreement_text,'')),1,auth.uid(),now())
 on conflict(game_key) do update set title=excluded.title,description=excluded.description,
 agreement_version=case when public.game_instructions.agreement_title is distinct from excluded.agreement_title or public.game_instructions.agreement_text is distinct from excluded.agreement_text then public.game_instructions.agreement_version+1 else public.game_instructions.agreement_version end,
 agreement_title=excluded.agreement_title,agreement_text=excluded.agreement_text,updated_by=auth.uid(),updated_at=now();
 return true;
end $$;
drop function if exists public.game_admin_set_instruction(text,text,text);
create or replace function public.game_get_instruction(p_game_key text)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare v jsonb; v_uid uuid:=auth.uid();
begin
 if v_uid is null or not exists(select 1 from public.game_profiles where id=v_uid and status='active') then raise exception 'active_account_required'; end if;
 if p_game_key not in ('archer','cups','hokm','dice','backgammon','ludo') then raise exception 'invalid_game_key'; end if;
 select jsonb_build_object('game_key',g.game_key,'title',g.title,'description',g.description,'agreement_title',g.agreement_title,'agreement_text',g.agreement_text,'agreement_version',g.agreement_version,'agreement_accepted',coalesce(a.agreement_version=g.agreement_version,false),'updated_at',g.updated_at)
 into v from public.game_instructions g left join public.game_instruction_acceptances a on a.user_id=v_uid and a.game_key=g.game_key where g.game_key=p_game_key;
 return coalesce(v,jsonb_build_object('game_key',p_game_key,'title','','description','','agreement_title','','agreement_text','','agreement_version',1,'agreement_accepted',false));
end $$;
create or replace function public.game_accept_instruction_agreement(p_game_key text)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare v_uid uuid:=auth.uid(); v_version integer;
begin
 if v_uid is null or not exists(select 1 from public.game_profiles where id=v_uid and status='active') then raise exception 'active_account_required'; end if;
 select agreement_version into v_version from public.game_instructions where game_key=p_game_key and length(trim(agreement_text))>0;
 if v_version is null then raise exception 'agreement_not_configured'; end if;
 insert into public.game_instruction_acceptances(user_id,game_key,agreement_version,accepted_at)
 values(v_uid,p_game_key,v_version,now())
 on conflict(user_id,game_key) do update set agreement_version=excluded.agreement_version,accepted_at=now();
 return true;
end $$;
revoke all on function public.game_get_instruction(text) from public,anon;
revoke all on function public.game_admin_set_instruction(text,text,text,text,text) from public,anon;
revoke all on function public.game_accept_instruction_agreement(text) from public,anon;
grant execute on function public.game_get_instruction(text) to authenticated;
grant execute on function public.game_admin_set_instruction(text,text,text,text,text) to authenticated;
grant execute on function public.game_accept_instruction_agreement(text) to authenticated;