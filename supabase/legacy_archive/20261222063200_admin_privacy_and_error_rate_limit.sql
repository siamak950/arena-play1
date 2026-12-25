create or replace function public.game_admin_user_detail(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not public.game_is_manager() then raise exception 'admin_required'; end if;
 if not exists(select 1 from public.game_profiles where id=p_user) then raise exception 'user_not_found'; end if;
 return jsonb_build_object(
 'profile',(select jsonb_build_object('id',p.id,'username',p.username,'display_name',p.display_name,'role',p.role,'status',p.status,'coins',p.coins,'created_at',p.created_at,'updated_at',p.updated_at,'suspended_until',p.suspended_until,'bio',p.bio,'avatar_url',p.avatar_url) from public.game_profiles p where p.id=p_user),
 'ledger',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from (select id,delta,reason,reference_id,created_at from public.game_coin_ledger where user_id=p_user order by created_at desc limit 100) x),
 'requests',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) from (select id,amount,price_toman,note,status,receipt_path,created_at,reviewed_at from public.game_coin_requests where user_id=p_user order by created_at desc limit 50) x));
end $$;
create or replace function public.game_report_client_error(p_route text,p_message text,p_stack text default '')
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null then return false; end if;
 if (select count(*) from public.game_client_errors where user_id=auth.uid() and created_at>now()-interval '5 minutes')>=10 then return false; end if;
 insert into public.game_client_errors(user_id,route,message,stack) values(auth.uid(),left(coalesce(p_route,''),120),left(coalesce(p_message,''),1000),left(coalesce(p_stack,''),4000));
 return true;
end $$;