import { useEffect } from "react";
import { AppState } from "react-native";
import { Stack, ErrorBoundaryProps } from "expo-router";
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
  const sub=AppState.addEventListener("change",state=>{if(state==="active")void ping();});
  const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>void ping());
  return()=>{alive=false;if(timer)clearInterval(timer);sub.remove();subscription.unsubscribe();};
 },[]);
 return <><StatusBar style="light"/><Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:"#101411"}}}/></>;
}

export function ErrorBoundary({error,retry}:ErrorBoundaryProps){
 useEffect(()=>{void supabase.auth.getUser().then(({data})=>{
  if(data.user)void supabase.rpc("game_report_client_error",{p_route:"app",p_message:error.message||"Application error",p_stack:error.stack||""});
 });},[error]);
 return <Stack.Screen options={{headerShown:false}} />;
}
