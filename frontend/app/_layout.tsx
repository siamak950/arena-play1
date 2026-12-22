import { useEffect } from "react";
import { AppState, Pressable, Text, View, StyleSheet } from "react-native";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { supabase } from "../src/lib/supabase";

export default function RootLayout(){
 useEffect(()=>{
  let timer: ReturnType<typeof setInterval>|undefined;
  let alive=true;
  const ping=async()=>{if(!alive||AppState.currentState!=="active")return;
   const {data:{session}}=await supabase.auth.getSession();
   if(session) await supabase.rpc("game_presence_ping");
  };
  void ping();
  timer=setInterval(()=>void ping(),45000);
  const appSub=AppState.addEventListener("change",state=>{if(state==="active")void ping();});
  const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>void ping());
  return()=>{alive=false;if(timer)clearInterval(timer);appSub.remove();subscription.unsubscribe();};
 },[]);
 return <><StatusBar style="light"/><Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:"#101411"}}}/></>;
}

export function ErrorBoundary({error,retry}:ErrorBoundaryProps){
 useEffect(()=>{void supabase.auth.getUser().then(({data})=>{
  if(data.user)void supabase.rpc("game_report_client_error",{p_route:"app",p_message:error.message||"Application error",p_stack:error.stack||""});
 });},[error]);
 return <View style={s.wrap}><Text style={s.title}>مشکلی در اجرای برنامه پیش آمد</Text><Text style={s.message}>{error.message}</Text><Pressable onPress={retry} style={s.button}><Text style={s.buttonText}>تلاش دوباره</Text></Pressable></View>;
}
const s=StyleSheet.create({wrap:{flex:1,backgroundColor:"#101411",alignItems:"center",justifyContent:"center",padding:24,gap:16},title:{color:"#f2d58f",fontSize:18,fontWeight:"900"},message:{color:"#fff",textAlign:"center"},button:{backgroundColor:"#cda34e",padding:14,borderRadius:10},buttonText:{color:"#17150e",fontWeight:"900"}});
