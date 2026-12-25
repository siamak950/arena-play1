import React,{useEffect,useRef} from "react";
import {Pressable,Text,View,StyleSheet} from "react-native";
import {useRouter} from "expo-router";
import {supabase} from "../src/lib/supabase";
const GAME_URL="/arena-play1/hokm_online.html?v=arena-hokm-supabase-2";
const GAME_ORIGIN="https://siamak950.github.io";
export default function HokmWeb(){
 const router=useRouter();const frame=useRef<HTMLIFrameElement|null>(null);
 useEffect(()=>{
  let alive=true;
  const send=async()=>{const {data:{session}}=await supabase.auth.getSession();if(!alive||!session)return;
   frame.current?.contentWindow?.postMessage({type:"ARENA_AUTH",session:{access_token:session.access_token,refresh_token:session.refresh_token}},GAME_ORIGIN);
  };
  const timer=setInterval(()=>{void send();},1000);void send();
  const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void send();});
  return()=>{alive=false;clearInterval(timer);subscription.unsubscribe();};
 },[]);
 return <View style={s.page}><View style={s.header}><Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backText}>‹ بازگشت</Text></Pressable><View style={s.brand}><Text style={s.title}>حکم آنلاین چهار نفره</Text><Text style={s.subtitle}>ساخت اتاق و بازی زنده</Text></View></View>{React.createElement("iframe" as any,{ref:frame,title:"حکم آنلاین",src:GAME_URL,allow:"autoplay; fullscreen; clipboard-read; clipboard-write",onLoad:()=>{void (async()=>{const {data:{session}}=await supabase.auth.getSession();if(session)frame.current?.contentWindow?.postMessage({type:"ARENA_AUTH",session:{access_token:session.access_token,refresh_token:session.refresh_token}},GAME_ORIGIN);})();},style:{width:"100%",height:"100%",border:0,flex:1,backgroundColor:"#101811"}})}</View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#101811"},header:{minHeight:58,flexDirection:"row",alignItems:"center",paddingHorizontal:12,gap:12,backgroundColor:"#1b2b20",borderBottomWidth:1,borderBottomColor:"#a17d3d"},back:{paddingHorizontal:12,paddingVertical:8,borderRadius:10,backgroundColor:"#293b2c",borderWidth:1,borderColor:"#9c7a3d"},backText:{color:"#f2d58f",fontWeight:"800"},brand:{flex:1,alignItems:"flex-end"},title:{color:"#f2d58f",fontWeight:"900",fontSize:15},subtitle:{color:"#b8c5b8",fontSize:10,marginTop:3}});
