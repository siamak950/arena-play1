import {useEffect,useState} from "react";
import {ActivityIndicator,Alert,Pressable,ScrollView,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
type Contact={username:string;role:string};
export default function Support(){
 const router=useRouter();const [items,setItems]=useState<Contact[]>([]);const [loading,setLoading]=useState(true);
 useEffect(()=>{let live=true;(async()=>{
  const {data:{session}}=await supabase.auth.getSession();
  if(!session){router.replace("/auth" as never);return;}
  const {data,error}=await supabase.rpc("game_private_players");
  if(error){if(live)Alert.alert("خطا در دریافت مدیران",error.message);}
  else if(live){const list=(data||[]) as Contact[];setItems(list.filter(x=>x.role==="owner"||x.role==="manager"));}
  if(live)setLoading(false);
 })();return()=>{live=false;};},[]);
 const open=(username:string)=>router.push(("/social?tab=private&user="+encodeURIComponent(username)) as never);
 return <View style={s.page}>
  <View style={s.header}><Pressable onPress={()=>router.back()}><Text style={s.gold}>‹ بازگشت</Text></Pressable><View style={{flex:1}}><Text style={s.brand}>ARENA PLAY</Text><Text style={s.title}>پشتیبانی و ارتباط با مدیر</Text></View><Text style={{fontSize:25}}>🎧</Text></View>
  <ScrollView contentContainerStyle={s.body}>
   <View style={s.hero}><Text style={s.heroIcon}>🛟</Text><Text style={s.heroTitle}>ما کنار بازیکن‌ها هستیم</Text><Text style={s.desc}>برای گزارش مشکل بازی، پیگیری حساب و سکه‌ها یا ارسال پیشنهاد، از راه‌های زیر پیام بده.</Text></View>
   <Text style={s.section}>ارتباط با پشتیبانی</Text>
   {loading?<ActivityIndicator color="#e5bd63"/>:items.length?items.map((x,i)=><Pressable key={x.username} style={s.card} onPress={()=>open(x.username)}><Text style={s.avatar}>🎧</Text><View style={{flex:1}}><Text style={s.name}>پشتیبانی Arena</Text><Text style={s.desc}>@{x.username}</Text></View><Text style={s.action}>ارسال پیام ‹</Text></Pressable>):<View style={s.card}><Text style={s.desc}>در حال حاضر حساب پشتیبانی فعالی در فهرست مدیران پیدا نشد. از گفت‌وگوی عمومی استفاده کن یا بعداً دوباره بررسی کن.</Text></View>}
   <Text style={s.section}>ارتباط مستقیم با مدیر</Text>
   {items.filter(x=>x.role==="owner"||x.role==="manager").map(x=><Pressable key={"m"+x.username} style={s.card} onPress={()=>open(x.username)}><Text style={s.avatar}>👑</Text><View style={{flex:1}}><Text style={s.name}>{x.role==="owner"?"مدیر اصلی":"مدیر Arena"}</Text><Text style={s.desc}>@{x.username}</Text></View><Text style={s.action}>گفتگو ‹</Text></Pressable>)}
   <Pressable style={s.public} onPress={()=>router.push("/social" as never)}><Text style={s.publicText}>💬 رفتن به گفت‌وگوی عمومی</Text></Pressable>
   <Text style={s.foot}>پیام خصوصی فقط برای حساب‌های واردشده در دسترس است.</Text>
  </ScrollView>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101411"},header:{paddingTop:54,paddingHorizontal:18,paddingBottom:16,flexDirection:"row",alignItems:"center",gap:12,borderBottomWidth:1,borderColor:"#344538"},gold:{color:"#e5bd63",fontWeight:"800"},brand:{color:"#e5bd63",fontSize:11,fontWeight:"900",textAlign:"right"},title:{color:"#fff",fontSize:19,fontWeight:"900",textAlign:"right"},body:{padding:17,gap:14,paddingBottom:45},hero:{backgroundColor:"#20352d",borderWidth:1,borderColor:"#55765d",borderRadius:18,padding:20,alignItems:"center",gap:9},heroIcon:{fontSize:34},heroTitle:{fontSize:19,color:"#f3d48f",fontWeight:"900"},desc:{fontSize:12,color:"#b9c8bb",lineHeight:22,textAlign:"right"},section:{color:"#f3d48f",fontSize:16,fontWeight:"900",textAlign:"right",marginTop:8},card:{backgroundColor:"#1b241e",borderWidth:1,borderColor:"#3b4d3e",borderRadius:14,padding:15,flexDirection:"row",alignItems:"center",gap:12},avatar:{fontSize:25},name:{color:"#f5f2e8",fontWeight:"900",fontSize:15,textAlign:"right"},action:{color:"#e5bd63",fontWeight:"800",fontSize:12},public:{padding:16,borderRadius:13,backgroundColor:"#263654",borderWidth:1,borderColor:"#9b7c48"},publicText:{color:"#f5d894",textAlign:"center",fontWeight:"900"},foot:{color:"#748477",fontSize:11,textAlign:"center",marginTop:8}
});