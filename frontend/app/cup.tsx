import {useEffect,useRef,useState} from "react";
import {Alert,Animated,Easing,Pressable,ScrollView,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
const bets=[5,10,25,50,100];
function Ball(){return <View style={s.ball}><View style={s.ballShade}/><View style={s.ballShine}/><View style={s.ballCore}/></View>}
function CupShape({active,win}:{active:boolean;win:boolean}){return <View style={[s.cupBody,active&&s.cupActive,win&&s.cupWin]}><View style={s.cupLip}/><View style={s.cupInside}/><View style={s.cupReflection}/><View style={s.cupBase}/></View>}
export default function Cup(){
 const router=useRouter();const [chosen,setChosen]=useState<number|null>(null);const [target,setTarget]=useState<number|null>(null);
 const [bet,setBet]=useState(10);const [coins,setCoins]=useState(0);const [phase,setPhase]=useState<"ready"|"dropping"|"result">("ready");
 const [message,setMessage]=useState("یک لیوان را انتخاب کن، مبلغ بازی را تعیین کن و شروع بزن.");
 const pos=useRef(new Animated.ValueXY({x:0,y:-10})).current;
 useEffect(()=>{supabase.auth.getUser().then(async({data})=>{if(data.user){const {data:p}=await supabase.from("game_profiles").select("coins").eq("id",data.user.id).maybeSingle();if(p)setCoins(Number(p.coins)||0);}});},[]);
 const run=async()=>{
  if(chosen===null){Alert.alert("انتخاب لیوان","اول یکی از پنج لیوان را انتخاب کن.");return;}
  if(phase==="dropping")return;
  setPhase("dropping");setTarget(null);setMessage("توپ وارد مسیر شده...");
  const {data,error}=await supabase.rpc("game_solo_cup_play",{p_bet:bet,p_cup:chosen});
  if(error){setPhase("ready");setMessage("شرط ثبت نشد.");Alert.alert("خطا",error.message==="insufficient_coins"?"سکه کافی نداری.":error.message);return;}
  const result=Number(data.target);setCoins(Number(data.balance)||0);
  pos.setValue({x:0,y:-12});
  const wait=(a:Animated.CompositeAnimation)=>new Promise<void>(resolve=>a.start(()=>resolve()));
  const finalX=(result-2)*62;
  for(let row=0;row<8;row++){
   const p=(row+1)/8;const drift=Math.sin((row+1)*1.5)*22*(1-p);
   const x=finalX*p+drift;const y=12+(row+1)*29;
   await wait(Animated.parallel([
    Animated.timing(pos.x,{toValue:x,duration:210,easing:Easing.out(Easing.cubic),useNativeDriver:false}),
    Animated.timing(pos.y,{toValue:y,duration:210,easing:Easing.inOut(Easing.quad),useNativeDriver:false})
   ]));
  }
  await wait(Animated.spring(pos,{toValue:{x:finalX,y:242},speed:13,bounciness:7,useNativeDriver:false}));
  setTarget(result);setPhase("result");setMessage(data.won?"درست حدس زدی! جایزه ۴ برابر شرط به حسابت واریز شد 🏆":"توپ زیر لیوان دیگری افتاد. این دور را باختی.");
 };
 const reset=()=>{setChosen(null);setTarget(null);setPhase("ready");pos.setValue({x:0,y:-12});setMessage("لیوان بعدی را انتخاب کن.");};
 return <ScrollView contentContainerStyle={s.page}>
  <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ بازگشت</Text></Pressable>
  <Text style={s.brand}>ARENA • توپ و لیوان</Text>
  <View style={s.wallet}><Text style={s.walletLabel}>موجودی سکه</Text><Text style={s.walletValue}>✦ {coins.toLocaleString("fa-IR")}</Text></View>
  <View style={s.panel}>
   <Text style={s.label}>مبلغ شرط</Text><View style={s.betRow}>{bets.map(v=><Pressable key={v} onPress={()=>setBet(v)} style={[s.betChip,bet===v&&s.betSelected]}><Text style={[s.betText,bet===v&&s.betTextOn]}>{v}</Text></Pressable>)}</View>
   <Text style={s.multiplier}>در صورت برد: ۴ برابر مبلغ شرط</Text>
  </View>
  <View style={s.stage}>
   <View style={s.stageHeader}><Text style={s.stageTitle}>میز بازی</Text><Text style={s.stageCaption}>۵ جایگاه • یک توپ • یک انتخاب</Text></View>
   <View style={s.board}>
    {Array.from({length:7},(_,row)=><View key={row} style={s.pegRow}>{Array.from({length:row%2?6:7},(_,col)=><View key={col} style={s.peg}><View style={s.pegGlint}/></View>)}</View>)}
    <Animated.View style={[s.movingBall,{transform:[{translateX:pos.x},{translateY:pos.y}]}]}><Ball/></Animated.View>
   </View>
   <View style={s.cups}>{Array.from({length:5},(_,i)=><Pressable key={i} disabled={phase==="dropping"} onPress={()=>{setChosen(i);setTarget(null);setPhase("ready");pos.setValue({x:0,y:-12});setMessage("انتخابت ثبت شد. دکمه شروع را بزن.");}} style={s.cupSlot}>
    <CupShape active={chosen===i} win={phase==="result"&&target===i}/>
    <Text style={[s.cupNo,chosen===i&&s.cupNoActive]}>{i+1}</Text>
   </Pressable>)}</View>
  </View>
  <Text style={s.status}>{message}</Text>
  {phase==="result"?<Pressable onPress={reset} style={s.start}><Text style={s.startText}>بازی دوباره</Text></Pressable>:<Pressable disabled={phase==="dropping"} onPress={()=>void run()} style={[s.start,phase==="dropping"&&s.disabled]}><Text style={s.startText}>{phase==="dropping"?"توپ در حال حرکت است...":"▶  شروع بازی"}</Text></Pressable>}
  <Text style={s.note}>فقط سکه داخلی Arena Play استفاده می‌شود و ارزش نقدی ندارد.</Text>
 </ScrollView>;
}
const s=StyleSheet.create({
 page:{flexGrow:1,backgroundColor:"#080e19",padding:16,paddingTop:48,gap:13},
 back:{color:"#d9bd7a",fontSize:16},brand:{color:"#f3d48b",fontSize:25,fontWeight:"900",textAlign:"center"},
 wallet:{backgroundColor:"#17243a",borderWidth:1,borderColor:"#536b91",borderRadius:15,padding:12,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
 walletLabel:{color:"#b9c9df",fontSize:13},walletValue:{color:"#f8d77d",fontWeight:"900",fontSize:18},
 panel:{backgroundColor:"#111d30",borderRadius:15,borderWidth:1,borderColor:"#304765",padding:13,gap:10},
 label:{color:"#e5edf8",fontWeight:"800",textAlign:"center"},betRow:{flexDirection:"row",justifyContent:"space-between",gap:6},
 betChip:{flex:1,paddingVertical:11,borderRadius:10,backgroundColor:"#243750",alignItems:"center",borderWidth:1,borderColor:"#3d5878"},
 betSelected:{backgroundColor:"#d0a64f",borderColor:"#ffe4a0"},betText:{color:"#dce8f8",fontWeight:"800"},betTextOn:{color:"#171b23"},
 multiplier:{color:"#f0cb75",textAlign:"center",fontSize:12},
 stage:{backgroundColor:"#101b2c",borderRadius:22,borderWidth:1,borderColor:"#526987",padding:12,overflow:"hidden"},
 stageHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},stageTitle:{color:"#f4d58c",fontWeight:"900",fontSize:16},stageCaption:{color:"#9db2ce",fontSize:10},
 board:{height:250,marginTop:8,justifyContent:"space-evenly",paddingHorizontal:6},
 pegRow:{height:20,flexDirection:"row",justifyContent:"space-around",alignItems:"center"},
 peg:{width:11,height:16,borderRadius:6,backgroundColor:"#91a9c5",borderWidth:1,borderColor:"#eaf4ff",borderBottomWidth:3,borderBottomColor:"#35485d",shadowColor:"#d8e9ff",shadowOpacity:.55,shadowRadius:4,elevation:5,alignItems:"center"},
 pegGlint:{width:2,height:9,backgroundColor:"#fff",opacity:.8,marginTop:2,borderRadius:2},
 movingBall:{position:"absolute",top:0,left:"50%",marginLeft:-12},
 ball:{width:25,height:25,borderRadius:13,backgroundColor:"#e43d50",borderWidth:2,borderColor:"#ffb2b5",shadowColor:"#ff5365",shadowOpacity:.8,shadowRadius:9,elevation:12,alignItems:"center",justifyContent:"center",overflow:"hidden"},
 ballShade:{position:"absolute",width:19,height:19,borderRadius:10,backgroundColor:"#a50f2a",right:1,bottom:1},
 ballShine:{position:"absolute",width:8,height:5,borderRadius:5,backgroundColor:"#fff",top:3,left:4,opacity:.9},
 ballCore:{width:8,height:8,borderRadius:5,backgroundColor:"#ff6876",opacity:.7},
 cups:{flexDirection:"row",justifyContent:"space-between",gap:5,marginTop:2},
 cupSlot:{flex:1,alignItems:"center",gap:7,paddingVertical:4},
 cupBody:{width:"100%",height:66,backgroundColor:"#a9b8c8",borderBottomLeftRadius:15,borderBottomRightRadius:15,borderTopLeftRadius:7,borderTopRightRadius:7,borderWidth:1,borderColor:"#e8f0fa",alignItems:"center",justifyContent:"center",overflow:"hidden",transform:[{perspective:400},{rotateX:"-3deg"}]},
 cupLip:{position:"absolute",top:0,left:-2,right:-2,height:10,borderRadius:8,backgroundColor:"#e8f2ff",borderWidth:1,borderColor:"#fff"},
 cupInside:{position:"absolute",top:4,width:"78%",height:9,borderRadius:8,backgroundColor:"#253449"},
 cupReflection:{position:"absolute",left:7,top:15,width:5,height:39,borderRadius:5,backgroundColor:"#fff",opacity:.45},
 cupBase:{position:"absolute",bottom:0,left:3,right:3,height:6,backgroundColor:"#61758e",borderBottomLeftRadius:12,borderBottomRightRadius:12},
 cupActive:{borderColor:"#ffdc82",borderWidth:2,backgroundColor:"#c5a15e"},
 cupWin:{backgroundColor:"#4fae83",borderColor:"#b6ffda"},
 cupNo:{color:"#aebed2",fontWeight:"900",fontSize:12},cupNoActive:{color:"#ffe19a"},
 status:{color:"#f4d58c",fontSize:14,textAlign:"center",minHeight:42,lineHeight:22},
 start:{backgroundColor:"#d7ad56",padding:17,borderRadius:14,alignItems:"center",borderWidth:1,borderColor:"#ffe2a0"},startText:{color:"#171923",fontSize:17,fontWeight:"900"},
 disabled:{opacity:.55},note:{color:"#7e91aa",fontSize:10,textAlign:"center",lineHeight:16}
});