import {useEffect,useState} from "react";
import {Pressable,Text,View,StyleSheet} from "react-native";
import {useRouter} from "expo-router";
import {WebView} from "react-native-webview";
import {supabase} from "../src/lib/supabase";

const GAME_URL="https://siamak950.github.io/arena-play1/kamandar.html";

export default function Archer(){
 const router=useRouter();
 const [authScript,setAuthScript]=useState("window.__ARENA_AUTH__=null;");
 useEffect(()=>{
  let alive=true;
  const sync=async()=>{
   const {data:{session}}=await supabase.auth.getSession();
   if(!alive)return;
   const value=session?{access_token:session.access_token,refresh_token:session.refresh_token}:null;
   setAuthScript("window.__ARENA_AUTH__="+JSON.stringify(value)+";");
  };
  void sync();
  const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void sync();});
  return()=>{alive=false;subscription.unsubscribe();};
 },[]);
 return <View style={s.page}>
  <View style={s.header}>
   <Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backText}>‹ بازگشت</Text></Pressable>
   <Text style={s.title}>🏹 کمان‌دار آنلاین</Text>
  </View>
  <WebView key={authScript} source={{uri:GAME_URL}} injectedJavaScriptBeforeContentLoaded={authScript} javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} style={s.webview}/>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101411"},
 header:{height:48,backgroundColor:"#172019",borderBottomWidth:1,borderBottomColor:"#344538",flexDirection:"row",alignItems:"center",paddingHorizontal:12,gap:12},
 back:{paddingHorizontal:10,paddingVertical:6,backgroundColor:"#26372a",borderRadius:8},
 backText:{color:"#f2d58f",fontWeight:"800"},
 title:{color:"#f2d58f",fontWeight:"900",fontSize:15},
 webview:{flex:1,backgroundColor:"#10201c"}
});
