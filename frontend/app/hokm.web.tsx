import React,{useEffect,useRef} from "react";
import {View,StyleSheet} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
const GAME_URL="/arena-play1/hokm_online.html?v=hokm-padeshahi-2";
const GAME_ORIGIN="https://siamak950.github.io";
export default function HokmWeb(){
 const router=useRouter();const frame=useRef<HTMLIFrameElement|null>(null);
 useEffect(()=>{
  let alive=true;
  const send=async()=>{
   const {data:{session}}=await supabase.auth.getSession();
   if(!alive)return;
   if(!session){router.replace("/auth" as never);return;}
   frame.current?.contentWindow?.postMessage({type:"ARENA_AUTH",session:{access_token:session.access_token,refresh_token:session.refresh_token}},GAME_ORIGIN);
  };
  void send();const timer=setInterval(()=>void send(),1000);
  const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void send();});
  return()=>{alive=false;clearInterval(timer);subscription.unsubscribe();};
 },[router]);
 return <View style={s.page}>{React.createElement("iframe" as any,{ref:frame,title:"حکم پادشاهی",src:GAME_URL,allow:"autoplay; fullscreen; clipboard-read; clipboard-write",onLoad:()=>{void (async()=>{const {data:{session}}=await supabase.auth.getSession();if(session)frame.current?.contentWindow?.postMessage({type:"ARENA_AUTH",session:{access_token:session.access_token,refresh_token:session.refresh_token}},GAME_ORIGIN);})();},style:{position:"absolute",inset:0,width:"100%",height:"100%",border:0,backgroundColor:"#000"}})}</View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#000",overflow:"hidden"}});
