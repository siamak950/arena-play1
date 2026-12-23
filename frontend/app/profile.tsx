import {useEffect,useState} from "react";
import {ActivityIndicator,Pressable,ScrollView,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
export default function Profile(){
 const router=useRouter();const [data,setData]=useState<any>(null);const [loading,setLoading]=useState(true);const [email,setEmail]=useState("");
 useEffect(()=>{let active=true;(async()=>{const {data:{session}}=await supabase.auth.getSession();if(!session){router.replace("/auth" as never);return;}setEmail(session.user.email||"");const {data,error}=await supabase.from("game_profiles").select("username,coins,role,status").eq("id",session.user.id).maybeSingle();if(active){if(!error)setData(data);setLoading(false);}})();return()=>{active=false;};},[]);
 return <ScrollView contentContainerStyle={s.page}>
  <View style={s.header}><Pressable onPress={()=>router.back()}><Text style={s.back}>‹ بازگشت</Text></Pressable><Text style={s.title}>پروفایل من</Text><View style={{width:60}}/></View>
  {loading?<ActivityIndicator color="#e5bd63" size="large"/>:<View style={s.card}>
   <View style={s.avatar}><Text style={s.avatarText}>{data?.username?.slice(0,1)?.toUpperCase()||"A"}</Text></View>
   <Text style={s.username}>@{data?.username||"نام کاربری ثبت نشده"}</Text>
   <Text style={s.email}>{email}</Text>
   <View style={s.line}/><View style={s.row}><Text style={s.label}>نام کاربری یکپارچه</Text><Text style={s.value}>@{data?.username||"—"}</Text></View>
   <View style={s.row}><Text style={s.label}>نقش</Text><Text style={s.value}>{data?.role==="owner"?"مدیر اصلی":data?.role==="manager"?"مدیر":"بازیکن"}</Text></View>
   <View style={s.row}><Text style={s.label}>موجودی سکه</Text><Text style={s.value}>{Number(data?.coins||0).toLocaleString("fa-IR")} ✦</Text></View>
   <Text style={s.note}>همین نام کاربری در بازی‌ها، چت، گروه‌ها و دنبال‌کردن بازیکنان استفاده می‌شود. ساخت نام کاربری جداگانه برای بخش اجتماعی وجود ندارد.</Text>
  </View>}
 </ScrollView>;
}
const s=StyleSheet.create({page:{flexGrow:1,backgroundColor:"#101811",padding:20,paddingTop:55,gap:22},header:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},back:{color:"#e5bd63",fontSize:15},title:{color:"#f5f2e8",fontSize:20,fontWeight:"900"},card:{backgroundColor:"#203326",borderRadius:20,padding:22,alignItems:"center",gap:12,borderWidth:1,borderColor:"#8c713d"},avatar:{width:88,height:88,borderRadius:44,backgroundColor:"#d6b45e",alignItems:"center",justifyContent:"center"},avatarText:{fontSize:36,fontWeight:"900",color:"#172019"},username:{fontSize:22,fontWeight:"900",color:"#f2d58f"},email:{fontSize:12,color:"#aab6ab"},line:{height:1,backgroundColor:"#40513f",width:"100%",marginVertical:8},row:{width:"100%",flexDirection:"row",justifyContent:"space-between",paddingVertical:8},label:{color:"#aab6ab"},value:{color:"#f5f5f0",fontWeight:"800"},note:{color:"#c1cabb",fontSize:12,lineHeight:22,textAlign:"right",marginTop:10}});
