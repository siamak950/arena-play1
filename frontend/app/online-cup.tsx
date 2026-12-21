import {useCallback,useEffect,useState} from "react";
import {Alert,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
type Player={user_id:string;username:string;cup:number|null;ready:boolean};
type Snap={room:{id:string;code:string;owner_id:string;capacity:number;bet:number;multiplier:number;status:string};players:Player[];round:{round_no:number;status:string;winning_cup:number|null;winners:string[]}|null};
export default function OnlineCup(){
 const router=useRouter();const [uid,setUid]=useState("");const [name,setName]=useState("");const [coins,setCoins]=useState(0);
 const [roomId,setRoomId]=useState("");const [joinCode,setJoinCode]=useState("");const [capacity,setCapacity]=useState(2);
 const [snap,setSnap]=useState<Snap|null>(null);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 const refresh=useCallback(async()=>{
  const {data:{session}}=await supabase.auth.getSession();if(!session){router.replace("/auth");return;}
  setUid(session.user.id);const {data:profile}=await supabase.from("game_profiles").select("username,coins").eq("id",session.user.id).maybeSingle();
  if(profile){setName(profile.username);setCoins(profile.coins);}
  if(roomId){const {data,error:e}=await supabase.rpc("game_room_snapshot",{p_room:roomId});if(e){setError(e.message);return;}setSnap(data as Snap);}
 },[roomId,router]);
 useEffect(()=>{void refresh();},[refresh]);
 useEffect(()=>{if(!roomId)return;const t=setInterval(()=>void refresh(),2500);return()=>clearInterval(t);},[roomId,refresh]);
 const act=async(fn:()=>Promise<any>)=>{if(busy)return;setBusy(true);setError("");try{const {data:{user},error:e}=await supabase.auth.getUser();if(e||!user)throw e||new Error("ابتدا وارد حساب شو");const r=await fn();if(r.error)throw r.error;await refresh();}catch(e:any){setError(e?.message||"خطا در اجرای عملیات");Alert.alert("خطا",e?.message||"عملیات انجام نشد");}finally{setBusy(false);}};
 const create=()=>act(async()=>{const c=Math.random().toString(36).slice(2,8).toUpperCase();const r=await supabase.rpc("game_create_room",{p_code:c,p_capacity:capacity,p_bet:10,p_multiplier:2});if(!r.error){setRoomId(r.data);setJoinCode(c);}return r;});
 const join=()=>act(async()=>{const r=await supabase.rpc("game_join_room",{p_code:joinCode.trim().toUpperCase()});if(!r.error)setRoomId(r.data);return r;});
 const choose=(cup:number)=>act(async()=>await supabase.rpc("game_submit_bet",{p_room:roomId,p_cup:cup}));
 const start=()=>act(async()=>await supabase.rpc("game_start_round",{p_room:roomId}));
 const finish=()=>act(async()=>await supabase.rpc("game_finish_round",{p_room:roomId}));
 const next=()=>act(async()=>await supabase.rpc("game_room_next_round",{p_room:roomId}));
 const leave=async()=>{if(busy)return;setBusy(true);try{const {error:e}=await supabase.rpc("game_leave_room",{p_room:roomId});if(e)throw e;setRoomId("");setSnap(null);setJoinCode("");}catch(e:any){Alert.alert("خطا",e?.message||"خروج انجام نشد");}finally{setBusy(false);}};
 const room=snap?.room;const me=snap?.players?.find(p=>p.user_id===uid);const owner=room?.owner_id===uid;
 const ready=!!snap?.players?.length&&snap.players.length===room?.capacity&&snap.players.every(p=>p.ready);
 return <ScrollView contentContainerStyle={s.page}>
 <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ بازگشت</Text></Pressable>
 <Text style={s.brand}>اتاق آنلاین توپ و لیوان</Text><Text style={s.sub}>{name||"بازیکن"} • موجودی: {coins} سکه</Text>
 {!room&&<><View style={s.panel}><Text style={s.heading}>ساخت اتاق</Text><View style={s.row}>{[2,5,10].map(n=><Pressable key={n} onPress={()=>setCapacity(n)} style={[s.small,n===capacity&&s.active]}><Text style={s.txt}>{n} نفر</Text></Pressable>)}</View><Pressable disabled={busy} onPress={create} style={s.button}><Text style={s.btnTxt}>ساخت اتاق جدید</Text></Pressable></View>
 <View style={s.panel}><Text style={s.heading}>ورود با کد</Text><TextInput value={joinCode} onChangeText={setJoinCode} autoCapitalize="characters" placeholder="کد دعوت" placeholderTextColor="#849187" style={s.input}/><Pressable disabled={busy||joinCode.trim().length<5} onPress={join} style={s.button}><Text style={s.btnTxt}>پیوستن</Text></Pressable></View></>}
 {room&&<><View style={s.panel}><Text style={s.heading}>کد دعوت: {room.code}</Text><Text style={s.txt}>وضعیت: {room.status==="waiting"?"در انتظار":room.status==="playing"?"در حال بازی":"پایان دور"}</Text><Text style={s.txt}>بازیکنان {snap?.players.length}/{room.capacity} • ورودی {room.bet} سکه</Text>
 {snap?.players.map(p=><Text key={p.user_id} style={s.player}>{p.username} {p.user_id===room.owner_id?"👑":""} {p.ready?"✓ آماده":"در انتظار انتخاب"}</Text>)}</View>
 {room.status==="waiting"&&!me?.ready&&<View style={s.panel}><Text style={s.heading}>یک جایگاه انتخاب کن</Text><View style={s.cups}>{Array.from({length:10},(_,i)=><Pressable key={i} disabled={busy} onPress={()=>choose(i)} style={s.cup}><Text style={s.txt}>{i+1}</Text></Pressable>)}</View><Text style={s.hint}>با انتخاب، ۱۰ سکه از موجودی کم می‌شود.</Text></View>}
 {room.status==="waiting"&&me?.ready&&<Text style={s.hint}>انتخاب ثبت شد. منتظر بقیه بازیکنان بمان.</Text>}
 {room.status==="waiting"&&owner&&<Pressable disabled={!ready||busy} onPress={start} style={[s.button,!ready&&s.disabled]}><Text style={s.btnTxt}>شروع دور</Text></Pressable>}
 {room.status==="playing"&&<View style={s.panel}><Text style={s.heading}>توپ در حال حرکت است…</Text><Text style={s.txt}>جایگاه تو: {me?.cup==null?"؟":me.cup+1}</Text>{owner&&<Pressable disabled={busy} onPress={finish} style={s.button}><Text style={s.btnTxt}>نمایش نتیجه و تسویه</Text></Pressable>}</View>}
 {room.status==="finished"&&<View style={s.panel}><Text style={s.heading}>نتیجه دور {snap?.round?.round_no}</Text><Text style={s.result}>جایگاه برنده: {snap?.round?.winning_cup==null?"؟":snap.round.winning_cup+1}</Text><Text style={s.txt}>{snap?.round?.winners?.includes(uid)?"تبریک! برنده شدی 🏆":"این دور برنده نشدی."}</Text>{owner&&<Pressable disabled={busy} onPress={next} style={s.button}><Text style={s.btnTxt}>دور بعدی</Text></Pressable>}</View>}
 <Pressable onPress={leave} disabled={busy} style={s.leave}><Text style={s.hint}>خروج از اتاق</Text></Pressable></>}
 {!!error&&<Text style={s.error}>{error}</Text>}<Text style={s.foot}>بازی آزمایشی با سکه داخلی، بدون پول واقعی</Text>
 </ScrollView>;
}
const s=StyleSheet.create({page:{flexGrow:1,backgroundColor:"#101411",padding:20,paddingTop:55,gap:14},back:{color:"#e5bd63"},brand:{color:"#e5bd63",fontSize:24,fontWeight:"900",textAlign:"center"},sub:{color:"#c8d0c8",textAlign:"center"},panel:{backgroundColor:"#1b241e",borderRadius:16,borderWidth:1,borderColor:"#344538",padding:16,gap:12},heading:{color:"#f4d58c",fontSize:18,fontWeight:"800",textAlign:"center"},txt:{color:"#c8d0c8",textAlign:"center"},row:{flexDirection:"row",justifyContent:"center",gap:10},small:{backgroundColor:"#344538",padding:12,borderRadius:10},active:{backgroundColor:"#a17b32"},button:{backgroundColor:"#d4aa52",padding:15,borderRadius:12,alignItems:"center"},btnTxt:{color:"#17150e",fontWeight:"900"},input:{backgroundColor:"#101411",borderColor:"#405743",borderWidth:1,borderRadius:10,padding:13,color:"#fff",textAlign:"center"},player:{color:"#e9ece5",textAlign:"center"},cups:{flexDirection:"row",flexWrap:"wrap",justifyContent:"center",gap:9},cup:{width:48,height:48,borderRadius:12,backgroundColor:"#344538",alignItems:"center",justifyContent:"center"},hint:{color:"#e5bd63",textAlign:"center"},result:{color:"#e5bd63",fontSize:24,fontWeight:"900",textAlign:"center"},disabled:{opacity:.4},leave:{padding:10,alignItems:"center"},error:{color:"#ff9999",textAlign:"center"},foot:{color:"#78847a",fontSize:11,textAlign:"center",paddingVertical:12}});
