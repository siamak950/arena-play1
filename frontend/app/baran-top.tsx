import React,{useEffect,useState} from "react";
import {Platform,Pressable,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {WebView} from "react-native-webview";
import {supabase} from "../src/lib/supabase";
const GAME_URL="https://siamak950.github.io/arena-play1/baran-game.html";
const BrowserFrame:any="iframe";
export default function BaranTop(){
 const router=useRouter();const [sessionScript,setSessionScript]=useState<string|undefined>();
 useEffect(()=>{if(Platform.OS==="web")return;let live=true;(async()=>{const {data}=await supabase.auth.getSession();if(!live)return;const token=JSON.stringify(data.session);const safe=JSON.stringify(token);setSessionScript("try{localStorage.setItem('sb-picnglvztaremrbbcxii-auth-token',"+safe+");}catch(e){} true;");})();return()=>{live=false;};},[]);
 return <View style={s.page}>
  <View style={s.header}><Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backText}>‹ بازگشت</Text></Pressable><Text style={s.title}>باران توپ</Text><View style={s.spacer}/></View>
  {Platform.OS==="web"?<BrowserFrame title="باران توپ" src={GAME_URL} style={s.frame}/>:<WebView source={{uri:GAME_URL}} style={s.frame} javaScriptEnabled domStorageEnabled originWhitelist={["https://*"]} setSupportMultipleWindows={false} injectedJavaScriptBeforeContentLoaded={sessionScript} key={sessionScript?"authenticated":"waiting"}/>}
 </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#eef3fb"},header:{height:52,backgroundColor:"#152238",flexDirection:"row",alignItems:"center",paddingHorizontal:12,gap:12},back:{paddingVertical:8,paddingHorizontal:12,backgroundColor:"#263b5c",borderRadius:9},backText:{color:"#fff",fontWeight:"700"},title:{color:"#fff",fontSize:16,fontWeight:"900"},spacer:{flex:1},frame:{flex:1,width:"100%",borderWidth:0,backgroundColor:"#eef3fb"}});
