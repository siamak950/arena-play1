import React,{useEffect} from "react";
import {ActivityIndicator,View,Text} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";

export default function Index(){
 const router=useRouter();
 useEffect(()=>{
  let alive=true;
  const enter=async()=>{
   const {data:{session}}=await supabase.auth.getSession();
   if(!alive)return;
   router.replace(session?"/hokm":"/auth" as never);
  };
  void enter();
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
   if(alive)router.replace(session?"/hokm":"/auth" as never);
  });
  return()=>{alive=false;subscription.unsubscribe();};
 },[router]);
 return <View style={{flex:1,backgroundColor:"#101811",alignItems:"center",justifyContent:"center",gap:12}}>
  <ActivityIndicator size="large" color="#e5c34d"/>
  <Text style={{color:"#e5c34d"}}>در حال ورود به حکم پادشاهی…</Text>
 </View>;
}
