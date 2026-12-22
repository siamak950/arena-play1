import {useCallback,useEffect,useRef,useState} from "react";
import {Alert,Animated,Easing,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
type Player={user_id:string;username:string;cup:number|null;ready:boolean};
type Snap={room:{id:string;code:string;owner_id:string;capacity:number;bet:number;multiplier:number;status:string};players:Player[];round:{round_no:number;status:string;winning_cup:number|null;winners:string[]}|null};
function BallDropBoard({targetCup,roundNo,onDone,animate=true}:{targetCup:number|null;roundNo:number;onDone:()=>void;animate?:boolean}){
 const pos=useRef(new Animated.ValueXY({x:0,y:-12})).current;
 const doneRef=useRef(onDone);doneRef.current=onDone;
 const [done,setDone]=useState(false);\n const [boardWidth,setBoardWidth]=useState(300);
 useEffect(()=>{
  if(targetCup===null||targetCup<0||targetCup>9)return;
  if(!animate){pos.setValue({x:((targetCup+.5)/10-.5)*boardWidth,y:278});setDone(true);return;}
  let cancelled=false;setDone(false);pos.setValue({x:0,y:-12});
  const wait=(animation:Animated.CompositeAnimation)=>new Promise<void>(resolve=>animation.start(()=>resolve()));
  (async()=>{
   const finalX=((targetCup+.5)/10-.5)*boardWidth;
   for(let row=0;row<8;row++){
    if(cancelled)return;
    const progress=(row+1)/8;
    const drift=Math.sin((row+1)*1.45)*19*(1-progress);
    const collisionSide=(row%2===0?1:-1);
    const impact=collisionSide*(row%3===0?11:6)*(1-progress);
    const x=finalX*progress+drift+impact;
    const y=22+(row+1)*31;
    await wait(Animated.parallel([
     Animated.timing(pos.x,{toValue:x,duration:430,easing:Easing.inOut(Easing.sin),useNativeDriver:false}),
     Animated.timing(pos.y,{toValue:y,duration:430,easing:Easing.inOut(Easing.sin),useNativeDriver:false})
    ]));
    if([1,4,6].includes(row)){
     await wait(Animated.sequence([
      Animated.timing(pos.y,{toValue:y+7,duration:140,useNativeDriver:false}),
      Animated.spring(pos.y,{toValue:y,speed:16,bounciness:7,useNativeDriver:false})
     ]));
    }
   }
   if(cancelled)return;
   await wait(Animated.spring(pos,{toValue:{x:finalX,y:278},speed:12,bounciness:4,useNativeDriver:false}));
   if(cancelled)return;setDone(true);doneRef.current();
  })();
  return()=>{cancelled=true;};
 },[targetCup,roundNo,animate,boardWidth]);
 return <View style={d.stage}>
  <View style={d.topline}><Text style={d.stageTitle}>میدان سقوط سه‌بعدی</Text><Text style={d.stageTag}>۳D • فنرهای جهنده</Text></View>
  <View style={d.board} onLayout={e=>setBoardWidth(e.nativeEvent.layout.width)}>
   {Array.from({length:8},(_,row)=><View key={row} style={d.pegRow}>
    {Array.from({length:row%2?9:10},(_,col)=>{
     const spring=(row*3+col)%5===0;
     return <View key={col} style={[d.peg,spring?d.springPeg:d.metalPeg]}>{spring?<View style={d.coil}><View style={d.coilBand}/><View style={d.coilBand}/><View style={d.coilBand}/></View>:<><View style={d.pegCore}/><View style={d.pegShine}/></>}</View>;
    })}
   </View>)}
   <Animated.View style={[d.ball,{transform:[{translateX:pos.x},{translateY:pos.y}]}]}><View style={d.ballShade}/><View style={d.ballShine}/><View style={d.ballCore}/></Animated.View>
  </View>
  <View style={d.cupRow}>{Array.from({length:10},(_,i)=><View key={i} style={[d.dropCup,done&&i===targetCup&&d.winningCup]}><View style={d.cupRim}/><Text style={[d.cupNo,done&&i===targetCup&&d.winningNo]}>{i+1}</Text></View>)}</View>
  <View style={d.legend}><Text style={d.legendText}>● میله فلزی</Text><Text style={d.springLegend}>◉ ضربه‌گیر فنری</Text><Text style={d.legendText}>{done?"توپ فرود آمد":"توپ بین میله‌ها در حرکته"}</Text></View>
 </View>;
}
export default function OnlineCup(){
 const router=useRouter();const [uid,setUid]=useState("");const [name,setName]=useState("");const [coins,setCoins]=useState(0);
 const [roomId,setRoomId]=useState("");const [joinCode,setJoinCode]=useState("");const [capacity,setCapacity]=useState(2);const [roomBet,setRoomBet]=useState(10);
 const [snap,setSnap]=useState<Snap|null>(null);const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [revealedCup,setRevealedCup]=useState<number|null>(null);const [revealedRound,setRevealedRound]=useState(0);const [dropDone,setDropDone]=useState(false);
 const refresh=useCallback(async()=>{
  const {data:{session}}=await supabase.auth.getSession();if(!session){router.replace("/auth");return;}
  setUid(session.user.id);const {data:profile}=await supabase.from("game_profiles").select("username,coins").eq("id",session.user.id).maybeSingle();
  if(profile){setName(profile.username);setCoins(profile.coins);}
  if(roomId){const {data,error:e}=await supabase.rpc("game_room_snapshot",{p_room:roomId});if(e){setError(e.message);return;}setSnap(data as Snap);}
 },[roomId,router]);
 useEffect(()=>{void refresh();},[refresh]);
 useEffect(()=>{if(!roomId)return;const t=setInterval(()=>void refresh(),2500);return()=>clearInterval(t);},[roomId,refresh]);
 useEffect(()=>{if(snap?.room.status==="waiting"){setRevealedCup(null);setDropDone(false);return;}if(!roomId||snap?.room.status!=="playing"||!snap.round?.round_no||revealedRound===snap.round.round_no)return;let live=true;supabase.rpc("game_room_reveal_target",{p_room:roomId}).then(({data,error:e})=>{if(!live)return;if(e){setError(e.message);return;}setRevealedCup(Number(data));setRevealedRound(snap.round!.round_no);});return()=>{live=false;};},[roomId,snap?.room.status,snap?.round?.round_no,revealedRound]);
 const act=async(fn:()=>Promise<any>)=>{if(busy)return;setBusy(true);setError("");try{const {data:{user},error:e}=await supabase.auth.getUser();if(e||!user)throw e||new Error("ابتدا وارد حساب شو");const r=await fn();if(r.error)throw r.error;await supabase.rpc("game_track_action",{p_action:"game_submit"});await refresh();}catch(e:any){setError(e?.message||"خطا در اجرای عملیات");Alert.alert("خطا",e?.message||"عملیات انجام نشد");}finally{setBusy(false);}};
 const create=()=>act(async()=>{const c=Math.random().toString(36).slice(2,8).toUpperCase();const r=await supabase.rpc("game_create_room",{p_code:c,p_capacity:capacity,p_bet:roomBet,p_multiplier:2});if(!r.error){setRoomId(r.data);setJoinCode(c);}return r;});
 const join=()=>act(async()=>{const r=await supabase.rpc("game_join_room",{p_code:joinCode.trim().toUpperCase()});if(!r.error)setRoomId(r.data);return r;});
 const choose=(cup:number)=>act(async()=>await supabase.rpc("game_submit_bet",{p_room:roomId,p_cup:cup}));
 const start=()=>act(async()=>await supabase.rpc("game_start_round",{p_room:roomId}));
 const finish=()=>act(async()=>await supabase.rpc("game_finish_round",{p_room:roomId}));
 const onDropDone=()=>{setDropDone(true);};
 const next=()=>act(async()=>await supabase.rpc("game_room_next_round",{p_room:roomId}));
 const leave=async()=>{if(busy)return;setBusy(true);try{const {error:e}=await supabase.rpc("game_leave_room",{p_room:roomId});if(e)throw e;setRoomId("");setSnap(null);setJoinCode("");}catch(e:any){Alert.alert("خطا",e?.message||"خروج انجام نشد");}finally{setBusy(false);}};
 const room=snap?.room;const me=snap?.players?.find(p=>p.user_id===uid);const owner=room?.owner_id===uid;
 const ready=!!snap?.players?.length&&snap.players.length===room?.capacity&&snap.players.every(p=>p.ready);
 return <ScrollView contentContainerStyle={s.page}>
 <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ بازگشت</Text></Pressable>
 <Text style={s.brand}>اتاق آنلاین توپ و لیوان</Text><Text style={s.sub}>{name||"بازیکن"} • موجودی: {coins} سکه</Text>
 {!room&&<><View style={s.panel}><Text style={s.heading}>ساخت اتاق</Text><View style={s.row}>{[2,5,10].map(n=><Pressable key={n} onPress={()=>setCapacity(n)} style={[s.small,n===capacity&&s.active]}><Text style={s.txt}>{n} نفر</Text></Pressable>)}</View><Text style={s.txt}>مبلغ ورودی هر بازیکن</Text><View style={s.row}>{[5,10,25,50,100].map(n=><Pressable key={n} onPress={()=>setRoomBet(n)} style={[s.small,n===roomBet&&s.active]}><Text style={s.txt}>{n}</Text></Pressable>)}</View><Pressable disabled={busy||coins<roomBet} onPress={create} style={[s.button,coins<roomBet&&s.disabled]}><Text style={s.btnTxt}>ساخت اتاق • شرط {roomBet} سکه</Text></Pressable></View>
 <View style={s.panel}><Text style={s.heading}>ورود با کد</Text><TextInput value={joinCode} onChangeText={setJoinCode} autoCapitalize="characters" placeholder="کد دعوت" placeholderTextColor="#849187" style={s.input}/><Pressable disabled={busy||joinCode.trim().length<5} onPress={join} style={s.button}><Text style={s.btnTxt}>پیوستن</Text></Pressable></View></>}
 {room&&<><View style={s.panel}><Text style={s.heading}>کد دعوت: {room.code}</Text><Text style={s.txt}>وضعیت: {room.status==="waiting"?"در انتظار":room.status==="playing"?"در حال بازی":"پایان دور"}</Text><Text style={s.txt}>بازیکنان {snap?.players.length}/{room.capacity} • ورودی {room.bet} سکه</Text>
 {snap?.players.map(p=><Text key={p.user_id} style={s.player}>{p.username} {p.user_id===room.owner_id?"👑":""} {p.ready?"✓ آماده":"در انتظار انتخاب"}</Text>)}</View>
 {room.status==="waiting"&&!me?.ready&&<View style={s.panel}><Text style={s.heading}>یک جایگاه انتخاب کن</Text><View style={s.cups}>{Array.from({length:10},(_,i)=><Pressable key={i} disabled={busy} onPress={()=>choose(i)} style={s.cup}><Text style={s.txt}>{i+1}</Text></Pressable>)}</View><Text style={s.hint}>با انتخاب جایگاه، مبلغ ورودی {room.bet} سکه از موجودی کم می‌شود.</Text></View>}
 {room.status==="waiting"&&me?.ready&&<Text style={s.hint}>انتخاب ثبت شد. منتظر بقیه بازیکنان بمان.</Text>}
 {room.status==="waiting"&&owner&&<Pressable disabled={!ready||busy} onPress={start} style={[s.button,!ready&&s.disabled]}><Text style={s.btnTxt}>شروع دور</Text></Pressable>}
 {room.status==="playing"&&<View style={s.panel}><Text style={s.heading}>توپ شانسی در حال سقوط است</Text><Text style={s.txt}>انتخاب تو: {me?.cup==null?"؟":me.cup+1} • شرط: {room.bet} سکه</Text>{revealedCup===null?<Text style={s.hint}>در حال آماده‌سازی مسیر سقوط...</Text>:<BallDropBoard targetCup={revealedCup} roundNo={snap?.round?.round_no||0} onDone={onDropDone} animate/>}{owner&&dropDone&&<Pressable disabled={busy} onPress={finish} style={s.button}><Text style={s.btnTxt}>تسویه دور</Text></Pressable>}</View>}
 {room.status==="finished"&&<View style={s.panel}><Text style={s.heading}>نتیجه دور {snap?.round?.round_no}</Text><BallDropBoard targetCup={snap?.round?.winning_cup??revealedCup} roundNo={snap?.round?.round_no||0} onDone={()=>{}} animate={false}/><Text style={s.result}>جایگاه برنده: {snap?.round?.winning_cup==null?"؟":snap.round.winning_cup+1}</Text><Text style={s.txt}>{snap?.round?.winners?.includes(uid)?"تبریک! برنده شدی 🏆":"این دور برنده نشدی."}</Text>{owner&&<Pressable disabled={busy} onPress={next} style={s.button}><Text style={s.btnTxt}>دور بعدی</Text></Pressable>}</View>}
 <Pressable onPress={leave} disabled={busy} style={s.leave}><Text style={s.hint}>خروج از اتاق</Text></Pressable></>}
 {!!error&&<Text style={s.error}>{error}</Text>}<Text style={s.foot}>بازی آزمایشی با سکه داخلی، بدون پول واقعی</Text>
 </ScrollView>;
}
const d=StyleSheet.create({stage:{marginTop:14,backgroundColor:"#101a2b",borderRadius:20,borderWidth:1,borderColor:"#536b91",padding:12,overflow:"hidden",shadowColor:"#8fb7ec",shadowOpacity:.2,shadowRadius:14,elevation:9},topline:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},stageTitle:{color:"#f5d894",fontWeight:"900",fontSize:14},stageTag:{color:"#83b7e9",fontSize:10},board:{height:285,marginTop:8,justifyContent:"space-evenly",paddingHorizontal:2,transform:[{perspective:850},{rotateX:"3deg"}]},pegRow:{height:24,flexDirection:"row",justifyContent:"space-around",alignItems:"center"},peg:{width:13,height:19,borderRadius:7,alignItems:"center",justifyContent:"center",shadowColor:"#d8e9ff",shadowOpacity:.65,shadowRadius:5,elevation:8,overflow:"hidden"},metalPeg:{backgroundColor:"#718ba6",borderWidth:1,borderColor:"#e5f2ff",borderBottomWidth:3,borderBottomColor:"#35485d"},springPeg:{width:17,height:20,borderRadius:6,backgroundColor:"#a66b2b",borderWidth:1,borderColor:"#ffe0a0",borderBottomWidth:3,borderBottomColor:"#70451f"},pegCore:{width:5,height:5,borderRadius:4,backgroundColor:"#f8fbff",borderWidth:1,borderColor:"#8ca7c4"},pegShine:{position:"absolute",left:2,top:2,width:2,height:13,borderRadius:2,backgroundColor:"#eff8ff",opacity:.8},coil:{height:14,width:11,justifyContent:"space-around",alignItems:"center"},coilBand:{height:3,width:11,borderRadius:4,backgroundColor:"#fff0bd",borderWidth:1,borderColor:"#8b5929",transform:[{rotate:"-12deg"}]},ball:{position:"absolute",top:-4,left:"50%",marginLeft:-13,width:26,height:26,borderRadius:14,backgroundColor:"#e43d50",borderWidth:2,borderColor:"#ffb2b5",shadowColor:"#ff5365",shadowOpacity:.85,shadowRadius:10,elevation:15,overflow:"hidden"},ballShade:{position:"absolute",width:19,height:19,borderRadius:10,backgroundColor:"#a50f2a",right:1,bottom:1},ballShine:{position:"absolute",width:8,height:5,borderRadius:5,backgroundColor:"#fff",top:3,left:4},ballCore:{width:8,height:8,borderRadius:5,backgroundColor:"#ff6876",opacity:.7},cupRow:{flexDirection:"row",justifyContent:"space-between",gap:3,marginTop:0},dropCup:{flex:1,height:48,backgroundColor:"#9eafc2",borderWidth:1,borderColor:"#e8f2ff",borderBottomWidth:5,borderBottomColor:"#43566e",borderBottomLeftRadius:10,borderBottomRightRadius:10,borderTopLeftRadius:5,borderTopRightRadius:5,alignItems:"center",justifyContent:"center",shadowColor:"#000",shadowOpacity:.35,shadowRadius:5,elevation:5,overflow:"hidden"},cupRim:{position:"absolute",top:0,left:-1,right:-1,height:9,borderRadius:6,backgroundColor:"#f4f8ff",borderWidth:1,borderColor:"#fff",zIndex:2},cupInner:{position:"absolute",top:6,width:"76%",height:8,borderRadius:6,backgroundColor:"#26364c"},cupGloss:{position:"absolute",left:5,top:13,width:4,height:28,borderRadius:4,backgroundColor:"#fff",opacity:.55},cupNo:{color:"#e5efff",fontWeight:"900",fontSize:11},winningCup:{backgroundColor:"#9b6b25",borderColor:"#ffe0a0",borderBottomColor:"#704515"},winningNo:{color:"#fff5d5"},legend:{flexDirection:"row",justifyContent:"space-between",marginTop:10,flexWrap:"wrap",gap:6},legendText:{color:"#a8bbd5",fontSize:9},springLegend:{color:"#f2c56e",fontSize:9}});
const s=StyleSheet.create({page:{flexGrow:1,backgroundColor:"#101411",padding:20,paddingTop:55,gap:14},back:{color:"#e5bd63"},brand:{color:"#e5bd63",fontSize:24,fontWeight:"900",textAlign:"center"},sub:{color:"#c8d0c8",textAlign:"center"},panel:{backgroundColor:"#1b241e",borderRadius:16,borderWidth:1,borderColor:"#344538",padding:16,gap:12},heading:{color:"#f4d58c",fontSize:18,fontWeight:"800",textAlign:"center"},txt:{color:"#c8d0c8",textAlign:"center"},row:{flexDirection:"row",justifyContent:"center",gap:10},small:{backgroundColor:"#344538",padding:12,borderRadius:10},active:{backgroundColor:"#a17b32"},button:{backgroundColor:"#d4aa52",padding:15,borderRadius:12,alignItems:"center"},btnTxt:{color:"#17150e",fontWeight:"900"},input:{backgroundColor:"#101411",borderColor:"#405743",borderWidth:1,borderRadius:10,padding:13,color:"#fff",textAlign:"center"},player:{color:"#e9ece5",textAlign:"center"},cups:{flexDirection:"row",flexWrap:"wrap",justifyContent:"center",gap:9},cup:{width:48,height:48,borderRadius:12,backgroundColor:"#344538",alignItems:"center",justifyContent:"center"},hint:{color:"#e5bd63",textAlign:"center"},result:{color:"#e5bd63",fontSize:24,fontWeight:"900",textAlign:"center"},disabled:{opacity:.4},leave:{padding:10,alignItems:"center"},error:{color:"#ff9999",textAlign:"center"},foot:{color:"#78847a",fontSize:11,textAlign:"center",paddingVertical:12}});
