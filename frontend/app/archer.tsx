import React from "react";
import {Platform,Pressable,Text,View,StyleSheet} from "react-native";
import {useRouter} from "expo-router";
import {WebView} from "react-native-webview";

const GAME_URL="https://siamak950.github.io/arena-play1/kamandar.html";
const GAME_PATH="/arena-play1/kamandar.html";

export default function Archer(){
 const router=useRouter();
 return <View style={s.page}>
  <View style={s.header}>
   <Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backText}>‹ بازگشت</Text></Pressable>
   <Text style={s.title}>🏹 کمان‌دار آنلاین</Text>
  </View>
  {Platform.OS==="web"
   ? React.createElement("iframe",{title:"کمان‌دار آنلاین",src:GAME_PATH,allow:"fullscreen; autoplay",style:{width:"100%",height:"100%",border:0,flex:1,backgroundColor:"#10201c"}})
   : <WebView source={{uri:GAME_URL}} javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} style={s.webview}/>}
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
