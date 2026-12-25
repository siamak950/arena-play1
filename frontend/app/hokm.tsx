import React,{useEffect,useState} from "react";
import {ActivityIndicator,View,Text,StyleSheet} from "react-native";
import {useRouter} from "expo-router";
import {WebView} from "react-native-webview";
import {supabase} from "../src/lib/supabase";

const GAME_URL="https://siamak950.github.io/arena-play1/hokm_online.html?v=hokm-main-app-1";
export default function Hokm(){
 const router=useRouter();
 const [authScript,setAuthScript]=useState<string|null>(null);
 useEffect(()=>{
  let alive=true;
  const sync=async()=>{
   const {data:{session}}=await supabase.auth.getSession();
   if(!alive)return;
   if(!session){router.replace("/auth" as never);return;}
   setAuthScript("window.__ARENA_AUTH__="+JSON.stringify({access_token:session.access_token,refresh_token:session.refresh_token})+";");
  };
  void sync();
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
   if(!session){router.replace("/auth" as never);return;}
   void sync();
  });
  return()=>{alive=false;subscription.unsubscribe();};
 },[router]);
 if(!authScript)return <View style={s.loading}><ActivityIndicator size="large" color="#e5c34d"/><Text style={s.text}>در حال اتصال امن به حکم پادشاهی…</Text></View>;
 return <View style={s.page}>
  <WebView key={authScript} source={{uri:GAME_URL}} injectedJavaScriptBeforeContentLoaded={authScript}
   javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false}
   setSupportMultipleWindows={false} sharedCookiesEnabled style={s.web}/>
 </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#101811"},web:{flex:1,backgroundColor:"#10201c"},loading:{flex:1,backgroundColor:"#101811",alignItems:"center",justifyContent:"center",gap:12},text:{color:"#e5c34d",fontSize:13}});
