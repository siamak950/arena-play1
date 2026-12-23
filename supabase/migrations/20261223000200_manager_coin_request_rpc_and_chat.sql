create or replace function public.game_submit_manager_coin_request(p_amount bigint,p_note text default '')
returns uuid language plpgsql security definer set search_path=''
as $$
declare uid uuid:=auth.uid(); rid uuid;
begin
 if uid is null or not public.game_is_active() then raise exception 'active_login_required'; end if;
 if p_amount is null or p_amount<1 or p_amount>100000 then raise exception 'invalid_coin_amount'; end if;
 if exists(select 1 from public.game_coin_requests where user_id=uid and receipt_path='manager_request' and status='pending') then raise exception 'pending_request_exists'; end if;
 insert into public.game_coin_requests(user_id,amount,note,status,reviewed_by,price_toman,receipt_path)
 values(uid,p_amount,left('درخواست سکه از مدیر | '||coalesce(p_note,''),160),'pending',null,0,'manager_request')
 returning id into rid;
 return rid;
end $$;
revoke all on function public.game_submit_manager_coin_request(bigint,text) from public,anon;
grant execute on function public.game_submit_manager_coin_request(bigint,text) to authenticated;
