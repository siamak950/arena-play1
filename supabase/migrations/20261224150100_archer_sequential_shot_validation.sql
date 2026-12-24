create or replace function public.archer_round_submit(p_round_id uuid,p_shot_no smallint,p_impact_x double precision,p_impact_y double precision)
returns jsonb language plpgsql security definer set search_path to 'public','pg_temp' as $$
declare u uuid:=auth.uid(); r public.archer_rounds%rowtype; old public.archer_round_shots%rowtype; d double precision; sc integer; ax double precision; ay double precision; prof public.game_profiles%rowtype; shot_count integer;
begin
 if u is null then raise exception 'login_required'; end if;
 if p_shot_no is null or p_shot_no not between 1 and 3 then raise exception 'invalid_shot_number'; end if;
 if p_impact_x is null or p_impact_y is null or p_impact_x not between -4 and 4 or p_impact_y not between 0 and 7 then raise exception 'invalid_shot_impact'; end if;
 select * into r from public.archer_rounds where id=p_round_id for update;
 if not found or r.status<>'active' or now()<r.started_at or now()>r.ends_at then raise exception 'round_not_active'; end if;
 if not exists(select 1 from public.archer_round_players where round_id=r.id and user_id=u) then raise exception 'not_in_round'; end if;
 select * into old from public.archer_round_shots where round_id=r.id and user_id=u and shot_no=p_shot_no;
 if found then return jsonb_build_object('duplicate',true,'shot_no',old.shot_no,'score',old.score,'impact_x',old.impact_x,'impact_y',old.impact_y); end if;
 select count(*) into shot_count from public.archer_round_shots where round_id=r.id and user_id=u;
 if shot_count<>p_shot_no-1 then raise exception 'shots_must_be_sequential'; end if;
 select * into prof from public.game_profiles where id=u and status='active';
 if not found then raise exception 'active_player_required'; end if;
 ax:=p_impact_x+(random()-.5)*.4; ay:=p_impact_y+(random()-.5)*.4;
 d:=sqrt(power(ax,2)+power(ay-3.27,2))/1.6;
 sc:=case when d<1 then 10-floor(d*10)::integer else 0 end;
 insert into public.archer_round_shots(round_id,user_id,shot_no,impact_x,impact_y,score) values(r.id,u,p_shot_no,ax,ay,sc);
 return jsonb_build_object('duplicate',false,'shot_no',p_shot_no,'score',sc,'impact_x',ax,'impact_y',ay,'balance',prof.coins);
end $$;