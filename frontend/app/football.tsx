import React from "react";
import {Platform,Pressable,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {WebView} from "react-native-webview";

const GAME_URL="https://siamak950.github.io/arena-play1/football.html";
const BrowserFrame:any="iframe";

export default function FootballGame(){
 const router=useRouter();
 return <View style={s.page}>
  <View style={s.header}>
   <Pressable onPress={()=>router.back()} style={s.back}><Text style={s.backText}>‹ بازگشت</Text></Pressable>
   <Text style={s.title}>فوتبال کهکشانی</Text>
   <View style={s.spacer}/>
  </View>
  {Platform.OS==="web"
   ? <BrowserFrame title="فوتبال کهکشانی" src={GAME_URL} style={s.frame} allow="autoplay; fullscreen"/>
   : <WebView source={{uri:GAME_URL}} style={s.frame} javaScriptEnabled domStorageEnabled originWhitelist={["https://*"]} allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false} setSupportMultipleWindows={false}/>
  }
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#080b2b"},
 header:{height:52,backgroundColor:"#151b4b",flexDirection:"row",alignItems:"center",paddingHorizontal:12,gap:12},
 back:{paddingVertical:8,paddingHorizontal:12,backgroundColor:"#293477",borderRadius:9},
 backText:{color:"#fff",fontWeight:"700"},
 title:{color:"#ffd447",fontSize:16,fontWeight:"900"},
 spacer:{flex:1},
 frame:{flex:1,width:"100%",borderWidth:0,backgroundColor:"#080b2b"}
});
