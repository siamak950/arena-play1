import {useEffect,useRef,useState} from "react";
import {Alert,Animated,Easing,Pressable,StyleSheet,Text,View} from "react-native";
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
 const [busy,setBusy]=useState(false);\n const [boardWidth,setBoardWidth]=useState(300);
 const pos=useRef(new Animated.ValueXY({x:0,y:-18})).current;
 const scale=useRef(new Animated.Value(1)).current;
 useEffect(()=>{let live=true;(async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user)return;const {data}=await supabase.from("game_profiles").select("coins").eq("id",user.id).maybeSingle();if(live&&data)setCoins(Number(data.coins)||0);})();return()=>{live=false;};},[]);
 const wait=(a:Animated.CompositeAnimation)=>new Promise<void>(resolve=>a.start(()=>resolve()));
 const animateBall=async(index:number)=>{
  pos.setValue({x:0,y:-18});scale.setValue(1);
  const end=((index+.5)/5-.5)*boardWidth;
  for(let row=0;row<ROWS;row++){
   const p=(row+1)/ROWS;
   const base=end*p;
   const side=(row%2===0?1:-1);
   const rebound=row===ROWS-1?0:side*(17+Math.sin(row*1.7)*3)*(1-p*.45);
   const x=Math.max(-boardWidth*.46,Math.min(boardWidth*.46,base+rebound));
   const y=18+(row+1)*27;
   await wait(Animated.parallel([
    Animated.timing(pos,{toValue:{x,y},duration:430,easing:Easing.inOut(Easing.sin),useNativeDriver:false}),
    Animated.sequence([
     Animated.timing(scale,{toValue:.91,duration:210,useNativeDriver:false}),
     Animated.timing(scale,{toValue:1.04,duration:110,useNativeDriver:false}),
     Animated.timing(scale,{toValue:1,duration:110,useNativeDriver:false})
    ])
   ]));
  }
  await wait(Animated.parallel([
   Animated.timing(pos,{toValue:{x:end,y:238},duration:520,easing:Easing.out(Easing.cubic),useNativeDriver:false}),
   Animated.sequence([Animated.timing(scale,{toValue:1.12,duration:180,useNativeDriver:false}),Animated.timing(scale,{toValue:.94,duration:180,useNativeDriver:false}),Animated.timing(scale,{toValue:1,duration:160,useNativeDriver:false})])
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
 return <View style={s.screen}>
  <View style={s.sidebar}>
   <Pressable onPress={()=>router.back()} style={s.menuBtn}><Text style={s.menuText}>‹ بازگشت</Text></Pressable>
   <Text style={s.brand}>ARENA</Text><Text style={s.sideSub}>توپ و لیوان</Text>
   <View style={s.wallet}><Text style={s.walletLabel}>موجودی</Text><Text style={s.walletValue}>{coins.toLocaleString("fa-IR")}</Text><Text style={s.walletLabel}>سکه</Text></View>
   <Text style={s.sectionTitle}>مبلغ شرط</Text>
   <View style={s.betColumn}>{BETS.map(v=><Pressable key={v} disabled={phase==="dropping"} onPress={()=>setBet(v)} style={[s.betChip,bet===v&&s.betSelected]}><Text style={[s.betText,bet===v&&s.betTextOn]}>{v}</Text></Pressable>)}</View>
   <Text style={s.hint}>برد: ۴ برابر</Text><View style={s.sideSpacer}/>
   <Text style={s.status}>{message}</Text>
   {phase==="result"?<Pressable onPress={reset} style={s.start}><Text style={s.startText}>دور بعدی</Text></Pressable>:<Pressable disabled={busy} onPress={()=>void start()} style={[s.start,busy&&s.disabled]}><Text style={s.startText}>{busy?"در حال سقوط":"شروع بازی"}</Text></Pressable>}
  </View>
  <View style={s.gameArea}>
   <Text style={s.gameTitle}>ARENA PLAY</Text><Text style={s.gameSubtitle}>مسیر سقوط توپ • ۸ ردیف برخورد • ۵ خروجی</Text>
   <View style={s.machine}><View style={s.board} onLayout={e=>setBoardWidth(e.nativeEvent.layout.width)}>
    {Array.from({length:ROWS},(_,row)=><View key={row} style={s.pegRow}>{Array.from({length:row%2?6:7},(_,col)=><Peg key={col} spring={(row*3+col)%7===0}/>)}</View>)}
    <Animated.View style={[s.movingBall,{transform:[{translateX:pos.x},{translateY:pos.y},{scale}]}]}><Ball/></Animated.View>
   </View>
   <View style={s.cups}>{Array.from({length:5},(_,i)=><Pressable key={i} disabled={phase!=="ready"} onPress={()=>{setChosen(i);setMessage("جایگاه انتخاب شد. شروع بازی را بزن.");}} style={[s.cupSlot,chosen===i&&s.slotSelected]}><Cup selected={chosen===i} won={phase==="result"&&target===i}/><Text style={[s.cupNo,chosen===i&&s.cupNoSelected]}>{i+1}</Text></Pressable>)}</View></View>
   <Text style={s.note}>فقط سکه داخلی، بدون پول واقعی</Text>
  </View>
 </View>;
}
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:"#080d18",flexDirection:"row",padding:8,gap:8},sidebar:{width:116,backgroundColor:"#111d30",borderRadius:16,borderWidth:1,borderColor:"#344d6d",padding:8,alignItems:"stretch"},
 menuBtn:{paddingVertical:8,alignItems:"center",backgroundColor:"#263951",borderRadius:9},menuText:{color:"#e6c77e",fontSize:12,fontWeight:"800"},brand:{color:"#f5d994",fontSize:19,fontWeight:"900",textAlign:"center",marginTop:10},sideSub:{color:"#9fb3ce",fontSize:10,textAlign:"center",marginBottom:10},
 wallet:{backgroundColor:"#17243a",borderRadius:11,padding:8,alignItems:"center",marginBottom:12},walletLabel:{color:"#a9bbd2",fontSize:9},walletValue:{color:"#ffe09a",fontWeight:"900",fontSize:17,marginVertical:2},
 sectionTitle:{color:"#edf3ff",fontWeight:"900",textAlign:"center",fontSize:12,marginBottom:6},betColumn:{gap:5},betChip:{paddingVertical:7,borderRadius:8,backgroundColor:"#263951",alignItems:"center",borderWidth:1,borderColor:"#425c7c"},betSelected:{backgroundColor:"#e1b85f",borderColor:"#fff0bd"},betText:{color:"#e6eefb",fontWeight:"900",fontSize:12},betTextOn:{color:"#191b22"},hint:{color:"#d4b875",textAlign:"center",fontSize:9,marginTop:7},sideSpacer:{flex:1,minHeight:5},status:{color:"#f1d38b",fontSize:10,textAlign:"center",lineHeight:15,marginBottom:8},
 start:{backgroundColor:"#e0b65d",paddingVertical:12,paddingHorizontal:3,borderRadius:10,alignItems:"center"},startText:{color:"#171923",fontSize:12,fontWeight:"900"},disabled:{opacity:.55},gameArea:{flex:1,justifyContent:"center",minWidth:0},gameTitle:{color:"#f5d994",fontSize:22,fontWeight:"900",textAlign:"center"},gameSubtitle:{color:"#9fb3ce",fontSize:10,textAlign:"center",marginBottom:12},
 machine:{flex:1,maxHeight:440,backgroundColor:"#101a2b",borderRadius:18,borderWidth:1,borderColor:"#536b91",padding:8,justifyContent:"space-evenly",overflow:"hidden"},board:{height:250,justifyContent:"space-evenly",paddingHorizontal:1},pegRow:{height:19,flexDirection:"row",justifyContent:"space-around",alignItems:"center"},peg:{width:11,height:15,borderRadius:7,backgroundColor:"#8098b4",borderWidth:1,borderColor:"#e8f4ff",borderBottomWidth:3,borderBottomColor:"#35485d",alignItems:"center",justifyContent:"center",shadowColor:"#dcecff",shadowOpacity:.45,shadowRadius:4,elevation:5},pegFace:{width:6,height:6,borderRadius:4,backgroundColor:"#dcecff"},pegGlint:{position:"absolute",left:2,top:2,width:2,height:8,borderRadius:2,backgroundColor:"#fff"},springPeg:{backgroundColor:"#b47a35",borderColor:"#ffe0a0",borderBottomColor:"#69431f"},
 movingBall:{position:"absolute",top:0,left:"50%",marginLeft:-13,zIndex:5},ball:{width:27,height:27,borderRadius:15,backgroundColor:"#e9344e",borderWidth:2,borderColor:"#ffc0c5",shadowColor:"#ff3d5d",shadowOpacity:.95,shadowRadius:10,elevation:14,overflow:"hidden"},ballDark:{position:"absolute",right:0,bottom:0,width:21,height:21,borderRadius:12,backgroundColor:"#970e2c"},ballStripe:{position:"absolute",top:5,left:3,width:19,height:3,borderRadius:3,backgroundColor:"#ff8997",transform:[{rotate:"-35deg"}]},ballGlint:{position:"absolute",top:3,left:5,width:7,height:5,borderRadius:5,backgroundColor:"#fff"},ballCore:{position:"absolute",top:10,left:10,width:7,height:7,borderRadius:5,backgroundColor:"#ff7588"},
 cups:{flexDirection:"row",justifyContent:"space-between",gap:3,marginTop:3},cupSlot:{flex:1,alignItems:"center",gap:5,padding:2,borderRadius:10,borderWidth:1,borderColor:"transparent"},slotSelected:{backgroundColor:"#29354a",borderColor:"#e9c574"},cup:{width:"100%",height:58,backgroundColor:"#91a6bd",borderWidth:1,borderColor:"#e5f1ff",borderBottomWidth:5,borderBottomColor:"#394d66",borderTopLeftRadius:7,borderTopRightRadius:7,borderBottomLeftRadius:15,borderBottomRightRadius:15,alignItems:"center",overflow:"hidden"},cupMouth:{position:"absolute",top:0,left:-2,right:-2,height:11,borderRadius:8,backgroundColor:"#e9f4ff",borderWidth:1,borderColor:"#fff"},cupInside:{position:"absolute",top:5,width:"76%",height:8,borderRadius:8,backgroundColor:"#23344a"},cupBodyShine:{position:"absolute",left:7,top:16,width:5,height:38,borderRadius:5,backgroundColor:"#fff",opacity:.42},cupFoot:{position:"absolute",bottom:0,left:3,right:3,height:6,backgroundColor:"#536c87"},cupSelected:{backgroundColor:"#b99756",borderColor:"#ffe6a5",borderWidth:2},cupWon:{backgroundColor:"#399b76",borderColor:"#b5ffda"},cupNo:{color:"#9eb1ca",fontWeight:"900",fontSize:11},cupNoSelected:{color:"#ffe4a0"},note:{color:"#778ba6",fontSize:9,textAlign:"center",marginTop:8}
});
