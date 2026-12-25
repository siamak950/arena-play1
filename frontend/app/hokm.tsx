import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { supabase } from "../src/lib/supabase";

type Room = { id: string; code: string; status: string; owner_id: string; player_count?: number; entry_fee: number; target_hands: number; pot: number };
type Player = { seat: number; user_id: string | null; username: string; display_name: string; team: number; connected: boolean; is_bot: boolean; coins: number; count: number };
type GameState = { room: any; players: Player[]; my_seat: number; my_hand: string[] };

const SUITS = [{id:"S",label:"♠ پیک"},{id:"H",label:"♥ دل"},{id:"D",label:"♦ خشت"},{id:"C",label:"♣ گشنیز"}];
const cardLabel = (card: string) => {
  const rank: Record<string,string> = {T:"۱۰",J:"سرباز",Q:"بی‌بی",K:"شاه",A:"آس"};
  const suit: Record<string,string> = {S:"♠",H:"♥",D:"♦",C:"♣"};
  return (rank[card.slice(1)] || card.slice(1)) + " " + (suit[card[0]] || card[0]);
};

export default function HokmScreen() {
  const router = useRouter();
  const [userId,setUserId] = useState("");
  const [profile,setProfile] = useState<any>(null);
  const [rooms,setRooms] = useState<Room[]>([]);
  const [roomId,setRoomId] = useState("");
  const [game,setGame] = useState<GameState|null>(null);
  const [code,setCode] = useState("");
  const [fee,setFee] = useState("10");
  const [target,setTarget] = useState(3);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const busyRef = useRef(false);

  const rpc = useCallback(async (name:string,args:Record<string,any>={}) => {
    const {data,error} = await supabase.rpc(name,args);
    if(error) throw error;
    return data;
  },[]);

  const loadProfile = useCallback(async () => {
    const {data:{user}} = await supabase.auth.getUser();
    if(!user){ router.replace("/"); return; }
    setUserId(user.id);
    const {data,error} = await supabase.from("game_profiles").select("username,display_name,coins,status").eq("id",user.id).single();
    if(error) throw error;
    setProfile(data);
  },[router]);

  const loadRooms = useCallback(async () => {
    const data = await rpc("hokm_list_rooms");
    setRooms(Array.isArray(data) ? data.map((x:any)=>({...x,id:x.room_id,player_count:x.players})) : []);
  },[rpc]);

  const loadState = useCallback(async (id:string) => {
    const data = await rpc("hokm_get_state",{p_room:id});
    setGame(data as GameState);
    const {data:{user}} = await supabase.auth.getUser();
    if(user) {
      const {data:p} = await supabase.from("game_profiles").select("username,display_name,coins,status").eq("id",user.id).single();
      if(p) setProfile(p);
    }
    return data as GameState;
  },[rpc]);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({data}) => {
      if(!alive) return;
      if(!data.session){ router.replace("/"); return; }
      loadProfile().then(loadRooms).catch(e=>setMessage(e.message || "خطا در دریافت حساب"));
    });
    const {data:listener} = supabase.auth.onAuthStateChange((_event,session) => {
      if(!session) router.replace("/");
    });
    return () => { alive=false; listener.subscription.unsubscribe(); };
  },[loadProfile,loadRooms,router]);

  useEffect(() => {
    if(!roomId) return;
    let active = true;
    const tick = async () => {
      if(busyRef.current || !active) return;
      try {
        const s = await loadState(roomId);
        if(!active) return;
        await rpc("hokm_heartbeat",{p_room:roomId}).catch(()=>{});
        const botAtTurn = s.players?.some(p=>p.seat===s.room?.turn_seat && p.is_bot);
        const botHakim = s.players?.some(p=>p.seat===s.room?.hakim_seat && p.is_bot);
        if((s.room?.status==="playing" && botAtTurn) || (s.room?.status==="choosing_trump" && botHakim)) {
          await rpc("hokm_bot_auto",{p_room:roomId});
          if(active) await loadState(roomId);
        }
      } catch(e:any) {
        if(active) setMessage(e.message || "ارتباط با بازی قطع شد");
      }
    };
    tick();
    const timer=setInterval(tick,1800);
    return ()=>{active=false;clearInterval(timer);};
  },[roomId,loadState,rpc]);

  const action = async (fn:()=>Promise<any>, success?:string) => {
    if(busyRef.current) return;
    busyRef.current=true; setBusy(true); setMessage("");
    try { await fn(); if(success) setMessage(success); }
    catch(e:any){ setMessage(e.message || "عملیات انجام نشد"); }
    finally { busyRef.current=false; setBusy(false); }
  };

  const createRoom = () => action(async()=>{
    const result=await rpc("hokm_create_room",{p_entry_fee:Math.max(1,Number(fee)||1),p_target_hands:target});
    setRoomId(result.room_id);
    await loadState(result.room_id);
    await loadRooms();
  },"اتاق ساخته شد.");

  const joinRoom = () => action(async()=>{
    const result=await rpc("hokm_join_room",{p_code:code.trim().toUpperCase()});
    setRoomId(result.room_id);
    await loadState(result.room_id);
    await loadRooms();
  },"وارد اتاق شدی.");

  const startRoom = () => action(async()=>{
    await rpc("hokm_start_room",{p_room:roomId});
    await loadState(roomId);
    await loadRooms();
  },"بازی شروع شد.");

  const leaveRoom = () => action(async()=>{
    await rpc("hokm_leave_room",{p_room:roomId});
    setRoomId(""); setGame(null); await loadRooms(); await loadProfile();
  },"از اتاق خارج شدی.");

  const chooseTrump = (suit:string) => action(async()=>{
    await rpc("hokm_choose_trump",{p_room:roomId,p_suit:suit});
    await loadState(roomId);
  });

  const playCard = (card:string) => action(async()=>{
    await rpc("hokm_play_card",{p_room:roomId,p_card:card});
    await loadState(roomId);
  });

  const signOut = () => action(async()=>{ await supabase.auth.signOut(); router.replace("/"); });

  const me = game?.players?.find(p=>p.seat===game.my_seat);
  const isOwner = game?.room?.owner_id===userId;
  const isMyTurn = game?.room?.turn_seat===game?.my_seat;
  const ownHands = me?.team===2 ? game?.room?.team2_hands : game?.room?.team1_hands;
  const opponentHands = me?.team===2 ? game?.room?.team1_hands : game?.room?.team2_hands;

  return <View style={s.page}>
    <View style={s.top}>
      <View><Text style={s.brand}>حکم پادشاهی</Text><Text style={s.sub}>{profile?.display_name || profile?.username || "بازیکن"}</Text></View>
      <View style={s.wallet}><Text style={s.walletLabel}>کیف پول مرکزی</Text><Text style={s.coins}>{Number(profile?.coins||0).toLocaleString("fa-IR")} سکه</Text></View>
    </View>
    {!!message && <Text style={s.message}>{message}</Text>}
    {busy && <ActivityIndicator color="#e5c34d" style={{margin:8}}/>}

    {!roomId ? <ScrollView contentContainerStyle={s.content}>
      <Text style={s.heading}>ورود به بازی آنلاین</Text>
      <View style={s.card}>
        <Text style={s.label}>ساخت اتاق جدید</Text>
        <TextInput value={fee} onChangeText={setFee} keyboardType="number-pad" placeholder="ورودی سکه" placeholderTextColor="#87918a" style={s.input}/>
        <View style={s.row}>
          {[3,5,7].map(n=><Pressable key={n} onPress={()=>setTarget(n)} style={[s.choice,target===n&&s.choiceOn]}><Text style={s.choiceText}>{n} دست</Text></Pressable>)}
        </View>
        <Pressable onPress={createRoom} disabled={busy} style={s.primary}><Text style={s.primaryText}>ساخت اتاق با ربات‌ها</Text></Pressable>
      </View>
      <View style={s.card}>
        <Text style={s.label}>ورود با کد اتاق</Text>
        <TextInput value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="کد اتاق" placeholderTextColor="#87918a" style={s.input}/>
        <Pressable onPress={joinRoom} disabled={busy || !code.trim()} style={s.secondary}><Text style={s.primaryText}>ورود به اتاق</Text></Pressable>
      </View>
      <View style={s.card}>
        <View style={s.rowBetween}><Text style={s.label}>اتاق‌های منتظر</Text><Pressable onPress={()=>loadRooms().catch(e=>setMessage(e.message))}><Text style={s.link}>به‌روزرسانی</Text></Pressable></View>
        {rooms.length===0?<Text style={s.muted}>اتاق فعالی برای ورود وجود ندارد.</Text>:rooms.map(r=><View key={r.id} style={s.roomRow}>
          <View><Text style={s.roomCode}>اتاق {r.code}</Text><Text style={s.muted}>ورودی {r.entry_fee} سکه · {r.player_count||0}/4 بازیکن</Text></View>
          <Pressable onPress={()=>{setCode(r.code);action(async()=>{const x=await rpc("hokm_join_room",{p_code:r.code});setRoomId(x.room_id);await loadState(x.room_id);});}} style={s.smallBtn}><Text style={s.smallBtnText}>ورود</Text></Pressable>
        </View>)}
      </View>
      <Pressable onPress={signOut}><Text style={s.logout}>خروج از حساب</Text></Pressable>
    </ScrollView> : <ScrollView contentContainerStyle={s.content}>
      <View style={s.card}>
        <View style={s.rowBetween}><Text style={s.heading}>اتاق {game?.room?.code || "..."}</Text><Pressable onPress={leaveRoom}><Text style={s.link}>خروج از اتاق</Text></Pressable></View>
        <Text style={s.muted}>وضعیت: {game?.room?.status==="waiting"?"در انتظار":game?.room?.status==="choosing_trump"?"انتخاب حکم":game?.room?.status==="playing"?"در حال بازی":game?.room?.status==="finished"?"پایان بازی":game?.room?.status}</Text>
        <Text style={s.coins}>جایزه اتاق: {Number(game?.room?.pot||0).toLocaleString("fa-IR")} سکه</Text>
        <View style={s.players}>
          {[0,1,2,3].map(seat=>{
            const p=game?.players?.find(x=>x.seat===seat);
            return <View key={seat} style={[s.player,seat===game?.my_seat&&s.playerMe]}>
              <Text style={s.playerName}>{p?.display_name||p?.username||"صندلی خالی"}</Text>
              <Text style={s.muted}>{p?.is_bot?"ربات":p?.user_id===userId?"شما":p?"بازیکن":"—"}</Text>
              <Text style={s.muted}>{p?.count??0} کارت</Text>
            </View>;
          })}
        </View>
        {game?.room?.status==="waiting" && isOwner && <Pressable onPress={startRoom} disabled={busy} style={s.primary}><Text style={s.primaryText}>شروع بازی</Text></Pressable>}
        {game?.room?.status==="waiting" && !isOwner && <Text style={s.muted}>منتظر شروع بازی توسط سازنده اتاق بمان.</Text>}
      </View>

      {game?.room?.status==="choosing_trump" && <View style={s.card}>
        <Text style={s.heading}>انتخاب حکم</Text>
        {game.room.hakim_seat===game.my_seat ? <View style={s.row}>{SUITS.map(x=><Pressable key={x.id} onPress={()=>chooseTrump(x.id)} style={s.choice}><Text style={s.choiceText}>{x.label}</Text></Pressable>)}</View> : <Text style={s.muted}>حاکم در حال انتخاب حکم است.</Text>}
      </View>}

      {game?.room?.status==="playing" && <View style={s.card}>
        <Text style={s.heading}>{isMyTurn?"نوبت شماست":"در انتظار نوبت"}</Text>
        <Text style={s.muted}>حکم: {SUITS.find(x=>x.id===game.room.trump_suit)?.label || "—"} · دست {game.room.hand_no} · دور {game.room.trick_no}</Text>
        <Text style={s.muted}>امتیاز دست‌ها: تیم شما {ownHands} - {opponentHands} تیم رقیب</Text>
        <View style={s.cards}>{(game.my_hand||[]).map(card=><Pressable key={card} disabled={!isMyTurn||busy} onPress={()=>playCard(card)} style={[s.playCard,!isMyTurn&&s.cardDisabled]}><Text style={[s.cardText,["H","D"].includes(card[0])&&s.red]}>{cardLabel(card)}</Text></Pressable>)}</View>
        {isMyTurn&&<Text style={s.muted}>برای بازی، یکی از کارت‌های خود را انتخاب کن.</Text>}
      </View>}

      {game?.room?.status==="finished" && <View style={s.card}>
        <Text style={s.heading}>بازی به پایان رسید</Text>
        <Text style={s.coins}>{game.room.winner_team===me?.team?"تیم شما برنده شد":"تیم مقابل برنده شد"}</Text>
        <Pressable onPress={leaveRoom} style={s.primary}><Text style={s.primaryText}>بازگشت به لابی</Text></Pressable>
      </View>}
    </ScrollView>}
  </View>;
}

const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101411",paddingTop:38},top:{paddingHorizontal:18,paddingBottom:14,flexDirection:"row",justifyContent:"space-between",alignItems:"center",borderBottomWidth:1,borderColor:"#303a33"},
 brand:{fontSize:23,fontWeight:"800",color:"#e5c34d",textAlign:"right"},sub:{color:"#c1c9c2",textAlign:"right",marginTop:3},wallet:{backgroundColor:"#1b211d",borderWidth:1,borderColor:"#59634c",borderRadius:10,padding:9,alignItems:"flex-end"},walletLabel:{color:"#aeb8af",fontSize:11},coins:{color:"#e5c34d",fontWeight:"800",fontSize:17,marginTop:4},
 content:{padding:16,gap:14,paddingBottom:40},heading:{fontSize:19,fontWeight:"800",color:"#f1e8c9",textAlign:"right"},card:{backgroundColor:"#1b211d",borderWidth:1,borderColor:"#3b493f",borderRadius:14,padding:15,gap:12},label:{fontSize:16,fontWeight:"700",color:"#e5c34d",textAlign:"right"},input:{height:48,borderWidth:1,borderColor:"#536057",borderRadius:9,paddingHorizontal:13,color:"#fff",backgroundColor:"#111713",textAlign:"right",fontSize:16},row:{flexDirection:"row",gap:8,flexWrap:"wrap",justifyContent:"flex-end"},rowBetween:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},choice:{borderWidth:1,borderColor:"#59634c",borderRadius:9,paddingVertical:10,paddingHorizontal:14,backgroundColor:"#252e28"},choiceOn:{backgroundColor:"#66551e",borderColor:"#e5c34d"},choiceText:{color:"#f2e8c8",fontWeight:"700"},primary:{backgroundColor:"#e5c34d",borderRadius:9,padding:14,alignItems:"center"},secondary:{backgroundColor:"#3b493f",borderRadius:9,padding:14,alignItems:"center"},primaryText:{color:"#111713",fontWeight:"800",fontSize:15},message:{color:"#f2d58f",textAlign:"center",paddingHorizontal:12,paddingTop:6},muted:{color:"#aab5ac",textAlign:"right",lineHeight:22},link:{color:"#e5c34d",fontWeight:"700"},roomRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingVertical:9,borderTopWidth:1,borderColor:"#303a33"},roomCode:{color:"#fff",fontWeight:"700",textAlign:"right"},smallBtn:{backgroundColor:"#e5c34d",borderRadius:8,paddingVertical:8,paddingHorizontal:14},smallBtnText:{color:"#111",fontWeight:"800"},logout:{color:"#b9c3ba",textAlign:"center",padding:14},players:{flexDirection:"row",flexWrap:"wrap",gap:8},player:{width:"48%",minHeight:82,backgroundColor:"#121814",borderWidth:1,borderColor:"#465348",borderRadius:10,padding:9,alignItems:"flex-end",justifyContent:"center"},playerMe:{borderColor:"#e5c34d",backgroundColor:"#292817"},playerName:{color:"#f1e8c9",fontWeight:"700",textAlign:"right"},cards:{flexDirection:"row",flexWrap:"wrap",justifyContent:"center",gap:7,marginTop:12},playCard:{minWidth:58,minHeight:84,backgroundColor:"#f8f3e7",borderRadius:8,alignItems:"center",justifyContent:"center",padding:7,borderWidth:1,borderColor:"#c9c1ae"},cardDisabled:{opacity:0.55},cardText:{color:"#202820",fontSize:15,fontWeight:"800"},red:{color:"#b52828"}
});
