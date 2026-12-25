import React,{useCallback,useEffect,useState} from "react";
import {ActivityIndicator,Pressable,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";

type Profile={username:string|null;display_name:string|null;coins:number|null;status:string|null};

export default function Index(){
 const router=useRouter();
 const [profile,setProfile]=useState<Profile|null>(null);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  const {data:{session}}=await supabase.auth.getSession();
  if(!session){router.replace("/auth" as never);return;}
  const {data,error:profileError}=await supabase.from("game_profiles")
   .select("username,display_name,coins,status").eq("id",session.user.id).maybeSingle();
  if(profileError){setError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");setLoading(false);return;}
  if(!data||data.status!=="active"){await supabase.auth.signOut();router.replace("/auth" as never);return;}
  setProfile(data as Profile);setLoading(false);
 },[router]);
 useEffect(()=>{
  void load();
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
   if(!session)router.replace("/auth" as never);
  });
  return()=>subscription.unsubscribe();
 },[load,router]);
 const logout=async()=>{await supabase.auth.signOut();router.replace("/auth" as never);};
 if(loading)return <View style={s.center}><ActivityIndicator size="large" color="#e5c34d"/><Text style={s.muted}>در حال اتصال به حساب…</Text></View>;
 if(error)return <View style={s.center}><Text style={s.title}>اتصال برقرار نشد</Text><Text style={s.muted}>{error}</Text><Pressable style={s.button} onPress={()=>void load()}><Text style={s.buttonText}>تلاش دوباره</Text></Pressable></View>;
 return <View style={s.page}>
  <View style={s.header}><Text style={s.brand}>حکم پادشاهی</Text><Text style={s.caption}>حساب کاربری Arena</Text></View>
  <View style={s.card}>
   <Text style={s.label}>خوش آمدی</Text>
   <Text style={s.username}>{profile?.display_name||profile?.username||"بازیکن"}</Text>
   <View style={s.wallet}><Text style={s.coin}>◆</Text><Text style={s.balance}>{Number(profile?.coins||0).toLocaleString("fa-IR")}</Text><Text style={s.coinsLabel}>سکه</Text></View>
  </View>
  <View style={s.footer}><Text style={s.muted}>حساب و موجودی از سرور خوانده می‌شود.</Text><Pressable style={s.logout} onPress={()=>void logout()}><Text style={s.logoutText}>خروج از حساب</Text></Pressable></View>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101011",padding:22,justifyContent:"space-between"},
 center:{flex:1,backgroundColor:"#101011",alignItems:"center",justifyContent:"center",padding:24,gap:14},
 header:{paddingTop:28,alignItems:"center",gap:8},
 brand:{fontSize:29,fontWeight:"900",color:"#e5c34d"},
 caption:{fontSize:12,color:"#999"},
 card:{alignSelf:"center",width:"100%",maxWidth:420,borderRadius:22,borderWidth:1,borderColor:"#806a34",backgroundColor:"#1b1a16",padding:24,alignItems:"center",gap:16},
 label:{fontSize:13,color:"#aaa"},
 username:{fontSize:22,fontWeight:"800",color:"#f4e3b2"},
 wallet:{minWidth:180,borderRadius:18,backgroundColor:"#302817",padding:18,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:10},
 coin:{fontSize:23,color:"#e5c34d"},balance:{fontSize:25,fontWeight:"900",color:"#f2d58f"},coinsLabel:{fontSize:13,color:"#c4ae79"},
 footer:{alignItems:"center",gap:18,paddingBottom:16},
 muted:{fontSize:13,color:"#999",textAlign:"center"},
 title:{fontSize:20,color:"#f2d58f",fontWeight:"900"},
 button:{backgroundColor:"#cda34e",paddingHorizontal:24,paddingVertical:13,borderRadius:12},
 buttonText:{color:"#17150e",fontWeight:"900"},
 logout:{borderWidth:1,borderColor:"#70433e",backgroundColor:"#2b1d1b",paddingHorizontal:24,paddingVertical:12,borderRadius:12},
 logoutText:{color:"#ffb2a7",fontWeight:"800"}
});