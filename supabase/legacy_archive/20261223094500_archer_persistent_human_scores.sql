create table if not exists public.archer_human_stats (
 user_id uuid primary key references public.game_profiles(id) on delete cascade,
 display_name text not null default 'کماندار',
 points bigint not null default 0 check(points>=0),
 wins bigint not null default 0 check(wins>=0),
 losses bigint not null default 0 check(losses>=0),
 shots bigint not null default 0 check(shots>=0),
 last_shot_at timestamptz,
 updated_at timestamptz not null default now()
);
alter table public.archer_human_stats enable row level security;
drop policy if exists archer_human_stats_read on public.archer_human_stats;
create policy archer_human_stats_read on public.archer_human_stats
 for select to authenticated using (true);
revoke all on public.archer_human_stats from anon, authenticated;
grant select on public.archer_human_stats to authenticated;
create or replace function public.archer_record_human_shot(p_score integer)
returns jsonb language plpgsql security definer
set search_path=public,pg_temp as $$
declare v_uid uuid:=auth.uid(); v_name text; v_row public.archer_human_stats%rowtype;
begin
 if v_uid is null then raise exception 'login_required'; end if;
 if p_score is null or p_score<0 or p_score>10 then raise exception 'invalid_score'; end if;
 select display_name into v_name from public.game_profiles
 where id=v_uid and status='active' for update;
 if not found then raise exception 'active_player_required'; end if;
 insert into public.archer_human_stats(user_id,display_name)
 values(v_uid,coalesce(nullif(v_name,''),'کماندار')) on conflict(user_id) do nothing;
 select * into v_row from public.archer_human_stats where user_id=v_uid for update;
 if v_row.last_shot_at>now()-interval '2 seconds' then raise exception 'shot_rate_limited'; end if;
 update public.archer_human_stats set
  display_name=coalesce(nullif(v_name,''),'کماندار'),
  points=points+p_score,
  wins=wins+case when p_score>=8 then 1 else 0 end,
  losses=losses+case when p_score<=3 then 1 else 0 end,
  shots=shots+1,last_shot_at=now(),updated_at=now()
 where user_id=v_uid returning * into v_row;
 return jsonb_build_object('points',v_row.points,'wins',v_row.wins,
  'losses',v_row.losses,'shots',v_row.shots,'display_name',v_row.display_name);
end $$;
revoke all on function public.archer_record_human_shot(integer) from public,anon;
grant execute on function public.archer_record_human_shot(integer) to authenticated;
