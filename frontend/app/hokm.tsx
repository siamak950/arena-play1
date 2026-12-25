import React,{useEffect,useState} from "react";
import {Pressable,Text,View,StyleSheet} from "react-native";
import {useRouter} from "expo-router";
import {WebView} from "react-native-webview";
import {supabase} from "../src/lib/supabase";
const GAME_URL="https://siamak950.github.io/arena-play1/hokm_online.html?v=arena-hokm-supabase-1";
export default function Hokm(){
 const router=useRouter(); const [authScript,setAuthScript]=useState("window.__ARENA_AUTH__=null;");
 useEffect(()=>{let alive=true;const sync=async()=>{const {data:{session}}=await supabase.auth.getSession();if(!alive)return;setAuthScript("window.__ARENA_AUTH__="+JSON.stringify(session?{access_token:session.access_token,refresh_token:session.refresh_token}:null)+";");};void sync();const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void sync();});return()=>{alive=false;subscription.unsubscribe();};},[]);
 return <View style={s.page}><View style={s.header}><Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backText}>‹ بازگشت</Text></Pressable><View style={s.brand}><Text style={s.title}>حکم آنلاین چهار نفره</Text><Text style={s.subtitle}>ساخت اتاق و بازی زنده</Text></View></View><WebView key={authScript} source={{uri:GAME_URL}} injectedJavaScriptBeforeContentLoaded={authScript} javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} setSupportMultipleWindows={false} style={s.web}/></View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#101811"},header:{minHeight:70,backgroundColor:"#1b2b20",borderBottomWidth:1,borderBottomColor:"#a17d3d",flexDirection:"row",alignItems:"center",paddingHorizontal:12,gap:12},back:{paddingHorizontal:12,paddingVertical:8,backgroundColor:"#293b2c",borderWidth:1,borderColor:"#9c7a3d",borderRadius:8},backText:{color:"#f2d58f",fontWeight:"800"},brand:{flex:1,alignItems:"flex-end"},title:{color:"#f2d58f",fontWeight:"900",fontSize:15},subtitle:{color:"#b8c5b8",fontSize:10,marginTop:3},web:{flex:1,backgroundColor:"#10201c"}});
