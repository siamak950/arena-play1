create table if not exists public.game_instructions (
 game_key text primary key check (game_key in ('archer','cups','hokm','dice','backgammon','ludo')),
 title text not null default '', description text not null default '',
 updated_by uuid references auth.users(id), updated_at timestamptz not null default now()
);
alter table public.game_instructions enable row level security;
revoke all on public.game_instructions from public, anon, authenticated;
create or replace function public.game_get_instruction(p_game_key text)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare v jsonb;
begin
 if auth.uid() is null or not exists(select 1 from public.game_profiles where id=auth.uid() and status='active') then raise exception 'active_account_required'; end if;
 if p_game_key not in ('archer','cups','hokm','dice','backgammon','ludo') then raise exception 'invalid_game_key'; end if;
 select jsonb_build_object('game_key',game_key,'title',title,'description',description,'updated_at',updated_at) into v from public.game_instructions where game_key=p_game_key;
 return coalesce(v,jsonb_build_object('game_key',p_game_key,'title','','description',''));
end $$;
create or replace function public.game_admin_set_instruction(p_game_key text,p_title text,p_description text)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 if p_game_key not in ('archer','cups','hokm','dice','backgammon','ludo') then raise exception 'invalid_game_key'; end if;
 if length(trim(coalesce(p_title,'')))>80 or length(trim(coalesce(p_description,'')))>3000 then raise exception 'instruction_too_long'; end if;
 insert into public.game_instructions(game_key,title,description,updated_by,updated_at) values(p_game_key,left(trim(coalesce(p_title,'')),80),left(trim(coalesce(p_description,'')),3000),auth.uid(),now())
 on conflict(game_key) do update set title=excluded.title,description=excluded.description,updated_by=excluded.updated_by,updated_at=now();
 return true;
end $$;
revoke all on function public.game_get_instruction(text) from public,anon;
revoke all on function public.game_admin_set_instruction(text,text,text) from public,anon;
grant execute on function public.game_get_instruction(text) to authenticated;
grant execute on function public.game_admin_set_instruction(text,text,text) to authenticated;