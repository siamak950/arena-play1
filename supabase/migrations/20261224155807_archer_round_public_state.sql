create or replace function public.archer_round_public_state(p_round_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare u uuid:=auth.uid(); v_state jsonb; v_players jsonb; v_pot bigint; v_balance bigint;
begin
 if u is null then raise exception 'login_required'; end if;
 v_state:=public.archer_round_state(p_round_id);
 select coalesce(jsonb_agg(jsonb_build_object(
   'id',rp.user_id,
   'name',coalesce(nullif(gp.display_name,''),nullif(gp.username,''),'کماندار'),
   'coins',gp.coins,
   'points',coalesce((select sum(rs.score)::bigint from public.archer_round_shots rs where rs.round_id=rp.round_id and rs.user_id=rp.user_id),0),
   'payout',coalesce((select sum(l.delta)::bigint from public.game_coin_ledger l where l.user_id=rp.user_id and l.reference_id=rp.round_id and l.reason='archer_rank_payout'),0),
   'shots',coalesce((select jsonb_agg(jsonb_build_object('id',rs.id,'shot_no',rs.shot_no,'score',rs.score,'impact_x',rs.impact_x,'impact_y',rs.impact_y,'submitted_at',rs.submitted_at) order by rs.shot_no) from public.archer_round_shots rs where rs.round_id=rp.round_id and rs.user_id=rp.user_id),'[]'::jsonb)
 ) order by coalesce((select sum(rs.score) from public.archer_round_shots rs where rs.round_id=rp.round_id and rs.user_id=rp.user_id),0) desc,rp.joined_at asc),'[]'::jsonb)
 into v_players
 from public.archer_round_players rp join public.game_profiles gp on gp.id=rp.user_id
 where rp.round_id=p_round_id;
 select pot into v_pot from public.archer_economy_state where id=true;
 select coins into v_balance from public.game_profiles where id=u and status='active';
 return v_state || jsonb_build_object('players',v_players,'pot',coalesce(v_pot,0),'balance',v_balance);
end $$;
revoke all on function public.archer_round_public_state(uuid) from public,anon;
grant execute on function public.archer_round_public_state(uuid) to authenticated;
