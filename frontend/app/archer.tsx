import {useEffect,useState} from "react";
import {Pressable,Text,View,StyleSheet} from "react-native";
import {useRouter} from "expo-router";
import {WebView} from "react-native-webview";
import {supabase} from "../src/lib/supabase";

const GAME_URL="https://siamak950.github.io/arena-play1/kamandar.html?autoplay=1&v=server-rounds-20261224";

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
   <View style={s.brandBlock}><View style={s.sealFrame}><Text style={s.seal}>☼</Text></View><View style={{flex:1}}><Text style={s.title}>کمان‌دار آنلاین</Text><Text style={s.subtitle}>میدان تیراندازان ایران • رقابت جوانمردانه</Text></View></View>
  </View>
  <WebView textZoom={100} key={authScript} source={{uri:GAME_URL}} injectedJavaScriptBeforeContentLoaded={authScript} javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} style={s.webview}/>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#101811"},
 header:{minHeight:70,backgroundColor:"#1b2b20",borderBottomWidth:1,borderBottomColor:"#a17d3d",flexDirection:"row",alignItems:"center",paddingHorizontal:12,gap:12},brandBlock:{flex:1,flexDirection:"row",alignItems:"center",gap:10},sealFrame:{width:42,height:42,borderRadius:21,borderWidth:1,borderColor:"#c5a052",backgroundColor:"#293b2c",alignItems:"center",justifyContent:"center"},
 back:{paddingHorizontal:10,paddingVertical:6,backgroundColor:"#293b2c",borderWidth:1,borderColor:"#9c7a3d",borderRadius:8},
 backText:{color:"#f2d58f",fontWeight:"800"},
 title:{color:"#f2d58f",fontWeight:"900",fontSize:15},subtitle:{color:"#b8c5b8",fontSize:10,marginTop:3},seal:{color:"#d9b45f",fontSize:25,fontWeight:"900"},
 webview:{flex:1,backgroundColor:"#10201c"}
});
