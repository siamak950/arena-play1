create or replace function public.game_submit_coin_purchase(p_amount bigint,p_receipt_path text,p_note text default '')
returns jsonb language plpgsql security definer set search_path=public,storage,pg_temp as $$
declare v_price bigint; v_id uuid; v_uid uuid:=auth.uid();
begin
 if v_uid is null or not public.game_is_active() then raise exception 'active_login_required'; end if;
 if p_amount is null or p_amount<1 or p_amount>1000000 then raise exception 'invalid_coin_amount'; end if;
 if p_receipt_path is null or left(p_receipt_path,37)<>v_uid::text||'/' then raise exception 'invalid_receipt_path'; end if;
 if not exists(select 1 from storage.objects where bucket_id='game-receipts' and name=p_receipt_path) then raise exception 'receipt_not_found'; end if;
 select ceil(p_amount::numeric*price_per_100/100)::bigint into v_price from public.game_coin_shop_settings where id=true;
 if v_price is null or v_price<1 then raise exception 'coin_shop_unavailable'; end if;
 insert into public.game_coin_requests(user_id,amount,note,status,reviewed_by,price_toman,receipt_path)
 values(v_uid,p_amount,left(coalesce(p_note,''),160),'pending',null,v_price,p_receipt_path) returning id into v_id;
 return jsonb_build_object('id',v_id,'amount',p_amount,'price_toman',v_price,'status','pending');
end $$;
revoke all on function public.game_submit_coin_purchase(bigint,text,text) from public,anon;
grant execute on function public.game_submit_coin_purchase(bigint,text,text) to authenticated;