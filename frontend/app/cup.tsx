import {useEffect,useRef,useState} from "react";
import {Alert,Animated,Easing,Pressable,ScrollView,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
const BETS=[5,10,25,50,100];
const ROWS=8;
function Ball(){return <View style={s.ball}><View style={s.ballDark}/><View style={s.ballStripe}/><View style={s.ballGlint}/><View style={s.ballCore}/></View>}
function Peg({spring=false}:{spring?:boolean}){return <View style={[s.peg,spring&&s.springPeg]}><View style={s.pegFace}/><View style={s.pegGlint}/></View>}
function Cup({selected,won}:{selected:boolean;won:boolean}){return <View style={[s.cup,selected&&s.cupSelected,won&&s.cupWon]}><View style={s.cupMouth}/><View style={s.cupInside}/><View style={s.cupBodyShine}/><View style={s.cupFoot}/></View>}
export default function CupGame(){
 const router=useRouter();
 const [chosen,setChosen]=useState<number|null>(null),[target,setTarget]=useState<number|null>(null);
 const [bet,setBet]=useState(10),[coins,setCoins]=useState(0);
 const [phase,setPhase]=useState<"ready"|"dropping"|"result">("ready");
 const [message,setMessage]=useState("یک لیوان را انتخاب کن، مبلغ شرط را مشخص کن و شروع بزن.");
 const [busy,setBusy]=useState(false);
 const pos=useRef(new Animated.ValueXY({x:0,y:-18})).current;
 const scale=useRef(new Animated.Value(1)).current;
 useEffect(()=>{let live=true;(async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user)return;const {data}=await supabase.from("game_profiles").select("coins").eq("id",user.id).maybeSingle();if(live&&data)setCoins(Number(data.coins)||0);})();return()=>{live=false;};},[]);
 const wait=(a:Animated.CompositeAnimation)=>new Promise<void>(resolve=>a.start(()=>resolve()));
 const animateBall=async(index:number)=>{
  pos.setValue({x:0,y:-18});scale.setValue(1);
  const end=(index-2)*63;
  for(let row=0;row<ROWS;row++){
   const p=(row+1)/ROWS;
   const lane=(row%2===0?1:-1);
   const wobble=Math.sin((row+1)*2.12)*17*(1-p)+lane*7;
   const x=end*p+wobble;
   const y=18+(row+1)*27;
   await wait(Animated.parallel([
    Animated.timing(pos,{toValue:{x,y},duration:190,easing:Easing.out(Easing.quad),useNativeDriver:false}),
    Animated.sequence([Animated.timing(scale,{toValue:.88,duration:90,useNativeDriver:false}),Animated.spring(scale,{toValue:1,speed:25,bounciness:9,useNativeDriver:false})])
   ]));
  }
  await wait(Animated.parallel([
   Animated.spring(pos,{toValue:{x:end,y:238},speed:12,bounciness:5,useNativeDriver:false}),
   Animated.sequence([Animated.timing(scale,{toValue:1.16,duration:100,useNativeDriver:false}),Animated.spring(scale,{toValue:.9,speed:18,bounciness:5,useNativeDriver:false})])
  ]));
 };
 const start=async()=>{
  if(chosen===null){Alert.alert("انتخاب لیوان","اول یکی از پنج لیوان را انتخاب کن.");return;}
  if(busy||phase==="dropping")return;
  setBusy(true);setPhase("dropping");setTarget(null);setMessage("توپ از مسیر برخوردها عبور می‌کند...");
  try{
   const {data,error}=await supabase.rpc("game_solo_cup_play",{p_bet:bet,p_cup:chosen});
   if(error)throw error;
   if(!data||!Number.isInteger(Number(data.target))||Number(data.target)<0||Number(data.target)>4)throw new Error("پاسخ سرور برای نتیجه بازی معتبر نیست.");
   await animateBall(Number(data.target));
   setTarget(Number(data.target));setCoins(Number(data.balance)||0);setPhase("result");
   setMessage(data.won?"آفرین! توپ زیر انتخاب تو فرود آمد. جایزه ۴ برابر به موجودی اضافه شد.":"توپ به لیوان دیگری افتاد. این دور را باختی.");
  }catch(e:any){
   setPhase("ready");setMessage("شرط ثبت نشد. دوباره تلاش کن.");
   Alert.alert("خطا",e?.message==="insufficient_coins"?"سکه کافی نداری.":e?.message||"ارتباط با سرور برقرار نشد.");
   const {data:{user}}=await supabase.auth.getUser();if(user){const {data}=await supabase.from("game_profiles").select("coins").eq("id",user.id).maybeSingle();if(data)setCoins(Number(data.coins)||0);}
  }finally{setBusy(false);}
 };
 const reset=()=>{setChosen(null);setTarget(null);setPhase("ready");pos.setValue({x:0,y:-18});scale.setValue(1);setMessage("لیوان بعدی را انتخاب کن.");};
 return <ScrollView contentContainerStyle={s.page}>
  <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ بازگشت</Text></Pressable>
  <Text style={s.brand}>ARENA PLAY</Text><Text style={s.subtitle}>چالش توپ و پنج لیوان</Text>
  <View style={s.wallet}><View><Text style={s.walletLabel}>کیف پول بازی</Text><Text style={s.walletValue}>✦ {coins.toLocaleString("fa-IR")} سکه</Text></View><View style={s.walletBadge}><Text style={s.walletBadgeText}>۴×</Text><Text style={s.walletLabel}>ضریب برد</Text></View></View>
  <View style={s.panel}><Text style={s.sectionTitle}>مبلغ شرط</Text><View style={s.betRow}>{BETS.map(v=><Pressable key={v} disabled={phase==="dropping"} onPress={()=>setBet(v)} style={[s.betChip,bet===v&&s.betSelected]}><Text style={[s.betText,bet===v&&s.betTextOn]}>{v}</Text></Pressable>)}</View><Text style={s.hint}>در صورت برد، مجموع پرداختی ۴ برابر شرط است.</Text></View>
  <View style={s.machine}>
   <View style={s.machineTop}><Text style={s.machineTitle}>میدان سقوط</Text><Text style={s.machineTag}>۸ ردیف برخورد • ۵ خروجی</Text></View>
   <View style={s.board}>
    {Array.from({length:ROWS},(_,row)=><View key={row} style={s.pegRow}>{Array.from({length:row%2?6:7},(_,col)=><Peg key={col} spring={(row*3+col)%7===0}/>)}</View>)}
    <Animated.View style={[s.movingBall,{transform:[{translateX:pos.x},{translateY:pos.y},{scale}]}]}><Ball/></Animated.View>
   </View>
   <View style={s.cups}>{Array.from({length:5},(_,i)=><Pressable key={i} disabled={phase!=="ready"} onPress={()=>{setChosen(i);setMessage("جایگاه انتخاب شد. برای رها کردن توپ شروع بازی را بزن.");}} style={[s.cupSlot,chosen===i&&s.slotSelected]}><Cup selected={chosen===i} won={phase==="result"&&target===i}/><Text style={[s.cupNo,chosen===i&&s.cupNoSelected]}>{i+1}</Text></Pressable>)}</View>
  </View>
  <View style={s.messageBox}><Text style={s.status}>{message}</Text></View>
  {phase==="result"?<Pressable onPress={reset} style={s.start}><Text style={s.startText}>دور بعدی  ↻</Text></Pressable>:<Pressable disabled={busy} onPress={()=>void start()} style={[s.start,busy&&s.disabled]}><Text style={s.startText}>{busy?"توپ در حال سقوط است...":"▶  شروع بازی"}</Text></Pressable>}
  <Text style={s.note}>این بازی فقط با سکه داخلی انجام می‌شود و سکه‌ها ارزش نقدی ندارند.</Text>
 </ScrollView>;
}
const s=StyleSheet.create({
 page:{flexGrow:1,backgroundColor:"#080d18",padding:16,paddingTop:42,gap:13},
 back:{color:"#e6c77e",fontSize:16,fontWeight:"700"},brand:{color:"#f5d994",fontSize:27,fontWeight:"900",textAlign:"center",letterSpacing:2},subtitle:{color:"#9fb3ce",fontSize:13,textAlign:"center",marginTop:-10},
 wallet:{backgroundColor:"#17243a",borderWidth:1,borderColor:"#536b91",borderRadius:17,padding:14,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
 walletLabel:{color:"#a9bbd2",fontSize:11},walletValue:{color:"#ffe09a",fontWeight:"900",fontSize:19,marginTop:4},walletBadge:{alignItems:"center",backgroundColor:"#283954",borderRadius:12,paddingHorizontal:15,paddingVertical:5},walletBadgeText:{color:"#f5d994",fontSize:21,fontWeight:"900"},
 panel:{backgroundColor:"#111d30",borderRadius:17,borderWidth:1,borderColor:"#344d6d",padding:14,gap:11},sectionTitle:{color:"#edf3ff",fontWeight:"900",textAlign:"center",fontSize:15},betRow:{flexDirection:"row",gap:7},betChip:{flex:1,paddingVertical:12,borderRadius:11,backgroundColor:"#263951",alignItems:"center",borderWidth:1,borderColor:"#425c7c"},betSelected:{backgroundColor:"#e1b85f",borderColor:"#fff0bd"},betText:{color:"#e6eefb",fontWeight:"900"},betTextOn:{color:"#191b22"},hint:{color:"#d4b875",textAlign:"center",fontSize:11},
 machine:{backgroundColor:"#101a2b",borderRadius:23,borderWidth:1,borderColor:"#536b91",padding:12,overflow:"hidden",shadowColor:"#7898c2",shadowOpacity:.2,shadowRadius:15,elevation:8},machineTop:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},machineTitle:{color:"#f5d994",fontSize:16,fontWeight:"900"},machineTag:{color:"#91a9c8",fontSize:10},board:{height:250,marginTop:8,justifyContent:"space-evenly",paddingHorizontal:4},pegRow:{height:19,flexDirection:"row",justifyContent:"space-around",alignItems:"center"},peg:{width:12,height:16,borderRadius:7,backgroundColor:"#8098b4",borderWidth:1,borderColor:"#e8f4ff",borderBottomWidth:3,borderBottomColor:"#35485d",alignItems:"center",justifyContent:"center",shadowColor:"#dcecff",shadowOpacity:.45,shadowRadius:4,elevation:5},pegFace:{width:6,height:6,borderRadius:4,backgroundColor:"#dcecff"},pegGlint:{position:"absolute",left:2,top:2,width:2,height:8,borderRadius:2,backgroundColor:"#fff"},springPeg:{backgroundColor:"#b47a35",borderColor:"#ffe0a0",borderBottomColor:"#69431f"},
 movingBall:{position:"absolute",top:0,left:"50%",marginLeft:-13,zIndex:5},ball:{width:27,height:27,borderRadius:15,backgroundColor:"#e9344e",borderWidth:2,borderColor:"#ffc0c5",shadowColor:"#ff3d5d",shadowOpacity:.95,shadowRadius:10,elevation:14,overflow:"hidden"},ballDark:{position:"absolute",right:0,bottom:0,width:21,height:21,borderRadius:12,backgroundColor:"#970e2c"},ballStripe:{position:"absolute",top:5,left:3,width:19,height:3,borderRadius:3,backgroundColor:"#ff8997",transform:[{rotate:"-35deg"}]},ballGlint:{position:"absolute",top:3,left:5,width:7,height:5,borderRadius:5,backgroundColor:"#fff"},ballCore:{position:"absolute",top:10,left:10,width:7,height:7,borderRadius:5,backgroundColor:"#ff7588"},
 cups:{flexDirection:"row",justifyContent:"space-between",gap:5,marginTop:3},cupSlot:{flex:1,alignItems:"center",gap:7,padding:4,borderRadius:12,borderWidth:1,borderColor:"transparent"},slotSelected:{backgroundColor:"#29354a",borderColor:"#e9c574"},cup:{width:"100%",height:65,backgroundColor:"#91a6bd",borderWidth:1,borderColor:"#e5f1ff",borderBottomWidth:5,borderBottomColor:"#394d66",borderTopLeftRadius:7,borderTopRightRadius:7,borderBottomLeftRadius:15,borderBottomRightRadius:15,alignItems:"center",overflow:"hidden",shadowColor:"#000",shadowOpacity:.35,shadowRadius:6,elevation:6},cupMouth:{position:"absolute",top:0,left:-2,right:-2,height:11,borderRadius:8,backgroundColor:"#e9f4ff",borderWidth:1,borderColor:"#fff"},cupInside:{position:"absolute",top:5,width:"76%",height:8,borderRadius:8,backgroundColor:"#23344a"},cupBodyShine:{position:"absolute",left:7,top:16,width:5,height:38,borderRadius:5,backgroundColor:"#fff",opacity:.42},cupFoot:{position:"absolute",bottom:0,left:3,right:3,height:6,backgroundColor:"#536c87",borderBottomLeftRadius:12,borderBottomRightRadius:12},cupSelected:{backgroundColor:"#b99756",borderColor:"#ffe6a5",borderWidth:2},cupWon:{backgroundColor:"#399b76",borderColor:"#b5ffda"},
 cupNo:{color:"#9eb1ca",fontWeight:"900",fontSize:12},cupNoSelected:{color:"#ffe4a0"},messageBox:{minHeight:54,justifyContent:"center",paddingHorizontal:8},status:{color:"#f1d38b",fontSize:13,textAlign:"center",lineHeight:22},start:{backgroundColor:"#e0b65d",padding:17,borderRadius:15,alignItems:"center",borderWidth:1,borderColor:"#fff0b7",shadowColor:"#e0b65d",shadowOpacity:.2,shadowRadius:8,elevation:4},startText:{color:"#171923",fontSize:17,fontWeight:"900"},disabled:{opacity:.55},note:{color:"#778ba6",fontSize:10,textAlign:"center",lineHeight:16}
});