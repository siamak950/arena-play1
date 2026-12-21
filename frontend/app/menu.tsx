import {useEffect,useState} from "react";
import {ScrollView,Text,View,Pressable,StyleSheet,Alert} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
const games=[["🎯","توپ و لیوان","/cup"],["🌐","اتاق آنلاین توپ و لیوان","/online-cup"],["🂡","بازی حکم","/hokm"],["🎲","تخته نرد","/coming"],["🟡","منچ","/coming"]] as const;
export default function Menu(){
 const r=useRouter();const [email,setEmail]=useState("");const [username,setUsername]=useState("");const [coins,setCoins]=useState<number|null>(null);const [loading,setLoading]=useState(true);
 useEffect(()=>{let alive=true;const load=async()=>{const {data:{session}}=await supabase.auth.getSession();if(!alive)return;setEmail(session?.user.email??"");if(session){const {data}=await supabase.from("game_profiles").select("username,coins").eq("id",session.user.id).maybeSingle();if(alive&&data){setUsername(data.username??"");setCoins(data.coins??0);}}else{setUsername("");setCoins(null);}if(alive)setLoading(false);};void load();const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void load();});return()=>{alive=false;subscription.unsubscribe();};},[]);
 const logout=async()=>{const {error}=await supabase.auth.signOut();if(error)Alert.alert("خطا",error.message);else{setEmail("");setUsername("");setCoins(null);}};
 return <ScrollView contentContainerStyle={s.page}><Text style={s.brand}>ARENA PLAY</Text><Text style={s.sub}>میدان بازی، رقابت و سرگرمی</Text>
 <View style={s.wallet}>{loading?<Text style={s.gold}>در حال بررسی حساب...</Text>:email?<><Text style={s.gold}>{username||email}</Text><Text style={s.gold}>موجودی: {coins??"در انتظار ساخت پروفایل"} سکه</Text><Pressable onPress={logout}><Text style={s.logout}>خروج از حساب</Text></Pressable></>:<Text style={s.gold}>برای مشاهده موجودی وارد حساب شو</Text>}</View>
 {!email&&<Pressable style={s.auth} onPress={()=>r.push("/auth")}><Text style={s.authText}>ورود / ثبت‌نام</Text></Pressable>}
 {games.map(([i,t,p])=><Pressable key={t} style={s.card} onPress={()=>r.push(p as never)}><Text style={s.icon}>{i}</Text><Text style={s.title}>{t}</Text><Text style={s.gold}>‹</Text></Pressable>)}</ScrollView>;
}
const s=StyleSheet.create({page:{flexGrow:1,padding:22,paddingTop:65,backgroundColor:"#101411",gap:14},brand:{color:"#e5bd63",fontSize:28,fontWeight:"900",textAlign:"center"},sub:{color:"#b9c3ba",textAlign:"center",marginBottom:18},wallet:{backgroundColor:"#202a22",padding:18,borderRadius:14,gap:8},gold:{color:"#e5bd63",textAlign:"center"},auth:{padding:12,borderRadius:12,borderWidth:1,borderColor:"#d4aa52"},authText:{color:"#f2d58f",textAlign:"center",fontWeight:"800"},logout:{color:"#ffad9e",textAlign:"center",padding:5},card:{backgroundColor:"#1b241e",borderWidth:1,borderColor:"#344538",padding:20,borderRadius:16,flexDirection:"row",alignItems:"center",gap:14},icon:{fontSize:25},title:{color:"#f5f5f0",fontSize:18,fontWeight:"700",flex:1}});
