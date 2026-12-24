import React,{useCallback,useEffect,useMemo,useRef,useState} from "react";
import {ActivityIndicator,Pressable,ScrollView,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";

type MatchState={
 match_id:string;status:"waiting"|"active"|"finished"|"cancelled";player_one:string;player_two:string|null;
 turn_user_id:string|null;turn_no:number;total_turns:number;target_x:number;target_y:number;wind_x:number;wind_y:number;
 turn_deadline:string|null;player_one_score:number;player_two_score:number;winner_id:string|null;my_user_id:string;
 shots:{turn_no:number;user_id:string;score:number;timed_out:boolean}[];
};
type Aim={x:number;y:number};
export default function ClassicArchery(){
 const router=useRouter();
 const [userId,setUserId]=useState("");
 const [name,setName]=useState("کماندار");
 const [opponentName,setOpponentName]=useState("بازیکن آنلاین");
 const [coins,setCoins]=useState(0);
 const [matchId,setMatchId]=useState("");
 const [match,setMatch]=useState<MatchState|null>(null);
 const [loading,setLoading]=useState(true);
 const [joining,setJoining]=useState(false);
 const [shooting,setShooting]=useState(false);
 const [error,setError]=useState("");
 const [board,setBoard]=useState({width:0,height:0});
 const [aim,setAim]=useState<Aim|null>(null);
 const [clock,setClock]=useState(Date.now());
 const pollRef=useRef<ReturnType<typeof setInterval>|null>(null);

 useEffect(()=>{
  let alive=true;
  const init=async()=>{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session){router.replace("/auth" as never);return;}
   const {data,error:profileError}=await supabase.from("game_profiles").select("id,username,display_name,coins,status").eq("id",session.user.id).maybeSingle();
   if(!alive)return;
   if(profileError||!data||data.status!=="active"){setError("حساب فعال Arena Play پیدا نشد.");setLoading(false);return;}
   setUserId(data.id);setName(data.display_name||data.username||"کماندار");setCoins(Number(data.coins)||0);setLoading(false);
  };
  void init();
  const t=setInterval(()=>setClock(Date.now()),250);
  return()=>{alive=false;clearInterval(t);if(pollRef.current)clearInterval(pollRef.current);};
 },[]);

 const loadState=useCallback(async(id:string)=>{
  const {data,error:e}=await supabase.rpc("classic_archery_state",{p_match_id:id});
  if(e){setError(e.message||"دریافت وضعیت مسابقه ناموفق بود.");return;}
  if(data){setMatch(data as MatchState);setError("");}
 },[]);

 const startPolling=useCallback((id:string)=>{
  if(pollRef.current)clearInterval(pollRef.current);
  void loadState(id);
  pollRef.current=setInterval(()=>void loadState(id),850);
 },[loadState]);

 const joinQueue=async()=>{
  if(joining)return;
  setJoining(true);setError("");setAim(null);
  try{
   const {data,error:e}=await supabase.rpc("classic_archery_join");
   if(e)throw e;
   if(!data?.match_id)throw new Error("شناسه مسابقه از سرور دریافت نشد.");
   setMatchId(data.match_id);startPolling(data.match_id);
  }catch(e:any){setError(e?.message||"اتصال به صف مسابقه ناموفق بود.");}
  finally{setJoining(false);}
 };

 const shoot=async()=>{
  if(!match||!aim||shooting||match.status!=="active"||match.turn_user_id!==userId)return;
  setShooting(true);setError("");
  const x=Math.max(0,Math.min(1,aim.x/Math.max(1,board.width)));
  const y=Math.max(0,Math.min(1,aim.y/Math.max(1,board.height)));
  try{
   const {data,error:e}=await supabase.rpc("classic_archery_shoot",{p_match_id:match.match_id,p_aim_x:x,p_aim_y:y});
   if(e)throw e;
   if(data?.reason==="turn_expired")setError("زمان شلیک تمام شد؛ نوبت بعدی آغاز شد.");
   setAim(null);
   await loadState(match.match_id);
  }catch(e:any){setError(e?.message||"شلیک ثبت نشد.");}
  finally{setShooting(false);}
 };

 const cancelQueue=async()=>{
  if(!matchId)return;
  const {error:e}=await supabase.rpc("classic_archery_cancel_queue",{p_match_id:matchId});
  if(e){setError(e.message);return;}
  if(pollRef.current)clearInterval(pollRef.current);
  setMatch(null);setMatchId("");setAim(null);
 };

 const opponentId=match?(match.player_one===userId?match.player_two:match.player_one):null;
 useEffect(()=>{let live=true;if(!opponentId){setOpponentName("بازیکن آنلاین");return()=>{live=false;};}void supabase.from("game_profiles").select("display_name,username").eq("id",opponentId).maybeSingle().then(({data})=>{if(live&&data)setOpponentName(data.display_name||data.username||"بازیکن آنلاین");});return()=>{live=false;};},[opponentId]);
 const myTurn=!!match&&match.status==="active"&&match.turn_user_id===userId;
 const remaining=match?.turn_deadline?Math.max(0,Math.ceil((new Date(match.turn_deadline).getTime()-clock)/1000)):0;
 const myScore=match?(match.player_one===userId?match.player_one_score:match.player_two_score):0;
 const opponentScore=match?(match.player_one===userId?match.player_two_score:match.player_one_score):0;
 const winnerText=match?.winner_id===userId?"تو برنده شدی! 🏆":match?.winner_id?"حریفت برنده شد.":"مسابقه مساوی شد.";
 const targetX=match?match.target_x*board.width:0;
 const targetY=match?match.target_y*board.height:0;
 const windLabel=useMemo(()=>{
  if(!match)return "بدون باد";
  const n=Math.round(Math.abs(match.wind_x)*100);
  return n<1?"باد آرام":match.wind_x>0?"باد از راست "+n:"باد از چپ "+n;
 },[match?.wind_x]);

 if(loading)return <View style={s.loading}><ActivityIndicator color="#e7c46b" size="large"/><Text style={s.muted}>در حال اتصال به Arena Play…</Text></View>;

 return <View style={s.page}>
  <View style={s.header}>
   <Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backText}>‹</Text></Pressable>
   <View style={s.headText}><Text style={s.title}>کمانداران دوئل</Text><Text style={s.subtitle}>بازی آنلاین ۱ به ۱</Text></View>
   <View style={s.wallet}><Text style={s.coin}>◆</Text><Text style={s.walletText}>{coins.toLocaleString("fa-IR")}</Text></View>
  </View>

  {!match&&<ScrollView contentContainerStyle={s.lobby}>
   <View style={s.logo}><Text style={s.logoBow}>🏹</Text><Text style={s.logoTitle}>ARENA ARCHERS</Text><Text style={s.logoSub}>دوئل تیراندازی آنلاین</Text></View>
   <View style={s.infoCard}>
    <Text style={s.infoTitle}>قوانین مسابقه</Text>
    <Text style={s.infoLine}>• دو بازیکن به‌صورت نوبتی رقابت می‌کنند.</Text>
    <Text style={s.infoLine}>• هر بازیکن ۵ تیر دارد و برای هر نوبت ۱۲ ثانیه فرصت دارد.</Text>
    <Text style={s.infoLine}>• باد روی مسیر تیر اثر می‌گذارد؛ مرکز سیبل امتیاز بیشتری دارد.</Text>
    <Text style={s.infoLine}>• ورود رایگان است و سکه‌ای از کیف پول کم نمی‌شود.</Text>
   </View>
   <Pressable disabled={joining} onPress={joinQueue} style={[s.primary,joining&&s.disabled]}>
    {joining?<ActivityIndicator color="#1a211b"/>:<Text style={s.primaryText}>⚔  ورود به صف رقابت</Text>}
   </Pressable>
   {error?<Text style={s.error}>{error}</Text>:null}
   <Text style={s.note}>با حساب اصلی Arena Play وارد می‌شوی؛ کیف پول و نام کاربری مشترک است.</Text>
  </ScrollView>}

  {match&&<View style={s.game}>
   <View style={s.scoreRow}>
    <View style={s.playerBox}><Text style={s.playerLabel}>تو</Text><Text style={s.score}>{myScore}</Text><Text style={s.playerName}>{name}</Text></View>
    <View style={s.vs}><Text style={s.vsText}>VS</Text><Text style={s.turnNo}>{Math.min(match.turn_no,10)} / 10</Text></View>
    <View style={s.playerBox}><Text style={s.playerLabel}>حریف</Text><Text style={s.score}>{opponentScore}</Text><Text style={s.playerName}>{opponentName}</Text></View>
   </View>

   {match.status==="waiting"&&<View style={s.waitBox}><ActivityIndicator color="#e7c46b" size="large"/><Text style={s.waitTitle}>در انتظار حریف…</Text><Text style={s.muted}>به‌محض ورود بازیکن دیگر، دوئل آغاز می‌شود.</Text><Pressable onPress={cancelQueue} style={s.secondary}><Text style={s.secondaryText}>لغو انتظار</Text></Pressable></View>}

   {match.status==="active"&&<>
    <View style={s.wind}><Text style={s.windText}>🍃 {windLabel}  ·  {remaining.toLocaleString("fa-IR")} ثانیه</Text></View>
    <View style={s.board} onLayout={e=>setBoard({width:e.nativeEvent.layout.width,height:e.nativeEvent.layout.height})}
      onStartShouldSetResponder={()=>myTurn}
      onMoveShouldSetResponder={()=>myTurn}
      onResponderGrant={e=>setAim({x:e.nativeEvent.locationX,y:e.nativeEvent.locationY})}
      onResponderMove={e=>setAim({x:e.nativeEvent.locationX,y:e.nativeEvent.locationY})}>
      <View style={s.sky}/>
      <View style={s.ground}/>
      <View style={[s.targetStand,{left:targetX-2.5,top:targetY+40,height:Math.max(0,board.height-targetY-40-board.height*.22)}]}/>
      <View style={[s.target,{left:targetX-43,top:targetY-43}]}>
       <View style={[s.ring,{width:86,height:86,borderRadius:43,borderColor:"#fff",backgroundColor:"#e9e1c8"}]}>
        <View style={[s.ring,{width:68,height:68,borderRadius:34,borderColor:"#d83b35",backgroundColor:"#d83b35"}]}>
         <View style={[s.ring,{width:48,height:48,borderRadius:24,borderColor:"#f2d34f",backgroundColor:"#f2d34f"}]}>
          <View style={[s.ring,{width:27,height:27,borderRadius:14,borderColor:"#d83b35",backgroundColor:"#d83b35"}]}>
           <View style={[s.ring,{width:9,height:9,borderRadius:5,borderColor:"#fff",backgroundColor:"#fff"}]}/>
          </View>
         </View>
        </View>
       </View>
      </View>
      {aim&&<View pointerEvents="none" style={[s.crosshair,{left:aim.x-13,top:aim.y-13}]}><View style={s.crossH}/><View style={s.crossV}/><View style={s.crossDot}/></View>}
      <View pointerEvents="none" style={s.boardHint}><Text style={s.boardHintText}>{myTurn?"روی صفحه لمس کن و نشانه بگیر":"نوبت حریف است"}</Text></View>
      <Text style={s.bowEmoji}>🏹</Text>
    </View>
    <View style={s.actionRow}>
     <Text style={s.turnMessage}>{myTurn?"نوبت توست، نشانه بگیر!":"در انتظار شلیک حریف…"}</Text>
     <Pressable disabled={!myTurn||!aim||shooting} onPress={shoot} style={[s.fire,myTurn&&aim&&s.fireReady]}>
      {shooting?<ActivityIndicator color="#20190d"/>:<Text style={s.fireText}>شلیک</Text>}
     </Pressable>
    </View>
   </>}

   {match.status==="finished"&&<View style={s.resultBox}><Text style={s.resultTitle}>{winnerText}</Text><Text style={s.resultScore}>{myScore}  :  {opponentScore}</Text><Text style={s.muted}>نتیجه مسابقه در سرور ثبت شد.</Text><Pressable onPress={()=>{setMatch(null);setMatchId("");setAim(null);if(pollRef.current)clearInterval(pollRef.current);}} style={s.primary}><Text style={s.primaryText}>بازگشت به سالن بازی</Text></Pressable></View>}
   {error?<Text style={s.error}>{error}</Text>:null}
  </View>}
 </View>;
}

const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101a17",paddingTop:8},loading:{flex:1,backgroundColor:"#101a17",alignItems:"center",justifyContent:"center",gap:12},muted:{color:"#a8b7ae",fontSize:12,textAlign:"center"},
 header:{height:62,flexDirection:"row",alignItems:"center",paddingHorizontal:14,borderBottomWidth:1,borderColor:"#394b3e",gap:10},back:{width:38,height:38,borderRadius:12,backgroundColor:"#24392d",alignItems:"center",justifyContent:"center"},backText:{fontSize:32,color:"#e7c46b",lineHeight:34},headText:{flex:1,alignItems:"flex-end"},title:{fontSize:18,fontWeight:"900",color:"#f1dfb1"},subtitle:{fontSize:10,color:"#9daf9f",marginTop:2},wallet:{flexDirection:"row",gap:6,alignItems:"center",backgroundColor:"#302b1d",borderRadius:18,paddingHorizontal:12,paddingVertical:8},coin:{color:"#f2c64f",fontSize:14},walletText:{color:"#f2d88a",fontWeight:"900",fontSize:12},
 lobby:{padding:18,gap:16,flexGrow:1,justifyContent:"center"},logo:{alignItems:"center",paddingVertical:16},logoBow:{fontSize:66},logoTitle:{fontSize:24,color:"#e5c46b",fontWeight:"900",letterSpacing:2,marginTop:5},logoSub:{fontSize:13,color:"#b5c6b7",marginTop:7},infoCard:{backgroundColor:"#1a2c23",borderColor:"#465c42",borderWidth:1,borderRadius:18,padding:16,gap:9},infoTitle:{fontSize:16,color:"#f0d99d",fontWeight:"900",textAlign:"right",marginBottom:3},infoLine:{fontSize:12,color:"#d1ddd2",textAlign:"right",lineHeight:22},primary:{minHeight:54,borderRadius:15,backgroundColor:"#e4bf5d",alignItems:"center",justifyContent:"center",padding:12},primaryText:{color:"#1a211b",fontSize:15,fontWeight:"900"},disabled:{opacity:.6},error:{color:"#ff9a8b",fontSize:12,textAlign:"center",marginTop:8},note:{fontSize:11,color:"#8da295",textAlign:"center",lineHeight:19},
 game:{flex:1,paddingHorizontal:12,paddingTop:10,paddingBottom:16},scoreRow:{height:86,flexDirection:"row",alignItems:"center",justifyContent:"space-between",backgroundColor:"#1a2c23",borderRadius:16,borderWidth:1,borderColor:"#4c6048",paddingHorizontal:10},playerBox:{flex:1,alignItems:"center"},playerLabel:{fontSize:10,color:"#a9bca9"},score:{fontSize:26,fontWeight:"900",color:"#f0d37a"},playerName:{fontSize:11,color:"#e3e8dd"},vs:{width:50,alignItems:"center"},vsText:{fontSize:15,fontWeight:"900",color:"#e5c46b"},turnNo:{fontSize:10,color:"#a5b2a5",marginTop:4},waitBox:{flex:1,alignItems:"center",justifyContent:"center",gap:14},waitTitle:{fontSize:20,color:"#f0d99d",fontWeight:"900"},secondary:{borderWidth:1,borderColor:"#9b7950",paddingHorizontal:22,paddingVertical:10,borderRadius:12,marginTop:8},secondaryText:{color:"#e7cda0",fontWeight:"800"},
 wind:{alignItems:"center",paddingVertical:10},windText:{color:"#c8d7c5",fontSize:12},board:{flex:1,minHeight:250,maxHeight:500,borderRadius:20,overflow:"hidden",borderWidth:2,borderColor:"#71815b",backgroundColor:"#b7cba0",position:"relative"},sky:{...StyleSheet.absoluteFillObject,backgroundColor:"#8ba9a0"},ground:{position:"absolute",left:0,right:0,bottom:0,height:"22%",backgroundColor:"#45634b",borderTopWidth:3,borderColor:"#a5a66e"},targetStand:{position:"absolute",width:5,backgroundColor:"#73563a"},target:{position:"absolute",width:86,height:86,alignItems:"center",justifyContent:"center"},ring:{position:"absolute",borderWidth:5,backgroundColor:"#f5f0d8"},crosshair:{position:"absolute",width:26,height:26,borderWidth:1,borderColor:"#e8f4e8",borderRadius:13,alignItems:"center",justifyContent:"center"},crossH:{position:"absolute",width:26,height:1,backgroundColor:"#e8f4e8"},crossV:{position:"absolute",height:26,width:1,backgroundColor:"#e8f4e8"},crossDot:{width:4,height:4,borderRadius:2,backgroundColor:"#e8f4e8"},boardHint:{position:"absolute",top:10,left:10,right:10,alignItems:"center"},boardHintText:{color:"#17251c",fontSize:11,fontWeight:"900",backgroundColor:"#f0e6c8cc",paddingHorizontal:12,paddingVertical:6,borderRadius:14},bowEmoji:{position:"absolute",bottom:8,left:12,fontSize:38},
 actionRow:{paddingTop:10,gap:9},turnMessage:{textAlign:"center",color:"#d4e0d4",fontSize:12},fire:{height:50,borderRadius:14,backgroundColor:"#65705f",alignItems:"center",justifyContent:"center"},fireReady:{backgroundColor:"#e6bf58"},fireText:{color:"#1c2118",fontWeight:"900",fontSize:16},
 resultBox:{flex:1,alignItems:"center",justifyContent:"center",gap:14},resultTitle:{fontSize:22,fontWeight:"900",color:"#f2d68c",textAlign:"center"},resultScore:{fontSize:42,color:"#fff",fontWeight:"900"}
});
