import {useEffect,useState} from "react";
import {Alert,Pressable,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
import PhysicsDropBoard from "../src/components/PhysicsDropBoard";
const BETS=[5,10,25,50,100];
export default function CupGame(){
 const router=useRouter();
 const [chosen,setChosen]=useState<number|null>(null),[target,setTarget]=useState<number|null>(null);
 const [bet,setBet]=useState(10),[coins,setCoins]=useState(0),[won,setWon]=useState(false);
 const [phase,setPhase]=useState<"ready"|"dropping"|"result">("ready");
 const [message,setMessage]=useState("یک لیوان را انتخاب کن و شرط را مشخص کن.");
 const [busy,setBusy]=useState(false);
 useEffect(()=>{let live=true;(async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user)return;const {data}=await supabase.from("game_profiles").select("coins").eq("id",user.id).maybeSingle();if(live&&data)setCoins(Number(data.coins)||0);})();return()=>{live=false;};},[]);
 const start=async()=>{
  if(chosen===null){Alert.alert("انتخاب لیوان","اول یکی از پنج لیوان را انتخاب کن.");return;}
  if(busy||phase==="dropping")return;
  setBusy(true);setPhase("dropping");setTarget(null);setMessage("توپ در حال برخورد با میله‌هاست...");
  try{
   const {data,error}=await supabase.rpc("game_solo_cup_play",{p_bet:bet,p_cup:chosen});
   if(error)throw error;
   if(!data||!Number.isInteger(Number(data.target))||Number(data.target)<0||Number(data.target)>4)throw new Error("پاسخ سرور معتبر نیست.");
   setWon(Boolean(data.won));setTarget(Number(data.target));setCoins(Number(data.balance)||0);setMessage(data.won?(chosen===2?"بردی! جایزه لیوان ۲× ثبت شد.":"بردی! جایزه ثبت شد."):"توپ در لیوان دیگری افتاد.");
  }catch(e:any){
   setPhase("ready");setMessage("شرط ثبت نشد. دوباره تلاش کن.");
   Alert.alert("خطا",e?.message==="insufficient_coins"?"سکه کافی نداری.":e?.message||"ارتباط با سرور برقرار نشد.");
   const {data:{user}}=await supabase.auth.getUser();if(user){const {data}=await supabase.from("game_profiles").select("coins").eq("id",user.id).maybeSingle();if(data)setCoins(Number(data.coins)||0);}
  }finally{setBusy(false);}
 };
 const reset=()=>{setChosen(null);setTarget(null);setWon(false);setPhase("ready");setMessage("لیوان بعدی را انتخاب کن.");};
 return <View style={s.screen}>
  <View style={s.top}><Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backText}>‹ بازگشت</Text></Pressable><Text style={s.title}>ARENA PLAY  •  توپ و لیوان</Text><Text style={s.wallet}>موجودی: {coins.toLocaleString("fa-IR")} سکه</Text></View>
  <View style={s.gameArea}><PhysicsDropBoard cupCount={5} targetCup={target} roundNo={target===null?0:1} selectedCup={chosen} selectable={phase==="ready"} onSelectCup={i=>{if(phase!=="ready"||busy)return;setChosen(i);setMessage("لیوان انتخاب شد. شروع بازی را بزن.");}} onDone={()=>{setPhase("result");setMessage(won?"آفرین! جایزه به موجودی اضافه شد.":"توپ در لیوان دیگری افتاد. این دور را باختی.");}}/></View>
  <View style={s.controls}>
   <View style={s.controlHead}><Text style={s.section}>مبلغ شرط</Text><Text style={s.status}>{message}</Text></View>
   <View style={s.betRow}>{BETS.map(v=><Pressable key={v} disabled={phase==="dropping"} onPress={()=>setBet(v)} style={[s.betChip,bet===v&&s.betSelected]}><Text style={[s.betText,bet===v&&s.betTextOn]}>{v}</Text></Pressable>)}</View>
   <View style={s.actionRow}><Text style={s.hint}>برد عادی ۴× • لیوان وسط ۸×</Text>{phase==="result"?<Pressable onPress={reset} style={s.start}><Text style={s.startText}>دور بعدی</Text></Pressable>:<Pressable disabled={busy||phase==="dropping"} onPress={()=>void start()} style={[s.start,(busy||phase==="dropping")&&s.disabled]}><Text style={s.startText}>{busy||phase==="dropping"?"در حال سقوط":"شروع بازی"}</Text></Pressable>}</View>
  </View>
 </View>;
}
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:"#080d18",padding:7,gap:6},top:{minHeight:42,flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:5},back:{padding:8,backgroundColor:"#263951",borderRadius:9},backText:{color:"#e6c77e",fontSize:12,fontWeight:"800"},title:{color:"#f5d994",fontSize:15,fontWeight:"900",flex:1,textAlign:"center"},wallet:{color:"#ffe09a",fontWeight:"800",fontSize:11},
 gameArea:{flex:1,minHeight:0,backgroundColor:"#101a2b",borderRadius:16,borderWidth:1,borderColor:"#536b91",padding:5,overflow:"hidden"},
 controls:{backgroundColor:"#111d30",borderRadius:15,borderWidth:1,borderColor:"#344d6d",padding:9,gap:8},controlHead:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:6},section:{color:"#edf3ff",fontWeight:"900",fontSize:13},status:{color:"#f1d38b",fontSize:10,flex:1,textAlign:"right"},betRow:{flexDirection:"row",gap:7},betChip:{flex:1,paddingVertical:10,borderRadius:9,backgroundColor:"#263951",alignItems:"center",borderWidth:1,borderColor:"#425c7c"},betSelected:{backgroundColor:"#e1b85f",borderColor:"#fff0bd"},betText:{color:"#e6eefb",fontWeight:"900",fontSize:12},betTextOn:{color:"#191b22"},actionRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:6},hint:{color:"#d4b875",fontSize:10,flex:1},start:{backgroundColor:"#e0b65d",paddingVertical:11,paddingHorizontal:22,borderRadius:10,alignItems:"center"},startText:{color:"#171923",fontSize:12,fontWeight:"900"},disabled:{opacity:.55}
});